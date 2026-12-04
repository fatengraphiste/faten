# Racha رشّة : plan d'architecture (avant wireframes)

Version 04/12/2026. Document à valider par la gérante avant de dessiner les écrans.
Tout ce qui est marqué **[À VALIDER]** est une décision à prendre.

## 1. Les 3 produits, une seule base de données

| # | Produit | Qui l'utilise | Où | Rôle |
|---|---------|---------------|----|------|
| 1 | **Super admin** | Équipe Racha (gérante) | Site web, ordinateur d'abord | Gère vendeurs, livreurs, abonnements, la boutique racha.tn, les règlements |
| 2 | **Boutique racha.tn** | Clients (public) | Site web, mobile d'abord | Voir les boutiques et produits, commander, suivre sa commande |
| 3 | **Application Racha** (APK / iOS plus tard) | Vendeurs et livreurs | Mobile | Compte vendeur (produits, commandes, boutique en lecture) et compte livreur (livraisons, encaissements) |

Un seul serveur, une seule base. Les trois produits parlent à la même API. Les droits sont appliqués **côté serveur**, jamais seulement dans l'écran.

Conséquence du choix « l'application = vendeur + livreur seulement » : le **client n'a pas d'application**. Il commande sur le site racha.tn. Ses alertes passent par SMS ou WhatsApp **[À VALIDER : lequel, et qui paie les SMS]**.

## 2. Rôles et droits

| Action | Super admin | Vendeur | Livreur | Client |
|---|---|---|---|---|
| Valider / suspendre un vendeur ou un livreur | oui | non | non | non |
| Fixer les prix des packs, les quotas, les frais | oui | non | non | non |
| Gérer l'abonnement d'un vendeur | oui | voir le sien | non | non |
| Créer / modifier ses produits | oui (modération) | les siens | non | non |
| Voir la boutique publique d'un vendeur | oui | oui (lecture) | oui (lecture) | oui |
| Voir les commandes | toutes | ses colis | ses livraisons | les siennes |
| Marquer préparé / remis au livreur | non | oui | non | non |
| Marquer livré + encaisser | non | non | oui | non |
| Gérer règlements et factures | oui | voir les siens | voir les siens | non |
| Voir CIN en clair | **personne** (2 derniers chiffres seulement) | non | non | non |

Règle : un vendeur ne voit jamais les données d'un autre vendeur. Un livreur ne voit que les colis qui lui sont assignés.

## 3. Règles du cahier des charges (à ne jamais casser)

1. **Commande multi-vendeurs** : une commande client se découpe en **un colis par boutique**.
2. **Paiement à la livraison** : le livreur encaisse, puis reverse au vendeur (via Racha). Aucun faux paiement dans l'application.
3. **Frais de 1,750 DT par colis livré** (pas par colis créé ni annulé).
4. **Quotas des packs affichés comme provisoires** tant que la gérante ne les a pas validés.
5. **Aucun secret côté navigateur** : clés, tokens et accès base de données restent sur le serveur.
6. **Mot de passe** : jamais affiché, jamais stocké en clair (hash côté serveur).
7. **CIN** : stocké **chiffré** côté serveur ; la démo ne gardait que les 2 derniers chiffres.
8. **Argent en millimes** (1 DT = 1000 millimes, le dinar a 3 décimales). 1,750 DT = 1750. Jamais de nombre décimal flottant.

## 4. Modèle de données (tables principales)

**Comptes et validation**
- `users` : id, email, téléphone, mot de passe (hash), rôle (`admin`, `vendeur`, `livreur`, `client`), statut, langue
- `vendeurs` : user_id, nom de la boutique, adresse, logo, statut (`en_attente`, `valide`, `suspendu`), validé_par, validé_le
- `livreurs` : user_id, CIN chiffré + 2 derniers chiffres, règles acceptées (3 cases), statut, validé_par
- `livreur_zones` : livreur_id, zone, tarif, délai
- `demandes_validation` : sujet (vendeur ou livreur), pièces, décision, motif, décidé_par

**Abonnements**
- `packs` : code (`essence`, `sillage`, `signature`, `trimestriel`), prix_millimes, durée, quota_produits, quota_commandes, `quota_provisoire` (booléen)
- `abonnements` : vendeur_id, pack_id, début, fin, statut (`actif`, `expire`, `annule`)
- `paiements_abonnement` : abonnement_id, prestataire, référence, montant, statut (rempli par le prestataire, jamais par le navigateur)

