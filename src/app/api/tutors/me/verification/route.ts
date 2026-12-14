// POST /api/tutors/me/verification (multipart): 1 or 2
// verification documents. Each document is either an uploaded
// image (file / file2) or a public Google Drive link
// (driveUrl / driveUrl2). Uploads are optimised, then stored
// ENCRYPTED in the database (never in public storage, never a
// public URL). Drive links are stored encrypted too, so the
// link itself never appears in a public payload. Only
// admin.tutors holders can view them, and every cipher is
// deleted when the verify decision is made.
import { after } from "next/server";
import db from "@/lib/db";
import { assertSameOrigin } from "@/lib/request-guard";
import { encryptSecret } from "@/lib/encryption";
import {
  optimiseImageBuffer,
  sniffImageFormat,
} from "@/lib/image-optimise";
import { getUploadLimits } from "@/lib/storage-providers";
import { driveDirectUrl } from "@/lib/media";
import {
  tutorErr,
  tutorModuleGate,
  tutorRateLimit,
  tutorSessionUser,
} from "@/lib/tutor-api";
import { auditTutor } from "@/lib/tutors";
import { notifyTutorPendingTelegram } from "@/lib/tutor-telegram";

const MAX_RAW_BYTES = 10 * 1024 * 1024;

interface DocSlot {
  cipher: string | null;
  type: string | null;
  driveCipher: string | null;
}

type SlotResult = DocSlot | null | { error: string; status: number };

async function processFile(
  file: File,
): Promise<{ cipher: string; type: string } | { error: string; status: number }> {
  if (!file.type.startsWith("image/") || file.type.includes("svg"))
    return { error: "শুধু ছবি দেওয়া যাবে / Only an image is allowed", status: 400 };
  if (file.size > MAX_RAW_BYTES)
    return { error: "ছবি অনেক বড় / Image is too large", status: 400 };
  const raw = Buffer.from(await file.arrayBuffer());
  if (!sniffImageFormat(raw))
    return { error: "আসল ছবির ফাইল দিন / Give a real image file", status: 400 };
  let optimised;
  try {
    const limits = await getUploadLimits();
    optimised = await optimiseImageBuffer(raw, {
      ...limits,
      maxDimension: Math.max(limits.maxDimension, 1600),
      maxSizeKb: Math.max(limits.maxSizeKb, 600),
    });
  } catch {
    return {
      error: "ছবিটি প্রসেস করা যায়নি / This image could not be processed",
      status: 400,
    };
  }
  try {
    return {
      cipher: encryptSecret(optimised.buffer.toString("base64")),
      type: optimised.contentType,
    };
  } catch {
    return {
      error:
        "এই মুহূর্তে জমা নেওয়া যাচ্ছে না। কিছুক্ষণ পরে আবার চেষ্টা করুন। / Submission is unavailable right now. Please try again later.",
      status: 503,
    };
  }
}

async function processSlot(
  form: FormData,
  fileKey: string,
  driveKey: string,
): Promise<SlotResult> {
  const file = form.get(fileKey);
  const driveRaw = form.get(driveKey);
  const driveLink = typeof driveRaw === "string" ? driveRaw.trim() : "";
  const hasFile = file instanceof File && file.size > 0;
  if (hasFile && driveLink)
    return {
      error:
        "একটি কাগজের জন্য হয় ছবি আপলোড করুন, নয়তো Drive লিংক দিন, দুটো একসাথে নয় / For one document give either an upload or a Drive link, not both",
      status: 400,
    };
  if (hasFile) {
    const done = await processFile(file);
    if ("error" in done) return done;
    return { cipher: done.cipher, type: done.type, driveCipher: null };
  }
  if (driveLink) {
    const url = driveDirectUrl(driveLink);
    if (!url)
      return {
        error:
          "Google Drive লিংক ঠিক নয়। ফাইলটি public করে share লিংক দিন / Google Drive link is not valid. Make the file public and give the share link",
        status: 400,
      };
    try {
      return { cipher: null, type: null, driveCipher: encryptSecret(url) };
    } catch {
      return {
        error:
          "এই মুহূর্তে জমা নেওয়া যাচ্ছে না। কিছুক্ষণ পরে আবার চেষ্টা করুন। / Submission is unavailable right now. Please try again later.",
        status: 503,
      };
    }
  }
  return null;
}

export async function POST(request: Request) {
  const origin = assertSameOrigin(request);
  if (origin) return origin;
  const gate = await tutorModuleGate();
  if (gate) return gate;
  const user = await tutorSessionUser();
  if (!user) return tutorErr("Unauthorized", 401);
  const limited = await tutorRateLimit(request, user.id);
  if (limited) return limited;
  const profile = await db.tutorProfile.findUnique({
    where: { userId: user.id },
    select: { id: true, verified: true },
  });
  if (!profile)
    return tutorErr("আগে টিউটর প্রোফাইল তৈরি করুন / Create your tutor profile first", 400);
  const p = profile as { id: string; verified: boolean };
  if (p.verified)
    return tutorErr("আপনি ইতিমধ্যে যাচাইকৃত / You are already verified", 400);
  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return tutorErr("Invalid upload", 400);
  }
  const slot1 = await processSlot(form, "file", "driveUrl");
  if (slot1 && "error" in slot1) return tutorErr(slot1.error, slot1.status);
  const slot2 = await processSlot(form, "file2", "driveUrl2");
  if (slot2 && "error" in slot2) return tutorErr(slot2.error, slot2.status);
  const docs = [slot1, slot2].filter((d): d is DocSlot => d !== null);
  if (docs.length === 0)
    return tutorErr(
      "কমপক্ষে একটি কাগজ দিন: ছবি আপলোড করুন অথবা public Google Drive লিংক দিন / Give at least one document: upload a photo or give a public Google Drive link",
      400,
    );
  await db.tutorProfile.update({
    where: { id: p.id },
    data: {
      verificationDocCipher: docs[0].cipher,
      verificationDocType: docs[0].type,
      verificationDocDriveCipher: docs[0].driveCipher,
      verificationDoc2Cipher: docs[1]?.cipher ?? null,
      verificationDoc2Type: docs[1]?.type ?? null,
      verificationDoc2DriveCipher: docs[1]?.driveCipher ?? null,
      verificationSubmittedAt: new Date(),
      verificationRejectReason: null,
      status: "PENDING",
      rejectReason: null,
    },
  });
  await auditTutor(user.id, "tutor.verification_submit", "TutorProfile", p.id, {
    documents: docs.length,
  });
  after(async () => {
    await notifyTutorPendingTelegram(p.id);
  });
  return Response.json({ ok: true, documents: docs.length }, { status: 201 });
}
