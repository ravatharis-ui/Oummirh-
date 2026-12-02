"use client";

import { LoaderCircle, Play } from "lucide-react";
import { useState, useTransition } from "react";

import { Button } from "@/core/ui/button";

export interface JobRunOutcome {
  ok: boolean;
  message: string;
}

/**
 * « Lancer maintenant », sur une ligne de la carte.
 *
 * Le résultat s'affiche **en entier**, succès comme échec : c'est souvent la
 * seule façon pour la direction de savoir ce qui cloche sans ouvrir le tableau
 * de bord de l'hébergeur. Un message d'erreur technique vaut mieux qu'un
 * « échec » muet — il se recopie dans un message et il se cherche.
 *
 * Volontairement discret : ce bouton est un filet, pas le mécanisme. Ce qui doit
 * tourner tout seul doit tourner tout seul.
 */
export function JobRunButton({
  jobKey,
  onRun,
}: {
  jobKey: string;
  onRun: (key: string) => Promise<JobRunOutcome>;
}) {
  const [outcome, setOutcome] = useState<JobRunOutcome | null>(null);
  const [pending, startTransition] = useTransition();

  function run(): void {
    setOutcome(null);
    startTransition(async () => {
      setOutcome(await onRun(jobKey));
    });
  }

  return (
    <div className="flex flex-col gap-1 pl-7">
      <Button
        variant="ghost"
        size="sm"
        className="h-auto w-fit px-2 py-1"
        disabled={pending}
        onClick={run}
      >
        {pending ? (
          <LoaderCircle className="size-4 animate-spin" aria-hidden />
        ) : (
          <Play className="size-4" aria-hidden />
        )}
        Lancer maintenant
      </Button>

      {outcome ? (
        <p
          role="status"
          className={outcome.ok ? "text-sm text-emerald-700" : "text-destructive text-sm"}
        >
          {outcome.message}
        </p>
      ) : null}
    </div>
  );
}
