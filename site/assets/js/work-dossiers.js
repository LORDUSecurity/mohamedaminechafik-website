/* Detailed bilingual technical dossiers per work (context, architecture, highlights, security & caveats). */
(() => {
  'use strict';

  window.WORK_DOSSIERS = {
    litmus: {
      en: {
        context:
          'Most AI-text detectors expose an opaque accuracy score without telling operators how often a model refuses or fails to answer, or force API keys onto remote backends. Litmus combines an Angular 22 interface, an offline Flask 3 detection engine, and a reproducible benchmark harness so models are ranked jointly by accuracy and coverage across identical holdout texts.',
        steps: [
          ['01 · Ingestion & extraction', 'Uploads (PDF, TXT, MD, DOCX via pypdf with PyMuPDF fallback) or pasted prose pass through the Angular 22 standalone client to Flask REST endpoints behind a proxy.'],
          ['02 · Offline & API lanes', 'Detection runs either purely offline in Python (`wsgi.py`, packaged as a 43.7 MB PyInstaller executable) or routes through calibrated third-party lanes across four provider tiers.'],
          ['03 · Benchmark & calibration', '48 detectors were evaluated across 4,025 model-run JSONL records over a 48-text human/AI corpus using `calibrate.js` and `band-sweep.js` to separate accuracy from answer coverage.'],
          ['04 · Workflow automation', 'Three credential-free n8n workflows (AI-only 14 nodes, full pipeline 25 nodes, human-review queue 7 nodes) replicate extraction and verdict parsing with empty credentials maps.'],
        ],
        highlights: [
          '0.7972 pooled accuracy across 1,090 scored verdicts (869 correct) spanning 48 detectors on the 48-text benchmark corpus.',
          'Coverage reported beside accuracy — the top detector decides 47 of 48 texts while the sparsest answers only 3.',
          'Provider API keys encrypted at rest via `cryptography`, paired with double-submit HMAC (`hmac.compare_digest`) CSRF checks and an 8 calls / 900 s rate limiter.',
          'Runs identically as multi-user Flask + SQLite (admin calibrates thresholds, user keys override shared keys) or single-owner packaged `.exe`.',
        ],
        verification:
          'Benchmark figures come directly from 4,025 logged JSONL evaluation records rather than vendor claims. Secret storage (`0` plaintext keys) is enforced in `security.py`, while the n8n JSON exports leave all credential maps stripped empty so imports never leak secrets.',
      },
      fr: {
        context:
          'La plupart des détecteurs de texte IA publient un score brut sans préciser le taux d’abstention ni protéger les clés API tierces. Litmus réunit un front-end Angular 22, un moteur Flask 3 hors ligne et un banc d’essai reproductible pour classer les détecteurs selon leur précision réelle et leur taux de couverture.',
        steps: [
          ['01 · Extraction documentaire', 'Les fichiers (PDF, TXT, MD, DOCX via pypdf et repli PyMuPDF) ou textes saisis transitent d’Angular 22 vers les routes REST Flask.'],
          ['02 · Exécution hors ligne / API', 'L’analyse s’exécute localement en Python (`litmus-AI-Text-Detector.exe`, 43,7 Mo) ou via des passerelles calibrées sur quatre niveaux de fournisseurs.'],
          ['03 · Calibration & classement', '48 détecteurs ont été évalués sur 4 025 journaux JSONL couvrant 48 textes humain/IA via `calibrate.js` et `band-sweep.js`.'],
          ['04 · Workflows n8n sans secrets', 'Trois workflows n8n (14, 25 et 7 nœuds) reproduisent l’analyse documentaire et la revue humaine avec cartes d’identifiants vides.'],
        ],
        highlights: [
          '0,7972 de précision globale sur 1 090 verdicts scorés (869 justes) répartis sur 48 détecteurs classés.',
          'La couverture accompagne systématiquement la précision : le meilleur modèle répond à 47/48 textes contre 3/48 pour le moins couvrant.',
          'Clés fournisseurs chiffrées au repos (`cryptography`), double-soumission CSRF vérifiée par `hmac.compare_digest` et limitation à 8 requêtes / 900 s.',
          'Même code source exploitable en mode multi-utilisateurs Flask/SQLite ou en exécutable Windows autonome.',
        ],
        verification:
          'Tous les classements proviennent des 4 025 exécutions JSONL archivées. Le module `security.py` garantit zéro clé en clair et les workflows n8n exportés sont purgés de toute configuration sensible.',
      },
    },
    esi: {
      en: {
        context:
          'Students at ESI accumulate hundreds of handouts, slides, and past exams across five semesters without unified search or citation-backed answers. ESI Wiki organizes 1,403 documents into a searchable catalogue paired with a retrieval-first assistant that answers locally before ever consulting an external model.',
        steps: [
          ['01 · Corpus extraction', 'PDFs (with empty-password decryption fallback) and XML-parsed Office files (`_pdf_text`, `_ooxml_text`) extract text cleanly across French accent variants (`unicode61 remove_diacritics`).'],
          ['02 · SQLite FTS5 indexing', 'Extracted text is chunked into 19,646 passages stored in SQLite and indexed in a virtual FTS5 table ranked by `bm25` under Django 5.2 + DRF 3.18.'],
          ['03 · Four-tier answering', 'Requests check structured FAQ/database tables first (`0.056 s`), query the FTS5 corpus index second (`6.06 s` excerpt synthesis), escalate to configured providers third, or fall back to pure local keyless mode.'],
          ['04 · React 18 SPA & handover', 'A React 18 + React Router 6.26 UI uses abortable fetch hooks over 14 API read routes (`13–85 ms`) and ships in a keyless runnable build with zero embedded API keys.'],
        ],
        highlights: [
          '1,403 ESI course documents indexed into 19,646 searchable chunks across 4+ engineering tracks.',
          'Structured FAQ answers return in 0.056 s median versus 6.06 s for multi-chunk corpus excerpts, with all 14 read endpoints at 13–85 ms.',
          'Accent-folded search matcher handles French coursework cleanly without external Elasticsearch/cloud vector servers.',
          'Public repository stays single-commit clean while proprietary course PDFs remain outside git history.',
        ],
        verification:
          'The keyless deliverable package strictly excludes billable API tokens (`validate key prefix`, build refusal if paid keys exist in config) and verifies local retrieval timings directly against SQLite FTS5 on the shipped 19,646-chunk database.',
      },
      fr: {
        context:
          'Les supports de cours et examens de l’ESI sont dispersés sur plusieurs semestres sans moteur de recherche unifié. ESI Wiki structure 1 403 documents et 19 646 passages indexés derrière une architecture à quatre niveaux privilégiant les réponses locales avant tout appel LLM.',
        steps: [
          ['01 · Extraction multi-formats', 'Parseur Python extrayant le texte des PDF (y compris chiffrement vide) et archives XML Office (`_pdf_text`, `_ooxml_text`) avec normalisation des accents français.'],
          ['02 · Indexation SQLite FTS5', 'Découpage en 19 646 passages dans une table virtuelle FTS5 classée par score `bm25` sous Django 5.2 et DRF 3.18.'],
          ['03 · Chaîne de réponse à 4 niveaux', 'Interrogation prioritaire des tables FAQ (`0,056 s`), recherche plein texte FTS5 (`6,06 s` par extrait), puis passerelle LLM optionnelle ou mode sans clé.'],
          ['04 · Interface React 18 & livrable', 'Client React 18 (hooks `useApi` annulables sur 14 endpoints de lecture en `13–85 ms`) livré en archive exécutable sans clé.'],
        ],
        highlights: [
          '1 403 documents académiques indexés en 19 646 fragments exploitables sans base vectorielle externe.',
          'Temps de réponse de 0,056 s sur la table FAQ contre 6,06 s pour les extraits, avec l’ensemble des 14 endpoints sous 85 ms.',
          'Tolérance aux diacritiques (`unicode61 remove_diacritics` et `_fold()`) adaptée au corpus francophone de l’école.',
          'Dépôt git propre maintenant les PDF sources hors suivi de version et refusant toute clé facturante dans le zip distribué.',
        ],
        verification:
          'Le package `keyless` bloque à la construction la présence de clés API payantes et toutes les latences mesurées proviennent d’exécutions locales sur le corpus FTS5 réel.',
      },
    },
    cse: {
      en: {
        context:
          'Standard intrusion detection notebooks routinely quote 99% overall accuracy while silently misclassifying scarce attack families such as Infilteration or SlowHTTPTest. This cascade re-runs all 5.0 GB of raw CSE-CIC-IDS2018 AWS CSVs end to end with calibrated thresholding and per-class evaluation.',
        steps: [
          ['01 · Raw CSV sanitisation', 'Cleaned and schema-aligned 6,320,003 flow records from raw CIC-IDS2018 dumps, eliminating infinite values, duplicates, and leaky timestamp/IP identifiers.'],
          ['02 · Feature selection & manifold check', 'Applied variance and mutual-information pruning alongside unsupervised checks (DBSCAN, KMeans, GMM evaluated by silhouette, ARI, NMI) confirming attack classes span multi-cluster shapes.'],
          ['03 · Stage A + Stage B cascade', 'Platt-calibrated XGBoost sentinel filters benign vs attack traffic, then hands flagged flows to Stage B (`0.99986` on 1,325,843 attack rows) running on CPU & RAPIDS GPU (`cuml`, `cupy`).'],
          ['04 · Stage C rare-attack specialization', 'Replaced blind SMOTE oversampling with tuned class weights so minority vectors retain precision without flooding false positives.'],
        ],
        highlights: [
          'Re-executed completely from the stored 5.0 GB raw dataset (6,320,003 flow records) rather than trusting stale cached notebook cells.',
          'Stage B attack classifier reaches 0.99986 across 1,325,843 attack rows; Stage C lifts rare-attack macro-F1 to 0.9350.',
          'Shipped calibrated threshold artifact (`stageA_threshold.pkl`) separating alert sensitivity tuning from raw model weights.',
          'Includes both CPU XGBoost scripts and accelerated RAPIDS (`cuml`, `cupy`) GPU equivalents.',
        ],
        verification:
          'Evaluation rejects vanity accuracy and explicitly exposes failure cases: under hard holdout distribution shift (`0.9821` accuracy), 169 of 176 `Infilteration` flows are still missed as benign (`0.0745` admitted gap), documented directly in `bench.md`.',
      },
      fr: {
        context:
          'Les études de détection d’intrusion affichent souvent plus de 99 % d’exactitude globale tout en ignorant les attaques rares. Cette cascade en trois étages ré-exécute intégralement les 5,0 Go de CSV bruts CSE-CIC-IDS2018 avec calibration probabiliste et évaluation stricte par classe.',
        steps: [
          ['01 · Nettoyage de 6,32 M de flux', 'Assainissement des 6 320 003 flux réseau bruts AWS CSE-CIC-IDS2018 avec suppression des valeurs infinies et des identifiants à fuite.'],
          ['02 · Sélection & audit non supervisé', 'Filtrage par variance et information mutuelle complété par DBSCAN / KMeans / GMM (silhouette, ARI, NMI) démontrant l’hétérogénéité des classes.'],
          ['03 · Cascade XGBoost calibrée', 'Étage A sentinelle calibrée (Platt) suivi de l’Étage B classifieur (`0,99986` sur 1 325 843 attaques) sur CPU et GPU RAPIDS (`cuml`, `cupy`).'],
          ['04 · Spécialisation attaques rares', 'Étage C par pondération de classes remplaçant SMOTE afin d’atteindre 0,9350 de macro-F1 sur les attaques minoritaires.'],
        ],
        highlights: [
          'Chaîne complète ré-exécutée depuis les 5,0 Go de CSV stockés sans reprise de sorties figées.',
          'Score de 0,99986 à l’Étage B et 0,9350 macro-F1 à l’Étage C sur les vecteurs minoritaires.',
          'Seuil décisionnel calibré exporté (`stageA_threshold.pkl`) pour ajuster le taux d’alerte sans réentraînement.',
          'Scripts doubles CPU XGBoost et GPU RAPIDS prêts à reproduire.',
        ],
        verification:
          'L’évaluation assume explicitement ses limites dans `bench.md` : sous test difficile (`0,9821`), 169 flux `Infilteration` sur 176 demeurent classés bénins (écart documenté de 0,0745).',
      },
    },
    crypto: {
      en: {
        context:
          'CryptoMarket prototypes a deliberate hybrid Web2/Web3 e-commerce architecture where fast storefront queries stay in relational SQL while settlement guarantees run on-chain. The split keeps catalog browsing at millisecond speeds while preserving cryptographic auditability on checkout payouts.',
        steps: [
          ['01 · Express + MariaDB core', 'Five domain routers (`auth`, `products`, `orders`, `seller`, `admin`) back a 13-table MariaDB schema across 3,751 lines of application code.'],
          ['02 · Role auth & upload guards', 'Three user roles (buyer, seller, admin) authenticate over JWT + bcrypt (cost 10) while seller listings enforce up to 5 images via `multer.diskStorage`.'],
          ['03 · On-chain escrow contract', 'A 68-line Ethereum Solidity contract enforces checks-effects-interactions (updating internal balances before external transfer) and collects a 2% platform fee.'],
          ['04 · Event reconciliation daemon', 'A Node listener subscribes to on-chain `PaymentProcessed` events and reconciles transaction receipts back into off-chain MariaDB order states.'],
        ],
        highlights: [
          'Measured `/api/products` read latency at 2.8–6.4 ms on loopback over the 13-table MariaDB pool.',
          'Compact 68-line Solidity contract audited against re-entrancy via strict state write before external call.',
          'Automatic Node event bridge synchronizes smart-contract settlements with web order fulfillment without manual verification.',
          'Role separation isolates buyer checkout, seller inventory uploads, and admin moderation behind middleware guards.',
        ],
        verification:
          'All write routes use parameterized queries (`mysql2` pools) and bcrypt cost-10 digests (`0` plaintext credentials). Smart contract settlement paths and loopback API timings were exercised via automated Playwright and endpoint check suites.',
      },
      fr: {
        context:
          'CryptoMarket sépare délibérément la navigation rapide en base relationnelle (Web2) du règlement vérifiable sur blockchain (Web3). Le catalogue conserve des temps de réponse de quelques millisecondes tandis que les paiements appliquent une logique contractuelle immuable.',
        steps: [
          ['01 · API Express & MariaDB', 'Cinq routeurs Express (`auth`, `products`, `orders`, `seller`, `admin`) reliés à un schéma MariaDB de 13 tables (3 751 lignes).'],
          ['02 · Authentification & médias', 'Trois rôles (acheteur, vendeur, admin) protégés par JWT et bcrypt (coût 10), avec dépôt d’images limité via `multer`.'],
          ['03 · Contrat Solidity de règlement', 'Smart contract de 68 lignes appliquant la commission plateforme de 2 % selon le modèle checks-effects-interactions.'],
          ['04 · Réconciliation événementielle', 'Écouteur Node capturant l’événement `PaymentProcessed` pour valider automatiquement la commande correspondante en base.'],
        ],
        highlights: [
          'Latence de `/api/products` mesurée entre 2,8 et 6,4 ms en local sur l’architecture MariaDB.',
          'Contrat Solidity de 68 lignes prémuni contre la ré-entrance par mise à jour d’état préalable à l’appel externe.',
          'Synchronisation automatisée entre confirmation blockchain et statut de commande côté interface React.',
          'Isolation nette des droits acheteur, vendeur et administrateur vérifiée par tests Playwright.',
        ],
        verification:
          'Requêtes SQL paramétrées sur l’ensemble des 5 routeurs et hachage bcrypt coût 10. L’enchaînement complet panier-paiement-réconciliation a été validé en boucle locale par tests automatisés.',
      },
    },
    fixproof: {
      en: {
        context:
          'Traditional DAST scanners flood developers with false positives on external URLs and stop after reporting the first bug, leaving no structured way to verify whether a patch actually closed the vulnerability. FixProof acts like a stateful security unit-test CLI that discovers, exploits safely on loopback, persists the proof, and re-runs after code changes.',
        steps: [
          ['01 · Loopback guard & crawl', 'The hostname guard (`guard.py`) resolves target domains and aborts anything outside `127.0.0.1` / `::1`; Playwright headless Chromium crawls SPA routes into a structured `AttackSurface`.'],
          ['02 · Passive & active probes', 'Passive modules audit HTTP security headers, cookies (`HttpOnly`/`SameSite`), and missing CSRF tokens; active modules inject harmless SQLi and XSS payloads.'],
          ['03 · Three-state XSS confirmation', '`checks/xss.py` distinguishes encoded reflection (`INFO`), unescaped raw HTML injection (`HIGH`), and verified runtime JS dialog execution in Chromium (`CONFIRMED`).'],
          ['04 · Stateful patch retesting', 'Verified vectors save into `.fixproof/` session state so re-running after a fix emits clear `FIXED`, `STILL_VULNERABLE`, or `NOT_REPRODUCIBLE` verdicts.'],
        ],
        highlights: [
          '51 pytest tests across `guard`, `xss`, `sqli`, `surface_mapper`, session persistence, and retest replay pass in 8.27 s.',
          'Crawler & attack-surface mapping code (`surface_mapper.py`) reaches 99% line test coverage.',
          'Typed Pydantic models (`GuardResult`, `TestCase`, `AttackSurface`) ensure every verdict is schema-validated.',
          'Three-state Chromium dialog confirmation eliminates guesswork between safe HTML reflection and executable XSS.',
        ],
        verification:
          'Every single scan assertion passes through the loopback allowlist (`127.0.0.1` / `::1`), guaranteeing external hosts cannot be targeted. Total suite coverage is intentionally 31% focused specifically on parser, crawler, and verdict boundaries where subtle regressions hide.',
      },
      fr: {
        context:
          'Les scanners DAST classiques génèrent de nombreux faux positifs sans vérifier que le correctif appliqué par le développeur corrige véritablement la faille. FixProof agit comme un test unitaire de sécurité à état : il explore en local, prouve la faille, sauvegarde le vecteur et rejoue l’attaque après correction.',
        steps: [
          ['01 · Garde-fou local & crawl SPA', '`guard.py` bloque toute cible hors `127.0.0.1` / `::1` puis Chromium headless (Playwright) cartographie les routes SPA (`AttackSurface`).'],
          ['02 · Contrôles passifs & actifs', 'Vérification des en-têtes HTTP, attributs cookies et jetons CSRF suivie de sondes SQLi et XSS non destructives.'],
          ['03 · Verdict XSS à 3 états', '`checks/xss.py` sépare réflexion encodée, réflexion brute dangereuse et exécution JavaScript confirmée via interception de boîte de dialogue.'],
          ['04 · Re-test différentiel après patch', 'Persistance des cas confirmés dans `.fixproof/` permettant de rejouer le vecteur exact et conclure `FIXED`, `STILL_VULNERABLE` ou `NOT_REPRODUCIBLE`.'],
        ],
        highlights: [
          'Suite de 51 tests pytest validée en 8,27 s sur les modules d’analyse, session et re-test.',
          'Couverture à 99 % du code du module `surface_mapper` chargé d’extraire formulaires et points d’entrée.',
          'Modèles stricts Pydantic (`GuardResult`, `TestCase`, `AttackSurface`) garantissant des sorties typées.',
          'Rapports hors ligne échappés en HTML via Jinja2 et interface terminal Typer / Rich.',
        ],
        verification:
          'Le blocage strict sur la boucle locale (`127.0.0.1` / `::1`) est affirmé dans chaque test. La couverture globale de 31 % est concentrée sur les modules critiques de filtrage, d’extraction et de re-jeu.',
      },
    },
    gameverse: {
      en: {
        context:
          'GameVerse Academy was engineered to show how a vanilla Java EE web monolith (no Spring Security crutches) can defend authentication, sessions, file uploads, and templated output down to every servlet filter, while still compiling into a single double-clickable portable server JAR.',
        steps: [
          ['01 · MVC++ servlet architecture', 'Thirteen HTTP servlets route requests through dedicated service validators to JDBC DAO repositories backed by SQLite (portable) and MariaDB/H2 drivers bundled inside the 30.8 MB fat JAR.'],
          ['02 · Password & session hardening', 'Passwords hash with PBKDF2-HMAC-SHA256 (310,000 iterations over 32-byte random salts, constant-time compare); login invalidates pre-auth sessions before minting fresh IDs and auto-upgrades legacy hashes.'],
          ['03 · Global filter & query safety', '`@WebFilter("/*") SecurityFilter` injects CSP, `X-Frame-Options`, `nosniff`, HTML entity escaping, blocks direct `.jsp` access, and enforces `403` JSON/HTML denials on `/AdminController`.'],
          ['04 · Upload containment & packaging', 'Mod submissions enforce size limits (10 MB images / 500 MB archives), MIME type checks, extension allowlists rejecting `.svg` and `.jsp.zip` double extensions, built into JAR/WAR by Maven Shade.'],
        ],
        highlights: [
          'Single 30.8 MB portable JAR boots embedded Apache Tomcat 9.0.104 on port 8080 with SQLite/MariaDB/H2 built in.',
          '310,000-round salted PBKDF2-HMAC-SHA256 authentication with transparent legacy credential upgrade on next sign-in.',
          'Verified on the live JAR: catalogue pages render in 15–34 ms and a 17.7 MB mod archive streams in 117 ms.',
          'Zero `createStatement()` calls anywhere across repositories — every SQL query is strictly parameterized.',
        ],
        verification:
          'Security controls were tested directly against the compiled fat JAR: unauthenticated requests to `/AdminController` return HTTP `403` via `error403.jsp` instead of leaking redirects, and a custom webfont packaging bug caught in AI agent review was traced and patched cleanly (`commit 8551f2a`).',
      },
      fr: {
        context:
          'GameVerse Academy démontre comment une architecture Java EE classique (sans framework de sécurité lourd) peut sécuriser l’authentification, les sessions, les téléversements et le rendu JSP de bout en bout, tout en s’exécutant depuis un unique JAR portable.',
        steps: [
          ['01 · Architecture MVC++ & Tomcat embarqué', 'Treize servlets acheminent les requêtes vers une couche service et des dépôts DAO/JDBC supportant SQLite, MariaDB et H2 dans un JAR de 30,8 Mo.'],
          ['02 · Mots de passe & fixation de session', 'Hachage PBKDF2-HMAC-SHA256 à 310 000 itérations sur sel de 32 octets avec migration automatique à la connexion et régénération stricte de l’ID de session.'],
          ['03 · Filtre global de sécurité', '`@WebFilter("/*") SecurityFilter` applique CSP, `X-Frame-Options`, `nosniff`, bloque l’accès direct aux JSP et renvoie `403` sur `/AdminController`.'],
          ['04 · Contrôle strict des fichiers & Maven', 'Limites multipart (10 Mo images / 500 Mo archives), vérification MIME, blocage des extensions doubles (`.jsp.zip`) et SVG refusé.'],
        ],
        highlights: [
          'Exécutable portable de 30,8 Mo embarquant Tomcat 9.0.104 sans installation de serveur externe.',
          'Performances mesurées sur le JAR : 15–34 ms pour les pages catalogue et 117 ms pour le téléchargement d’un mod de 17,7 Mo.',
          'Aucune instruction `createStatement()` dans les dépôts : 100 % de requêtes préparées.',
          'Défense contre la fixation de session, XSS réfléchi/stocké, CSRF et exécution de shells web par téléversement.',
        ],
        verification:
          'Vérifié sur le JAR exécuté : l’accès non autorisé à `/AdminController` retourne bien un statut HTTP 403 (`error403.jsp`) sans redirection, et un défaut de police manquante issu d’une session agent a été diagnostiqué et corrigé (`commit 8551f2a`).',
      },
    },
    kids: {
      en: {
        context:
          'Kids’ Garden is a bilingual early-learning web portal combining Laravel 12 server-rendered curriculum CRUD for educators with static client mini-games (letters, numbers, colors, audio playback) styled on a customized Bootstrap 5 Sass theme.',
        steps: [
          ['01 · Domain schema & migrations', 'Laravel 12 database migrations (`database/migrations/*.php`) model 25 letters, 21 numbers, 6 colors, and lessons with seeded admin roles (`AdminUserSeeder`).'],
          ['02 · Admin auth & CRUD validation', 'Role-gated `AdminMiddleware` protects `/admin` management forms, enforcing audio upload rules (`mimes:mp3,wav`, max 1 MB, cascading file cleanup on delete) and difficulty bounds.'],
          ['03 · JSON content feeds', 'Public routes serve lightweight feeds (`/api/letters`, `/api/numbers`, `/api/colors`, `/api/check-auth`) linking the Laravel backend directly to interactive client pages.'],
          ['04 · Interactive mini-games UI', 'Four vanilla JS games (Memory Match, Spelling Bee, Math Whiz, Animal Sounds) and click-to-hear pronunciation run inside responsive Sass/Vite templates.'],
        ],
        highlights: [
          'Complete PHP 8.2 / Laravel 12 CRUD + auth scaffold built with Sass-customized Bootstrap 5 compiled via Vite 6.',
          'Cascading storage cleanup deletes orphan MP3/WAV pronunciation files cleanly whenever a letter or record is removed.',
          'Measured on local built-in PHP server: `/api/numbers` responds in 0.337 s and `/lessons` renders in 0.697 s including full framework bootstrap.',
          'Four distinct client mini-games paired with synchronized JSON lesson feeds across 52 learning items.',
        ],
        verification:
          'All timings and validator rules were verified directly against `routes/web.php` and `AdminController::addLetter`. Honest caveat: the repository’s `tests/` folder contains only the stock Laravel `ExampleTest.php` (`assertStatus(200)`) — dedicated behavioral test coverage was not written here.',
      },
      fr: {
        context:
          'Kids’ Garden est une plateforme éducative Laravel 12 dédiée aux jeunes enfants, associant un back-office administrateur complet (gestion des lettres, chiffres, couleurs et sons) à quatre mini-jeux interactifs côté navigateur.',
        steps: [
          ['01 · Modélisation & migrations SQLite', 'Migrations Laravel structurant 25 lettres, 21 chiffres, 6 couleurs et leçons avec initialisation de rôle administrateur (`AdminUserSeeder`).'],
          ['02 · Administration & validation médias', 'Middleware `AdminMiddleware` protégeant `/admin` avec validation audio stricte (`mp3, wav`, 1 Mo max) et suppression associée sur le disque public.'],
          ['03 · Flux JSON de contenu', 'Routes `/api/letters`, `/api/numbers`, `/api/colors` et `/api/check-auth` alimentant les activités côté client.'],
          ['04 · Mini-jeux & thèmes Sass', 'Quatre mini-jeux JavaScript (Memory Match, Spelling Bee, Math Whiz, Animal Sounds) stylés via Bootstrap 5 et compilés par Vite 6.'],
        ],
        highlights: [
          'Architecture complète PHP 8.2 / Laravel 12 avec thème Bootstrap 5 personnalisé par variables Sass (`_variables.scss`).',
          'Suppression automatique des fichiers audio sur `Storage::disk(\'public\')` lors du retrait d’une fiche.',
          'Latences mesurées sur serveur local PHP : `/api/numbers` en 0,337 s et `/lessons` en 0,697 s amorçage complet inclus.',
          '52 contenus pédagogiques répartis entre quatre jeux d’éveil interactifs.',
        ],
        verification:
          'Les contrôles de validation et temps de réponse sont mesurés directement sur le dépôt. Limite transparente : seuls les tests `ExampleTest.php` générés par défaut sont présents dans `tests/`, sans suite de tests fonctionnels personnalisés.',
      },
    },
    ise: {
      en: {
        context:
          'During the Data Digital Maroc internship, onboarding engineers needed a single practical reference bridging abstract AAA concepts with concrete Cisco ISE topologies, persona roles, and packet-level RADIUS/802.1X failure modes observed in real labs.',
        steps: [
          ['01 · Protocol & AAA foundation', 'Deconstructs Authentication, Authorization, and Accounting mechanics across RADIUS, TACACS+, EAP, and MAB packet exchanges rather than treating NAC as a black box.'],
          ['02 · Multi-persona EVE-NG lab', 'Deployed Cisco ISE split across Policy Administration (PAN), Policy Service (PSN), and Monitoring & Troubleshooting (MnT) personas inside an EVE-NG virtual topology.'],
          ['03 · End-to-end access flows', 'Walks step-by-step packet handshakes across three distinct onboarding scenarios: wired 802.1X + dynamic VLAN assignment, wireless WPA2-Enterprise, and remote VPN termination.'],
          ['04 · Architecture & market matrix', 'Compares 4 Cisco ISE deployment models side by side and evaluates 7 competing NAC solutions on protocol support, licensing, and operational footprint.'],
        ],
        highlights: [
          '19-page lab-ready engineering manual (776 KB PDF) authored directly from hands-on EVE-NG and Packet Tracer troubleshooting.',
          'Traces RADIUS and 802.1X handshakes packet-by-packet in Wireshark (`network.pkt`), highlighting MAB fallback triggers and TACACS+ device admin separation.',
          'Covers dynamic VLAN ID push via RADIUS Access-Accept attributes for least-privilege wired switchport segmentation.',
          'Includes 4 deployment models and a 7-product NAC comparison table built for technical architecture reviews.',
        ],
        verification:
          'Every protocol message diagram and troubleshooting step mirrors actual EVE-NG console outputs, ISE Live Logs, and Wireshark packet captures recorded during the July–August 2025 internship rather than vendor marketing summaries.',
      },
      fr: {
        context:
          'Réalisé durant le stage chez Data Digital Maroc, ce guide de référence de 19 pages comble le fossé entre la théorie AAA/NAC et l’exploitation réelle de Cisco ISE en laboratoire : personas, échanges RADIUS/802.1X capturés paquet par paquet et modèles de déploiement.',
        steps: [
          ['01 · Fondamentaux AAA & protocoles', 'Découpe précise des échanges RADIUS, TACACS+, EAP et MAB pour comprendre chaque décision de contrôle d’accès réseau.'],
          ['02 · Déploiement ISE sous EVE-NG', 'Configuration des trois personas PAN, PSN et MnT sur labo virtuel avec séparation de l’administration d’équipements sur TACACS+.'],
          ['03 · Traçage des 3 flux d’accès', 'Analyse détaillée bout en bout des connexions filaires (802.1X avec repli MAB et VLAN dynamique), Wi-Fi et VPN.'],
          ['04 · Comparatif & architectures', 'Mise en parallèle de 4 modèles de déploiement ISE et grille comparative de 7 solutions NAC du marché.'],
        ],
        highlights: [
          'Document technique complet de 19 pages (776 Ko) directement exploitable pour l’onboarding d’équipe réseau.',
          'Vérification des trames RADIUS/802.1X dans Wireshark (`network.pkt`) et diagnostic des rejets dans les logs AAA.',
          'Attribution dynamique de VLAN via réponse RADIUS pour imposer la segmentation au niveau du port switch.',
          'Topologies reproductibles accompagnées de 4 schémas Cisco Packet Tracer.',
        ],
        verification:
          'Chaque échange protocolaire et cas de panne documenté repose sur les captures Wireshark et journaux ISE Live Logs relevés durant le stage d’été 2025.',
      },
    },
    raxag: {
      en: {
        context:
          'Network integration teams provisioning Raisecom switches manually transcribed VLANs, IPs, LLDP uplinks, and interface descriptions from dozens of raw CLI dumps into spreadsheets — risking human errors and accidentally leaking cleartext TACACS+ keys in shared files. raxag automates the entire workflow into one right-click Windows executable.',
        steps: [
          ['01 · One-click Explorer / n8n ingest', 'Operators right-click any folder of `show running-config` dumps via an Inno Setup Explorer context verb (or feed folders through Docker Compose + n8n pipeline orchestration).'],
          ['02 · Multi-dialect CLI & LLDP parser', 'Nine modular Python services parse two switch CLI dialects, normalize bandwidth/service attributes, and stitch AGG-to-access parent topologies via strict remote-port LLDP matching.'],
          ['03 · Ten-pattern secret redaction', 'Before exporting any row, a mandatory redaction pass detects and strips 10 credential patterns including clear-text TACACS+ shared secrets and device enable passwords.'],
          ['04 · Packaged deliverables & manifest', 'Writes two formatted Excel provisioning workbooks, two copy-paste HTML operator sheets, and crash-resilient manifest tracking across every run.'],
        ],
        highlights: [
          'Processes 17 real switch configuration dumps into 1,794 verified provisioning rows in 2.62 s median runtime.',
          'Compiled from 9 Python services into standalone `raxag.exe` (248 files, 113.2 MB PyInstaller onedir) wrapped cleanly with an Inno Setup Windows installer.',
          'Backed by 629 green automated checks across five test suites plus an English/French user guide bundled directly inside the build.',
          'Ten-pattern secret scrubber prevents TACACS+ and CLI passwords from ever leaving the workstation in shared workbooks.',
        ],
        verification:
          'All parser outputs, LLDP topology links, and secret redaction rules are regression-tested by 629 pytest checks across real scrubbed Raisecom CLI dialects and multi-vendor captures while maintaining confidentiality of operator client archives.',
      },
      fr: {
        context:
          'L’intégration d’équipements réseau Raisecom imposait une saisie manuelle fastidieuse depuis les captures `show running-config` vers Excel, avec un risque élevé d’erreurs topologiques et d’exposition de clés TACACS+ en clair. raxag automatise toute la chaîne en un clic Windows.',
        steps: [
          ['01 · Ingestion Explorer / n8n', 'Déclenchement direct depuis le menu contextuel Windows (Inno Setup) sur un dossier de captures CLI ou via pipeline Docker Compose / n8n.'],
          ['02 · Parseurs CLI & reconstruction LLDP', 'Neuf services Python extraient deux dialectes d’équipements et reconstruisent les liens agrégateur/accès par correspondance exacte des ports distants LLDP.'],
          ['03 · Suppression de secrets (10 motifs)', 'Passe de nettoyage systématique supprimant clés TACACS+ et mots de passe en clair avant toute écriture de livrable.'],
          ['04 · Livrables Excel, HTML & manifest', 'Génération de deux classeurs de provisioning, deux pages HTML prêtes à copier et d’un dossier d’exécution à manifest tolérant aux pannes.'],
        ],
        highlights: [
          'Traitement de 17 captures réelles produisant 1 794 lignes de provisioning en 2,62 s médian.',
          'Neuf services empaquetés dans `raxag.exe` (248 fichiers, 113,2 Mo) avec installeur Windows Inno Setup.',
          '629 tests automatisés au vert répartis sur cinq suites + guide bilingue EN/FR livré dans l’installeur.',
          'Orchestration Docker Compose reproductible reliant le contrôleur n8n aux services de parsing.',
        ],
        verification:
          'Validé sur 629 contrôles automatisés couvrant dialectes CLI, correspondance LLDP et caviardage des secrets sans divulguer aucune configuration client réelle.',
      },
    },
    cloud: {
      en: {
        context:
          'Five-session empirical modeling study evaluating AWS EC2 spot-price behavior from noisy billing exports. Rather than trusting inline notebook display metrics, the full feature-engineering and regression ladder was extracted into a reproducible standalone benchmark script and cross-checked independently in IBM SPSS.',
        steps: [
          ['01 · Dataset sanitisation', 'Cleaned 294,183 raw EC2 spot pricing records down to 294,086 clean rows (`ec2_final_clean.csv`) across instance families, applying `log(price)` target stabilization.'],
          ['02 · Feature engineering & correlation audit', 'Engineered 10–11 predictive columns and inspected correlation matrices to prune collinear variables before training.'],
          ['03 · Regression ladder & 5-fold CV', 'Compared linear, polynomial, 100-tree random forest, and deep gradient boosted models under a deterministic 80/20 split and 5-fold cross-validation (`cloud_price_bench.py`).'],
          ['04 · Cross-tool SPSS verification', 'Exported Sessions 1–3 into 7 `.spv` IBM SPSS Statistics documents validating histograms, boxplots, linear slopes, and ANOVA tables outside Python.'],
        ],
        highlights: [
          '100-tree Random Forest achieves R² 0.8347 in 15.07 s on the 80/20 split versus 0.5581 linear baseline (5-fold CV settles at 0.8239).',
          'Honest benchmark trade-off: a deeper gradient boosted regressor required 80 s training time for zero accuracy gain over Random Forest.',
          'Re-executed standalone Python script (`model_run.json`, packaged into a 10.0 MB `.exe`) matches stored notebook R² within ~0.004.',
          'Dual verification across Python scikit-learn pipelines and 7 signed IBM SPSS `.spv` statistical output packs.',
        ],
        verification:
          'All R², RMSE, and MAE numbers derive from deterministic seeded runs over `ec2_final_clean.csv` rather than unverified cells, explicitly documenting where heavier boosting compute stops yielding predictive returns.',
      },
      fr: {
        context:
          'Étude empirique en cinq séances modélisant la tarification des instances AWS EC2 spot. Pour garantir la reproductibilité au-delà des sorties figées du notebook, toute l’échelle de régressions a été extraite dans un script autonome vérifié en parallèle sous IBM SPSS Statistics.',
        steps: [
          ['01 · Nettoyage de 294 183 lignes', 'Assainissement de l’export EC2 brut vers 294 086 observations valides (`ec2_final_clean.csv`) avec stabilisation logarithmique `log(price)`.'],
          ['02 · Ingénierie & matrice de corrélation', 'Construction de 10 variables prédictives après élimination des attributs redondants par matrice de corrélation.'],
          ['03 · Échelle de régression & validation croisée', 'Comparaison linéaire, polynomiale, Random Forest (100 arbres) et gradient boosting sur séparation 80/20 fixe et CV 5 plis (`cloud_price_bench.py`).'],
          ['04 · Contre-vérification sous SPSS', 'Contrôle hors Python des séances 1–3 via 7 fichiers `.spv` IBM SPSS (histogrammes, boîtes à moustaches, ANOVA, régressions).'],
        ],
        highlights: [
          'Random Forest (100 arbres) obtient R² 0,8347 en 15,07 s (contre 0,5581 linéaire) et 0,8239 en validation croisée 5 plis.',
          'Constat de rentabilité calcul : un boosting profond consomme 80 s sans surpasser Random Forest.',
          'Script autonome (compilé en exécutable de 10,0 Mo) concordant à ~0,004 R² près avec le notebook livré.',
          'Double validation rigoureuse entre Python scikit-learn et 7 rapports statistiques `.spv` sous SPSS.',
        ],
        verification:
          'Les scores R², RMSE et MAE sont issus de ré-exécutions déterministes à graine fixe sur `ec2_final_clean.csv`, documentant sans fard l’absence de gain des modèles coûteux.',
      },
    },
    pentest: {
      en: {
        context:
          'Security learners and small dev teams often struggle to wire multi-tool recon, web scanning, exploit verification, and client-grade reporting into one repeatable flow. Pentest Agent wraps modular scanner and exploit tools behind a Flask web runner and an optional LangChain ReAct planner that remains completely reproducible offline.',
        steps: [
          ['01 · Reconnaissance & web scan', 'Pipeline orchestrates modular `recon.py` and `scanner.py` stages enumerating ports, HTTP headers, endpoints, and injectable parameters across local targets.'],
          ['02 · Optional LangChain ReAct planning', 'Exposes four structured `@tool` wrappers (recon, scan, exploit, report) driven by a LangChain agent loop — cleanly toggleable OFF for deterministic offline runs.'],
          ['03 · Exploit replay & pcap trace', '`exploit.py` fires targeted XSS, error/time-based SQLi, and command-injection checks against the bundled mock vulnerable target with Wireshark packet verification (`network.pkt`).'],
          ['04 · Multi-format reporter & exe bundle', 'Compiles scored PDF, HTML, and JSON pentest reports via Jinja2 templates and bundles dashboard, target, and runner into one 34.1 MB PyInstaller executable (1,634 LOC).'],
        ],
        highlights: [
          'Packaged into one self-contained 34.1 MB Windows `.exe` bundling Flask dashboard (`/api/run`, `/api/report`), mock vulnerable app, and reporter.',
          'Deterministic offline mock run detects 5 real findings ending at a weighted risk score of 82/100 across PDF, HTML, and JSON reports.',
          'Confirmable HTTP exploit proofs captured cleanly in `report_self_xss.html` and `live_run.json` without touching external hosts.',
          '4 automated pytest checks verify scanner output parsing and detector assertions.',
        ],
        verification:
          'Safety guardrails keep all probes targeted at the bundled loopback mock target while keeping external LLM calls opt-in (disabled in the shipped package) so every finding and 82/100 score reproduces deterministically offline.',
      },
      fr: {
        context:
          'Relier la reconnaissance réseau, le scan applicatif, la confirmation d’exploitation et la génération de rapports professionnels demande souvent un outillage disparate. Pentest Agent unifie ces étapes derrière un tableau de bord Flask et une boucle ReAct LangChain optionnelle.',
        steps: [
          ['01 · Reconnaissance & énumération', 'Modules `recon.py` et `scanner.py` recensant en-têtes HTTP, chemins cachés et paramètres vulnérables sur cibles locales.'],
          ['02 · Orchestration LangChain optionnelle', 'Quatre décorateurs `@tool` (recon, scan, exploit, report) pilotables par agent ReAct — désactivés par défaut pour une reproductibilité hors ligne totale.'],
          ['03 · Confirmation d’exploitation & traces', '`exploit.py` valide XSS réfléchi, SQLi temporelle et injection de commandes sur la cible simulée incluse avec inspection pcap (`network.pkt`).'],
          ['04 · Rapports multi-formats & .exe', 'Génération de rapports PDF, HTML et JSON pondérés par score de risque via Jinja2 dans un exécutable unique de 34,1 Mo (1 634 lignes).'],
        ],
        highlights: [
          'Exécutable Windows autonome de 34,1 Mo réunissant l’interface Flask (`/api/run`, `/api/report`), la cible factice et le générateur.',
          'Exécution hors ligne de bout en bout produisant 5 vulnérabilités confirmées (score de risque 82/100) en PDF, HTML et JSON.',
          'Preuves HTTP exploitables consignées dans `report_self_xss.html` et `live_run.json`.',
          'Quatre tests pytest automatisés validant le parsing des outils et la détection.',
        ],
        verification:
          'Toutes les attaques de preuve ciblent exclusivement l’application vulnérable locale fournie ; l’étape LLM demeure désactivée dans le binaire distribué pour assurer une exécution hors ligne reproductible.',
      },
    },
  };
})();
