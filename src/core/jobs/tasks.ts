import "server-only";

import { createAdminSupabaseClient } from "@/core/db/admin";
import { addDays, todayInReunion } from "@/core/time";

import type { ScheduledResult } from "./route";

/**
 * Le travail de chaque tâche planifiée, séparé de la route qui la déclenche.
 *
 * Jusqu'ici ce travail vivait dans le corps des routes cron. Il en sort pour une
 * raison précise : la direction doit pouvoir relancer une tâche à la main depuis
 * son écran, et une route protégée par un secret n'est pas appelable depuis une
 * session. Le même code sert donc les deux chemins — sinon le bouton de secours
 * éprouverait autre chose que ce qui tourne la nuit, et ne prouverait rien.
 *
 * Le distributeur d'événements n'est pas ici : il a besoin du registre des
 * modules, que seule la couche application sait construire. Il reste dans
 * `app/`, comme le veut la règle d'architecture.
 */

/** Retards et départs oubliés. La fonction SQL décide seule de la fenêtre horaire. */
export async function runPointageChecks(): Promise<ScheduledResult> {
  const admin = createAdminSupabaseClient();
  const { data, error } = await admin.rpc("pointage_run_checks");
  if (error) throw new Error(error.message);

  return { result: data };
}

/** Hier autant qu'aujourd'hui : une journée close après minuit doit finir comptée. */
export async function runDailyHours(): Promise<ScheduledResult> {
  const admin = createAdminSupabaseClient();
  const today = todayInReunion();
  const days = [today, addDays(today, -1)];

  let computed = 0;

  for (const day of days) {
    const { data, error } = await admin.rpc("compute_daily_hours", { p_date: day });
    if (error) throw new Error(error.message);
    computed += data ?? 0;
  }

  return { days, computed };
}

/** Acquisition mensuelle et clôture de période. Idempotentes, donc rejouables. */
export async function runLeaveAccrual(): Promise<ScheduledResult> {
  const admin = createAdminSupabaseClient();

  const { data: accrued, error: accrualError } = await admin.rpc("accrue_monthly_leave", {});
  if (accrualError) throw new Error(accrualError.message);

  const { data: closed, error: closeError } = await admin.rpc("close_leave_period", {});
  if (closeError) throw new Error(closeError.message);

  return { accrued: accrued ?? 0, closed: closed ?? 0 };
}

const PURGE_BATCH = 200;

/**
 * La purge des selfies, en deux temps : Postgres ne sait pas supprimer un
 * fichier du stockage.
 */
export async function runSelfiePurge(): Promise<ScheduledResult> {
  const admin = createAdminSupabaseClient();

  const { data: rows, error } = await admin.rpc("selfies_to_purge", { p_limit: PURGE_BATCH });
  if (error) throw new Error(error.message);

  const paths = (rows ?? []).map((row) => row.photo_path).filter(Boolean);
  if (paths.length === 0) return { purged: 0 };

  const { error: storageError } = await admin.storage.from("selfies").remove(paths);
  if (storageError) throw new Error(storageError.message);

  const { data: purged, error: markError } = await admin.rpc("mark_selfies_purged", {
    p_paths: paths,
  });
  if (markError) throw new Error(markError.message);

  return { purged: purged ?? 0 };
}

/** Les tâches qu'un écran peut relancer sans le registre des modules. */
export const STANDALONE_TASKS: Record<string, () => Promise<ScheduledResult>> = {
  "pointage.checks": runPointageChecks,
  "heures.daily": runDailyHours,
  "conges.accrual": runLeaveAccrual,
  "selfies.purge": runSelfiePurge,
};
