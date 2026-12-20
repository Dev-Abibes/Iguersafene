# Iguersafene — Village du Monde (Portail Officiel)

Portail web officiel du village d'**Iguersafene** (commune d'Idjeur, daïra de Bouzeguène, wilaya de Tizi Ouzou, Kabylie).
Il présente le patrimoine, l'histoire (dont l'archive cadastrale de 1893 et la mémoire des 99 martyrs), la carte interactive des points d'intérêt, les actualités, la médiathèque et un **Espace de Gestion sécurisé** permettant aux comptes **Administrateur** (`admin`) et **Utilisateur** (`user`) de publier, modifier et supprimer les contenus.

---

## Sommaire

1. [Fonctionnalités & détails du site](#1-fonctionnalités--détails-du-site)
2. [Stack technique](#2-stack-technique)
3. [Structure du projet](#3-structure-du-projet)
4. [Installation & lancement en local](#4-installation--lancement-en-local)
5. [Configuration de la base de données (Local JSON & MySQL)](#5-configuration-de-la-base-de-données-local-json--mysql)
6. [Comptes Admin / User & API Backend](#6-comptes-admin--user--api-backend)
7. [Déploiement complet sur un serveur o2switch (cPanel)](#7-déploiement-complet-sur-un-serveur-o2switch-cpanel)
8. [Maintenance, mises à jour & dépannage](#8-maintenance-mises-à-jour--dépannage)

---

## 1. Fonctionnalités & détails du site

### Pages publiques (navigation par hash `#page`)
| Route (`#`) | Page | Rôle |
| :--- | :--- | :--- |
| `#home` | `pages/Home.tsx` | Présentation avec diaporama (`HeroSlideshow`) et dernières actualités dynamiques |
| `#map` | `pages/VillageMapPage.tsx` | Carte interactive du village (`VillageMap`) avec points d'intérêt culturels et historiques |
| `#about` | `pages/About.tsx` | Histoire, organisation démocratique (`Tajmaât`), solidarité (`Tiwizi`) et engagement écologique |
| `#news` | `pages/News.tsx` | Journal des actualités alimenté dynamiquement par l'API / store |
| `#news-detail` | `pages/NewsDetail.tsx` | Lecture complète d'un article avec rendu enrichi (`FormattedContent`) |
| `#museum` | `pages/Museum.tsx` | Musée virtuel et mémoire des 99 martyrs d'Iguersafene |
| `#rules` | `pages/Rules.tsx` | Règlements intérieurs et **archive cadastrale de 1893** (visionneuse `ArchiveViewerModal`) |
| `#events` | `pages/Events.tsx` | Calendrier des événements culturels et villageois |
| `#gallery` / `#video` | `pages/Gallery.tsx` | Médiathèque photos dynamique et vidéos |
| `#contact` | `pages/Contact.tsx` | Formulaire de contact |

### Composants transversaux
- **Barre de navigation (`Navbar.tsx`)** : liens principaux, menu déroulant *Village*, bouton de recherche globale (`⌘K` / `Ctrl+K` / `/`) et indicateur discret du rôle connecté.
- **Recherche globale (`GlobalSearchModal.tsx`)** : recherche instantanée dans les pages et les articles d'actualité.
- **Bandeau d'annonces (`AnnouncementBanner.tsx`)** : affiche les communiqués officiels actifs (normaux ou urgents) avec tiroir dépliable.
- **Éditeur enrichi (`RichTextEditor.tsx`)** : gras (`**`), italique (`*`), liens (`[texte](url)`), titres (`H2`/`H3`), listes, citations (`>`), séparateurs (`---`), insertion d'images (médiathèque du village, URL ou import JPG/PNG/WebP/GIF) et onglet *Aperçu*.
- **Rendu sécurisé (`FormattedContent.tsx`)** : transforme le Markdown en JSX sans HTML brut et filtre les schémas d'URL (`http:`, `https:`, `mailto:`, `/`, `#` et images base64 `png`/`jpeg`/`webp`/`gif`).

### Espace de Gestion (`#admin` — `pages/Admin.tsx`)
- **Articles** : création, modification, prévisualisation et suppression (`NewsItem`).
- **Photos** : ajout (URL, presets ou import de fichier), modification et suppression (`GalleryMedia`).
- **Communiqués / Flash Info** : création, modification, activation/désactivation en 1 clic et suppression (`VillageAnnouncement`).
- **Comptes (`admin` uniquement)** : création, modification, activation/désactivation, réinitialisation du mot de passe et suppression des comptes `admin` et `user`.
- **Mot de passe personnel** : chaque compte stocké en base peut modifier son propre mot de passe.
- **Indicateur de stockage** : affiche en temps réel si le serveur utilise **Base Locale (JSON)** ou **MySQL**.

---

## 2. Stack technique

- **Frontend** : React 19, TypeScript 5.8, Vite 6, Tailwind CSS (via CDN dans `index.html`).
- **Backend** : Node.js, Express 5 (`server.ts`), exécuté avec `tsx` en développement et en serveur intégré en production.
- **Base de données** :
  - **Local** : fichiers JSON atomiques dans `data/` (`village_data.json` et `village_users.json`).
  - **Production** : MySQL / MariaDB via `mysql2/promise` (avec requêtes paramétrées et bascule de secours locale si MySQL est indisponible).
- **Authentification** : mots de passe hachés avec `crypto.scryptSync` + sel aléatoire et comparaison `crypto.timingSafeEqual`, sessions par jeton `Authorization: Bearer` stockées uniquement en mémoire (expiration 24h), limitation de débit sur `/api/auth/login` et `/api/auth/setup`.
- **IA (optionnelle)** : route serveur proxy `/api/chat` utilisant `@google/genai` si `GEMINI_API_KEY` est définie (avec réponses de secours hors-ligne).

---

## 3. Structure du projet

```text
/
├── App.tsx                      # Routeur principal par hash et layout global
├── index.tsx                    # Point d'entrée React
├── index.html                   # HTML racine, polices et styles globaux
├── types.ts                     # Interfaces TypeScript (Page, NewsItem, GalleryMedia, AccountUser…)
├── constants.tsx                # Données par défaut (navigation, POI, martyrs, NEWS, GALLERY…)
├── server.ts                    # Serveur Express (API REST, auth, proxy Gemini, statique dist/)
├── vite.config.ts               # Configuration Vite (port 3000, alias @)
├── tsconfig.json                # Configuration TypeScript
├── package.json                 # Scripts et dépendances
├── metadata.json                # Métadonnées de l'application
├── .env.example                 # Modèle des variables d'environnement
├── .env-local / .env.local      # Config locale (ignorée par Git)
├── .env                         # Config serveur / production (ignorée par Git)
├── components/
│   ├── AnnouncementBanner.tsx   # Bandeau des communiqués actifs
│   ├── ArchiveViewerModal.tsx   # Visionneuse de documents et plans d'archive
│   ├── Footer.tsx               # Pied de page + accès Administration
│   ├── FormattedContent.tsx     # Parseur Markdown -> JSX sécurisé
│   ├── GlobalSearchModal.tsx    # Recherche globale (Ctrl+K / Cmd+K)
│   ├── HeroSlideshow.tsx        # Diaporama de la page d'accueil
│   ├── Navbar.tsx               # Navigation principale + menu Village
│   ├── RichTextEditor.tsx       # Éditeur enrichi (gras, italique, lien, image)
│   ├── VillageMap.tsx           # Carte interactive des points d'intérêt
│   └── AIAssistant.tsx          # Composant assistant IA
├── pages/
│   ├── Home.tsx                 # Accueil
│   ├── About.tsx                # Histoire & organisation
│   ├── VillageMapPage.tsx       # Page carte interactive
│   ├── Museum.tsx               # Musée des 99 martyrs
│   ├── News.tsx                 # Liste des actualités
│   ├── NewsDetail.tsx           # Détail d'un article
│   ├── Events.tsx               # Événements
│   ├── Gallery.tsx              # Galerie photos & vidéos
│   ├── Rules.tsx                # Règlements & archive 1893
│   ├── Contact.tsx              # Contact
│   └── Admin.tsx                # Espace de gestion (CRUD contenus & comptes)
├── services/
│   ├── auth.ts                  # Client d'authentification (token en mémoire) & CRUD comptes
│   ├── dataStore.ts             # Store réactif (useVillageData) & synchro /api/data
│   ├── db.ts                    # Couche BDD hybride (JSON local <-> MySQL)
│   └── gemini.ts                # Client d'appel à /api/chat
├── scripts/
│   └── init_mysql.sql           # Script SQL de création des tables MySQL
├── data/                        # Données JSON locales (générées automatiquement)
│   ├── village_data.json        # Articles, photos, communiqués (publics)
│   └── village_users.json       # Comptes & empreintes de mots de passe (ignoré par Git)
├── public/
│   └── assets/                  # Fichiers statiques servis tels quels (ex: plan 1893)
└── src/
    └── assets/                  # Images locales du village
```

---

## 4. Installation & lancement en local

### Prérequis
- **Node.js** `>= 20` (recommandé : LTS 20 ou 22)
- **npm** (fourni avec Node.js)

### Étapes
```bash
# 1. Installer les dépendances
npm install

# 2. Vérifier la configuration locale
cp .env.example .env.local
# (Assurez-vous d'avoir DB_TYPE=local dans .env.local)

# 3. Lancer le serveur de développement (Express + Vite sur le port 3000)
npm run dev
```

Le site est accessible sur `http://localhost:3000`.

### Scripts npm disponibles
| Commande | Action |
| :--- | :--- |
| `npm run dev` | Démarre le serveur Express + Vite middleware en mode développement |
| `npm run build` | Compile le frontend React dans `dist/` |
| `npm run start` | Démarre `tsx server.ts` (en `NODE_ENV=production`, sert `dist/`) |
| `npm run lint` | Vérifie les types TypeScript (`tsc --noEmit`) |

### Variables d'environnement (`.env.example`)
L'ordre de lecture dans `services/db.ts` est : `.env`, puis `.env.local`, puis `.env-local`, et enfin les variables système `process.env` (qui ont toujours priorité).

```env
# Mode de stockage : 'local' (JSON) ou 'mysql'
DB_TYPE=local

# Paramètres MySQL (utilisés quand DB_TYPE=mysql)
DB_HOST=localhost
DB_PORT=3306
DB_USER=votre_utilisateur_mysql
DB_PASSWORD=votre_mot_de_passe_mysql
DB_NAME=iguersafene_db
DB_SSL=false

# Compte administrateur principal (optionnel, prioritaire sur la base)
# Si vide, un écran de première configuration apparaît sur #admin.
ADMIN_USERNAME=
ADMIN_PASSWORD=

# Clé API Google Gemini (optionnelle, pour /api/chat)
GEMINI_API_KEY=

# Port d'écoute du serveur
PORT=3000
```

> **Sécurité** : Ne versionnez jamais `.env`, `.env-local`, `.env.local` ni `data/village_users.json` (ils sont déjà listés dans `.gitignore`).

---

## 5. Configuration de la base de données (Local JSON & MySQL)

### Mode Local (`DB_TYPE=local`)
- Aucun serveur SQL requis.
- Les contenus publics sont stockés dans `data/village_data.json`.
- Les comptes utilisateurs sont stockés séparément dans `data/village_users.json` (les empreintes de mots de passe ne sont jamais exposées sur `/api/data`).
- Si `data/village_data.json` est absent, le site charge automatiquement les données initiales de `constants.tsx`.

### Mode MySQL (`DB_TYPE=mysql`)
Au démarrage (`initDatabase()`), le serveur se connecte à MySQL via `mysql2/promise` et exécute `CREATE TABLE IF NOT EXISTS` pour les 4 tables. Vous pouvez aussi les créer manuellement avec `scripts/init_mysql.sql`.

| Table | Colonnes principales |
| :--- | :--- |
| `articles` | `id`, `title`, `category`, `summary`, `content` (`MEDIUMTEXT`), `image`, `date`, `tags`, `created_at`, `updated_at` |
| `photos` | `id`, `title`, `category`, `url` (`MEDIUMTEXT`), `description`, `date`, `created_at` |
| `announcements` | `id`, `title`, `category`, `priority`, `content`, `author`, `date`, `is_active`, `created_at`, `updated_at` |
| `users` | `id`, `username` (`UNIQUE`), `display_name`, `role`, `password_hash`, `is_active`, `created_at`, `updated_at` |

> **Tolérance aux pannes** : même lorsque `DB_TYPE=mysql` est actif, une copie locale de secours des contenus (`data/village_data.json`) est maintenue. Si MySQL devient temporairement inaccessible, le serveur bascule automatiquement sur le mode local et affiche le statut exact dans l'en-tête de `#admin` (et sur `GET /api/db/status`).

---

## 6. Comptes Admin / User & API Backend

### Première configuration
1. Si `ADMIN_PASSWORD` n'est **pas** défini dans `.env` et qu'aucun compte `admin` actif n'existe en base, la page `#admin` affiche un écran de **première configuration** pour créer votre compte administrateur initial.
2. Une fois créé (ou dès que `ADMIN_PASSWORD` est renseigné), l'endpoint `/api/auth/setup` se verrouille définitivement.
3. Connecté en tant qu'**Administrateur**, utilisez l'onglet **Comptes** pour créer des comptes **Utilisateur** (`user`) ou d'autres comptes **Administrateur** (`admin`).

### Matrice des permissions
| Action | Visiteur | `user` (Utilisateur) | `admin` (Administrateur) |
| :--- | :---: | :---: | :---: |
| Consulter le site, la carte, les articles, la galerie | ✅ | ✅ | ✅ |
| Créer / modifier / supprimer des articles | ❌ | ✅ | ✅ |
| Créer / modifier / supprimer des photos | ❌ | ✅ | ✅ |
| Créer / modifier / activer / supprimer des communiqués | ❌ | ✅ | ✅ |
| Modifier son propre mot de passe | ❌ | ✅ | ✅ |
| Créer / modifier / désactiver / supprimer des comptes | ❌ | ❌ | ✅ |
| Réinitialiser les données de démonstration | ❌ | ❌ | ✅ |

### Endpoints REST exposés par `server.ts`
| Méthode & route | Auth | Description |
| :--- | :--- | :--- |
| `GET /api/data` | Public | Retourne `{ articles, photos, announcements }` |
| `POST /api/data` | `user` / `admin` | Sauvegarde les articles, photos ou communiqués |
| `POST /api/data/reset` | `admin` | Réinitialise les données du site |
| `GET /api/db/status` | Public | Statut de connexion (`local` ou `mysql`) |
| `GET /api/auth/status` | Public | Indique si la configuration initiale est requise |
| `POST /api/auth/setup` | Public (1 fois) | Crée le premier compte `admin` si aucun n'existe |
| `POST /api/auth/login` | Public | Connexion (`username`, `password`) → `{ token, user }` |
| `GET /api/auth/me` | `user` / `admin` | Informations du compte connecté |
| `POST /api/auth/logout` | Optionnelle | Révoque le jeton de session courant |
| `POST /api/auth/change-password` | `user` / `admin` | Modifie le mot de passe du compte connecté |
| `GET /api/users` | `admin` | Liste des comptes (sans `passwordHash`) |
| `POST /api/users` | `admin` | Crée un compte `admin` ou `user` |
| `PUT /api/users/:id` | `admin` | Modifie nom, rôle, statut actif ou mot de passe |
| `DELETE /api/users/:id` | `admin` | Supprime un compte (protège le dernier admin actif) |
| `POST /api/chat` | Public | Proxy vers l'API Gemini (avec fallback local) |

---

## 7. Déploiement complet sur un serveur o2switch (cPanel)

o2switch fournit un hébergement mutualisé avec **cPanel**, **MySQL/phpMyAdmin** et l'outil **Setup Node.js App** (Phusion Passenger).

### Étape 1 — Créer la base de données MySQL dans cPanel
1. Connectez-vous à votre **cPanel o2switch**.
2. Ouvrez **Bases de données MySQL** (ou *Assistant de base de données MySQL*).
3. Créez une base de données, par exemple `iguersafene` → cPanel la nommera `votreuser_iguersafene`.
4. Créez un utilisateur MySQL avec un mot de passe fort → cPanel le nommera `votreuser_dbadmin`.
5. Associez l'utilisateur à la base en cochant **Tous les privilèges**.
6. Notez précieusement :
   - **Hôte** : `localhost`
   - **Port** : `3306`
   - **Nom de la base** : `votreuser_iguersafene`
   - **Utilisateur** : `votreuser_dbadmin`
   - **Mot de passe** : celui que vous venez de définir

### Étape 2 — Importer le schéma SQL via phpMyAdmin (recommandé)
> Les tables sont créées automatiquement au premier démarrage du serveur Node.js, mais vous pouvez les initialiser manuellement :
1. Dans cPanel, ouvrez **phpMyAdmin**.
2. Sélectionnez dans la colonne de gauche votre base `votreuser_iguersafene`.
3. Allez dans l'onglet **Importer**, choisissez `scripts/init_mysql.sql`.
4. **Important sur o2switch** : avant d'importer, supprimez ou commentez les deux lignes `CREATE DATABASE IF NOT EXISTS iguersafene_db ...;` et `USE iguersafene_db;` en haut du fichier (car sur cPanel le nom de la base est préfixé par votre identifiant et la base existe déjà).
5. Cliquez sur **Exécuter**. Vérifiez que les 4 tables (`articles`, `photos`, `announcements`, `users`) apparaissent.

### Étape 3 — Compiler le frontend et préparer les fichiers
Sur votre machine locale :
```bash
npm install
npm run lint
npm run build
```
Cela génère le dossier `dist/` contenant la version de production du frontend.

> **À transférer sur o2switch** (dans un dossier dédié hors `public_html`, par exemple `/home/votreuser/iguersafene`) via SFTP (FileZilla) ou le **Gestionnaire de fichiers cPanel** (en ZIP) :
> - `dist/`
> - `public/`
> - `src/` (si des images locales sont référencées par `/src/assets/...`)
> - `services/`
> - `server.ts`
> - `types.ts`
> - `constants.tsx`
> - `vite.config.ts`
> - `tsconfig.json`
> - `package.json`
> - `scripts/`
> - *(Optionnel)* `data/village_data.json` si vous souhaitez conserver les articles initiaux en secours
>
> **Ne transférez PAS** `node_modules/` ni vos fichiers locaux `.env-local` / `data/village_users.json`.

### Étape 4 — Créer le fichier `.env` de production
Dans `/home/votreuser/iguersafene/.env` sur le serveur, créez :
```env
NODE_ENV=production
DB_TYPE=mysql
DB_HOST=localhost
DB_PORT=3306
DB_USER=votreuser_dbadmin
DB_PASSWORD=VOTRE_MOT_DE_PASSE_MYSQL
DB_NAME=votreuser_iguersafene
DB_SSL=false

# Compte administrateur principal (recommandé en production)
ADMIN_USERNAME=admin
ADMIN_PASSWORD=UN_MOT_DE_PASSE_TRES_FORT

# Optionnel : clé Gemini côté serveur
GEMINI_API_KEY=
```
Assurez-vous que les permissions du fichier `.env` sont restreintes (`600`).

### Étape 5 — Configurer l'application Node.js dans cPanel
1. Dans cPanel, ouvrez **Setup Node.js App** (*Configurer une application Node.js*).
2. Cliquez sur **Create Application**.
3. Renseignez :
   - **Node.js version** : `20.x` ou `22.x` (LTS).
   - **Application mode** : `Production`.
   - **Application root** : `iguersafene` (chemin relatif vers `/home/votreuser/iguersafene`).
   - **Application URL** : votre domaine (ex. `iguersafene.com` ou un sous-domaine).
   - **Application startup file** : Phusion Passenger sur o2switch attend un fichier `.js` / `.mjs`. Créez un petit lanceur `/home/votreuser/iguersafene/app.mjs` contenant :
     ```js
     import 'tsx/esm';
     import './server.ts';
     ```
     et indiquez `app.mjs` comme **Application startup file**.
4. Ajoutez éventuellement les variables d'environnement (`NODE_ENV=production`, `DB_TYPE=mysql`, etc.) dans la section **Environment variables** de l'interface (elles ont priorité sur `.env`).
5. Cliquez sur **Create**, puis sur **Run NPM Install** pour installer les dépendances côté serveur (y compris `express`, `mysql2` et `tsx`).
6. Cliquez sur **Restart** pour démarrer l'application.

### Étape 6 — Activer le HTTPS (SSL) & vérifier
1. Dans cPanel, ouvrez **SSL/TLS Status** (ou **Let's Encrypt**) et vérifiez qu'un certificat SSL valide est actif sur votre domaine.
2. Testez les deux URLs de diagnostic :
   - `https://votre-domaine.com/api/db/status` → doit afficher `"activeType":"mysql","connected":true`.
   - `https://votre-domaine.com/api/auth/status` → doit afficher `"envAdminConfigured":true` (si `ADMIN_PASSWORD` est défini) ou `"needsSetup":true` (si vous préférez créer l'admin via le formulaire `#admin`).
3. Connectez-vous sur `https://votre-domaine.com/#admin`, vérifiez la pastille verte **MySQL** en haut de la page, et créez vos comptes **Utilisateur** depuis l'onglet **Comptes**.

### Étape 7 — Images locales en production (`/src/assets/...`)
Si certaines données par défaut pointent vers `/src/assets/images/...`, vérifiez dans le navigateur que toutes les images s'affichent correctement en production :
- En mode `NODE_ENV=production`, Express sert uniquement le dossier `dist/` (`express.static(distPath)`).
- Copiez vos images dans `public/assets/images/` (elles seront automatiquement copiées dans `dist/assets/images/` lors de `npm run build`), ou importez-les directement via l'interface Admin (qui stocke l'image en URL ou en base64 dans la colonne `MEDIUMTEXT` de MySQL).

---

## 8. Maintenance, mises à jour & dépannage

### Mettre à jour le site sur o2switch
1. Localement : `npm run lint && npm run build`.
2. Uploadez le nouveau `dist/` et les fichiers modifiés (`server.ts`, `services/`, etc.) — sans écraser `.env`.
3. Si `package.json` a changé, cliquez sur **Run NPM Install** dans *Setup Node.js App*.
4. Cliquez sur **Restart** dans *Setup Node.js App*.

### Problèmes fréquents
- **`activeType: "local"` alors que `DB_TYPE=mysql` est défini** : vérifiez `DB_HOST` (`localhost`), le nom préfixé `votreuser_iguersafene`, l'utilisateur `votreuser_dbadmin` et ses privilèges dans cPanel, ainsi que le message détaillé renvoyé par `/api/db/status`.
- **Erreur au démarrage avec `server.ts`** : vérifiez que **Application startup file** pointe vers `app.mjs` (voir Étape 5) et que Node.js `>= 20` est sélectionné.
- **Session expirée après un redémarrage** : les jetons de session étant gardés en mémoire vive serveur pour des raisons de sécurité, un redémarrage du processus Node.js demande simplement de se reconnecter sur `#admin`.
- **Mot de passe administrateur oublié** : définissez ou mettez à jour `ADMIN_USERNAME` et `ADMIN_PASSWORD` dans `.env` (ou dans les variables d'environnement cPanel), puis redémarrez l'application.
