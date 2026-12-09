import fs from "node:fs/promises";
import path from "node:path";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getServerSession } from "@/lib/auth/session";
import { handleApiError } from "@/lib/api/responses";
import {
  deleteResourceAndInvalidateDerived,
  getClassroomIntelligenceOverview,
  ingestEducationalResource,
  renameOrReorderResourcePages,
} from "@/modules/classroom-intelligence/service";

const JsonManualIngestSchema = z.object({
  mode: z.enum(["MANUAL_TEXT", "DEMO_NZ_YEAR7_BOOKLET"]),
  studentProfileId: z.string().min(1),
  subjectId: z.string().min(1),
  assessmentId: z.string().optional().nullable(),
  title: z.string().trim().min(2).max(160).optional(),
  resourceType: z.string().trim().min(2).max(40).optional(),
  textContent: z.string().trim().min(1).max(40000).optional(),
});

const RenameReorderSchema = z.object({
  studentProfileId: z.string().min(1),
  resourceId: z.string().min(1),
  newTitle: z.string().trim().min(2).max(160).optional(),
  orderedPageIds: z.array(z.string().min(1)).optional(),
});

const DeleteResourceSchema = z.object({
  studentProfileId: z.string().min(1),
  resourceId: z.string().min(1),
});

export async function GET(request: Request) {
  try {
    const session = await getServerSession();
    if (!session) {
      return NextResponse.json(
        { error: "Authentication required.", code: "UNAUTHENTICATED" },
        { status: 401 }
      );
    }
    const url = new URL(request.url);
    const studentProfileId =
      url.searchParams.get("studentProfileId") ?? session.studentProfileId;
    const subjectId = url.searchParams.get("subjectId");
    if (!studentProfileId || !subjectId) {
      return NextResponse.json(
        { error: "studentProfileId and subjectId are required." },
        { status: 400 }
      );
    }

    const overview = await getClassroomIntelligenceOverview(
      session,
      studentProfileId,
      subjectId
    );
    return NextResponse.json(overview);
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(request: Request) {
  try {
    const session = await getServerSession();
    if (!session) {
      return NextResponse.json(
        { error: "Authentication required.", code: "UNAUTHENTICATED" },
        { status: 401 }
      );
    }

    const contentType = request.headers.get("content-type") ?? "";

    // 1. Multipart form-data upload (PDF, PNG, JPEG, TXT, multi-page photos)
    if (contentType.includes("multipart/form-data")) {
      const formData = await request.formData();
      const studentProfileId = String(
        formData.get("studentProfileId") ?? session.studentProfileId ?? ""
      );
      const subjectId = String(formData.get("subjectId") ?? "");
      const assessmentId = formData.get("assessmentId")
        ? String(formData.get("assessmentId"))
        : null;
      const title = String(formData.get("title") ?? "Uploaded Classroom Resource");
      const resourceType = String(formData.get("resourceType") ?? "WORKSHEET");

      const uploadedEntries = formData.getAll("files");
      const files: Array<{
        filename: string;
        declaredMimeType?: string;
        buffer: Buffer;
      }> = [];

      for (const entry of uploadedEntries) {
        if (entry instanceof File) {
          const ab = await entry.arrayBuffer();
          files.push({
            filename: entry.name || "page.txt",
            declaredMimeType: entry.type || undefined,
            buffer: Buffer.from(ab),
          });
        }
      }

      if (!studentProfileId || !subjectId || files.length === 0) {
        return NextResponse.json(
          { error: "studentProfileId, subjectId, and at least one file are required." },
          { status: 400 }
        );
      }

      const result = await ingestEducationalResource(session, {
        studentProfileId,
        subjectId,
        assessmentId,
        title,
        resourceType,
        files,
      });
      return NextResponse.json(result, { status: 201 });
    }

    // 2. JSON submission (manual teacher instructions or reproducible NZ Year 7 demo booklet)
    const body = await request.json();
    const parsed = JsonManualIngestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Invalid resource ingestion payload.",
          issues: parsed.error.issues.map((i) => i.message),
        },
        { status: 400 }
      );
    }

    if (parsed.data.mode === "DEMO_NZ_YEAR7_BOOKLET") {
      const pdfPath = path.resolve(
        process.cwd(),
        "fixtures/nz-year7-maths-booklet/nz-year7-maths-revision-booklet.pdf"
      );
      const pdfBuffer = await fs.readFile(pdfPath);
      const result = await ingestEducationalResource(session, {
        studentProfileId: parsed.data.studentProfileId,
        subjectId: parsed.data.subjectId,
        assessmentId: parsed.data.assessmentId ?? null,
        title:
          parsed.data.title ??
          "NZ Year 7 Mathematics Revision Booklet (12-Page Synthetic Demo)",
        resourceType: "REVISION_BOOKLET",
        files: [
          {
            filename: "nz-year7-maths-revision-booklet.pdf",
            declaredMimeType: "application/pdf",
            buffer: pdfBuffer,
          },
        ],
      });
      return NextResponse.json(result, { status: 201 });
    }

    if (!parsed.data.textContent) {
      return NextResponse.json(
        { error: "textContent is required for manual notes or teacher instructions." },
        { status: 400 }
      );
    }

    const result = await ingestEducationalResource(session, {
      studentProfileId: parsed.data.studentProfileId,
      subjectId: parsed.data.subjectId,
      assessmentId: parsed.data.assessmentId ?? null,
      title: parsed.data.title ?? "Teacher Instructions",
      resourceType: parsed.data.resourceType ?? "TEACHER_NOTES",
      files: [
        {
          filename: `${(parsed.data.title ?? "notes").slice(0, 40)}.txt`,
          declaredMimeType: "text/plain",
          buffer: Buffer.from(parsed.data.textContent, "utf8"),
        },
      ],
    });
    return NextResponse.json(result, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function PATCH(request: Request) {
  try {
    const session = await getServerSession();
    if (!session) {
      return NextResponse.json(
        { error: "Authentication required.", code: "UNAUTHENTICATED" },
        { status: 401 }
      );
    }
    const body = await request.json();
    const parsed = RenameReorderSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid rename/reorder payload." },
        { status: 400 }
      );
    }
    const updated = await renameOrReorderResourcePages(session, parsed.data);
    return NextResponse.json({ resource: updated });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function DELETE(request: Request) {
  try {
    const session = await getServerSession();
    if (!session) {
      return NextResponse.json(
        { error: "Authentication required.", code: "UNAUTHENTICATED" },
        { status: 401 }
      );
    }
    const body = await request.json();
    const parsed = DeleteResourceSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid delete payload." },
        { status: 400 }
      );
    }
    const res = await deleteResourceAndInvalidateDerived(
      session,
      parsed.data.studentProfileId,
      parsed.data.resourceId
    );
    return NextResponse.json(res);
  } catch (err) {
    return handleApiError(err);
  }
}
