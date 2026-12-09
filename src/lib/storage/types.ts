export interface StoredObjectMetadata {
  storageKey: string;
  mimeType: string;
  byteSize: number;
  sha256Checksum: string;
  storedAt: string;
  isPublic: false;
}

export interface PutPrivateObjectInput {
  studentProfileId: string;
  filename: string;
  mimeType: string;
  content: Buffer;
}

/**
 * Portable private object storage abstraction for Vault 1 educational uploads.
 * Phase 1 uses LocalPrivateObjectStorage (outside public/).
 * Future phases can swap in AWS S3, GCS, Cloudflare R2, or Azure Blob Storage
 * with per-tenant encryption and short-lived pre-signed URLs.
 */
export interface PrivateObjectStorage {
  readonly adapterId: string;
  putObject(input: PutPrivateObjectInput): Promise<StoredObjectMetadata>;
  getObject(studentProfileId: string, storageKey: string): Promise<Buffer>;
  deleteObject(studentProfileId: string, storageKey: string): Promise<void>;
}

export const ALLOWED_UPLOAD_MIME_TYPES = new Set([
  "application/pdf",
  "text/plain",
  "text/markdown",
  "image/png",
  "image/jpeg",
]);

export const MAX_PHASE1_UPLOAD_BYTES = 2 * 1024 * 1024; // 2 MiB placeholder cap
