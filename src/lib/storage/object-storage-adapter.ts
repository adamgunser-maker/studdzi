import fs from "node:fs/promises";
import path from "node:path";
import crypto from "node:crypto";
import { AuthorizationError } from "@/lib/auth/types";

/**
 * MODULE: Provider-Independent Private Encrypted Object Storage Adapter (Phase 6A Section 7)
 * ===========================================================================================
 * Decouples educational document storage from any cloud vendor (proposed: AWS S3
 * ap-southeast-2 Sydney / ap-southeast-6 Auckland or Cloudflare R2; synthetic
 * local AES-256-GCM encrypted store used in Phase 6A).
 *
 * Guarantees:
 * - Zero public URLs; all access requires per-student ownership + short-lived signed token.
 * - Magic-byte content-signature validation (PDF, PNG, JPEG only).
 * - Metadata minimisation (original filename stripped from storage key).
 * - Verified secure deletion.
 */

export type AllowedMimeType = "application/pdf" | "image/png" | "image/jpeg";

export interface StoredObjectMetadata {
  objectKey: string;
  studentProfileId: string;
  mimeType: AllowedMimeType;
  byteLength: number;
  sha256: string;
  encryptedAtRest: true;
  publiclyAccessible: false;
  quarantined: boolean;
  retentionExpiresAt: string;
  createdAt: string;
}

export interface SignedAccessToken {
  objectKey: string;
  studentProfileId: string;
  expiresAtMs: number;
  signature: string;
}

export interface PrivateObjectStorageAdapter {
  readonly providerName: string;
  readonly isProductionProvisioned: boolean;
  putPrivateObject(input: {
    studentProfileId: string;
    mimeType: AllowedMimeType;
    content: Buffer;
    quarantined: boolean;
    retentionDays?: number;
  }): Promise<StoredObjectMetadata>;
  issueShortLivedReadToken(input: {
    objectKey: string;
    requestingStudentProfileId: string;
    ttlSeconds?: number;
  }): Promise<SignedAccessToken>;
  getPrivateObject(input: {
    token: SignedAccessToken;
    requestingStudentProfileId: string;
  }): Promise<{ content: Buffer; metadata: StoredObjectMetadata }>;
  deletePrivateObject(input: {
    objectKey: string;
    requestingStudentProfileId: string;
  }): Promise<{ deleted: boolean; verifiedRemoved: boolean }>;
}

const MAX_FILE_BYTES = 10 * 1024 * 1024; // 10 MB

export function validateMagicBytes(
  mimeType: string,
  buf: Buffer
): { valid: boolean; reason: string | null } {
  if (buf.length === 0) return { valid: false, reason: "EMPTY_FILE_REJECTED" };
  if (buf.length > MAX_FILE_BYTES) {
    return { valid: false, reason: "FILE_EXCEEDS_10MB_LIMIT" };
  }
  if (mimeType === "application/pdf") {
    return buf.subarray(0, 5).toString("ascii") === "%PDF-"
      ? { valid: true, reason: null }
      : { valid: false, reason: "PDF_MAGIC_SIGNATURE_MISMATCH" };
  }
  if (mimeType === "image/png") {
    const pngSig = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    return buf.subarray(0, 8).equals(pngSig)
      ? { valid: true, reason: null }
      : { valid: false, reason: "PNG_MAGIC_SIGNATURE_MISMATCH" };
  }
  if (mimeType === "image/jpeg") {
    return buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff
      ? { valid: true, reason: null }
      : { valid: false, reason: "JPEG_MAGIC_SIGNATURE_MISMATCH" };
  }
  return { valid: false, reason: "UNSUPPORTED_MIME_TYPE" };
}