**Catalogue**
- `produits` : vendeur_id, nom, description (20 caractères min.), prix_millimes, stock, engagement, statut (`brouillon`, `publie`, `masque`)
- `produit_images` : produit_id, url, ordre (4 maximum)

**Commandes**
- `clients` : user_id (ou invité), nom, téléphone, adresse
- `commandes` : client_id, total, statut global, créée_le
- `colis` : commande_id, vendeur_id, livreur_id, statut, frais_millimes (1750 à la livraison), code de remise
- `colis_lignes` : colis_id, produit_id, quantité, prix au moment de la commande
- `livraisons` : colis_id, livreur_id, statut, preuve (code client), date

**Argent**
- `encaissements` : colis_id, livreur_id, montant encaissé, date
- `reglements` : livreur → Racha → vendeur, montant, frais retenus, statut (`a_reverser`, `reverse`)
- `factures` : vendeur_id ou livreur_id, période, lignes, total
- `journal_comptable` : écritures en lecture seule (chaque mouvement d'argent en laisse une)

**Autres**
- `partenariats` : vendeur ↔ livreur (livreur préféré d'un vendeur)
- `notifications` : destinataire, canal (`push`, `sms`), texte, lu
- `journal_audit` : qui a fait quoi et quand (validation, suspension, modification de prix)

## 5. Cycle d'un colis

`Commande passée` → `Colis créé (1 par boutique)` → `Vendeur : préparé` → `Livreur : récupéré` → `Livreur : livré + encaissé` → `Frais 1,750 DT retenus` → `Règlement au vendeur` → `Facture`.
Cas à prévoir : refus du client, client injoignable, retour au vendeur (aucun frais) **[À VALIDER : qui paie le retour]**.

## 6. Technique proposée **[À VALIDER]**

- **Base** : PostgreSQL gérée (Supabase ou équivalent), avec règles d'accès par ligne (RLS) pour appliquer les rôles.
- **Super admin + boutique racha.tn** : un site web (Next.js), avec une partie `/admin` protégée.
- **Application** : on garde Capacitor et on branche la démo existante sur l'API (pas de réécriture).
- **Fichiers** (photos) : stockage séparé, images réduites avant envoi.
- **Notifications** : push pour vendeur/livreur ; SMS/WhatsApp pour le client.
- **Abonnements** : paiement par un prestataire tunisien **[À VALIDER : Konnect, Flouci, Paymee ou virement manuel au début]**. L'application ne simule jamais un paiement.
- **Hébergement des données** : à choisir en tenant compte de la protection des données personnelles (INPDP en Tunisie).

## 7. Wireframes à dessiner (ordre proposé)

**A. Super admin (web)** : connexion · tableau de bord · liste vendeurs (filtre par statut) · fiche vendeur + validation · liste livreurs · fiche livreur + validation · abonnements et packs · commandes et colis · règlements · gestion de la boutique racha.tn (bannières, catégories, mise en avant) · journal d'audit.

**B. Boutique racha.tn (web mobile)** : accueil · liste des boutiques · page boutique (lien partageable) · fiche produit · panier multi-boutiques (un colis par boutique) · validation de commande · suivi de commande.

**C. Application vendeur** : inscription · choix du pack · attente de validation · tableau de bord · produits (liste, ajout, modification) · commandes / colis · ma boutique (lecture) · règlements et factures · profil.

**D. Application livreur** : inscription (CIN, 3 règles) · attente de validation · profil (zones, tarifs, délai) · colis à récupérer · livraison et encaissement · mon argent à reverser · factures.

Chaque écran sera en **français et en arabe (droite à gauche)**, avec le style Racha : fond ivoire #F5F4F0, noir, accents lime #D9E021, menthe, lilas, crème, corail ; logo et mascottes fournis, jamais redessinés.

## 8. Décisions à prendre avant les wireframes

1. Le client commande-t-il en **invité** (téléphone seulement) ou avec un **compte** ?
2. SMS ou WhatsApp pour les alertes client ?
3. Qui paie le retour d'un colis refusé ?
4. Le vendeur choisit-il son livreur, ou Racha l'assigne-t-elle ?
5. Prix et quotas définitifs des packs (aujourd'hui provisoires : 40 / 60 / 90 DT par mois, trimestriel 162 DT).
6. Prestataire de paiement des abonnements.
7. Un vendeur peut-il aussi être livreur (un seul compte à deux profils) ?

## 9. Après validation

Wireframes (ordre A → D) → validation par la gérante → base de données et API → super admin → boutique racha.tn → application branchée sur l'API → recette → publication.
