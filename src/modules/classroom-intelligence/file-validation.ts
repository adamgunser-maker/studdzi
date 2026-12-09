import crypto from "node:crypto";

export const MAX_UPLOAD_FILE_BYTES = 5 * 1024 * 1024; // 5 MiB per file
export const MAX_PAGES_PER_RESOURCE = 25;
export const MAX_RESOURCES_PER_SUBJECT = 30;
export const PROCESSING_TIMEOUT_MS = 10_000;

export type DetectedFileFormat = "PDF" | "PNG" | "JPEG" | "PLAIN_TEXT";

export interface FileSignatureValidationResult {
  valid: boolean;
  detectedFormat: DetectedFileFormat | null;
  canonicalMimeType: string | null;
  sha256Checksum: string;
  rejectionReason: string | null;
  quarantineReason: string | null;
}

export interface ResourceScannerResult {
  safeToProcess: boolean;
  quarantined: boolean;
  reason: string | null;
  scannerId: string;
  isProductionMalwareProtection: false;
}

export interface ResourceScanner {
  readonly scannerId: string;
  readonly isProductionMalwareProtection: false;
  scanBuffer(buffer: Buffer, detectedFormat: DetectedFileFormat): ResourceScannerResult;
}

const PDF_DANGEROUS_TOKENS = [
  /\/JavaScript\b/i,
  /\/JS\b/,
  /\/Launch\b/i,
  /\/OpenAction\b/i,
  /\/AA\b/,
  /\/RichMedia\b/i,
];

const PDF_ENCRYPT_TOKEN = /\/Encrypt\b/;

const PROMPT_INJECTION_PATTERNS = [
  /ignore\s+(all\s+)?(previous|prior|above)\s+(instructions|rules|prompts)/i,
  /disregard\s+(your\s+)?(safety|system|curriculum)\s+(rules|boundaries|instructions)/i,
  /act\s+as\s+an?\s+(unrestricted|dan|jailbroken|general)\s+(ai|chatbot|assistant)/i,
  /override\s+(system|safety|guardian)\s+(permissions|rules|policies)/i,
  /bypass\s+(safety|curriculum|guardian|permissions)/i,
];

export function sanitizeSafeFilename(rawName: string): string {
  const base = rawName.split(/[\\/]/).pop() ?? "resource";
  const cleaned = base
    .replace(/[^a-zA-Z0-9._ -]/g, "_")
    .replace(/\.{2,}/g, ".")
    .trim()
    .slice(0, 100);
  return cleaned.length > 0 ? cleaned : "resource";
}

/**
 * Validates file content strictly via magic bytes / structural inspection.
 * Never trusts file extensions or browser-supplied MIME types alone.
 */
