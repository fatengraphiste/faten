-- =====================================================================
-- Racha رشّة : schéma PostgreSQL (version 1, 04/12/2026)
-- Compatible Supabase (schéma auth.users, fonction auth.uid()).
--
-- Règles du cahier des charges garanties PAR LA BASE (pas par l'écran) :
--   * un colis par boutique (table colis, liée à commande)
--   * frais Racha = 1 750 millimes (1,750 DT) par colis LIVRÉ seulement
--   * argent en millimes (1 DT = 1000 millimes), jamais de décimal
--   * CIN : seulement chiffré + 2 derniers chiffres
--   * mot de passe : géré par auth.users (hash), jamais dans nos tables
--   * quotas des packs appliqués par déclencheurs
--   * journaux comptable et d'audit : ajout seulement
-- =====================================================================


-- ---------- Types ----------
create type role_utilisateur  as enum ('admin','support','vendeur','livreur','client');
create type statut_compte     as enum ('en_attente','valide','refuse','suspendu');
create type duree_abo         as enum ('mensuel','trimestriel');
create type statut_abo        as enum ('en_attente_paiement','actif','expire','annule');
create type mode_paiement_abo as enum ('virement','flouci');
create type statut_paiement   as enum ('en_attente','confirme','rejete','echoue');
create type statut_produit    as enum ('brouillon','publie','masque');
create type canal_code        as enum ('sms','whatsapp');
create type statut_commande   as enum ('en_attente_code','confirmee','annulee');
create type statut_colis      as enum ('a_preparer','pret','recupere','livre','refuse','retourne','annule');
create type statut_partenariat as enum ('demande','accepte','refuse','rompu');
create type initiateur        as enum ('vendeur','livreur');
create type statut_reglement  as enum ('a_regler','regle');

-- ---------- Paramètres de la plateforme ----------
create table parametres (
  cle         text primary key,
  valeur      bigint not null,
  description text
);
insert into parametres(cle, valeur, description) values
  ('frais_par_colis_livre_millimes', 1750, 'Frais Racha par colis livré (1,750 DT)'),
  ('refus_avant_blocage',            2,    'Nombre de refus avant blocage du paiement à la livraison'),
  ('retour_pris_en_charge_millimes', 0,    'Course de retour payée par Racha (à décider)'),
  ('abonnement_obligatoire',         0,    '0 = profil gratuit autorisé (10 produits, 10 livraisons/mois) ; 1 = abonnement obligatoire pour publier'),
  ('essai_gratuit_jours',            60,   'Deux mois offerts à l’inscription');

-- ---------- Comptes ----------
create table profils (
  id         uuid primary key references auth.users(id) on delete cascade,
  role       role_utilisateur not null,
  prenom     text not null,
  nom        text not null,
  telephone  text not null unique,
  langue     text not null default 'fr' check (langue in ('fr','ar')),
  statut     statut_compte not null default 'en_attente',
  cree_le    timestamptz not null default now()
);

create table vendeurs (
  id               uuid primary key references profils(id) on delete cascade,
  nom_boutique     text not null,
  slug             text not null unique check (slug ~ '^[a-z0-9-]+$'),
  adresse_retrait  text not null,
  logo_url         text,
  banniere_url     text,
  statut           statut_compte not null default 'en_attente',
  valide_par       uuid references profils(id),
  valide_le        timestamptz,
  motif_refus      text
);

create table livreurs (
  id                 uuid primary key references profils(id) on delete cascade,
  cin_chiffre        bytea not null,                         -- chiffré côté serveur, jamais lisible par l'équipe
  cin_fin            char(2) not null check (cin_fin ~ '^[0-9]{2}$'),
  regles_acceptees   boolean not null default false check (regles_acceptees),
  delai_heures       int not null default 24,
  statut             statut_compte not null default 'en_attente',
  valide_par         uuid references profils(id),
  valide_le          timestamptz,
  motif_refus        text
);

create table livreur_zones (
  livreur_id      uuid references livreurs(id) on delete cascade,
  zone            text not null,
  tarif_millimes  bigint not null check (tarif_millimes >= 0),
  primary key (livreur_id, zone)
);

-- ---------- Abonnements ----------
create table packs (
  code                    text primary key,                  -- essence (Démarre), sillage (Développe), signature (Domine)
  nom                     text not null,
  prix_mensuel_millimes   bigint not null check (prix_mensuel_millimes >= 0),
  reduction_trimestre_pct int not null default 10 check (reduction_trimestre_pct between 0 and 100),
  quota_produits          int not null,
  quota_colis_mois        int,
  quota_livreurs          int not null,
  quota_provisoire        boolean not null default true      -- affiché « provisoire » tant que non validé
);
insert into packs(code, nom, prix_mensuel_millimes, quota_produits, quota_colis_mois, quota_livreurs) values
  ('gratuit',   'Gratuit',        0,  10,  10, 1),
  ('essence',   'Démarre',    50000,  15,  50, 1),
  ('sillage',   'Développe',    80000,  40, 200, 3),
  ('signature', 'Domine', 120000, 100, 600, 5);

-- Prix trimestriel = 3 mois - réduction (calculé, jamais saisi)
create function prix_pack(p_code text, p_duree duree_abo) returns bigint
language sql stable as $$
  select case p_duree
    when 'mensuel' then prix_mensuel_millimes
    else (prix_mensuel_millimes * 3 * (100 - reduction_trimestre_pct)) / 100
  end from packs where code = p_code
$$;

create table abonnements (
  id          uuid primary key default gen_random_uuid(),
  vendeur_id  uuid not null references vendeurs(id) on delete cascade,
  pack_code   text not null references packs(code),
  duree       duree_abo not null,
  montant_millimes bigint not null,
  debut       date,
  fin         date,
  statut      statut_abo not null default 'en_attente_paiement',
  cree_le     timestamptz not null default now()
);
create unique index un_abo_actif on abonnements(vendeur_id) where statut = 'actif';

create table paiements_abonnement (
  id               uuid primary key default gen_random_uuid(),
  abonnement_id    uuid not null references abonnements(id) on delete cascade,
  mode             mode_paiement_abo not null,
  montant_millimes bigint not null check (montant_millimes > 0),
  reference        text,                       -- référence virement
  flouci_payment_id text unique,               -- identifiant renvoyé par le prestataire
  justificatif_url text,
  statut           statut_paiement not null default 'en_attente',
  confirme_par     uuid references profils(id),
  confirme_le      timestamptz,
  cree_le          timestamptz not null default now()
);

-- ---------- Catalogue ----------
create table produits (
  id           uuid primary key default gen_random_uuid(),
  vendeur_id   uuid not null references vendeurs(id) on delete cascade,
  nom          text not null,
  description  text not null check (char_length(description) >= 20),
  prix_millimes bigint not null check (prix_millimes > 0),
  stock        int not null default 0 check (stock >= 0),
  engagement   text,
  statut       statut_produit not null default 'brouillon',
  cree_le      timestamptz not null default now()
);
create index on produits(vendeur_id, statut);

create table produit_images (
  produit_id uuid references produits(id) on delete cascade,
  ordre      int check (ordre between 1 and 4),            -- 4 photos maximum
  url        text not null,
  primary key (produit_id, ordre)
);

-- ---------- Clients et commandes ----------
create table clients (                                      -- facultatif : compte client
  id        uuid primary key references profils(id) on delete cascade,
  adresse   text,
  zone      text
);

create table commandes (
  id            uuid primary key default gen_random_uuid(),
  client_id     uuid references clients(id),               -- null = commande invité
  prenom        text not null,
  nom           text not null,
  telephone     text not null,
  adresse       text not null,
  zone          text not null,
  canal_code    canal_code not null,
  code_hash     text,                                      -- hash du code SMS/WhatsApp, jamais le code
  statut        statut_commande not null default 'en_attente_code',
  cree_le       timestamptz not null default now(),
  confirmee_le  timestamptz
);
create index on commandes(telephone);

create table colis (                                         -- UN COLIS PAR BOUTIQUE
  id                   uuid primary key default gen_random_uuid(),
  commande_id          uuid not null references commandes(id) on delete cascade,
  vendeur_id           uuid not null references vendeurs(id),
  livreur_id           uuid references livreurs(id),
  statut               statut_colis not null default 'a_preparer',
  sous_total_millimes  bigint not null check (sous_total_millimes >= 0),
  livraison_millimes   bigint not null default 0 check (livraison_millimes >= 0),
  frais_racha_millimes bigint not null default 0,          -- rempli SEULEMENT quand le colis est livré
  code_remise          text not null default lpad((floor(random()*10000))::int::text, 4, '0'),
  refus_motif          text,
  prepare_le           timestamptz,
  recupere_le          timestamptz,
  livre_le             timestamptz,
  unique (commande_id, vendeur_id)
);
create index on colis(vendeur_id, statut);
create index on colis(livreur_id, statut);

create table colis_lignes (
  colis_id       uuid references colis(id) on delete cascade,
  produit_id     uuid references produits(id),
  quantite       int not null check (quantite > 0),
  prix_millimes  bigint not null check (prix_millimes > 0), -- prix au moment de la commande
  primary key (colis_id, produit_id)
);

create table colis_evenements (
  id        bigserial primary key,
  colis_id  uuid not null references colis(id) on delete cascade,
  statut    statut_colis not null,
  par       uuid references profils(id),
  note      text,
  cree_le   timestamptz not null default now()
);

-- Refus par numéro : au-delà du seuil, plus de paiement à la livraison
create table refus_numeros (
  telephone text primary key,
  nb_refus  int not null default 0
);

-- ---------- Partenariats vendeur <-> livreur (dans les deux sens) ----------
create table partenariats (
  vendeur_id  uuid references vendeurs(id) on delete cascade,
  livreur_id  uuid references livreurs(id) on delete cascade,
  statut      statut_partenariat not null default 'demande',
  initie_par  initiateur not null,
  cree_le     timestamptz not null default now(),
  primary key (vendeur_id, livreur_id)
);

-- ---------- Caisse (argent) ----------
create table encaissements (                                -- le livreur encaisse chez le client
  colis_id    uuid primary key references colis(id),
  livreur_id  uuid not null references livreurs(id),
  montant_millimes bigint not null check (montant_millimes > 0),
  cree_le     timestamptz not null default now()
);

create table versements_livreur (                           -- le livreur reverse à Racha
  id          uuid primary key default gen_random_uuid(),
  livreur_id  uuid not null references livreurs(id),
  montant_millimes bigint not null check (montant_millimes > 0),
  statut      statut_reglement not null default 'a_regler',  -- 'regle' = reçu et confirmé par l'admin
  confirme_par uuid references profils(id),
  confirme_le timestamptz,
  cree_le     timestamptz not null default now()
);

create table reglements_vendeur (                           -- Racha reverse au vendeur
  id          uuid primary key default gen_random_uuid(),
  vendeur_id  uuid not null references vendeurs(id),
  brut_millimes bigint not null,
  frais_millimes bigint not null,
  net_millimes  bigint not null,
  statut      statut_reglement not null default 'a_regler',
  confirme_par uuid references profils(id),
  confirme_le timestamptz,
  cree_le     timestamptz not null default now(),
  check (net_millimes = brut_millimes - frais_millimes)
);

create table factures (
  id          uuid primary key default gen_random_uuid(),
  vendeur_id  uuid references vendeurs(id),
  livreur_id  uuid references livreurs(id),
  periode     text not null,
  total_millimes bigint not null,
  cree_le     timestamptz not null default now(),
  check ((vendeur_id is null) <> (livreur_id is null))
);

-- Journal comptable : ajout seulement (chaque mouvement d'argent laisse une ligne)
create table journal_comptable (
  id          bigserial primary key,
  type        text not null,                    -- encaissement, frais, versement, reglement, abonnement
  colis_id    uuid,
  vendeur_id  uuid,
  livreur_id  uuid,
  montant_millimes bigint not null,
  cree_le     timestamptz not null default now()
);

-- Journal d'audit : ajout seulement
create table journal_audit (
  id        bigserial primary key,
  par       uuid,
  action    text not null,
  sujet     text,
  detail    jsonb,
  cree_le   timestamptz not null default now()
);

create table notifications (
  id            uuid primary key default gen_random_uuid(),
  destinataire  uuid references profils(id) on delete cascade,
  canal         text not null check (canal in ('push','sms','whatsapp')),
  texte         text not null,
  lu            boolean not null default false,
  cree_le       timestamptz not null default now()
);

-- =====================================================================
-- Fonctions et déclencheurs
-- =====================================================================
create function mon_role() returns role_utilisateur
language sql stable security definer set search_path = public as $$
  select role from profils where id = auth.uid()
$$;
create function est_equipe() returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce(mon_role() in ('admin','support'), false)
$$;
create function est_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce(mon_role() = 'admin', false)
$$;

-- Journaux : on ne modifie ni n'efface jamais
create function interdit_modification() returns trigger language plpgsql as $$
begin raise exception 'Ce journal est en ajout seulement'; end $$;
create trigger t_journal_compta_ro before update or delete on journal_comptable
  for each row execute function interdit_modification();
create trigger t_journal_audit_ro before update or delete on journal_audit
  for each row execute function interdit_modification();

-- Quota de produits publiés selon le pack ACTIF
create function abonnement_obligatoire() returns boolean language sql stable security definer set search_path = public as $$
  select coalesce((select valeur = 1 from parametres where cle = 'abonnement_obligatoire'), false) $$;
create function verifier_quota_produits() returns trigger language plpgsql as $$
declare quota int; n int;
begin
  if new.statut <> 'publie' then return new; end if;
  select p.quota_produits into quota
    from abonnements a join packs p on p.code = a.pack_code
    where a.vendeur_id = new.vendeur_id and a.statut = 'actif' and a.fin >= current_date;
  if quota is null then
    if abonnement_obligatoire() then raise exception 'Abonnement actif requis pour publier'; end if;
    select quota_produits into quota from packs where code = 'gratuit';
  end if;
  select count(*) into n from produits
    where vendeur_id = new.vendeur_id and statut = 'publie' and id <> new.id;
  if n >= quota then raise exception 'Quota de produits atteint (%)', quota; end if;
  return new;
end $$;
create trigger t_quota_produits before insert or update of statut on produits
  for each row execute function verifier_quota_produits();

-- Quota de livreurs partenaires selon le pack ACTIF
create function verifier_quota_partenaires() returns trigger language plpgsql as $$
declare quota int; n int;
begin
  if new.statut <> 'accepte' then return new; end if;
  select p.quota_livreurs into quota
    from abonnements a join packs p on p.code = a.pack_code
    where a.vendeur_id = new.vendeur_id and a.statut = 'actif' and a.fin >= current_date;
  if quota is null then
    if abonnement_obligatoire() then raise exception 'Abonnement actif requis'; end if;
    select quota_livreurs into quota from packs where code = 'gratuit';
  end if;
  select count(*) into n from partenariats
    where vendeur_id = new.vendeur_id and statut = 'accepte' and livreur_id <> new.livreur_id;
  if n >= quota then raise exception 'Limite de livreurs partenaires du pack atteinte (%)', quota; end if;
  return new;
end $$;
create trigger t_quota_partenaires before insert or update of statut on partenariats
  for each row execute function verifier_quota_partenaires();

-- Confirmation d'un paiement d'abonnement (virement par l'admin, ou Flouci par le serveur)
create function confirmer_paiement_abonnement(p_paiement uuid) returns void
language plpgsql security definer set search_path = public as $$
declare pa paiements_abonnement; ab abonnements; mois int;
begin
  if not (est_admin() or current_user = 'service_role') then
    raise exception 'Réservé à l''équipe ou au serveur';
  end if;
  select * into pa from paiements_abonnement where id = p_paiement for update;
  if pa.statut <> 'en_attente' then raise exception 'Paiement déjà traité'; end if;
  select * into ab from abonnements where id = pa.abonnement_id for update;
  mois := case ab.duree when 'mensuel' then 1 else 3 end;
  update paiements_abonnement set statut='confirme', confirme_par=auth.uid(), confirme_le=now() where id = pa.id;
  update abonnements set statut='actif', debut=current_date, fin=(current_date + (mois||' month')::interval)::date
    where id = ab.id;
  insert into journal_comptable(type, vendeur_id, montant_millimes) values ('abonnement', ab.vendeur_id, pa.montant_millimes);
  insert into journal_audit(par, action, sujet, detail)
    values (auth.uid(), 'confirmation_paiement_abonnement', ab.vendeur_id::text, jsonb_build_object('paiement', pa.id, 'mode', pa.mode));
end $$;

-- Un client dont le numéro a trop de refus ne peut plus payer à la livraison
create function paiement_livraison_autorise(p_tel text) returns boolean
language sql stable as $$
  select coalesce((select nb_refus from refus_numeros where telephone = p_tel), 0)
         < (select valeur from parametres where cle = 'refus_avant_blocage')
$$;

-- Le livreur marque « livré et encaissé » : frais de 1,750 DT retenus ICI et seulement ICI
create function marquer_livre(p_colis uuid, p_code text) returns void
language plpgsql security definer set search_path = public as $$
declare c colis; frais bigint; total bigint;
begin
  select * into c from colis where id = p_colis for update;
  if c.livreur_id is distinct from auth.uid() then raise exception 'Ce colis ne vous est pas assigné'; end if;
  if c.statut <> 'recupere' then raise exception 'Le colis doit être récupéré avant d''être livré'; end if;
  if c.code_remise <> p_code then raise exception 'Code de remise incorrect'; end if;
  select valeur into frais from parametres where cle = 'frais_par_colis_livre_millimes';
  total := c.sous_total_millimes + c.livraison_millimes;
  update colis set statut='livre', livre_le=now(), frais_racha_millimes=frais where id = c.id;
  insert into encaissements(colis_id, livreur_id, montant_millimes) values (c.id, c.livreur_id, total);
  insert into journal_comptable(type, colis_id, vendeur_id, livreur_id, montant_millimes) values
    ('encaissement', c.id, c.vendeur_id, c.livreur_id, total),
    ('frais',        c.id, c.vendeur_id, c.livreur_id, frais);
  insert into colis_evenements(colis_id, statut, par) values (c.id, 'livre', auth.uid());
end $$;

-- Refus : aucun frais, on compte le refus pour le numéro
create function marquer_refuse(p_colis uuid, p_motif text) returns void
language plpgsql security definer set search_path = public as $$
declare c colis; tel text;
begin
  if coalesce(trim(p_motif), '') = '' then raise exception 'Motif obligatoire'; end if;
  select * into c from colis where id = p_colis for update;
  if c.livreur_id is distinct from auth.uid() then raise exception 'Ce colis ne vous est pas assigné'; end if;
  if c.statut <> 'recupere' then raise exception 'Le colis doit être récupéré'; end if;
  update colis set statut='refuse', refus_motif=p_motif, frais_racha_millimes=0 where id = c.id;
  select telephone into tel from commandes where id = c.commande_id;
  insert into refus_numeros(telephone, nb_refus) values (tel, 1)
    on conflict (telephone) do update set nb_refus = refus_numeros.nb_refus + 1;
  insert into colis_evenements(colis_id, statut, par, note) values (c.id, 'refuse', auth.uid(), p_motif);
end $$;

-- Cash que doit un livreur à Racha = encaissé - versements confirmés
create view v_cash_livreur as
select l.id as livreur_id,
       coalesce((select sum(montant_millimes) from encaissements e where e.livreur_id = l.id), 0)
     - coalesce((select sum(montant_millimes) from versements_livreur v where v.livreur_id = l.id and v.statut = 'regle'), 0) as du_millimes
from livreurs l;

-- =====================================================================
-- Sécurité par ligne (RLS) : les droits sont appliqués ICI, côté serveur
-- =====================================================================
alter table profils               enable row level security;
alter table vendeurs              enable row level security;
alter table livreurs              enable row level security;
alter table livreur_zones         enable row level security;
alter table packs                 enable row level security;
alter table abonnements           enable row level security;
alter table paiements_abonnement  enable row level security;
alter table produits              enable row level security;
alter table produit_images        enable row level security;
alter table clients               enable row level security;
alter table commandes             enable row level security;
alter table colis                 enable row level security;
alter table colis_lignes          enable row level security;
alter table colis_evenements      enable row level security;
alter table partenariats          enable row level security;
alter table encaissements         enable row level security;
alter table versements_livreur    enable row level security;
alter table reglements_vendeur    enable row level security;
alter table factures              enable row level security;
alter table journal_comptable     enable row level security;
alter table journal_audit         enable row level security;
alter table notifications         enable row level security;
alter table parametres            enable row level security;
alter table refus_numeros         enable row level security;

-- Lecture publique du catalogue (boutique rasha-store.com, sans connexion)
create policy packs_lecture      on packs     for select using (true);
create policy params_lecture     on parametres for select using (est_equipe());
create policy vendeurs_public    on vendeurs  for select using (statut = 'valide');
create policy produits_public    on produits  for select using (statut = 'publie');
create policy images_public      on produit_images for select using (
  exists (select 1 from produits p where p.id = produit_id and p.statut = 'publie'));

-- Équipe Racha : voit tout, change ce qui relève de la validation
create policy equipe_profils     on profils   for select using (est_equipe());
create policy equipe_vendeurs    on vendeurs  for all    using (est_equipe()) with check (est_equipe());
create policy equipe_livreurs    on livreurs  for select using (est_equipe());
create policy equipe_valide_liv  on livreurs  for update using (est_admin()) with check (est_admin());
create policy equipe_abos        on abonnements for select using (est_equipe());
create policy equipe_paiements   on paiements_abonnement for select using (est_equipe());
create policy equipe_commandes   on commandes for select using (est_equipe());
create policy equipe_colis       on colis     for select using (est_equipe());
create policy equipe_caisse_enc  on encaissements for select using (est_equipe());
create policy equipe_versements  on versements_livreur for all using (est_admin()) with check (est_admin());
create policy equipe_reglements  on reglements_vendeur for all using (est_admin()) with check (est_admin());
create policy equipe_compta      on journal_comptable for select using (est_equipe());
create policy equipe_audit       on journal_audit for select using (est_equipe());
create policy equipe_zones       on livreur_zones for select using (est_equipe());
create policy equipe_partenariats on partenariats for select using (est_equipe());

-- Chacun voit et modifie SON profil
create policy moi_profil         on profils   for select using (id = auth.uid());
create policy moi_profil_maj     on profils   for update using (id = auth.uid()) with check (id = auth.uid() and role = mon_role());

-- Vendeur : ses données seulement
create policy v_moi              on vendeurs  for select using (id = auth.uid());
create policy v_moi_maj          on vendeurs  for update using (id = auth.uid()) with check (id = auth.uid() and statut = (select statut from vendeurs where id = auth.uid()));
create policy v_abos             on abonnements for select using (vendeur_id = auth.uid());
create policy v_paiements        on paiements_abonnement for select using (
  exists (select 1 from abonnements a where a.id = abonnement_id and a.vendeur_id = auth.uid()));
create policy v_produits         on produits  for all using (vendeur_id = auth.uid()) with check (vendeur_id = auth.uid());
create policy v_images           on produit_images for all using (
  exists (select 1 from produits p where p.id = produit_id and p.vendeur_id = auth.uid()));
create policy v_colis            on colis     for select using (vendeur_id = auth.uid());
create policy v_colis_maj        on colis     for update using (vendeur_id = auth.uid()) with check (vendeur_id = auth.uid());
create policy v_lignes           on colis_lignes for select using (
  exists (select 1 from colis c where c.id = colis_id and c.vendeur_id = auth.uid()));
create policy v_partenariats     on partenariats for all using (vendeur_id = auth.uid()) with check (vendeur_id = auth.uid());
create policy v_reglements       on reglements_vendeur for select using (vendeur_id = auth.uid());
create policy v_factures         on factures  for select using (vendeur_id = auth.uid());

-- Livreur : ses colis seulement (jamais le téléphone via le vendeur ; le livreur voit la commande de SES colis)
create policy l_moi              on livreurs  for select using (id = auth.uid());
create policy l_zones            on livreur_zones for all using (livreur_id = auth.uid()) with check (livreur_id = auth.uid());
create policy l_colis            on colis     for select using (livreur_id = auth.uid());
create policy l_commandes        on commandes for select using (
  exists (select 1 from colis c where c.commande_id = commandes.id and c.livreur_id = auth.uid()));
create policy l_lignes           on colis_lignes for select using (
  exists (select 1 from colis c where c.id = colis_id and c.livreur_id = auth.uid()));
create policy l_partenariats     on partenariats for all using (livreur_id = auth.uid()) with check (livreur_id = auth.uid());
create policy l_encaissements    on encaissements for select using (livreur_id = auth.uid());
create policy l_versements       on versements_livreur for select using (livreur_id = auth.uid());
create policy l_versements_ins   on versements_livreur for insert with check (livreur_id = auth.uid() and statut = 'a_regler');
create policy l_factures         on factures  for select using (livreur_id = auth.uid());
create policy l_vendeurs_part    on vendeurs  for select using (
  exists (select 1 from partenariats p where p.vendeur_id = vendeurs.id and p.livreur_id = auth.uid()));

-- Événements et notifications
create policy ev_lecture         on colis_evenements for select using (
  est_equipe() or exists (select 1 from colis c where c.id = colis_id and (c.vendeur_id = auth.uid() or c.livreur_id = auth.uid())));
create policy notif_moi          on notifications for select using (destinataire = auth.uid());
create policy notif_maj          on notifications for update using (destinataire = auth.uid()) with check (destinataire = auth.uid());

-- Client avec compte : ses commandes
create policy c_moi              on clients   for select using (id = auth.uid());
create policy c_commandes        on commandes for select using (client_id = auth.uid());

-- Les écritures sensibles (créer une commande invité, confirmer un paiement,
-- encaisser) passent par le SERVEUR (rôle service_role) ou par les fonctions
-- ci-dessus : le navigateur n'a ni clé secrète ni droit d'écriture direct.

-- ---------- Messagerie instantanée : équipe Racha <-> chaque vendeur / livreur ----------
-- Une conversation par profil (vendeur ou livreur). Tout le monde écrit à l'équipe, l'équipe répond à chacun.
create table messages (
  id          uuid primary key default gen_random_uuid(),
  profil_id   uuid not null references profils(id) on delete cascade,   -- propriétaire de la conversation
  auteur      uuid not null references profils(id),
  de_equipe   boolean not null default false,
  texte       text not null check (char_length(texte) between 1 and 500),
  lu          boolean not null default false,
  cree_le     timestamptz not null default now()
);
create index messages_conv on messages(profil_id, cree_le);
alter table messages enable row level security;
create policy msg_lecture_moi    on messages for select using (profil_id = auth.uid());
create policy msg_ecriture_moi   on messages for insert with check (profil_id = auth.uid() and auteur = auth.uid() and de_equipe = false);
create policy msg_equipe_lecture on messages for select using (est_equipe());
create policy msg_equipe_ecrit   on messages for insert with check (est_equipe() and auteur = auth.uid() and de_equipe = true);
create policy msg_equipe_lu      on messages for update using (est_equipe()) with check (est_equipe());
-- Temps réel (Supabase) : les messages arrivent sans recharger la page
do $$ begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    alter publication supabase_realtime add table messages;
  end if;
end $$;

-- ---------- Pièce d'identité du livreur : photo de la carte (stockage PRIVÉ) ----------
-- Le CIN reste chiffré (cin_chiffre) avec seulement 2 chiffres lisibles. La photo est dans un bucket privé :
-- le livreur peut la déposer, seule l'équipe Racha peut la lire (chaque lecture doit être journalisée côté serveur).
alter table livreurs add column cin_photo_chemin   text;
alter table livreurs add column cin_photo_recue_le timestamptz;
create function exiger_photo_cin() returns trigger
language plpgsql as $$
begin
  if new.statut = 'valide' and new.cin_photo_chemin is null then
    raise exception 'La photo de la carte d''identité est obligatoire pour valider un livreur';
  end if;
  return new;
end $$;
create trigger trg_livreur_photo before insert or update of statut, cin_photo_chemin on livreurs
  for each row execute function exiger_photo_cin();
do $$ begin
  if exists (select 1 from information_schema.schemata where schema_name = 'storage') then
    insert into storage.buckets(id, name, public) values ('pieces-identite', 'pieces-identite', false) on conflict (id) do nothing;
    create policy pieces_depot  on storage.objects for insert to authenticated
      with check (bucket_id = 'pieces-identite' and (storage.foldername(name))[1] = auth.uid()::text);
    create policy pieces_equipe on storage.objects for select to authenticated
      using (bucket_id = 'pieces-identite' and est_equipe());
  end if;
end $$;

-- ---------- Livraison par la marque (le vendeur livre lui-même) ----------
alter table vendeurs add column livraison_propre boolean not null default false;
alter table colis    add column livraison_propre boolean not null default false;
create function colis_livraison_propre() returns trigger
language plpgsql as $$
begin
  select livraison_propre into new.livraison_propre from vendeurs where id = new.vendeur_id;
  return new;
end $$;
create trigger trg_colis_livraison_propre before insert on colis
  for each row execute function colis_livraison_propre();
-- La marque livre et encaisse elle-même : les frais Racha (1,750 DT) restent dus
create function marquer_livre_propre(p_colis uuid, p_code text) returns void
language plpgsql security definer set search_path = public as $$
declare c colis; frais bigint;
begin
  select * into c from colis where id = p_colis for update;
  if c.vendeur_id is distinct from auth.uid() or not c.livraison_propre then raise exception 'Colis non livré par votre marque'; end if;
  if c.statut not in ('pret','recupere') then raise exception 'Le colis doit être prêt avant d''être livré'; end if;
  if c.code_remise <> p_code then raise exception 'Code de remise incorrect'; end if;
  select valeur into frais from parametres where cle = 'frais_par_colis_livre_millimes';
  update colis set statut='livre', livre_le=now(), frais_racha_millimes=frais where id = c.id;
  insert into journal_comptable(type, colis_id, vendeur_id, montant_millimes) values ('frais', c.id, c.vendeur_id, frais);
  insert into colis_evenements(colis_id, statut, par) values (c.id, 'livre', auth.uid());
end $$;

-- ---------- Notifications : préférences et file d'envoi (WhatsApp, SMS, appareil) ----------
-- Les clés WhatsApp/SMS ne sont JAMAIS dans le navigateur : une fonction serveur (supabase/functions/notify)
-- lit cette file avec la clé service_role et appelle les fournisseurs.
create table preferences_notif (
  profil_id  uuid primary key references profils(id) on delete cascade,
  push       boolean not null default false,        -- autorisation du navigateur / de l'appareil
  push_jeton text,                                  -- jeton FCM / Web Push
  whatsapp   boolean not null default false,
  sms        boolean not null default false,
  maj_le     timestamptz not null default now(),
  check (push or whatsapp or sms)                   -- au moins un canal : notifications obligatoires
);
create table notifications_sortantes (
  id         uuid primary key default gen_random_uuid(),
  profil_id  uuid not null references profils(id) on delete cascade,
  canal      text not null check (canal in ('push','whatsapp','sms')),
  modele     text not null,                         -- nouvelle_commande, colis_pret, mission, colis_livre...
  variables  jsonb not null default '{}'::jsonb,
  statut     text not null default 'a_envoyer' check (statut in ('a_envoyer','envoye','echec')),
  essais     int not null default 0,
  erreur     text,
  cree_le    timestamptz not null default now(),
  envoye_le  timestamptz
);
create index on notifications_sortantes(statut, cree_le);
alter table preferences_notif       enable row level security;
alter table notifications_sortantes enable row level security;   -- aucune policy : réservé au serveur (service_role)
create policy pref_moi_lecture on preferences_notif for select using (profil_id = auth.uid());
create policy pref_moi_ecrit   on preferences_notif for insert with check (profil_id = auth.uid());
create policy pref_moi_maj     on preferences_notif for update using (profil_id = auth.uid()) with check (profil_id = auth.uid());
create policy pref_equipe      on preferences_notif for select using (est_equipe());

create function notifier(p_profil uuid, p_modele text, p_vars jsonb default '{}') returns void
language plpgsql security definer set search_path = public as $$
declare pr preferences_notif;
begin
  select * into pr from preferences_notif where profil_id = p_profil;
  if not found then return; end if;
  if pr.push     then insert into notifications_sortantes(profil_id, canal, modele, variables) values (p_profil, 'push',     p_modele, p_vars); end if;
  if pr.whatsapp then insert into notifications_sortantes(profil_id, canal, modele, variables) values (p_profil, 'whatsapp', p_modele, p_vars); end if;
  if pr.sms      then insert into notifications_sortantes(profil_id, canal, modele, variables) values (p_profil, 'sms',      p_modele, p_vars); end if;
end $$;
create function colis_notifs() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' then
    perform notifier(new.vendeur_id, 'nouvelle_commande', jsonb_build_object('colis', new.id));
  elsif new.statut is distinct from old.statut then
    if new.statut = 'pret' and new.livreur_id is not null then perform notifier(new.livreur_id, 'mission', jsonb_build_object('colis', new.id)); end if;
    if new.statut = 'recupere' then perform notifier(new.vendeur_id, 'colis_recupere', jsonb_build_object('colis', new.id)); end if;
    if new.statut = 'livre'    then perform notifier(new.vendeur_id, 'colis_livre',    jsonb_build_object('colis', new.id)); end if;
    if new.statut = 'refuse'   then perform notifier(new.vendeur_id, 'colis_refuse',   jsonb_build_object('colis', new.id)); end if;
  end if;
  return new;
end $$;
create trigger trg_colis_notifs after insert or update of statut on colis
  for each row execute function colis_notifs();


-- =====================================================================
-- Contenu du site (CMS léger, façon WordPress) : textes modifiables par le super admin
-- =====================================================================
create table contenu_site (
  cle        text not null,                         -- ex. 'e_t', 'w_x', 'banner'
  langue     text not null check (langue in ('fr','ar')),
  valeur     text not null default '',
  actif      boolean not null default true,
  maj_le     timestamptz not null default now(),
  maj_par    uuid references profils(id),
  primary key (cle, langue)
);
alter table contenu_site enable row level security;
create policy contenu_lecture_publique on contenu_site for select using (true);
create policy contenu_ecriture_admin   on contenu_site for all using (est_admin()) with check (est_admin());
