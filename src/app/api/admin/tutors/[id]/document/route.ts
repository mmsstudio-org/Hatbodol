// Admin-only verification document view. Decrypted in memory,
// served no-store, never a public URL. Deleted on decision.
import { adminSession } from "@/lib/admin-guard";
import db from "@/lib/db";
import { decryptSecret } from "@/lib/encryption";
import { auditTutor } from "@/lib/tutors";

export async function GET(
  _request: Request,
  props: { params: Promise<{ id: string }> },
) {
  const gate = await adminSession({ permission: "admin.tutors" });
  if (!gate.ok) return gate.response;
  const { id } = await props.params;
  const row = await db.tutorProfile.findUnique({
    where: { id },
    select: { verificationDocCipher: true, verificationDocType: true },
  });
  const t = row as {
    verificationDocCipher: string | null;
    verificationDocType: string | null;
  } | null;
  if (!t?.verificationDocCipher)
    return Response.json({ error: "No document" }, { status: 404 });
  let bytes: Buffer;
  try {
    bytes = Buffer.from(decryptSecret(t.verificationDocCipher), "base64");
  } catch {
    return Response.json({ error: "Document could not be read" }, { status: 500 });
  }
  await auditTutor(gate.session.user.id, "tutor.document_view", "TutorProfile", id);
  return new Response(new Uint8Array(bytes), {
    headers: {
      "Content-Type": t.verificationDocType || "image/jpeg",
      "Cache-Control": "no-store, private",
      "Content-Disposition": "inline",
    },
  });
}
