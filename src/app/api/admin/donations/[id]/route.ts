// HatBodol — donation verify / reject endpoint, REMOVED
// (Batch 2 Step 8). Donations are no longer verified: the donor
// record goes straight onto the public list, and the admin panel
// has no verify / reject buttons. This stub answers 410 Gone so
// any old client gets a clear failure instead of silently doing
// nothing. Delete this file once the deletion has propagated
// (snapshot pushes cannot delete files from GitHub).

export async function PATCH() {
  return Response.json(
    { error: "Donation verification was removed; donations are recorded directly" },
    { status: 410 },
  );
}
