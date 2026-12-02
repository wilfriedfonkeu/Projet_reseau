# Njangui — Cahier de charges du projet Next.js actuel

> **Objet du document.** Ce README décrit **l'état réellement implémenté** du projet Next.js « Njangui » : son contexte, ses acteurs, ses fonctionnalités disponibles, son architecture, ses données, ses limites et les travaux restants. Il complète le cahier de charges académique général (`cahier_charge.pdf`).

---

## 1. Contexte

**Njangui** est une plateforme web de tourisme camerounaise développée dans le cadre d'un projet de conception et d'architecture logicielle (ENSP Yaoundé, 2026).

Le besoin de départ est de centraliser sur une seule plateforme :

- les offres des **agences touristiques** ;
- les **hébergements** des hôteliers ;
- les services des **guides touristiques** ;
- les trajets des **agences de voyages / transporteurs** ;
- les **réservations** des touristes ;
- la **géolocalisation** des services ;
- une interface **française et anglaise**.

**État actuel :** le projet est un **prototype fonctionnel**. Les lots A → D ont mis en place une **vraie authentification serveur** (cookie de session `httpOnly` signé HMAC-SHA256, mots de passe hachés avec `scrypt` + sel dans `data/users.json`), des **gardes API**, une **validation Zod centralisée**, des **écritures JSON verrouillées et atomiques**, ainsi qu'une couche SEO/design system. Les données métier restent persistées dans des fichiers JSON : il n'y a pas encore de base de données, de paiement réel ni d'envoi d'e-mails. Le lot E a ensuite centralisé les clés de stockage, le thème et l'encodage des URL d'assets, nettoyé les imports/états morts et rendu `npm run lint` / `npm run build` verts. Le backend définitif (PostgreSQL, paiements, e-mails) reste à construire.

---

## 2. Périmètre actuel

### 2.1 Implémenté

- Interface publique : accueil, recherche, fiches offres, fiches hôtels, tarifs.
- Authentification **côté serveur** avec six rôles : connexion par mot de passe, connexion démo rapide (comptes non-admin), inscription, profil, déconnexion.
- Comptes de démonstration : les mots de passe ne sont définis **que dans le serveur** (`src/lib/server/auth.ts`) ; aucun mot de passe ni hash n'est présent dans le bundle navigateur ou dans `localStorage`.
- Compte **admin** : non proposé à l'inscription, exclu de la connexion démo ; sa connexion exige son mot de passe.
- Six tableaux de bord, un par acteur métier, protégés par garde client + rôle.
- Catalogue d'offres, de circuits, de destinations, de guides et d'hôtels.
- Moteur de recherche avec filtres (destination, budget, type, catégorie).
- Tunnel de réservation en 5 étapes avec calcul de prix en temps réel (côté client).
- Carte interactive avec Leaflet (`DtMap`, fichiers Leaflet servis localement), géolocalisation à prévoir avec Navigoo.
- Messagerie, avis, factures simulées, portefeuille simulé.
- CRUD d'offres, de guides et de partenaires pour les agences, avec contrôle de propriété côté serveur.
- CRUD de trajets et de véhicules pour les transporteurs, avec contrôle de propriété côté serveur.
- Administration : modération des offres, partenaires, plans d'abonnement, finances, notifications, suspension de comptes.
- Bilinguisme **Français / Anglais** et thème **clair / sombre** (préférences centralisées).
- Design system : tokens `--brand-*`, composants Radix UI + Tailwind CSS 4, `DtImage` basé sur `next/image`.
- SEO : metadata par page, `sitemap.xml`, `robots.txt`, URL publique configurable.
- En-têtes de sécurité HTTP (`X-Content-Type-Options`, `Referrer-Policy`, `X-Frame-Options`, `Permissions-Policy`).

### 2.2 Prévu mais non implémenté

- Base de données PostgreSQL et ORM.
- Sessions serveur avec révocation/rotation et stockage des comptes en base.
- Vraie vérification de paiement avant activation d'un plan d'abonnement.
- Paiement Mobile Money (Orange Money, MTN MoMo).
- Envoi d'e-mails de confirmation et de réinitialisation.
- Stockage de fichiers en ligne (objets / CDN) à la place de `public/`.
- Intégration de Navigoo pour la découverte cartographique.
- Verrous et écritures atomiques répartis (multi-processus / serveurs) et transactions.
- Tests automatisés, CI/CD, monitoring.

