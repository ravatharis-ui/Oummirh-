import { describe, expect, it } from "vitest";

import { loginChoice } from "./choice";

describe("loginChoice", () => {
  it("part du choix du point de vente quand rien n'est connu", () => {
    expect(loginChoice({ forcePicker: false })).toEqual({ step: "boutiques" });
  });

  it("propose le profil mémorisé à l'arrivée sur l'écran nu", () => {
    expect(loginChoice({ forcePicker: false, rememberedId: "chamyma" })).toEqual({
      step: "keypad",
      employeeId: "chamyma",
    });
  });

  it("« ce n'est pas moi » rend la main au choix du point de vente", () => {
    expect(loginChoice({ forcePicker: true, rememberedId: "chamyma" })).toEqual({
      step: "boutiques",
    });
  });

  // Le défaut signalé en boutique : quel que soit le point de vente cliqué,
  // c'est toujours le clavier de la dernière connectée qui s'ouvrait.
  it("un point de vente cliqué l'emporte sur le profil mémorisé", () => {
    expect(
      loginChoice({ forcePicker: false, boutiqueId: "saint-denis", rememberedId: "chamyma" }),
    ).toEqual({ step: "employees", boutiqueId: "saint-denis" });
  });

  it("un prénom cliqué l'emporte sur tout le reste", () => {
    expect(
      loginChoice({
        forcePicker: false,
        boutiqueId: "saint-denis",
        employeeParam: "loubna",
        rememberedId: "chamyma",
      }),
    ).toEqual({ step: "keypad", employeeId: "loubna" });
  });
});
