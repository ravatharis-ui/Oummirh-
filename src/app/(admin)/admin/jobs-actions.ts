"use server";

import { revalidatePath } from "next/cache";

import { requireAdmin } from "@/core/auth";
import { dispatchPendingEvents } from "@/core/events";
import {
  checkJobsAndAlert,
  jobDefinition,
  recordJobRun,
  STANDALONE_TASKS,
  type ScheduledResult,
} from "@/core/jobs";
import { createNotifier } from "@/core/notifications";

import { getRegistry } from "../../registry";

interface RunResult {
  ok: boolean;
  /** Une phrase en français : ce qui s'est passé, ou pourquoi ça a échoué. */
  message: string;
}

/**
 * Lance une tâche planifiée depuis l'écran de la direction.
 *
 * Elle existe pour deux raisons, et la seconde n'est pas la moindre :
 *
 *   1. **Rattraper.** Une nuit où la plateforme a hoqueté ne doit pas obliger à
 *      attendre la suivante, ni à appeler quelqu'un.
 *   2. **Savoir.** Les tâches planifiées passent par un secret partagé avec
 *      l'hébergeur ; ce chemin-ci n'en a pas besoin. Si la tâche réussit ici et
 *      échoue en automatique, le problème est l'autorisation ; si elle échoue
 *      des deux côtés, le problème est ailleurs — et le message le dit.
 *
 * Elle exécute **exactement** le même code que la tâche de nuit : un bouton qui
 * éprouverait autre chose ne prouverait rien.
 *
 * Elle est définie ici, dans la couche application, parce que le distributeur
 * d'événements a besoin du registre des modules — que `core/` ne sait pas
 * construire, et n'a pas à connaître.
 */
export async function runJobNow(key: string): Promise<RunResult> {
  await requireAdmin();

  const definition = jobDefinition(key);
  if (!definition) return { ok: false, message: "Tâche inconnue." };

  try {
    const summary = await execute(key);
    await recordJobRun(key, true, summary);
    await checkJobsAndAlert();
    revalidatePath("/admin");

    return { ok: true, message: `${definition.label} : ${describe(summary)}` };
  } catch (cause) {
    const message = cause instanceof Error ? cause.message : String(cause);
    await recordJobRun(key, false, {}, message);
    revalidatePath("/admin");

    return { ok: false, message };
  }
}

async function execute(key: string): Promise<ScheduledResult> {
  const standalone = STANDALONE_TASKS[key];
  if (standalone) return standalone();

  if (key === "events.dispatch") {
    const registry = await getRegistry();
    return dispatchPendingEvents({
      registry,
      context: { notify: createNotifier(registry) },
    });
  }

  throw new Error("Cette tâche ne peut pas être lancée à la main.");
}

/**
 * Ce que la tâche a fait, en français.
 *
 * « 0 traité » est une réponse, pas un échec : une tâche qui n'avait rien à
 * faire a quand même tourné, et c'est précisément ce qu'on cherche à savoir.
 */
function describe(summary: ScheduledResult): string {
  const entries = Object.entries(summary).filter(
    ([, value]) => typeof value === "number" || typeof value === "string",
  );

  if (entries.length === 0) return "terminée.";

  return entries.map(([name, value]) => `${name} ${String(value)}`).join(", ") + ".";
}
