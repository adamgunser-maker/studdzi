import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { describe, it, expect } from "vitest";
import { LocalPrivateObjectStorage } from "@/lib/storage/local-private-storage";
import {
  createSessionTimestamps,
  decodeSessionToken,
  encodeSessionToken,
} from "@/lib/auth/session";
import { Role } from "@prisma/client";

describe("Private Object Storage & Signed Session Integrity", () => {
  it("enforces student-scoped private storage and blocks cross-student reads", async () => {
    const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), "studdzi-storage-"));
    const storage = new LocalPrivateObjectStorage(tmpDir);

    const meta = await storage.putObject({
      studentProfileId: "student-a",
      filename: "notes.txt",
      mimeType: "text/plain",
      content: Buffer.from("Synthetic study note"),
    });

    expect(meta.isPublic).toBe(false);
    expect(meta.storageKey.startsWith("vault1/student-a/")).toBe(true);

    const ownRead = await storage.getObject("student-a", meta.storageKey);
    expect(ownRead.toString("utf8")).toBe("Synthetic study note");

    await expect(
      storage.getObject("student-b", meta.storageKey)
    ).rejects.toThrow(/Storage boundary violation/);

    await expect(
      storage.getObject("student-a", "vault1/student-a/../../etc/passwd")
    ).rejects.toThrow(/Storage boundary violation/);

    await storage.deleteObject("student-a", meta.storageKey);
    await fs.rm(tmpDir, { recursive: true, force: true });
  });

  it("rejects unsupported MIME types", async () => {
    const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), "studdzi-mime-"));
    const storage = new LocalPrivateObjectStorage(tmpDir);
    await expect(
      storage.putObject({
        studentProfileId: "student-a",
        filename: "payload.exe",
        mimeType: "application/x-msdownload",
        content: Buffer.from("binary"),
      })
    ).rejects.toThrow(/Unsupported MIME type/);
    await fs.rm(tmpDir, { recursive: true, force: true });
  });

  it("signs and verifies session tokens and rejects tampered payloads", () => {
    const { issuedAt, expiresAt } = createSessionTimestamps();
    const token = encodeSessionToken({
      accountId: "acc-1",
      email: "maya.synthetic@studdzi.demo",
      displayName: "Maya Mercer",
      role: Role.STUDENT,
      isSynthetic: true,
      studentProfileId: "stu-1",
      issuedAt,
      expiresAt,
    });

    const decoded = decodeSessionToken(token);
    expect(decoded?.accountId).toBe("acc-1");
    expect(decoded?.role).toBe(Role.STUDENT);

    // Tamper with payload
    const [, sig] = token.split(".");
    const tamperedPayload = Buffer.from(
      JSON.stringify({
        accountId: "acc-1",
        role: Role.ADMIN,
        expiresAt,
      })
    ).toString("base64url");
    expect(decodeSessionToken(`${tamperedPayload}.${sig}`)).toBeNull();
  });
});
