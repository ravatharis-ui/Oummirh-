"use client";

import { Check, LoaderCircle, PencilLine } from "lucide-react";
import { useState, useTransition } from "react";

import { Button } from "@/core/ui/button";
import { Input } from "@/core/ui/input";
import { Label } from "@/core/ui/label";

import { setChosenPin } from "../../server/actions";

/**
 * Attribuer un code choisi plutôt qu'un code tiré au hasard.
 *
 * Volontairement plus discret que « Réinitialiser le code » : un code tiré au
 * hasard reste le meilleur choix, et c'est lui qui garde le bouton principal.
 *
 * Le champ se vide dès que le code est posé, et le code n'est jamais réaffiché :
 * celui qui vient de le taper le connaît, et le laisser à l'écran sur un poste
 * d'arrière-boutique ne protégerait personne.
 */
export function PinChooseForm({
  employeeId,
  employeeName,
}: {
  employeeId: string;
  employeeName: string;
}) {
  const [pin, setPin] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [pending, startTransition] = useTransition();

  function submit(event: React.FormEvent): void {
    event.preventDefault();
    setError(null);
    setDone(false);

    startTransition(async () => {
      const result = await setChosenPin(employeeId, pin);
      if (result.ok) {
        setPin("");
        setDone(true);
      } else {
        setError(result.error);
      }
    });
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-2">
      <Label htmlFor="chosen-pin">Ou attribuer un code précis</Label>

      <div className="flex items-end gap-2">
        <Input
          id="chosen-pin"
          name="chosen-pin"
          inputMode="numeric"
          autoComplete="off"
          maxLength={4}
          placeholder="4 chiffres"
          value={pin}
          onChange={(event) => setPin(event.target.value.replace(/\D/g, ""))}
          className="w-32 tabular-nums"
        />
        <Button type="submit" variant="secondary" disabled={pending || pin.length !== 4}>
          {pending ? (
            <LoaderCircle className="size-5 animate-spin" aria-hidden />
          ) : (
            <PencilLine className="size-5" aria-hidden />
          )}
          Attribuer
        </Button>
      </div>

      {error ? (
        <p role="alert" className="text-destructive text-sm">
          {error}
        </p>
      ) : null}

      {done ? (
        <p role="status" className="flex items-center gap-1 text-sm text-emerald-700">
          <Check className="size-4" aria-hidden />
          Le code de {employeeName} est enregistré. Il n&apos;est plus affiché nulle part.
        </p>
      ) : null}

      <p className="text-muted-foreground text-sm">
        Les codes trop simples — 2222, 1234 — sont refusés, sauf si vous les avez autorisés dans
        Paramètres → Sécurité.
      </p>
    </form>
  );
}
