// POST /api/tutors/me/verification (multipart file) — student ID
// or academic certificate. The image is optimised, then stored
// ENCRYPTED in the database (never in public storage, never a
// public URL). Only admin.tutors holders can view it, and the
// cipher is deleted when the verify decision is made.
import { after } from "next/server";
import db from "@/lib/db";
import { assertSameOrigin } from "@/lib/request-guard";
import { encryptSecret } from "@/lib/encryption";
import {
  optimiseImageBuffer,
  sniffImageFormat,
} from "@/lib/image-optimise";
import { getUploadLimits } from "@/lib/storage-providers";
import {
  tutorErr,
  tutorModuleGate,
  tutorRateLimit,
  tutorSessionUser,
} from "@/lib/tutor-api";
import { auditTutor } from "@/lib/tutors";
import { notifyTutorPendingTelegram } from "@/lib/tutor-telegram";

const MAX_RAW_BYTES = 10 * 1024 * 1024;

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
  const file = form.get("file");
  if (!(file instanceof File)) return tutorErr("কাগজের ছবি দিন / Choose the document photo", 400);
  if (!file.type.startsWith("image/") || file.type.includes("svg"))
    return tutorErr("শুধু ছবি দেওয়া যাবে / Only an image is allowed", 400);
  if (file.size > MAX_RAW_BYTES) return tutorErr("ছবি অনেক বড় / Image is too large", 400);
  const raw = Buffer.from(await file.arrayBuffer());
  if (!sniffImageFormat(raw))
    return tutorErr("আসল ছবির ফাইল দিন / Give a real image file", 400);
  let optimised;
  try {
    const limits = await getUploadLimits();
    optimised = await optimiseImageBuffer(raw, {
      ...limits,
      maxDimension: Math.max(limits.maxDimension, 1600),
      maxSizeKb: Math.max(limits.maxSizeKb, 600),
    });
  } catch {
    return tutorErr("ছবিটি প্রসেস করা যায়নি / This image could not be processed", 400);
  }
  let cipher: string;
  try {
    cipher = encryptSecret(optimised.buffer.toString("base64"));
  } catch {
    return tutorErr(
      "এই মুহূর্তে জমা নেওয়া যাচ্ছে না। কিছুক্ষণ পরে আবার চেষ্টা করুন। / Submission is unavailable right now. Please try again later.",
      503,
    );
  }
  await db.tutorProfile.update({
    where: { id: p.id },
    data: {
      verificationDocCipher: cipher,
      verificationDocType: optimised.contentType,
      verificationSubmittedAt: new Date(),
      verificationRejectReason: null,
      status: "PENDING",
      rejectReason: null,
    },
  });
  await auditTutor(user.id, "tutor.verification_submit", "TutorProfile", p.id);
  after(async () => {
    await notifyTutorPendingTelegram(p.id);
  });
  return Response.json({ ok: true }, { status: 201 });
}