---

## 3. Acteurs et rôles

Les rôles sont définis dans `src/lib/auth-store.ts` :

```ts
type UserRole =
  | "tourist"
  | "agency"
  | "hotel"
  | "agence-voyages"
  | "guide"
  | "admin";
```

| Acteur | Rôle métier | Dashboard | Responsabilités actuelles |
|---|---|---|---|
| **Touriste** | Consommateur | `/dashboard/tourist` | Rechercher, réserver, consulter ses réservations, factures, portefeuille, points, avis, messages. |
| **Agence touristique** | Prestataire d'offres | `/dashboard/agency` | Publier/modifier des offres, gérer ses guides et partenaires, suivre revenus et clients, gérer son abonnement. |
| **Hôtelier** | Prestataire d'hébergement | `/dashboard/hotel` | Gérer ses chambres, tarifs, réservations, messages et profil. |
| **Agence de voyages** | Prestataire de transport | `/dashboard/agence-voyages` | Gérer sa flotte, planifier les trajets, suivre les réservations passagers. |
| **Guide touristique** | Prestataire de guidage | `/dashboard/guide` | Suivre ses visites, ses évaluations, sa messagerie et son profil. |
| **Administrateur** | Superviseur | `/dashboard/admin` | Superviser la plateforme, modérer les offres, gérer partenaires, plans, finances et statuts de comptes. |
| **Visiteur** | Non connecté | Pages publiques | Consulter le catalogue, les offres, les fiches hôtels et les tarifs. |

### Comptes de démonstration

Les identifiants ci-dessous sont des **données de démonstration** ; les mots de passe sont conservés **uniquement côté serveur** dans `src/lib/server/auth.ts` et hachés à la première initialisation de `data/users.json`.

| Email | Mot de passe | Rôle |
|---|---|---|
| `aicha@njangui.cm` | `password123` | Touriste |
| `guide.mboma@njangui.cm` | `password123` | Guide |
| `evasion@njangui.cm` | `password123` | Agence touristique |
| `lafalaise@njangui.cm` | `password123` | Hôtelier |
| `transcam@njangui.cm` | `password123` | Agence de voyages |
| `admin@njangui.cm` | `admin123` | Administrateur |

D'autres comptes de démonstration (touristes, guides, agences, hôteliers, transporteurs) sont définis dans `DEMO_ACCOUNTS`. La connexion rapide `/api/auth/demo-login` accepte uniquement les comptes non privilégiés : **le compte admin doit saisir son mot de passe** via `/api/auth/login`. Le rôle `admin` est absent de `REGISTERABLE_ROLES` et ignoré si un client tente de le passer en paramètre d'inscription.

---

## 4. Fonctionnalités actuellement disponibles

### 4.1 Espace public

- Page d'accueil avec présentation de la plateforme, chiffres clés, agences partenaires, packs, circuits et avis.
- Formulaire de recherche rapide : destination, budget maximum, type d'offre.
- Page `/search` avec filtres et résultats.
- Fiche détaillée d'une offre : images, description, guides, hôtel, transport, avis.
- Fiches détaillées des hôtels sur des pages dédiées `/hotel/[id]`.
- Page `/pricing` présentant les abonnements.
- Page `/auth` : connexion (mot de passe ou accès démo), inscription avec choix du rôle parmi les rôles autorisés.
- `/home` redirige vers la page d'accueil unique `/` (ancien `public/landing.html` retiré).

### 4.2 Espace touriste

Sections du dashboard :

- **Accueil** : résumé des réservations actives, voyages terminés, avis, incitation à devenir agence.
- **Carte** : carte Leaflet des hôtels (`DtMap`).
- **Réservations** : liste des réservations avec référence, montant, statut, téléchargement de billet.
- **Factures** : liste des factures simulées avec bouton PDF.
- **Portefeuille** : solde simulé, historique des dépôts, dépôt par carte, Orange Money ou Mobile Money.
- **Points** : points de fidélité par agence.
- **Avis** : avis publiés et voyages à noter.
- **Messages** : messagerie (modale de sélection des contacts en Radix Dialog).
- **Profil** : modification des informations personnelles via `/api/auth/profile`.

