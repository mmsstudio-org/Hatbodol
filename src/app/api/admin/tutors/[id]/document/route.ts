// Admin-only verification document view. ?slot=1 (default) or
// ?slot=2 picks the document. Uploaded images are decrypted in
// memory and served no-store. A Drive document returns JSON
// { kind: "drive", url } for the admin UI to render; the link
// is never in a public payload. Deleted on decision.
import { adminSession } from "@/lib/admin-guard";
import db from "@/lib/db";
import { decryptSecret } from "@/lib/encryption";
import { auditTutor } from "@/lib/tutors";

export async function GET(
  request: Request,
  props: { params: Promise<{ id: string }> },
) {
  const gate = await adminSession({ permission: "admin.tutors" });
  if (!gate.ok) return gate.response;
  const { id } = await props.params;
  const slot = new URL(request.url).searchParams.get("slot") === "2" ? 2 : 1;
  const row = await db.tutorProfile.findUnique({
    where: { id },
    select: {
      verificationDocCipher: true,
      verificationDocType: true,
      verificationDocDriveCipher: true,
      verificationDoc2Cipher: true,
      verificationDoc2Type: true,
      verificationDoc2DriveCipher: true,
    },
  });
  const t = row as {
    verificationDocCipher: string | null;
    verificationDocType: string | null;
    verificationDocDriveCipher: string | null;
    verificationDoc2Cipher: string | null;
    verificationDoc2Type: string | null;
    verificationDoc2DriveCipher: string | null;
  } | null;
  const cipher = slot === 2 ? t?.verificationDoc2Cipher : t?.verificationDocCipher;
  const type = slot === 2 ? t?.verificationDoc2Type : t?.verificationDocType;
  const driveCipher =
    slot === 2 ? t?.verificationDoc2DriveCipher : t?.verificationDocDriveCipher;
  if (!cipher && !driveCipher)
    return Response.json({ error: "No document" }, { status: 404 });
  await auditTutor(gate.session.user.id, "tutor.document_view", "TutorProfile", id, {
    slot,
  });
  if (!cipher && driveCipher) {
    let url: string;
    try {
      url = decryptSecret(driveCipher);
    } catch {
      return Response.json({ error: "Document could not be read" }, { status: 500 });
    }
    return Response.json(
      { kind: "drive", url },
      { headers: { "Cache-Control": "no-store, private" } },
    );
  }
  let bytes: Buffer;
  try {
    bytes = Buffer.from(decryptSecret(cipher as string), "base64");
  } catch {
    return Response.json({ error: "Document could not be read" }, { status: 500 });
  }
  return new Response(new Uint8Array(bytes), {
    headers: {
      "Content-Type": type || "image/jpeg",
      "Cache-Control": "no-store, private",
      "Content-Disposition": "inline",
    },
  });
}
