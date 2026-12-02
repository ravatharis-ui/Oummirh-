-- =============================================================================
-- 20261202120000_employees_chosen_pins — laisser la direction choisir les codes
--
-- Demande de la cliente : des codes PIN fixes, qu'elle attribue elle-même, y
-- compris des codes que `is_acceptable_pin` refuse — « 2222 », « 5555 » et les
-- autres suites à chiffres identiques.
--
-- Ce que cette migration fait, et ne fait pas :
--
--   • Elle ne **retire** pas le garde-fou. `is_acceptable_pin` reste ce qu'elle
--     est, strictement : la liste des suites triviales et les tests qui la
--     figent ne bougent pas. Retirer la règle du produit pour un client
--     l'aurait retirée pour tous, et pour toujours.
--
--   • Elle ajoute un **réglage**, `allow_simple_pins`, par défaut `false`. Tant
--     qu'il n'est pas activé depuis l'espace direction, rien ne change. L'activer
--     est une décision tracée : elle passe par `admin_set_setting`, qui écrit
--     l'avant et l'après dans `audit_log`. Dans six mois, on saura qui l'a
--     décidé et quand.
--
--   • `is_allowed_pin` est le prédicat que les fonctions appellent désormais :
--     quatre chiffres **toujours**, plus la liste des suites triviales quand le
--     réglage est à `false`. Deux fonctions plutôt qu'une pour que l'exception
--     porte un nom et se lise dans l'appel.
--
-- Ce qui ne change pas, et qu'il faut avoir en tête avant d'activer le réglage :
-- le code reste haché en bcrypt, jamais stocké en clair ; le verrouillage après
-- cinq échecs en quinze minutes tient ; la limitation de débit sur la route de
-- connexion tient. Un code trivial affaiblit une barrière, pas toutes — mais
-- « 2222 » est le premier code que quelqu'un essaie, et sur un téléphone posé
-- sur un comptoir il se lit par-dessus l'épaule.
-- =============================================================================

insert into public.settings (key, value) values
  ('allow_simple_pins', 'false'::jsonb)
on conflict (key) do nothing;

-- -----------------------------------------------------------------------------
-- Le prédicat appliqué, réglage compris.
--
-- `stable` et non `immutable` : il lit un réglage. C'est pour cela qu'il est
-- séparé — `is_acceptable_pin` reste pure, et reste citable dans un contexte qui
-- exige l'immuabilité.
--
-- `security definer` parce qu'il lit `public.settings`, que la fonction soit
-- appelée depuis une session de direction ou depuis le serveur.
-- -----------------------------------------------------------------------------
create or replace function public.is_allowed_pin(p_pin text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select p_pin ~ '^[0-9]{4}$'
     and (
       public.is_acceptable_pin(p_pin)
       or coalesce((select s.value from public.settings s where s.key = 'allow_simple_pins'), 'false'::jsonb) = 'true'::jsonb
     );
$$;

comment on function public.is_allowed_pin(text) is
  'Quatre chiffres toujours ; les suites triviales seulement si le réglage allow_simple_pins est activé.';

revoke all on function public.is_allowed_pin(text) from public, anon, authenticated;
grant execute on function public.is_allowed_pin(text) to service_role;

-- -----------------------------------------------------------------------------
-- Les deux portes d'entrée consultent désormais le prédicat réglable.
-- Le corps est repris à l'identique ; seule la ligne de vérification change.
-- -----------------------------------------------------------------------------
create or replace function public.reset_employee_pin(p_employee_id uuid, p_new_pin text)
returns void
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_display text;
begin
  if not public.is_admin() then
    raise exception 'Seule la direction peut réinitialiser un code PIN.'
      using errcode = '42501';
  end if;

  if not public.is_allowed_pin(p_new_pin) then
    raise exception 'Code PIN refusé : il doit comporter 4 chiffres et ne pas être une suite évidente. Les suites évidentes s''autorisent dans Paramètres.'
      using errcode = '22023';
  end if;

  update public.employees
     set pin_hash = extensions.crypt(p_new_pin, extensions.gen_salt('bf'))
   where id = p_employee_id and is_active
  returning display_name into v_display;

  if v_display is null then
    raise exception 'Collaboratrice introuvable ou archivée.' using errcode = 'P0002';
  end if;

  -- The PIN itself is never written to the audit trail.
  insert into public.audit_log (actor_id, action, entity, entity_id, after)
  values ((select auth.uid()), 'pin.reset', 'employees', p_employee_id,
          jsonb_build_object('display_name', v_display));

  -- A reset clears the lockout so the collaboratrice can use her new code at once.
  delete from public.login_attempts where employee_id = p_employee_id and not success;
end;
$$;

revoke all on function public.reset_employee_pin(uuid, text) from public, anon;
grant execute on function public.reset_employee_pin(uuid, text) to authenticated, service_role;