### 4.3 Espace agence touristique

- Vue d'ensemble avec indicateurs.
- **Publications** : création, modification, suppression et masquage d'offres.
- **Guides** : ajout, modification et suppression de guides, pièces d'identité, coordonnées bancaires.
- **Partenaires** : hôtels et transporteurs rattachés à l'agence.
- **Revenus** et **clients**.
- **Abonnement** : choix du plan (mensuel, semestriel, annuel) parmi les plans publiés.
- **Messages** et **profil**.

### 4.4 Espace hôtelier

- Vue d'ensemble.
- Gestion des chambres.
- Suivi des réservations reçues.
- Gestion des tarifs.
- Messages et profil.

### 4.5 Espace agence de voyages / transport

- Vue d'ensemble avec véhicules, trajets actifs, réservations et revenus.
- **Flotte** : véhicules et capacité.
- **Planificateur** : création de trajets (départ, arrivée, heure, véhicule, prix par place).
- **Réservations passagers**.
- Messages et profil.

### 4.6 Espace guide

- Vue d'ensemble.
- Visites planifiées.
- Évaluations reçues.
- Messages et profil.

### 4.7 Espace administrateur

- Vue d'ensemble avec statistiques et graphiques.
- **Offres** : masquage, restauration, suppression.
- **Partenaires** : activation / désactivation.
- **Plans d'abonnement** : création, modification, suppression, publication.
- **Comptes** : suspension / réactivation d'un compte non-admin (interdiction de se suspendre soi-même).
- **Finances** : revenus, commissions, montants à verser.
- **Création manuelle de compte**.
- **Notifications**, **messages** et **paramètres** (thème, langue).

### 4.8 Fonctionnalités transverses

- Bilinguisme Français / Anglais via `src/lib/lang.tsx` (`LangProvider`).
- Thème clair / sombre via `src/lib/theme.tsx` (`ThemeProvider`, script anti-flash dans le layout racine).
- Clés de stockage centralisées dans `src/lib/storage-keys.ts` (`STORAGE_KEYS`).
- Notifications « toast » avec Sonner.
- Composants UI réutilisables (`src/components/ui/`) : Radix UI + Tailwind CSS 4, modales Radix, `DtImage` basé sur `next/image`.
- Formulaires avec React Hook Form et validation Zod côté client ; validation Zod serveur pour toutes les écritures API.
- Graphiques avec Recharts.
- SEO : metadata globale et par page, canonical, Open Graph / Twitter, `sitemap.xml`, `robots.txt`.

---

## 5. Architecture technique actuelle

### 5.1 Stack

| Couche | Technologie |
|---|---|
| Framework | Next.js 16.2.7 (App Router, Node runtime pour les routes API) |
| Langage | TypeScript strict |
| UI | React 19.2.4, Tailwind CSS 4, Radix UI |
| Cartographie | Leaflet 1.9.4, react-leaflet 5 (assets Leaflet locaux) |
| Formulaires | React Hook Form, Zod (client + serveur) |
| Graphiques | Recharts |
| Notifications | Sonner |
| Icônes | Lucide React |
| Dates | date-fns |
| Persistance | Fichiers JSON dans `data/` (écritures verrouillées et atomiques) |
| Lint | ESLint 9 |

### 5.2 Structure des dossiers

