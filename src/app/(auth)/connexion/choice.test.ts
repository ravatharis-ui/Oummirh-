import { describe, expect, it } from "vitest";

import { loginChoice } from "./choice";

describe("loginChoice", () => {
  it("part du choix du point de vente quand rien n'est demandé", () => {
    expect(loginChoice({})).toEqual({ step: "boutiques" });
  });

  it("affiche les prénoms du point de vente cliqué", () => {
    expect(loginChoice({ boutiqueId: "saint-denis" })).toEqual({
      step: "employees",
      boutiqueId: "saint-denis",
    });
  });

  it("ouvre le clavier du prénom cliqué", () => {
    expect(loginChoice({ boutiqueId: "saint-denis", employeeParam: "loubna" })).toEqual({
      step: "keypad",
      employeeId: "loubna",
    });
  });

  // Les tablettes sont partagées : l'écran ne doit se souvenir de personne.
  // Sans cette garantie, la suivante tombe sur le prénom de la précédente.
  it("ne propose jamais quelqu'un qu'on ne lui a pas demandé", () => {
    expect(loginChoice({})).toEqual({ step: "boutiques" });
    expect(loginChoice({ boutiqueId: "saint-denis" }).step).not.toBe("keypad");
  });
});