export class LocalSyntheticEncryptedStorageAdapter
  implements PrivateObjectStorageAdapter
{
  public readonly providerName = "local-synthetic-aes256gcm-v1";
  public readonly isProductionProvisioned = false;
  private readonly baseDir: string;
  private readonly key: Buffer;
  private readonly metaIndex = new Map<string, StoredObjectMetadata>();

  constructor(baseDir = "/tmp/studdzi-private-synthetic-storage") {
    this.baseDir = baseDir;
    const secret = process.env.SESSION_SECRET ?? "studdzi-synthetic-local-storage-key";
    this.key = crypto.createHash("sha256").update(secret).digest();
  }

  public async putPrivateObject(input: {
    studentProfileId: string;
    mimeType: AllowedMimeType;
    content: Buffer;
    quarantined: boolean;
    retentionDays?: number;
  }): Promise<StoredObjectMetadata> {
    const sigCheck = validateMagicBytes(input.mimeType, input.content);
    if (!sigCheck.valid) {
      throw new AuthorizationError(
        `Rejected upload: ${sigCheck.reason}`,
        400,
        sigCheck.reason ?? "INVALID_FILE"
      );
    }

    await fs.mkdir(this.baseDir, { recursive: true });
    // Metadata minimisation: opaque UUID key with zero PII or original filename
    const objectId = crypto.randomUUID();
    const objectKey = `student/${input.studentProfileId}/${objectId}.enc`;
    const filePath = path.join(this.baseDir, `${objectId}.enc`);

    const iv = crypto.randomBytes(12);
    const cipher = crypto.createCipheriv("aes-256-gcm", this.key, iv);
    const encrypted = Buffer.concat([cipher.update(input.content), cipher.final()]);
    const tag = cipher.getAuthTag();
    await fs.writeFile(filePath, Buffer.concat([iv, tag, encrypted]));

    const retentionMs = (input.retentionDays ?? 180) * 86_400_000;
    const meta: StoredObjectMetadata = {
      objectKey,
      studentProfileId: input.studentProfileId,
      mimeType: input.mimeType,
      byteLength: input.content.length,
      sha256: crypto.createHash("sha256").update(input.content).digest("hex"),
      encryptedAtRest: true,
      publiclyAccessible: false,
      quarantined: input.quarantined,
      retentionExpiresAt: new Date(Date.now() + retentionMs).toISOString(),
      createdAt: new Date().toISOString(),
    };
    this.metaIndex.set(objectKey, meta);
    return meta;
  }

  public async issueShortLivedReadToken(input: {
    objectKey: string;
    requestingStudentProfileId: string;
    ttlSeconds?: number;
  }): Promise<SignedAccessToken> {
    const meta = this.metaIndex.get(input.objectKey);
    if (!meta || meta.studentProfileId !== input.requestingStudentProfileId) {
      throw new AuthorizationError(
        "Per-student storage isolation denied access to requested educational file.",
        403,
        "STORAGE_STUDENT_ISOLATION_DENIED"
      );
    }
    const ttl = Math.min(300, Math.max(15, input.ttlSeconds ?? 60));
    const expiresAtMs = Date.now() + ttl * 1000;
    const payload = `${input.objectKey}:${input.requestingStudentProfileId}:${expiresAtMs}`;
    const signature = crypto
      .createHmac("sha256", this.key)
      .update(payload)
      .digest("hex");
    return {
      objectKey: input.objectKey,
      studentProfileId: input.requestingStudentProfileId,
      expiresAtMs,
      signature,
    };
  }

  public async getPrivateObject(input: {
    token: SignedAccessToken;
    requestingStudentProfileId: string;
  }): Promise<{ content: Buffer; metadata: StoredObjectMetadata }> {
    if (
      input.token.studentProfileId !== input.requestingStudentProfileId ||
      Date.now() > input.token.expiresAtMs
    ) {
      throw new AuthorizationError(
        "Signed file token expired or does not belong to requesting student.",
        403,
        "STORAGE_TOKEN_INVALID_OR_EXPIRED"
      );
    }
    const meta = this.metaIndex.get(input.token.objectKey);
    if (!meta) {
      throw new AuthorizationError("Object not found.", 404, "STORAGE_NOT_FOUND");
    }
    const expectedSig = crypto
      .createHmac("sha256", this.key)
      .update(`${input.token.objectKey}:${input.token.studentProfileId}:${input.token.expiresAtMs}`)
      .digest("hex");
    if (expectedSig !== input.token.signature) {
      throw new AuthorizationError("Invalid signed token.", 403, "STORAGE_SIGNATURE_INVALID");
    }

    const objectId = path.basename(meta.objectKey, ".enc");
    const raw = await fs.readFile(path.join(this.baseDir, `${objectId}.enc`));
    const iv = raw.subarray(0, 12);
    const tag = raw.subarray(12, 28);
    const enc = raw.subarray(28);
    const decipher = crypto.createDecipheriv("aes-256-gcm", this.key, iv);
    decipher.setAuthTag(tag);
    const content = Buffer.concat([decipher.update(enc), decipher.final()]);
    return { content, metadata: meta };
  }

  public async deletePrivateObject(input: {
    objectKey: string;
    requestingStudentProfileId: string;
  }): Promise<{ deleted: boolean; verifiedRemoved: boolean }> {
    const meta = this.metaIndex.get(input.objectKey);
    if (!meta || meta.studentProfileId !== input.requestingStudentProfileId) {
      throw new AuthorizationError(
        "Per-student storage isolation denied deletion of another student's file.",
        403,
        "STORAGE_DELETE_DENIED"
      );
    }
    const objectId = path.basename(meta.objectKey, ".enc");
    const filePath = path.join(this.baseDir, `${objectId}.enc`);
    await fs.unlink(filePath).catch(() => {});
    this.metaIndex.delete(input.objectKey);

    let stillExists = true;
    try {
      await fs.access(filePath);
    } catch {
      stillExists = false;
    }
    return { deleted: true, verifiedRemoved: !stillExists };
  }
}