```text
app/
   api/
     auth/                    # login, demo-login, register, me, logout, profile
     admin/users/[id]/status/ # suspension / réactivation (admin)
     custom-offers/
     guides/
     messages/
     partners/
     reservations/
     reviews/
     subscription-plans/
     trips/
     upload/
     vehicles/
   auth/
   dashboard/
     admin/
     agence-voyages/
     agency/
     guide/
     hotel/
     tourist/
   home/                      # redirection vers /
   hotel/[id]/                # fiche hôtel + metadata
   offers/[id]/               # fiche offre + metadata
   pricing/
   reservation/[offerId]/
   search/
   robots.ts
   sitemap.ts
   page.tsx                   # page d'accueil unique
   layout.tsx                 # metadata globale, providers
   globals.css                # tokens --brand-*, thème sombre

data/                        # fichiers JSON de persistance (users.json ignoré par git)
   custom-offers.json
   guides.json
   messages.json
   partners.json
   reservations.json
   reviews.json
   subscription-plans.json
   trips.json
   vehicles.json

src/
   components/               # composants métier (dt-map, dt-messenger, navbar, sidebar…)
     theme-toggle.tsx
     ui/                     # design system : button, badge, card, dialog, dt-image…
   hooks/
     use-auth.ts             # ré-export du contexte partagé
     use-offers-loader.ts
   lib/
     auth-context.tsx        # session côté client + vérification /api/auth/me
     auth-store.ts           # profils publics, rôles, redirections, appels /api/auth/*
     assets.ts               # URL des médias encodées
     lang.tsx                # FR / EN
     storage-keys.ts         # STORAGE_KEYS
     theme.tsx               # clair / sombre
     njangui-data.ts         # données statiques de démonstration
     messaging-contacts.ts
     pdf-documents.ts
     stay-dates.ts
     utils.ts
     server/                 # couche serveur (Node uniquement)
       auth.ts               # hash scrypt, cookie signé, autorisations
       scope.ts              # règles de propriété centralisées
       store.ts              # verrous de fichiers + écritures atomiques
       validation.ts         # schémas zod + parseJson()

public/images/               # images des sites, hôtels, guides, agences, uploads locaux
```

### 5.3 Couches actuelles

```text
Interface (app/ + src/components)
        │
        ├── Données statiques : src/lib/njangui-data.ts
        ├── Session publique (cache) : dt_current_user / dt_users_db
        │        autorité = cookie httpOnly njangui_session (serveur)
        └── Routes API : app/api/**/route.ts
                 ├── garde : authorize() + src/lib/server/scope.ts
                 ├── validation : src/lib/server/validation.ts (zod)
                 └── persistance : src/lib/server/store.ts → data/*.json
```

**Il n'existe toujours pas de base de données** : la couche service est assurée par `src/lib/server/*` et les route handlers Next.js.

---

## 6. Sécurité / architecture serveur

### 6.1 Authentification

- `src/lib/server/auth.ts` (Node runtime uniquement) gère les comptes dans `data/users.json` : `scrypt` avec sel aléatoire de 16 octets, comparaison en temps constant (`timingSafeEqual`).
- `DEMO_PASSWORDS` est une constante **serveur** : aucun mot de passe n'est expédié au navigateur. Les réponses API ne renvoient que des profils publics (`passwordHash` et `salt` supprimés).
- La session est un cookie `njangui_session` : `httpOnly`, `sameSite=lax`, `secure` en production, `path=/`, TTL 7 jours. Le jeton est un payload base64url (`uid`, `iat`, `exp`) signé en HMAC-SHA256 avec `AUTH_SECRET`.
- `/api/auth/me` est la source de vérité au chargement : sans cookie valide, le cache local est effacé. Le cache `localStorage` ne contient que des profils publics.
- Le compte admin ne peut pas être créé via l'inscription ni via la connexion démo : le mot de passe est obligatoire.
- Aucun `middleware.ts` n'est utilisé : les gardes sont applicatifs (composants/Bootstrap client + route handlers).

### 6.2 Gardes client et API

- **Client** : `AuthProvider` / `useAuth()` exposent `loading`, `login`, `loginDemo`, `register`, `updateProfile`, `refresh` et `logout`. Chaque dashboard vérifie `user.role` et redirige selon `ROLE_REDIRECT`.
- **API** : `authorize(request, roles?)` renvoie `401` si la session est absente et `403` si le rôle est insuffisant, avant toute lecture/écriture.
- **Propriété** : `src/lib/server/scope.ts` centralise `ownsAgencyResource`, `ownsPartner`, `ownsGuide`, `ownsReservation`, `ownsReview`, `ownsTransportResource`, `ownsPack`, `isAdmin` et la résolution de l'agence (`agencyIdFor`). Un prestataire ne modifie que ses ressources ; un admin conserve l'accès global.
- **Validation** : `src/lib/server/validation.ts` définit les schémas zod et `parseJson()` (réponse `400 invalid_payload`). `profileSchema` est strict : `role`, `verified`, `accountStatus`, `email` et tout champ de mot de passe sont rejetés. Le champ `plan` est vérifié séparément contre les plans publiés ; `verified` est accordé côté serveur après activation.
- **Upload** : `/api/upload` exige une session, limite à 5 Mo, vérifie MIME + signature binaire et déduit le dossier de destination de la session (pas du formulaire).

