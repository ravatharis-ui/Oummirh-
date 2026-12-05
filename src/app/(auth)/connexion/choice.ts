/**
 * Qui l'écran de connexion doit afficher, à partir de ce que la requête porte.
 *
 * Toujours trois étapes, dans cet ordre : point de vente, prénom, clavier.
 *
 * Il a existé un raccourci « profil mémorisé », qui ramenait directement au
 * clavier de la dernière personne connectée sur l'appareil. Il est retiré :
 * **les tablettes sont partagées entre collaboratrices.** Sur un appareil
 * partagé, ce raccourci fait tomber la suivante sur le prénom de la
 * précédente, et il laisse sur la tablette un cookie qui nomme la dernière
 * connectée — deux défauts pour un confort qui ne sert que sur un téléphone
 * personnel.
 *
 * Le jour où des téléphones personnels s'ajoutent, le raccourci ne revient pas
 * comme un réglage de l'entreprise : le partage est une propriété de
 * l'appareil, pas de la société, et un réglage global serait faux pour un parc
 * mixte.
 */
export interface LoginChoiceInput {
  /** `?employee=` — un prénom explicitement cliqué dans la liste. */
  employeeParam?: string;
  /** `?boutique=` — un point de vente explicitement cliqué. */
  boutiqueId?: string;
}

export type LoginChoice =
  | { step: "keypad"; employeeId: string }
  | { step: "employees"; boutiqueId: string }
  | { step: "boutiques" };

export function loginChoice({ employeeParam, boutiqueId }: LoginChoiceInput): LoginChoice {
  if (employeeParam) return { step: "keypad", employeeId: employeeParam };
  if (boutiqueId) return { step: "employees", boutiqueId };
  return { step: "boutiques" };
}