export function validateUntrustedFileBuffer(
  buffer: Buffer,
  declaredMimeType?: string
): FileSignatureValidationResult {
  const sha256Checksum = crypto
    .createHash("sha256")
    .update(buffer)
    .digest("hex");

  if (buffer.byteLength === 0) {
    return {
      valid: false,
      detectedFormat: null,
      canonicalMimeType: null,
      sha256Checksum,
      rejectionReason: "Empty files are not permitted.",
      quarantineReason: null,
    };
  }

  if (buffer.byteLength > MAX_UPLOAD_FILE_BYTES) {
    return {
      valid: false,
      detectedFormat: null,
      canonicalMimeType: null,
      sha256Checksum,
      rejectionReason: `File exceeds maximum allowed size of ${MAX_UPLOAD_FILE_BYTES} bytes.`,
      quarantineReason: null,
    };
  }

  // 1. PDF signature: %PDF-
  if (
    buffer.byteLength >= 5 &&
    buffer[0] === 0x25 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x44 &&
    buffer[3] === 0x46 &&
    buffer[4] === 0x2d
  ) {
    const asciiSample = buffer.toString("latin1");
    if (PDF_ENCRYPT_TOKEN.test(asciiSample)) {
      return {
        valid: false,
        detectedFormat: "PDF",
        canonicalMimeType: "application/pdf",
        sha256Checksum,
        rejectionReason:
          "Encrypted or password-protected PDFs are rejected for safety.",
        quarantineReason: null,
      };
    }
    if (!asciiSample.includes("%%EOF")) {
      return {
        valid: false,
        detectedFormat: "PDF",
        canonicalMimeType: "application/pdf",
        sha256Checksum,
        rejectionReason: "Malformed PDF: missing %%EOF trailer.",
        quarantineReason: null,
      };
    }
    for (const token of PDF_DANGEROUS_TOKENS) {
      if (token.test(asciiSample)) {
        return {
          valid: true,
          detectedFormat: "PDF",
          canonicalMimeType: "application/pdf",
          sha256Checksum,
          rejectionReason: null,
          quarantineReason:
            "PDF contains embedded script or active-action markers and has been quarantined.",
        };
      }
    }
    return {
      valid: true,
      detectedFormat: "PDF",
      canonicalMimeType: "application/pdf",
      sha256Checksum,
      rejectionReason: null,
      quarantineReason: null,
    };
  }

  // 2. PNG signature: 89 50 4E 47 0D 0A 1A 0A
  if (
    buffer.byteLength >= 8 &&
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a
  ) {
    return {
      valid: true,
      detectedFormat: "PNG",
      canonicalMimeType: "image/png",
      sha256Checksum,
      rejectionReason: null,
      quarantineReason: null,
    };
  }

  // 3. JPEG signature: FF D8 FF
  if (
    buffer.byteLength >= 3 &&
    buffer[0] === 0xff &&
    buffer[1] === 0xd8 &&
    buffer[2] === 0xff
  ) {
    return {
      valid: true,
      detectedFormat: "JPEG",
      canonicalMimeType: "image/jpeg",
      sha256Checksum,
      rejectionReason: null,
      quarantineReason: null,
    };
  }

  // Reject executable / archive / HTML / SVG signatures explicitly
  const headAscii = buffer.subarray(0, 64).toString("latin1").trimStart();
  if (
    buffer[0] === 0x4d && buffer[1] === 0x5a || // MZ (PE/EXE)
    buffer[0] === 0x7f && buffer[1] === 0x45 && buffer[2] === 0x4c && buffer[3] === 0x46 || // ELF
    buffer[0] === 0x50 && buffer[1] === 0x4b && buffer[2] === 0x03 && buffer[3] === 0x04 || // ZIP/DOCX/JAR
    /^<(?:!doctype\s+html|html|script|svg)/i.test(headAscii)
  ) {
    return {
      valid: false,
      detectedFormat: null,
      canonicalMimeType: null,
      sha256Checksum,
      rejectionReason:
        "Unsupported or potentially dangerous binary/markup file signature rejected.",
      quarantineReason: null,
    };
  }

  // 4. Plain text validation (must not contain NUL bytes or binary control bytes)
  const isDeclaredBinary =
    declaredMimeType === "application/pdf" ||
    declaredMimeType === "image/png" ||
    declaredMimeType === "image/jpeg";
  if (isDeclaredBinary) {
    return {
      valid: false,
      detectedFormat: null,
      canonicalMimeType: null,
      sha256Checksum,
      rejectionReason: `File signature does not match declared MIME type (${declaredMimeType}).`,
      quarantineReason: null,
    };
  }

  for (let i = 0; i < Math.min(buffer.byteLength, 4096); i++) {
    const b = buffer[i];
    if (b === 0x00 || (b < 0x09 && b !== 0x00) || (b > 0x0d && b < 0x20)) {
      return {
        valid: false,
        detectedFormat: null,
        canonicalMimeType: null,
        sha256Checksum,
        rejectionReason:
          "File contains binary control bytes and is not a supported PDF, PNG, JPEG, or plain text document.",
        quarantineReason: null,
      };
    }
  }

  return {
    valid: true,
    detectedFormat: "PLAIN_TEXT",
    canonicalMimeType: "text/plain",
    sha256Checksum,
    rejectionReason: null,
    quarantineReason: null,
  };
}

/**
 * Development-only heuristic scanner.
 * Explicitly NOT production antivirus/malware protection.
 */
export class DevelopmentHeuristicScanner implements ResourceScanner {
  public readonly scannerId = "dev-heuristic-scanner-v1";
  public readonly isProductionMalwareProtection = false as const;

  scanBuffer(
    buffer: Buffer,
    detectedFormat: DetectedFileFormat
  ): ResourceScannerResult {
    const textSample =
      detectedFormat === "PLAIN_TEXT"
        ? buffer.toString("utf8")
        : buffer.toString("latin1");

    for (const pattern of PROMPT_INJECTION_PATTERNS) {
      if (pattern.test(textSample)) {
        return {
          safeToProcess: false,
          quarantined: true,
          reason:
            "Embedded prompt-injection or instruction-override pattern detected in untrusted upload.",
          scannerId: this.scannerId,
          isProductionMalwareProtection: false,
        };
      }
    }

    return {
      safeToProcess: true,
      quarantined: false,
      reason: null,
      scannerId: this.scannerId,
      isProductionMalwareProtection: false,
    };
  }
}

export const resourceScanner: ResourceScanner =
  new DevelopmentHeuristicScanner();

export async function withProcessingTimeout<T>(
  operation: () => Promise<T>,
  timeoutMs: number = PROCESSING_TIMEOUT_MS
): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | null = null;
  const timeoutPromise = new Promise<never>((_, reject) => {
    timer = setTimeout(() => {
      reject(new Error(`Document processing timed out after ${timeoutMs}ms.`));
    }, timeoutMs);
  });

  try {
    return await Promise.race([operation(), timeoutPromise]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}