### 6.3 Persistance sûre

- `src/lib/server/store.ts` fournit `withFileLock(file, task)` : une file d'attente par fichier sérialise lecture → décision → écriture **dans un même processus Node**.
- `writeJsonAtomic()` écrit dans un fichier temporaire puis `rename()` atomique : aucun lecteur ne voit un JSON partiellement écrit.
- `updateJson()` combine verrou, mutation et écriture atomique ; les mutations des comptes (`mutateUsers()`) utilisent le même verrou.
- Limite : ces verrous ne couvrent **qu'un seul processus Node** (voir §11).

---

## 7. Données actuelles

### 7.1 Fichiers JSON persistés

| Fichier | Contenu | Route(s) associée(s) |
|---|---|---|
| `data/custom-offers.json` | Offres créées par les agences + identifiants masqués (`hidden`) | `/api/custom-offers` |
| `data/guides.json` | Guides touristiques | `/api/guides` |
| `data/messages.json` | Messages entre acteurs, champ `read` | `/api/messages` |
| `data/partners.json` | Partenaires hôteliers / agences de voyages | `/api/partners` |
| `data/reservations.json` | Réservations et statuts | `/api/reservations` |
| `data/reviews.json` | Avis (note 1 à 5) | `/api/reviews` |
| `data/subscription-plans.json` | Plans d'abonnement et publication | `/api/subscription-plans` |
| `data/trips.json` | Trajets de transport | `/api/trips` |
| `data/vehicles.json` | Flotte des transporteurs | `/api/vehicles` |
| `data/users.json` | Comptes avec `passwordHash` + `salt` ; généré au premier accès auth, **ignoré par `.gitignore`** | `/api/auth/*`, `/api/admin/users/[id]/status` |

### 7.2 Données statiques TypeScript

`src/lib/njangui-data.ts` contient les données de démonstration :

- agences partenaires (`AGENCIES`) ;
- packs touristiques (`PACKS`) avec coordonnées `lat` / `lng` ;
- circuits (`CIRCUITS`) ;
- destinations (`DESTINATIONS`) ;
- hôtels à proximité (`HOTELS_NEARBY`, utilisés par les fiches `/hotel/[id]` et le sitemap) ;
- guides (`GUIDES_FALLBACK`) ;
- avis, témoignages et plans d'abonnement par défaut.

Les fonctions `loadCustomOffers()`, `loadGuides()`, `loadSavedReservations()`, `loadReviews()` et `loadTrips()` combinent ces constantes avec le contenu des fichiers JSON via les routes API.

### 7.3 Session et préférences

Les clés sont recensées dans `src/lib/storage-keys.ts` (`STORAGE_KEYS`) ; les constantes de session de `auth-store.ts` reprennent les mêmes valeurs.

| Stockage | Usage |
|---|---|
| Cookie `njangui_session` | Session serveur signée (httpOnly) — **autorité** |
| `dt_current_user` | Profil public en cache client (`STORAGE_KEYS.currentUser`) |
| `dt_users_db` | Annuaire local de profils publics, sans credential (`STORAGE_KEYS.users`) |
| `njangui_lang` | Langue choisie : `fr` ou `en` (`STORAGE_KEYS.lang`) |
| `dt_theme` | Thème choisi : `light` ou `dark` (`STORAGE_KEYS.theme`) |
| `njangui_wallet_${userId}` | Historique du portefeuille simulé (`STORAGE_KEYS.wallet`) |

---

## 8. Routes de l'application

