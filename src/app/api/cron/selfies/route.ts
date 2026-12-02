import { scheduledRoute, runSelfiePurge } from "@/core/jobs";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

/**
 * Selfie retention.
 *
 * Postgres cannot delete a file from Storage, so the purge is in two steps: the
 * database says what is past its retention, this route deletes the objects
 * through the Storage API, and the database then forgets the paths. If the route
 * dies in between, the next run picks the same paths up again — nothing is lost
 * and nothing is done twice.
 *
 * The pointings themselves are never deleted. Only the photograph is.
 */
const handle = scheduledRoute({
  job: "selfies.purge",
  run: runSelfiePurge,
});

export const GET = handle;
export const POST = handle;
