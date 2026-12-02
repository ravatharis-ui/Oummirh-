import { scheduledRoute, runDailyHours } from "@/core/jobs";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

/**
 * Le calcul quotidien des heures.
 *
 * Hier autant qu'aujourd'hui : une journée close après le passage de la veille —
 * un départ pointé à minuit vingt — doit finir par être comptée. La fonction est
 * idempotente, donc repasser sur une journée déjà calculée la met simplement à
 * jour.
 *
 * Le calcul se fait aussi à chaud, quand un départ est pointé ou qu'une
 * correction est saisie. Cette tâche est le filet, pas le mécanisme.
 */
const handle = scheduledRoute({
  job: "heures.daily",
  run: runDailyHours,
});

export const GET = handle;
export const POST = handle;
