import crypto from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import {
  ALLOWED_UPLOAD_MIME_TYPES,
  MAX_PHASE1_UPLOAD_BYTES,
  type PrivateObjectStorage,
  type PutPrivateObjectInput,
  type StoredObjectMetadata,
} from "./types";

function sanitizeFilename(filename: string): string {
  return filename
    .replace(/[^a-zA-Z0-9._-]/g, "_")
    .replace(/\.{2,}/g, ".")
    .slice(0, 80);
}

/**
 * Phase 1 Local Private Object Storage Adapter.
 * Stores synthetic uploads in `.studdzi-private-storage/` (outside `public/`,
 * gitignored, never directly served over HTTP).
 * Enforces student-scoped key ownership on every read and delete.
 */
export class LocalPrivateObjectStorage implements PrivateObjectStorage {
  public readonly adapterId = "local-private-sandbox-v1";
  private readonly baseDir: string;

  constructor(baseDir?: string) {
    this.baseDir =
      baseDir ?? path.resolve(process.cwd(), ".studdzi-private-storage");
  }

  private resolveSafePath(studentProfileId: string, storageKey: string): string {
    const expectedPrefix = `vault1/${studentProfileId}/`;
    if (!storageKey.startsWith(expectedPrefix) || storageKey.includes("..")) {
      throw new Error(
        "Storage boundary violation: key does not match student scope."
      );
    }
    const resolved = path.resolve(this.baseDir, storageKey);
    if (!resolved.startsWith(this.baseDir + path.sep)) {
      throw new Error("Storage boundary violation: path traversal rejected.");
    }
    return resolved;
  }

  async putObject(input: PutPrivateObjectInput): Promise<StoredObjectMetadata> {
    if (!ALLOWED_UPLOAD_MIME_TYPES.has(input.mimeType)) {
      throw new Error(`Unsupported MIME type: ${input.mimeType}`);
    }
    if (input.content.byteLength === 0) {
      throw new Error("Empty uploads are not permitted.");
    }
    if (input.content.byteLength > MAX_PHASE1_UPLOAD_BYTES) {
      throw new Error(
        `Upload exceeds Phase 1 limit of ${MAX_PHASE1_UPLOAD_BYTES} bytes.`
      );
    }

    const sha256Checksum = crypto
      .createHash("sha256")
      .update(input.content)
      .digest("hex");

    const safeName = sanitizeFilename(input.filename || "resource.txt");
    const uniqueSuffix = crypto.randomBytes(6).toString("hex");
    const storageKey = `vault1/${input.studentProfileId}/${uniqueSuffix}-${safeName}`;
    const fullPath = this.resolveSafePath(input.studentProfileId, storageKey);

    await fs.mkdir(path.dirname(fullPath), { recursive: true });
    await fs.writeFile(fullPath, input.content);

    return {
      storageKey,
      mimeType: input.mimeType,
      byteSize: input.content.byteLength,
      sha256Checksum,
      storedAt: new Date().toISOString(),
      isPublic: false,
    };
  }

  async getObject(studentProfileId: string, storageKey: string): Promise<Buffer> {
    const fullPath = this.resolveSafePath(studentProfileId, storageKey);
    return fs.readFile(fullPath);
  }

  async deleteObject(
    studentProfileId: string,
    storageKey: string
  ): Promise<void> {
    const fullPath = this.resolveSafePath(studentProfileId, storageKey);
    await fs.rm(fullPath, { force: true });
  }
}

export const privateObjectStorage: PrivateObjectStorage =
  new LocalPrivateObjectStorage();
