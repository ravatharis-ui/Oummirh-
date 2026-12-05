/**
 * Qui l'écran de connexion doit afficher, à partir de ce que la requête porte.
 *
 * Le raccourci « profil mémorisé » existe pour qu'une collaboratrice qui ouvre
 * l'application sur son propre téléphone tombe directement sur son clavier.
 * Mais il ne doit **jamais** l'emporter sur un choix explicite : cliquer un
 * point de vente est une décision plus récente que le souvenir d'une connexion
 * passée.
 *
 * C'est le défaut que cette fonction existe pour empêcher : sur un téléphone
 * où quelqu'un s'était déjà connecté, tous les points de vente menaient au
 * clavier de cette même personne, et les autres collaboratrices n'avaient
 * aucun moyen d'arriver à leur prénom.
 */
export interface LoginChoiceInput {
  /** `?employee=` — un prénom explicitement cliqué dans la liste. */
  employeeParam?: string;
  /** `?boutique=` — un point de vente explicitement cliqué. */
  boutiqueId?: string;
  /** `?choisir=1` — « ce n'est pas moi ». */
  forcePicker: boolean;
  /** Le cookie posé par la dernière connexion réussie sur cet appareil. */
  rememberedId?: string;
}

export type LoginChoice =
  | { step: "keypad"; employeeId: string }
  | { step: "employees"; boutiqueId: string }
  | { step: "boutiques" };

export function loginChoice({
  employeeParam,
  boutiqueId,
  forcePicker,
  rememberedId,
}: LoginChoiceInput): LoginChoice {
  // Un prénom cliqué fait toujours foi, y compris après « ce n'est pas moi ».
  if (employeeParam) return { step: "keypad", employeeId: employeeParam };

  // Un point de vente cliqué veut dire « je choisis » : le souvenir s'efface.
  if (boutiqueId) return { step: "employees", boutiqueId };

  if (!forcePicker && rememberedId) return { step: "keypad", employeeId: rememberedId };

  return { step: "boutiques" };
}