| Route | Description |
|---|---|
| `/` | Page d'accueil unique |
| `/home` | Redirection vers `/` (non indexée) |
| `/auth` | Connexion / inscription |
| `/search` | Recherche et filtrage des offres |
| `/offers/[id]` | Détail d'une offre (metadata dynamique) |
| `/hotel/[id]` | Détail d'un hôtel (metadata dynamique) |
| `/reservation/[offerId]` | Tunnel de réservation en 5 étapes (non indexé) |
| `/pricing` | Abonnements |
| `/messages` | Messagerie |
| `/dashboard/tourist` | Espace touriste |
| `/dashboard/agency` | Espace agence touristique |
| `/dashboard/hotel` | Espace hôtelier |
| `/dashboard/agence-voyages` | Espace transporteur |
| `/dashboard/guide` | Espace guide |
| `/dashboard/admin` | Espace administrateur |
| `/sitemap.xml`, `/robots.txt` | Fichiers SEO générés par Next.js |

---

## 9. API actuelle

Toutes les écritures passent par `authorize()`, `parseJson()` et `src/lib/server/store.ts`. Les rôles indiqués ci-dessous sont appliqués côté serveur ; l'accès aux données est en outre filtré par `src/lib/server/scope.ts`.

| Méthode | Route | Rôle / usage |
|---|---|---|
| `POST` | `/api/auth/login` | Public — connexion email/mot de passe, pose le cookie. |
| `POST` | `/api/auth/demo-login` | Public — connexion démo par `userId`, **admin exclu**. |
| `POST` | `/api/auth/register` | Public — inscription (rôles non-admin), mot de passe haché. |
| `GET` | `/api/auth/me` | Public — profil public de la session courante ou `null` (no-store). |
| `POST` | `/api/auth/logout` | Public — suppression du cookie. |
| `PUT` | `/api/auth/profile` | Connecté — mise à jour du profil (schéma strict, plan vérifié). |
| `PATCH` | `/api/admin/users/[id]/status` | Admin — suspendre/réactiver un compte non-admin. |
| `GET` / `POST` / `PUT` / `DELETE` | `/api/custom-offers` | Lecture publique ; écritures agence/admin, propriété `ownsPack`. |
| `GET` / `POST` / `PUT` / `DELETE` | `/api/guides` | Lecture publique (filtre `agencyId`) ; écritures agence/admin, `ownsGuide`. |
| `GET` / `POST` / `PUT` | `/api/messages` | Connecté — conversation et marquage « lu » du destinataire. |
| `GET` / `POST` / `PUT` / `DELETE` | `/api/partners` | Lecture publique (filtre `agencyId`) ; écritures agence/admin, `ownsPartner`. |
| `GET` / `POST` / `PATCH` / `PUT` / `DELETE` | `/api/reservations` | Connecté — `GET` filtré par `ownsReservation` ; `PATCH`/`PUT` = changement de statut (touriste : annulation seulement) ; `DELETE` logique (`_deleted`). |
| `GET` / `POST` | `/api/reviews` | Lecture publique ; publication connecté, auteur imposé (`ownsReview`). |
| `GET` / `POST` / `PUT` / `DELETE` | `/api/subscription-plans` | Lecture publique des plans ; écritures réservées à l'admin. |
| `GET` / `POST` / `DELETE` | `/api/trips` | Lecture publique ; écritures agence-voyages/admin, `ownsTransportResource`. |
| `GET` / `POST` / `PUT` / `DELETE` | `/api/vehicles` | Lecture publique ; écritures agence-voyages/admin, `ownsTransportResource`. |
| `POST` | `/api/upload` | Connecté — image locale (5 Mo max, JPEG/PNG/WebP/GIF), dossier déduit de la session. |

---

## 10. Règles métier actuellement codées

- **Commission plateforme :** 10 % (`COMMISSION_RATE = 0.1`).
- **Prix d'une réservation** (calculé dans le tunnel client) :

  ```ts
  total =
    pack.price * participants * days +
    hotel.pricePerNight * days * participants +
    trip.price * participants * 2;
  ```

- **Statuts de réservation :** `Confirmée`, `En attente`, `Terminée`, `Annulée` (schéma zod serveur).
- **Statut d'une offre :** identifiants dans le tableau `hidden` de `custom-offers.json`.
- **Avis :** note de 1 à 5, un seul avis par couple offre/utilisateur, auteur vérifié côté serveur.
- **Messages :** champ `read` pour le marquage comme lu, limité aux participants de la conversation.
- **Guides :** champs optionnels `idDocument`, `paymentMethod`, `commission`.
- **Abonnements agence :** `monthly`, `semester`, `yearly` ; seul un plan **publié** peut être choisi, et `verified` est positionné par le serveur.
- **Comptes :** `accountStatus` (`active` / `suspended`) fait autorité côté serveur ; un compte suspendu ne peut pas ouvrir de session.

