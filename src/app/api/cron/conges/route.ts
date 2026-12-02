import { scheduledRoute, runLeaveAccrual } from "@/core/jobs";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

/**
 * Acquisition mensuelle et clôture de période.
 *
 * Appelée tous les jours, et non le 1er du mois : les deux fonctions sont
 * idempotentes — index uniques à l'appui —, donc un passage quotidien ne
 * crédite jamais deux fois. En échange, une journée où la plateforme aurait
 * hoqueté ne fait perdre les congés de personne : le lendemain rattrape.
 */
const handle = scheduledRoute({
  job: "conges.accrual",
  run: runLeaveAccrual,
});

export const GET = handle;
export const POST = handle;