Les écritures sont validées et filtrées côté serveur. Le **calcul du prix reste côté client** et doit être déplacé dans une couche service transactionnelle (lot E).

---

## 11. Limites de l'existant

| Limite | Impact |
|---|---|
| Verrous de fichiers locaux à **un seul processus Node** | Incompatible avec plusieurs instances / un hébergement serverless : accès concurrents non sérialisés entre processes. |
| Activation d'un plan **sans vérification de paiement** | Un plan publié peut être activé depuis le profil sans preuve de règlement. |
| `AUTH_SECRET` avec **valeur de développement par défaut** | À surcharger impérativement en production, sinon les jetons de session peuvent être forgés. |
| Persistance **fichiers JSON**, pas de base de données | Pas de transactions, pas de requêtes relationnelles, volumes limités. |
| Pas de paiement réel | Les montants, factures et portefeuille sont simulés. |
| Upload local dans `public/` | Ne fonctionne pas de façon fiable en production sur une plateforme serverless/éphémère. |
| Sessions signées stateless | Pas de révocation individuelle côté serveur hors suppression du cookie / suspension du compte. |
| Aucun email envoyé | Pas de confirmation de réservation ni de réinitialisation de mot de passe. |
| Pas de tests automatisés | Risque de régression élevé. |
| Cartographie basique | Pas encore de POI unifiés, de sidebar riche ni d'itinéraires (Navigoo prévu). |

---

## 12. Intégration Navigoo prévue

Navigoo est une bibliothèque **frontend** basée sur Leaflet qui apporte :

- marqueurs de points d'intérêt (plages, parcs, hôtels, guides…) ;
- sidebar interactive avec image, description et bouton « Itinéraire » ;
- géolocalisation et recherche du POI le plus proche ;
- tracé d'itinéraires POI → POI et utilisateur → POI.

### Principe d'intégration

1. Créer un composant client chargé avec `dynamic(..., { ssr: false })`.
2. Fournir les POI depuis le backend via `GET /api/pois`.
3. Convertir les offres au format `PointOfInterestData`.
4. Garder deux modes :

   | Mode | Usage | Comportement |
   |---|---|---|
   | `explore` | Accueil, recherche, dashboard | Sidebar, géolocalisation, itinéraires |
   | `select` | Étape 2 de la réservation | Clic sur marqueur → mise à jour de `selectedHotel` et du prix |

5. Conserver `DtMap` pour la sélection d'hôtel si le listener Navigoo n'est pas fiable, car la documentation de Navigoo ne prévoit pas de callback officiel de sélection.

---

## 13. Backend cible — travaux restants (lot E)

1. Choisir l'infrastructure : PostgreSQL, Prisma, stockage objet, fournisseur Mobile Money.
2. Créer le schéma de données : `User`, `ProviderProfile`, `Offer`, `Booking`, `Payment`, `Review`, `Message`, `Invoice`, `AuditLog`.
3. Migrer les comptes de `data/users.json` et les fichiers JSON vers PostgreSQL.
4. Faire évoluer la session signée vers des sessions serveur (rotation, révocation, `Secure`/`SameSite` durcis).
5. Déplacer le calcul du prix et les règles métier dans une couche service transactionnelle.
6. Remplacer les verrous de fichiers par des transactions / verrous distribués et ajouter pagination + audit des routes API.
7. Conditionner l'activation d'un plan à la vérification effective du paiement.
8. Intégrer le paiement Mobile Money et la génération de factures.
9. Remplacer l'upload local par un stockage objet.
10. Ajouter e-mails, notifications, modération et statistiques admin.
11. Intégrer Navigoo et l'endpoint `/api/pois`.
12. Ajouter tests, CI/CD, sauvegardes et monitoring.

**Objectif de qualité :** plus de 70 % de couverture de tests, temps de réponse < 3 s pour 95 % des requêtes, recherche < 2 s, confirmation de réservation < 5 s.

---

## 14. Installation et scripts

### Prérequis

- Node.js 20 ou supérieur (les routes API utilisent les modules Node `node:crypto` / `node:fs`).
- npm

### Commandes

```bash
npm install
npm run dev      # serveur de développement http://localhost:3000
npm run build    # build de production
npm run start    # démarrage du build de production
npm run lint     # analyse ESLint
```

### Variables d'environnement

Créer un fichier `.env.local` à la racine (les fichiers `.env*` sont ignorés par git) :

```bash
# Secret HMAC de signature du cookie de session.
# Obligatoire en production : sans valeur, un secret de développement est utilisé.
AUTH_SECRET="remplacez-par-une-chaine-aleatoire-longue"

# URL publique utilisée par les metadata, le sitemap et robots.txt.
# Défaut : https://njangui.cm
NEXT_PUBLIC_SITE_URL="https://njangui.cm"
```

`data/users.json` est créé automatiquement au premier appel d'authentification et n'est pas versionné.

---

## 15. Critères d'acceptation du prototype actuel

- [x] Un visiteur peut parcourir le catalogue sans se connecter.
- [x] Un utilisateur peut s'inscrire et se connecter avec l'un des cinq rôles autorisés (le rôle admin est réservé).
- [x] Le compte admin doit saisir son mot de passe (connexion démo refusée pour lui).
- [x] Chaque rôle est redirigé vers son dashboard et les tableaux de bord vérifient le rôle.
- [x] Aucun mot de passe ni hash n'est exposé dans le bundle client ou `localStorage`.
- [x] Les routes API refusent les requêtes non authentifiées (401) ou hors rôle (403).
- [x] Une agence peut créer, modifier, supprimer et masquer ses propres offres.
- [x] Une agence peut gérer ses guides et ses partenaires.
- [x] Un transporteur peut ajouter et supprimer ses trajets et gérer sa flotte.
- [x] Un touriste peut compléter le tunnel de réservation et voir le prix évoluer selon l'hôtel et le transport choisis.
- [x] Un touriste peut publier un avis.
- [x] La langue et le thème peuvent être changés.
- [x] Les données créées persistent après rechargement dans les fichiers JSON ; la session persiste via le cookie serveur.
- [x] Les entrées API sont validées par zod et les écritures sont atomiques.
- [x] Les pages publiques disposent de metadata et le site expose sitemap/robots.
- [ ] L'activation d'un abonnement est conditionnée à un paiement vérifié.
- [ ] Les données sont stockées dans une base avec transactions (pas de fichiers JSON).
- [ ] Navigoo, les e-mails et les tests automatisés sont intégrés.

---

## 16. Glossaire

| Terme | Définition |
|---|---|
| **Offre / Pack** | Séjour touristique proposé par une agence. |
| **Circuit** | Itinéraire touristique plus long. |
| **Prestataire** | Agence, hôtel, guide ou transporteur. |
| **POI** | Point Of Interest : lieu affichable sur la carte. |
| **Multi-tenant** | Plusieurs prestataires distincts hébergés sur la même plateforme. |
| **Route Handler** | Fichier `route.ts` Next.js exposant un endpoint HTTP. |
| **localStorage** | Stockage du navigateur utilisé ici comme **cache de profils publics et de préférences** ; l'autorité de session est le cookie serveur. |
| **Cookie httpOnly** | Cookie inaccessible au JavaScript navigateur, utilisé ici pour transporter le jeton de session signé. |
| **HMAC-SHA256** | Signature du jeton de session avec `AUTH_SECRET`, vérifiée en temps constant. |
| **scrypt** | Fonction de hachage de mot de passe avec sel, utilisée côté serveur. |
| **Écriture atomique** | Écriture dans un fichier temporaire puis renommage, pour éviter un fichier partiellement écrit. |
| **Verrou de fichier** | File d'attente par fichier sérialisant lecture-modification-écriture dans un processus Node. |
| **Zod** | Bibliothèque de validation des données utilisée côté client et dans les routes API. |

---

*Document maintenu dans le dépôt du projet. Il décrit l'existant après les lots A → D et sert de base à la construction du backend définitif (lot E).*
