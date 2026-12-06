/* Tailored ATS PDF CV maker — clean multi-bullet generator supporting View-priority and Pinned-only exports. */
(() => {
  'use strict';

  const ALWAYS_SKILLS = [
    'python',
    'sql',
    'javascript',
    'build-release-git',
    'docker-reproducible',
    'rest-api-design',
    'auth-access-control',
    'hardening-guardrails',
    'automated-testing',
    'bilingual-working-fr-en',
  ];

  /* Authentic engineering & experience bullets sourced directly from CV Master & verified portfolio artefacts */
  const WORK_BULLETS = {
    raxag: {
      en: [
        'Turned raw Raisecom and OLT CLI captures into the team\'s provisioning workbook via a two-dialect Python parser across 120+ scripts.',
        'Rebuilt AGG-to-access network topology from LLDP neighbors with strict remote-port matching and live configuration truth checks.',
        'Detected clear-text TACACS+ keys and device passwords in shared archives and shipped an automated secret-stripping sanitizer.',
        'Packaged 9 network integration services into Raxag (standalone Windows .exe) verified with 629 automated tests and a 16-page bilingual guide.',
        'Fed the client supervision platform with structured LLDP and SNMP v2c interface descriptions aligned to operator naming standards.',
      ],
      fr: [
        'Captures CLI brutes transformées en classeur d\'intégration via un parseur Python multi-dialectes sur plus de 120 scripts.',
        'Topologie agrégateur / switch d\'accès reconstruite par LLDP avec correspondance stricte des ports distants et vérification réelle.',
        'Détection de clés TACACS+ et mots de passe en clair dans les archives partagées et déploiement d\'un filtre de suppression des secrets.',
        'Empaquetage de 9 services d\'intégration dans Raxag (.exe Windows) validé par 629 tests et un guide technique bilingue de 16 pages.',
        'Alimentation de la supervision client avec descriptions d\'interfaces LLDP et SNMP v2c conformes à la nomenclature opérateur.',
      ],
    },
    ise: {
      en: [
        'Deployed Cisco ISE on an EVE-NG lab (PAN, PSN, and MnT personas) to centralize AAA across wired, wireless, and VPN access.',
        'Configured 802.1X access policies with MAB fallback and dynamic VLAN assignment enforcing least-privilege network segmentation.',
        'Diagnosed RADIUS authentication drops by dissecting EAP exchanges and ISE Live Logs inside Wireshark and Packet Tracer.',
        'Authored the team\'s Cisco ISE onboarding manual covering wired/wireless/VPN flows, personas, deployment models, and 4 Packet Tracer topologies.',
      ],
      fr: [
        'Déploiement de Cisco ISE sur labo EVE-NG (personas PAN, PSN, MnT) pour centraliser l\'AAA sur les accès filaires, Wi-Fi et VPN.',
        'Configuration des politiques 802.1X avec repli MAB et attribution dynamique de VLAN pour appliquer une segmentation au moindre privilège.',
        'Diagnostic des rejets RADIUS par analyse des trames EAP et des journaux AAA sous Wireshark et Cisco Packet Tracer.',
        'Rédaction du guide technique d\'onboarding Cisco ISE couvrant flux filaires/Wi-Fi/VPN, personas et 4 topologies Packet Tracer.',
      ],
    },
    litmus: {
      en: [
        'Built the Angular 22 / TypeScript single-page application for AI-text detection, detector leaderboard ranking, key health, and history.',
        'Developed the offline Flask 3 / SQLite API exposing 40+ REST endpoints with admin/user session roles and encrypted third-party API keys at rest.',
        'Benchmarked 48 detectors over a 48-text human/AI corpus (1,090 scored verdicts, 0.7972 pooled accuracy) tracking accuracy alongside refusal coverage.',
        'Implemented 3 credential-free n8n detection workflows with request/response parity against the native backend.',
        'Delivered multi-service Docker Compose deployment and standalone PyInstaller Windows builds backed by backend tests and Vitest + jsdom suites.',
      ],
      fr: [
        'Développement de la SPA Angular 22 / TypeScript pour la détection de texte IA, classement comparatif des modèles et gestion des clés.',
        'Conception du back-end hors ligne Flask 3 / SQLite exposant 40+ endpoints REST avec rôles session et chiffrement des clés API au repos.',
        'Benchmark de 48 détecteurs sur un corpus de 48 textes (1 090 verdicts scorés, 0,7972 de précision globale) mesurant précision et couverture.',
        'Développement de 3 workflows n8n sans secrets stockés, à parité fonctionnelle prouvée avec l\'API native.',
        'Livraison via Docker Compose et exécutable Windows PyInstaller autonome, couverts par tests backend et Vitest + jsdom.',
      ],
    },
    esi: {
      en: [
        'Built the Django 5 / DRF archive indexing 1,403 ESI course documents into 19,646 passages across five engineering tracks.',
        'Implemented four-tier grounded answering: PostgreSQL/SQLite tables first (0.056 s FAQ), BM25 SQLite FTS5 index second, LLM fallback last (13–85 ms reads).',
        'Developed the React 18 (Vite + Router) frontend with abortable useApi / useChat hooks for instant filter and conversational query handling.',
        'Automated resumable, manifest-tracked corpus ingestion and strict key validation preventing billable external secrets from entering shared builds.',
        'Shipped both web deployment and runnable Windows executables (keyed and keyless variants) with repeatable corpus rebuild commands.',
      ],
      fr: [
        'Développement du back-end Django 5 / DRF indexant 1 403 documents de cours en 19 646 passages sur cinq filières ingénieur.',
        'Réponse ancrée à quatre niveaux : tables relationnelles (0,056 s FAQ), index plein texte BM25 SQLite FTS5, puis LLM en dernier recours (13–85 ms).',
        'Client React 18 (Vite + Router) doté de hooks useApi / useChat annulables pour la recherche documentaire et l\'assistant conversationnel.',
        'Synchronisation incrémentale suivie par manifest et validation stricte des clés refusant tout secret facturant dans les builds partagés.',
        'Livraison en plateforme web et exécutables Windows autonomes (versions avec/sans clé) avec reconstruction par ligne de commande.',
      ],
    },
    gameverse: {
      en: [
        'Engineered a Java EE MVC modding platform across 13 servlets, JSP views, DAO/JDBC persistence, and embedded Apache Tomcat packaged via Maven.',
        'Replaced legacy plaintext credentials with per-user salted PBKDF2-HMAC-SHA256 (310,000 iterations) upgrading legacy hashes transparently on login.',
        'Eliminated session fixation via session regeneration on sign-in and closed XSS/SQLi paths using prepared statements and context-aware escaping.',
        'Hardened multipart uploads with strict size quotas (10 MB images / 500 MB archives), MIME verification, extension allowlists, and double-extension blocking.',
        'Supported dual SQLite (portable) and MariaDB/SQL Server (production) drivers configured cleanly through environment variables.',
      ],
      fr: [
        'Conception d\'une plateforme Java EE MVC (13 servlets, JSP, couche DAO/JDBC sur Tomcat embarqué) packagée par Maven en exécutable.',
        'Remplacement des mots de passe en clair par PBKDF2-HMAC-SHA256 (310 000 itérations, sel unique) avec migration transparente à la connexion.',
        'Prévention de la fixation de session par régénération d\'ID et neutralisation XSS/SQLi par requêtes préparées et filtres globaux.',
        'Durcissement des téléversements par quotas (10 Mo / 500 Mo), contrôle MIME, liste blanche d\'extensions et blocage des doubles extensions.',
        'Support bi-mode SQLite portable et MariaDB / SQL Server configurable via variables d\'environnement.',
      ],
    },
    fixproof: {
      en: [
        'Built a loopback-only (127.0.0.1 / ::1) security re-test CLI performing 51 passive and active XSS/SQLi checks before and after patching.',
        'Designed a 3-state XSS verdict model (Info reflected, Dangerous raw reflection, Confirmed headless Chromium execution via Playwright).',
        'Implemented stateful patch verification saving vulnerable payloads under .fixproof/ to report FIXED, STILL_VULNERABLE, or NOT_REPRODUCIBLE.',
        'Rendered HTML-escaped Markdown/HTML/JSON audit reports via Jinja2 templates with Typer/Rich terminal tables and remediation diffs.',
      ],
      fr: [
        'Création d\'un outil CLI borné à 127.0.0.1 / ::1 exécutant 51 contrôles passifs et actifs XSS/SQLi avant et après correctif.',
        'Modèle de verdict XSS à 3 états allant jusqu\'à l\'exécution JavaScript réelle capturée sous Chromium headless (Playwright).',
        'Moteur de re-test à état enregistrant les charges confirmées pour valider le statut FIXÉ, ENCORE VULNÉRABLE ou NON REPRODUIT.',
        'Génération de rapports HTML/JSON échappés via Jinja2 avec tables Typer/Rich et preuves requête/réponse.',
      ],
    },
    pentest: {
      en: [
        'Built an automated pentest orchestration pipeline chaining nmap, WhatWeb, Nikto, ffuf, Nuclei, and SQLMap under LangChain ReAct planning.',
        'Added deterministic offline tool fallback so target reconnaissance, scanning, and reporting complete cleanly when external LLM APIs are absent.',
        'Verified reflected XSS and time-based SQL injection findings on sandboxed targets with reproduced HTTP proof, CVSS vector, and remediation.',
        'Generated consolidated PDF, HTML, and JSON reports from Jinja2 templates with weighted risk scoring across CRITICAL–INFO severities.',
        'Covered all scanner parsers and agent routing paths with automated pytest integration tests against a mock vulnerable service.',
      ],
      fr: [
        'Pipeline automatisé d\'audit offensif enchaînant nmap, WhatWeb, Nikto, ffuf, Nuclei et SQLMap piloté par boucle ReAct LangChain.',
        'Repli déterministe hors ligne garantissant l\'exécution complète de la reconnaissance et du rapport sans API externe.',
        'Confirmation de failles XSS et SQLi temporelles sur cibles locales avec preuve HTTP, score CVSS et recommandations.',
        'Production automatisée de rapports PDF, HTML et JSON via Jinja2 avec calcul du score de risque pondéré par sévérité.',
        'Couverture complète des parseurs et de l\'orchestration par tests pytest contre une cible vulnérable simulée.',
      ],
    },
    cse: {
      en: [
        'Engineered an end-to-end GPU-accelerated (RAPIDS cuML) IDS pipeline over 6,320,003 cleaned AWS CSE-CIC-IDS2018 network-flow records.',
        'Applied PCA dimensionality reduction (~73% feature compression under 1% accuracy loss) alongside four unsupervised clustering sanity checks.',
        'Trained Stage A Platt-calibrated XGBoost anomaly sentinel achieving 99.6% precision and 91.8% recall at threshold 0.91.',
        'Trained Stage B multi-class attack classifier across 45 features reaching 0.9997 accuracy (30 misclassifications across 1.26M test flows).',
        'Resolved Stage C rare-attack imbalance (0.9350 macro-F1; SlowHTTPTest F1 0.111 -> 1.000, FTP-BruteForce 0.333 -> 1.000).',
      ],
      fr: [
        'Chaîne ML accélérée sur GPU (RAPIDS cuML) traitant 6 320 003 flux réseau nettoyés issus du jeu AWS CSE-CIC-IDS2018.',
        'Réduction de dimension par ACP (~73 % de compression sous 1 % de perte) et analyse comparative par quatre méthodes non supervisées.',
        'Étage A : sentinelle XGBoost calibrée par Platt atteignant 99,6 % de précision et 91,8 % de rappel.',
        'Étage B : classifieur multi-classes sur 45 variables atteignant 0,9997 d\'exactitude (30 erreurs sur 1,26 M de flux).',
        'Étage C : traitement du déséquilibre de classes (0,9350 macro-F1 ; SlowHTTPTest et FTP-BruteForce portés à 1,000 de F1).',
      ],
    },
    crypto: {
      en: [
        'Engineered a hybrid Web2/Web3 multi-vendor marketplace with Express.js API (13 MariaDB tables, 3 roles: buyer/seller/admin) and React UI across 3,751 LOC.',
        'Secured auth and media uploads using bcrypt (cost 10) over JWT, parameterized queries, and strict upload validation.',
        'Implemented a 68-line Ethereum/Solidity settlement contract taking a 2% platform fee with a checks-effects-interactions pattern and Node PaymentProcessed listener.',
        'Benchmarked loopback catalog reads at 2.8–6.4 ms (/api/products) alongside automated Playwright/endpoint regression checks.',
      ],
      fr: [
        'Conception d\'une marketplace multi-vendeurs Web2/Web3 (API Express.js, 13 tables MariaDB, 3 rôles acheteur/vendeur/admin) et interface React sur 3 751 lignes.',
        'Sécurisation de l\'authentification par JWT et bcrypt (coût 10), requêtes SQL paramétrées et validation stricte des fichiers importés.',
        'Contrat Solidity de règlement (68 lignes) prélevant 2 % de commission et réconciliant l\'événement PaymentProcessed côté Node.',
        'Lecture catalogue mesurée à 2,8–6,4 ms sur boucle locale (/api/products) accompagnée de tests de régression automatisés.',
      ],
    },
    kids: {
      en: [
        'Built a Laravel 12 / PHP 8.2 server-rendered educational platform on Vite, Sass, Bootstrap 5, and SQLite serving 25 letters, 21 numbers, and 6 colors.',
        'Implemented role-checked administrative middleware, strict form request validation, and controlled image upload handling.',
        'Created four interactive client mini-games (Memory Match, Spelling Bee, Math Whiz, Animal Sounds) powered by three JSON content APIs.',
        'Verified framework response timings (/api/numbers 0.337 s, /lessons 0.697 s) alongside automated feature checks.',
      ],
      fr: [
        'Développement d\'une plateforme éducative Laravel 12 / PHP 8.2 (Vite, Sass, Bootstrap 5, SQLite) couvrant 25 lettres, 21 chiffres et 6 couleurs.',
        'Mise en place du middleware de rôle administrateur, validation stricte côté serveur et gestion sécurisée des médias.',
        'Développement de 4 mini-jeux interactifs (Memory, Orthographe, Calcul, Sons d\'animaux) alimentés par 3 flux JSON.',
        'Mesure des temps de réponse (/api/numbers 0,337 s, /lessons 0,697 s) avec couverture par tests fonctionnels.',
      ],
    },
    cloud: {
      en: [
        'Cleaned and normalized 294,183 raw AWS EC2 spot pricing rows down to 294,086 clean records modeled against log(price) over 10 engineered features.',
        'Evaluated linear-to-boosting regression ladders on an 80/20 split: Random Forest (100 trees) reached R² 0.8347 in 15.07 s vs 0.5581 linear.',
        'Verified generalization via 5-fold cross-validation (R² 0.8239) matching shipped notebook benchmarks within ~0.004 R².',
        'Cross-validated regression diagnostics in IBM SPSS Statistics alongside reproducible Docker artifacts and technical documentation.',
      ],
      fr: [
        'Nettoyage de 294 183 enregistrements AWS EC2 spot ramenés à 294 086 lignes exploitables sur 10 variables modélisant log(prix).',
        'Comparaison de modèles sur séparation 80/20 : Random Forest (100 arbres) atteint R² 0,8347 en 15,07 s contre 0,5581 en régression linéaire.',
        'Validation croisée à 5 plis confirmant R² 0,8239 (écart infime ~0,004 avec le notebook livré).',
        'Contre-vérification statistique sous IBM SPSS Statistics avec documentation technique et reproductibilité Docker.',
      ],
    },
  };

  /* the CV borrows the site's own package vocabulary rather than keeping a
     second set of names for the same seven shelves */
  function catLabel(cid, lang) {
    const c = (window.SITE.categories || []).find(x => x.id === cid);
    if (!c) return cid;
    const fr = (window.I18N && window.I18N.fr && window.I18N.fr.cats) || {};
    return lang === 'fr' ? (fr[cid] || c.name) : c.name;
  }

  const EXTRA_CP1252 = {
    0x20AC: 0x80, 0x201A: 0x82, 0x0192: 0x83, 0x201E: 0x84, 0x2026: 0x85,
    0x2020: 0x86, 0x2021: 0x87, 0x02C6: 0x88, 0x2030: 0x89, 0x0160: 0x8A,
    0x2039: 0x8B, 0x0152: 0x8C, 0x017D: 0x8E, 0x2018: 0x91, 0x2019: 0x92,
    0x201C: 0x93, 0x201D: 0x94, 0x2022: 0x95, 0x2013: 0x96, 0x2014: 0x97,
    0x02DC: 0x98, 0x2122: 0x99, 0x0161: 0x9A, 0x203A: 0x9B, 0x0153: 0x9C,
    0x017E: 0x9E, 0x0178: 0x9F,
  };

  function toCleanText(text) {
    return String(text || '')
      .replace(/→/g, '->')
      .replace(/←/g, '<-')
      .replace(/↗/g, '^')
      .replace(/×/g, 'x')
      .replace(/◆/g, '*')
      .replace(/\s+/g, ' ');
  }

  /* Pure-ASCII PDF string literal with octal escapes for WinAnsi bytes */
  function pdfStr(text) {
    const clean = toCleanText(text);
    let out = '(';
    for (let i = 0; i < clean.length; i++) {
      const code = clean.charCodeAt(i);
      let b = -1;
      if (code >= 32 && code <= 126) b = code;
      else if (code >= 0xA0 && code <= 0xFF) b = code;
      else if (EXTRA_CP1252[code] != null) b = EXTRA_CP1252[code];
      else b = 45;

      if (b === 40 || b === 41 || b === 92) {
        out += '\\' + String.fromCharCode(b);
      } else if (b >= 32 && b <= 126) {
        out += String.fromCharCode(b);
      } else {
        out += '\\' + b.toString(8).padStart(3, '0');
      }
    }
    out += ')';
    return out;
  }

  function slugify(s) {
    return String(s || 'full-profile')
      .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 42) || 'full-profile';
  }

  function buildModel(opts = {}) {
    const D = window.SITE;
    if (!D) throw new Error('SITE data missing');
    const lang = opts.lang === 'fr' ? 'fr' : 'en';
    const fr = (window.I18N && window.I18N.fr) || {};
    const skillsById = Object.fromEntries(D.skills.map(s => [s.id, s]));

    const workCount = {};
    D.projects.forEach(p => (p.skills || []).forEach(id => {
      workCount[id] = (workCount[id] || 0) + 1;
    }));

    const pinnedSet = new Set(Array.isArray(opts.pinnedIds) ? opts.pinnedIds : Array.from(opts.pinnedIds || []));
    const pinnedOnly = !!opts.pinnedOnly && pinnedSet.size > 0;

    const rawSel = Array.isArray(opts.selectedSkills)
      ? opts.selectedSkills
      : Array.from(opts.selectedSkills || []);

    const selList = [];
    const selSet = new Set();
    rawSel.forEach(id => {
      if (skillsById[id] && !selSet.has(id)) {
        selSet.add(id);
        selList.push(id);
      }
    });

    /* Collect all skills from pinned projects when Pinned mode is active */
    const pinnedSkillSet = new Set();
    if (pinnedOnly) {
      D.projects.forEach(p => {
        if (pinnedSet.has(p.id)) {
          (p.skills || []).forEach(sid => {
            if (skillsById[sid]) pinnedSkillSet.add(sid);
          });
        }
      });
    }

    const prioritySet = new Set([...selSet, ...pinnedSkillSet]);

    /* Focus skills (active view skills + pinned project skills if pinnedOnly) */
    const focusIds = [...selList];
    if (pinnedOnly) {
      D.skills
        .filter(s => pinnedSkillSet.has(s.id) && !selSet.has(s.id))
        .sort((a, b) => (workCount[b.id] || 0) - (workCount[a.id] || 0))
        .forEach(s => focusIds.push(s.id));
    }

    const focusSkills = focusIds.map(id => skillsById[id]).filter(Boolean);
    const coreSkills = ALWAYS_SKILLS
      .filter(id => !focusIds.includes(id) && skillsById[id])
      .map(id => skillsById[id]);

    /* Every skill the shelf carries prints on every CV, in every view. Presence
       is not something a view decides — a framework left off the page reads as
       not known — the only thing the picks change is which names print bold. */
    const includedIds = new Set(D.skills.map(s => s.id));

    const catOrder = ['languages', 'fullstack', 'ai', 'security', 'network', 'cloud', 'quality'];
    const catList = cid => D.skills
      .filter(s => s.cat === cid && includedIds.has(s.id))
      .sort((a, b) => {
        const ap = selSet.has(a.id) ? 2 : (prioritySet.has(a.id) ? 1 : 0);
        const bp = selSet.has(b.id) ? 2 : (prioritySet.has(b.id) ? 1 : 0);
        if (bp !== ap) return bp - ap;
        return (workCount[b.id] || 0) - (workCount[a.id] || 0) || a.name.localeCompare(b.name);
      });

    const skillGroups = catOrder.map(cid => {
      const list = catList(cid);
      return {
        id: cid,
        label: catLabel(cid, lang),
        names: list.map(s => s.name),
        items: list.map(s => ({ name: s.name, prio: prioritySet.has(s.id) })),
        esi: [],
      };
    }).filter(g => g.names.length > 0);

    function shapeWork(p, idx, defaultBulletCap) {
      const frProj = lang === 'fr' && fr.projects && fr.projects[p.id];
      const desc = (frProj && frProj.desc) || p.desc || '';
      const outLabel = (lang === 'fr' && fr.outputs && fr.outputs[p.output]) || p.output || '';
      const kindLabel = (lang === 'fr' && fr.kinds && fr.kinds[p.kind]) || p.kind || '';

      const pSkills = (p.skills || []).slice();
      const matched = [];
      const rest = [];
      pSkills.forEach(id => {
        const obj = skillsById[id];
        if (!obj) return;
        if (selSet.has(id)) matched.push(obj.name);
        else rest.push(obj.name);
      });
      const matchCount = matched.length;
      const pinned = pinnedSet.has(p.id);
      const score = (matchCount * 10) + (pinned ? 3 : 0);

      const bulletsBank = (WORK_BULLETS[p.id] && WORK_BULLETS[p.id][lang]) || [desc];
      const bulletLimit = pinnedOnly
        ? bulletsBank.length
        : (matchCount > 0 || pinned ? Math.min(bulletsBank.length, 4) : defaultBulletCap);

      return {
        id: p.id,
        name: p.name,
        kind: kindLabel,
        rawKind: p.kind,
        org: p.org || (p.kind === 'Internship' ? p.name : ''),
        year: p.year,
        output: outLabel,
        bullets: bulletsBank.slice(0, bulletLimit),
        matchedNames: matched,
        stackNames: [...matched, ...rest],
        matchCount,
        pinned,
        score,
        origIdx: idx,
      };
    }

    const internships = [];
    const otherWorks = [];
    D.projects.forEach((p, idx) => {
      if (pinnedOnly && !pinnedSet.has(p.id)) return;
      const shaped = shapeWork(p, idx, 3);
      if (p.kind === 'Internship') internships.push(shaped);
      else otherWorks.push(shaped);
    });

    internships.sort((a, b) => b.score - a.score || a.origIdx - b.origIdx);
    otherWorks.sort((a, b) => b.score - a.score || a.origIdx - b.origIdx);

    const projectLimit = pinnedOnly
      ? otherWorks.length
      : (otherWorks.filter(p => p.matchCount > 0).length > 5 ? 6 : 5);
    const topProjects = otherWorks.slice(0, projectLimit);

    const totalSelectedWorks = internships.length + topProjects.length;

    /* The matrix's own rule: a printed line traces to a shipped artefact or to a
       module actually followed. Portfolio skills cover the first, so the ESI
       subjects that sit under the same lens as this CV cover the second. */
    const cwStop = new Set(['and', 'or', 'for', 'the', 'with', 'of', 'to', 'in', 'on', 'an']);
    const cwTokens = s => String(s).toLowerCase()
      .replace(/[^a-z0-9+ ]+/g, ' ').split(' ').filter(Boolean)
      .map(w => {
        const m = w.match(/(ing|es|s)$/);
        return m && w.length - m[0].length >= 4 ? w.slice(0, -m[0].length) : w;
      })
      .filter(w => w.length > 2 && !cwStop.has(w));

    const onPage = new Set();
    [...internships, ...topProjects].forEach(w => {
      const src = D.projects.find(p => p.id === w.id);
      (src && src.skills || []).forEach(id => onPage.add(id));
    });
    const cwFocus = D.skills.filter(s => selSet.has(s.id) || pinnedSkillSet.has(s.id) || onPage.has(s.id));
    const cwSets = cwFocus.map(s => new Set(cwTokens(s.name)));

    const esiAll = [];
    (D.coursework || []).forEach(k => {
      /* a module called "Python" under a line already listing Python says
         nothing new — the languages group carries its own names */
      if (k.cat === 'languages') return;
      const kt = cwTokens(k.name);
      let best = 0;
      cwSets.forEach(set => {
        let n = 0;
        kt.forEach(t => { if (set.has(t)) n++; });
        if (n > best) best = n;
      });
      if (!best) return;
      esiAll.push({ cat: k.cat, name: k.name, score: best });
    });
    esiAll.sort((a, b) => b.score - a.score
      || (catOrder.indexOf(a.cat) - catOrder.indexOf(b.cat))
      || a.name.localeCompare(b.name));
    /* every module that clears the relevance bar goes on the page: the visitor
        asked for the ESI side of the profile in full, not a curated three */
    const esiPick = esiAll;

    catOrder.forEach(cid => {
      /* coursework reinforces a category this CV already proves; it does not
         open one of its own, which is how "Network access control" drifted onto
         an AI-application CV by sharing the word "control" with "Auth & access
         control" */
      const g = skillGroups.find(x => x.id === cid);
      if (!g) return;
      /* a module is the same competence as a shelf skill when one name's tokens
         sit entirely inside the other's — "Penetration testing" already covers
         "Penetration testing & ethical hacking", and printing both is what made
         the block read as a flood */
      const ownToks = g.items.map(it => new Set(cwTokens(it.name)));
      const covered = name => {
        const t = cwTokens(name);
        if (!t.length) return false;
        const set = new Set(t);
        return ownToks.some(o => {
          let n = 0;
          set.forEach(x => { if (o.has(x)) n++; });
          return n === set.size || n === o.size;
        });
      };
      const picked = esiPick
        .filter(e => e.cat === cid && !covered(e.name))
        .map(e => e.name);
      if (!picked.length) return;
      g.esi = picked;
    });
    const viewLabel = pinnedOnly
      ? (lang === 'fr' ? `Projets épinglés (${totalSelectedWorks})` : `Pinned works (${totalSelectedWorks})`)
      : ((opts.viewName && String(opts.viewName).trim()) || (lang === 'fr' ? 'Profil complet' : 'Full profile'));

    const slugHint = pinnedOnly
      ? `pinned-${totalSelectedWorks}-works`
      : slugify(viewLabel);

    /* the package the picks lean to: the category carrying the most chosen
       skills, the first pick breaking a tie */
    const catTally = new Map();
    focusSkills.forEach(s => catTally.set(s.cat, (catTally.get(s.cat) || 0) + 1));
    let headlineCat = null, headlineBest = 0;
    focusSkills.forEach(s => {
      const n = catTally.get(s.cat);
      if (n > headlineBest) { headlineBest = n; headlineCat = s.cat; }
    });

    /* the summary paragraph carries what the CV can prove rather than what the
       line above it already says: the credential, how many of the published
       works this dossier actually holds, which ones lead, and the view */
    const leadWorks = [...topProjects, ...internships].slice(0, 3).map(w => w.name);
    const moreWorks = totalSelectedWorks - leadWorks.length;
    const totalWorks = (D.projects || []).length;
    const summary = [
      lang === 'fr'
        ? 'Élève-ingénieur d\'État en Sécurité des Systèmes d\'Information à l\'ESI Rabat (ISSIC), promotion 2027, et certifié Oracle OCI Security Professional.'
        /* the English CV has no reason to borrow the French title: the degree
           is the same degree, and "Ingénieur d'État student" reads as a
           language error to anyone screening in English */
        : 'Information Systems Security student at ESI Rabat (ISSIC), engineering degree expected 2027, and Oracle OCI Certified Security Professional.',
      lang === 'fr'
        ? `Ce dossier présente ${totalSelectedWorks} réalisations sur les ${totalWorks} publiées — ${leadWorks.join(', ')}`
          + (moreWorks > 0 ? `, et ${moreWorks} autres` : '')
          + ` — chacune livrée : dépôt, exécutable installable, notebook ou déploiement.`
        : `This dossier presents ${totalSelectedWorks} of the ${totalWorks} published works — ${leadWorks.join(', ')}`
          + (moreWorks > 0 ? `, and ${moreWorks} more` : '')
          + ` — each one shipped: repository, installable build, notebook or deployment.`,
      pinnedOnly
        ? (lang === 'fr'
            ? `Cette édition réunit les ${totalSelectedWorks} réalisations épinglées.`
            : `This edition collects the ${totalSelectedWorks} pinned builds.`)
        : selSet.size
          ? (lang === 'fr'
              ? `Cette édition met en avant « ${viewLabel} ».`
              : `This edition leads with ${viewLabel}.`)
          : '',
    ].filter(Boolean).join(' ');

    return {
      lang,
      viewName: viewLabel,
      slugHint,
      headlineCatLabel: headlineCat ? catLabel(headlineCat, lang) : null,
      pinnedOnly,
      hasFocus: selSet.size > 0 || pinnedOnly,
      contact: D.contact,
      focusSkills,
      coreSkills,
      skillGroups,
      internships,
      topProjects,
      certification: lang === 'fr'
        ? {
            name: 'Oracle Cloud Infrastructure 2025 Certified Security Professional',
            meta: 'Oracle · Délivrée févr. 2026 · Valide jusqu\'en févr. 2028 · Examen pratique sur plateforme',
            scope: 'IAM & Identity Domains, Vault KMS, Data Safe (masquage/audit), Cloud Guard, Network Firewall',
          }
        : {
            name: 'Oracle Cloud Infrastructure 2025 Certified Security Professional',
            meta: 'Oracle · Issued Feb 2026 · Valid Feb 2028 · Hands-on performance exam',
            scope: 'OCI IAM & Identity Domains, Vault KMS, Data Safe masking/auditing, Cloud Guard, Network Firewall',
          },
      education: lang === 'fr'
        ? [
            /* the acronym already appears in the summary line, so the degree
               entry spells the specialty out instead — with ISSIC in brackets
               this line measured 526.7pt against a 515.28pt column and the
               "4,0" fell onto a line of its own */
            'ESI Rabat (2024 – 2027) — Diplôme d\'ingénieur d\'État en Sécurité des Systèmes d\'Information & Cybersécurité · Moyenne 3,0 / 4,0',
            'Lycée Ben Abdoun, Rabat (2022 – 2024) — Classes préparatoires CPGE MPSI / MP',
          ]
        : [
            'ESI Rabat (2024 – 2027) — Engineering Degree in Information Systems Security & Cybersecurity (ISSIC) · GPA 3.0 / 4.0',
            'Lycée Ben Abdoun, Rabat (2022 – 2024) — Preparatory Classes (CPGE), Mathematics & Physics (MPSI / MP)',
          ],
      languagesLine: lang === 'fr'
        ? 'Arabe (natif) · Anglais (avancé) · Français (intermédiaire)'
        : 'Arabic (native) · English (advanced) · French (intermediate)',
      summary,
    };
  }

  /* Helvetica / Helvetica-Bold advance widths in /1000 em. The CV used to guess
     these from letter buckets, and a guess short by a couple of points made the
     word after a bold label start inside its own trailing space. */
  const W_REG = {
    ' ': 278, '!': 278, '"': 355, '#': 556, '$': 556, '%': 889, '&': 667, "'": 191,
    '(': 333, ')': 333, '*': 389, '+': 584, ',': 278, '-': 333, '.': 278, '/': 278,
    '0': 556, '1': 556, '2': 556, '3': 556, '4': 556, '5': 556, '6': 556, '7': 556,
    '8': 556, '9': 556, ':': 278, ';': 278, '<': 584, '=': 584, '>': 584, '?': 556,
    '@': 1015, 'A': 667, 'B': 667, 'C': 722, 'D': 722, 'E': 667, 'F': 611, 'G': 778,
    'H': 722, 'I': 278, 'J': 500, 'K': 667, 'L': 556, 'M': 833, 'N': 722, 'O': 778,
    'P': 667, 'Q': 778, 'R': 722, 'S': 667, 'T': 611, 'U': 722, 'V': 667, 'W': 944,
    'X': 667, 'Y': 667, 'Z': 611, '[': 278, '\\': 278, ']': 278, '^': 469, '_': 556,
    '`': 333, 'a': 556, 'b': 556, 'c': 500, 'd': 556, 'e': 556, 'f': 278, 'g': 556,
    'h': 556, 'i': 222, 'j': 222, 'k': 500, 'l': 222, 'm': 833, 'n': 556, 'o': 556,
    'p': 556, 'q': 556, 'r': 333, 's': 500, 't': 278, 'u': 556, 'v': 500, 'w': 722,
    'x': 500, 'y': 500, 'z': 500, '{': 334, '|': 260, '}': 334, '~': 584,
  };
  const W_BOLD = {
    ' ': 278, '!': 333, '"': 474, '#': 556, '$': 556, '%': 889, '&': 722, "'": 238,
    '(': 333, ')': 333, '*': 389, '+': 584, ',': 278, '-': 333, '.': 278, '/': 278,
    '0': 556, '1': 556, '2': 556, '3': 556, '4': 556, '5': 556, '6': 556, '7': 556,
    '8': 556, '9': 556, ':': 333, ';': 333, '<': 584, '=': 584, '>': 584, '?': 611,
    '@': 975, 'A': 722, 'B': 722, 'C': 722, 'D': 722, 'E': 667, 'F': 611, 'G': 778,
    'H': 722, 'I': 278, 'J': 556, 'K': 722, 'L': 611, 'M': 833, 'N': 722, 'O': 778,
    'P': 667, 'Q': 778, 'R': 722, 'S': 667, 'T': 611, 'U': 722, 'V': 667, 'W': 944,
    'X': 667, 'Y': 667, 'Z': 611, '[': 333, '\\': 278, ']': 333, '^': 584, '_': 556,
    '`': 333, 'a': 556, 'b': 611, 'c': 556, 'd': 611, 'e': 556, 'f': 333, 'g': 611,
    'h': 611, 'i': 278, 'j': 278, 'k': 556, 'l': 278, 'm': 889, 'n': 611, 'o': 611,
    'p': 611, 'q': 611, 'r': 389, 's': 556, 't': 333, 'u': 611, 'v': 556, 'w': 778,
    'x': 556, 'y': 556, 'z': 500, '{': 389, '|': 280, '}': 389, '~': 584,
  };

  function estimateWidth(str, fontSize, isBold) {
    const table = isBold ? W_BOLD : W_REG;
    const text = String(str);
    let w = 0;
    for (let i = 0; i < text.length; i++) {
      const ch = text[i];
      /* accented letters and dashes keep the width of the glyph pdfStr maps
         them to, so the measure matches what the page actually draws */
      const base = ch.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
      w += (table[ch] != null ? table[ch] : table[base] != null ? table[base] : (isBold ? 611 : 556)) * fontSize;
    }
    return w / 1000;
  }

  function wrapLines(text, maxWidth, fontSize, isBold) {
    const clean = toCleanText(text);
    if (!clean) return [];
    const words = clean.split(' ');
    const lines = [];
    let cur = '';
    for (let i = 0; i < words.length; i++) {
      const w = words[i];
      const next = cur ? cur + ' ' + w : w;
      if (!cur || estimateWidth(next, fontSize, isBold) <= maxWidth) {
        cur = next;
      } else {
        lines.push(cur);
        cur = w;
      }
    }
    if (cur) lines.push(cur);
    return lines;
  }

  function generatePdfBytes(opts = {}) {
    const m = buildModel(opts);
    const frMode = m.lang === 'fr';
    const W = 595.28;
    const H = 841.89;
    const MX = 40;
    const MW = W - MX * 2;
    const TOP_Y = H - 38;
    const BOT_Y = 42;

    const pages = [[]];
    let curPage = pages[0];
    let y = TOP_Y;

    const push = cmd => curPage.push(cmd);

    function newPage() {
      curPage = [];
      pages.push(curPage);
      y = TOP_Y - 4;
    }

    function ensureSpace(need) {
      if (y - need < BOT_Y) newPage();
    }

    function drawText(text, x, yy, fontKey, size, rgb) {
      const [r, g, b] = rgb || [0, 0, 0];
      push(`BT /${fontKey} ${size.toFixed(1)} Tf ${r.toFixed(3)} ${g.toFixed(3)} ${b.toFixed(3)} rg ${x.toFixed(2)} ${yy.toFixed(2)} Td ${pdfStr(text)} Tj ET`);
    }

    function drawRule(x, yy, w, lw, rgb) {
      const [r, g, b] = rgb || [0, 0, 0];
      push(`${r.toFixed(3)} ${g.toFixed(3)} ${b.toFixed(3)} RG ${lw.toFixed(2)} w ${x.toFixed(2)} ${yy.toFixed(2)} m ${(x + w).toFixed(2)} ${yy.toFixed(2)} l S`);
    }

    function drawWrapped(text, x, maxW, fontKey, size, leading, rgb) {
      const lines = wrapLines(text, maxW, size, fontKey === 'F2');
      for (const ln of lines) {
        ensureSpace(leading + 2);
        drawText(ln, x, y, fontKey, size, rgb);
        y -= leading;
      }
      return lines.length;
    }

    /* one line, several fonts: the words that carry this application's priority
       print bold, the rest regular, and the ESI subjects stay italic — a module
       followed is evidence, but not an artefact shipped */
    function drawRuns(runs, x, maxW, size, leading) {
      const atoms = [];
      for (const r of runs) {
        for (const wd of String(r.t).split(' ').filter(Boolean)) {
          atoms.push({ wd, f: r.f || 'F1', c: r.c || [0.08, 0.08, 0.08],
            sty: (r.f || 'F1') + '|' + (r.c || [0.08, 0.08, 0.08]).join(',') });
        }
      }
      if (!atoms.length) return;
      /* the space rides inside the text object: word-per-Tj leaves the visual
         gaps but strips the spaces out of the text layer, and an ATS parses
         that layer, not the glyphs */
      const wOf = a => estimateWidth(a.wd + ' ', size, a.f === 'F2');
      const lines = [[]];
      let lw = 0;
      for (const a of atoms) {
        if (lw + wOf(a) > maxW && lines[lines.length - 1].length) {
          lines.push([a]);
          lw = wOf(a);
        } else {
          lines[lines.length - 1].push(a);
          lw += wOf(a);
        }
      }
      for (const ln of lines) {
        ensureSpace(leading + 2);
        let px = x;
        for (let i = 0; i < ln.length;) {
          /* one text object per style run with the spaces kept inside it:
             word-per-object preserves the visual gaps but erases the spaces
             from the text layer, and an ATS parses that layer, not the glyphs */
          const a = ln[i];
          const seg = [a.wd];
          let adv = wOf(a);
          let j = i + 1;
          while (j < ln.length && ln[j].sty === a.sty) {
            seg.push(ln[j].wd);
            adv += wOf(ln[j]);
            j++;
          }
          drawText(seg.join(' ') + ' ', px, y, a.f, size, a.c);
          px += adv;
          i = j;
        }
        y -= leading;
      }
    }

    function drawBullet(text, x, maxW, size, leading) {
      const lines = wrapLines(text, maxW - 10, size, false);
      for (let i = 0; i < lines.length; i++) {
        ensureSpace(leading + 2);
        if (i === 0) drawText('\u2022', x, y, 'F2', size, [0, 0, 0]);
        drawText(lines[i], x + 10, y, 'F1', size, [0.06, 0.06, 0.06]);
        y -= leading;
      }
    }

    function sectionHeader(label) {
      ensureSpace(28);
      y -= 5;
      drawText(label.toUpperCase(), MX, y, 'F2', 9.6, [0, 0, 0]);
      y -= 3.5;
      drawRule(MX, y, MW, 0.75, [0, 0, 0]);
      y -= 12;
    }

    /* ── Clean Classic ATS Header ─────────────────────────────────────── */
    drawText(m.contact.name.toUpperCase(), MX, y, 'F2', 19.0, [0, 0, 0]);
    y -= 13.5;
    /* the line keeps naming the student; what the picks decide is the half
       beside it — the package they lean to, i.e. the category holding the most
       chosen skills, first pick breaking a tie */
    let subtitle = frMode
      ? 'Élève-ingénieur Cybersécurité & Développement Full-Stack | Certifié Oracle OCI Security'
      : 'Cybersecurity Engineering Student | Secure Full-Stack, AI & Network Systems';
    if (m.headlineCatLabel) {
      subtitle = (frMode ? 'Élève-ingénieur cybersécurité' : 'Cybersecurity Engineering Student')
        + ' | ' + m.headlineCatLabel;
    }
    drawText(subtitle, MX, y, 'F2', 9.8, [0.10, 0.10, 0.10]);
    y -= 11.5;
    const contactLine = `${m.contact.location}  |  ${m.contact.phone}  |  ${m.contact.email_esi}`;
    drawText(contactLine, MX, y, 'F1', 8.6, [0.16, 0.16, 0.16]);
    y -= 10.5;
    drawText('github.com/LORDUSecurity  |  linkedin.com/in/mohamed-amine-chafik-8b747532b', MX, y, 'F1', 8.3, [0.22, 0.22, 0.22]);
    y -= 8;

    /* ── Summary ──────────────────────────────────────────────────────── */
    sectionHeader(frMode ? 'Profil Professionnel' : 'Summary');
    drawWrapped(m.summary, MX, MW, 'F1', 9.0, 12.0, [0.06, 0.06, 0.06]);

    /* ── Technical Skills (one line per category, priority bolded in place) ── */
    sectionHeader(frMode ? 'Compétences Techniques' : 'Technical Skills');
    const keyNote = frMode
      ? 'Gras : compétence mise en avant pour cette candidature.'
      : 'Bold: competence highlighted for this application.';
    drawRuns([{ t: keyNote, f: 'F3', c: [0.32, 0.32, 0.32] }], MX, MW, 7.9, 10.4);
    y -= 1;
    for (const grp of m.skillGroups) {
      const items = grp.items || grp.names.map(n => ({ name: n, prio: false }));
      const esi = grp.esi || [];
      /* French puts a space before the colon; the shelf lines are the only
         labels in the document that had been left tight against it */
      const runs = [{ t: `${grp.label}${frMode ? ' :' : ':'}`, f: 'F2', c: [0, 0, 0] }];
      /* the shelf carries every name on every CV; weight is the only thing a
         pick changes, so the rest of the line keeps the section's own face */
      items.forEach((it, i) => {
        const tail = i === items.length - 1 && !esi.length;
        runs.push({
          t: it.name + (tail ? '' : ','),
          f: it.prio ? 'F2' : 'F1',
          c: it.prio ? [0, 0, 0] : [0.08, 0.08, 0.08],
        });
      });
      /* the ESI subjects print as skills — the parenthetical that used to mark
         them off is gone */
      esi.forEach((n, i) => {
        runs.push({
          t: n + (i === esi.length - 1 ? '' : ','),
          f: 'F1', c: [0.08, 0.08, 0.08],
        });
      });
      drawRuns(runs, MX, MW, 8.6, 11.5);
    }

    /* ── Professional Experience (Internships) ────────────────────────── */
    if (m.internships.length) {
      sectionHeader(frMode ? 'Expérience Professionnelle' : 'Professional Experience');
      for (const it of m.internships) {
        ensureSpace(46);
        const head = `${it.name}  |  ${it.org}`;
        drawText(head, MX, y, 'F2', 9.5, [0, 0, 0]);
        const rw = estimateWidth(it.year, 8.6, false);
        drawText(it.year, W - MX - rw, y, 'F1', 8.6, [0.15, 0.15, 0.15]);
        y -= 11.5;
        for (const b of it.bullets) drawBullet(b, MX + 2, MW - 2, 8.7, 11.6);
        if (it.stackNames.length) {
          drawWrapped((frMode ? 'Environnement : ' : 'Environment: ') + it.stackNames.join(', '), MX + 12, MW - 12, 'F3', 8.2, 11.0, [0.18, 0.18, 0.18]);
        }
        y -= 3;
      }
    }

    /* ── Selected Projects (multi-bullet ATS) ─────────────────────────── */
    if (m.topProjects.length) {
      sectionHeader(
        frMode
          ? (m.pinnedOnly ? `Projets Sélectionnés (${m.topProjects.length})` : m.hasFocus ? `Projets Clés — ${m.viewName}` : 'Projets Ingénierie')
          : (m.pinnedOnly ? `Selected Pinned Projects (${m.topProjects.length})` : m.hasFocus ? `Key Projects — ${m.viewName}` : 'Selected Engineering Projects')
      );
      for (const pr of m.topProjects) {
        ensureSpace(52);
        const title = `${pr.name}  |  ${pr.output}`;
        drawText(title, MX, y, 'F2', 9.5, [0, 0, 0]);
        /* the badge word has to follow the page's own language, and the English
           one has to pluralise — "3 match" was printed on both languages */
        const badge = pr.matchCount > 1
          ? (frMode ? 'corresp.' : 'matches')
          : (frMode ? 'corresp.' : 'match');
        const rTag = pr.matchCount > 0 ? `${pr.year} (${pr.matchCount} ${badge})` : String(pr.year);
        const rw = estimateWidth(rTag, 8.6, false);
        drawText(rTag, W - MX - rw, y, 'F1', 8.6, [0.15, 0.15, 0.15]);
        y -= 11.5;
        for (const b of pr.bullets) drawBullet(b, MX + 2, MW - 2, 8.7, 11.6);
        if (pr.stackNames.length) {
          /* one label for one field: the French page already says
             "Environnement :" under the internships, and French takes a space
             before the colon the way the rest of this document does */
          drawWrapped((frMode ? 'Environnement : ' : 'Stack: ') + pr.stackNames.join(', '), MX + 12, MW - 12, 'F3', 8.1, 10.9, [0.18, 0.18, 0.18]);
        }
        y -= 3;
      }
    }

    /* ── Certification ────────────────────────────────────────────────── */
    sectionHeader('Certification');
    ensureSpace(40);
    drawText(m.certification.name, MX, y, 'F2', 9.2, [0, 0, 0]);
    y -= 11;
    drawWrapped(`${m.certification.meta} · ${m.certification.scope}`, MX + 10, MW - 10, 'F1', 8.4, 11.2, [0.08, 0.08, 0.08]);
    y -= 2;

    /* ── Education & Languages ────────────────────────────────────────── */
    /* one header each: the certificate is a credential and the degree is a
       qualification, and the ATS reader sorts them into different boxes.
       Languages stays under education rather than costing a third header */
    sectionHeader(frMode ? 'Formation' : 'Education');
    ensureSpace(50);
    for (const ed of m.education) {
      drawWrapped(ed, MX, MW, 'F1', 8.7, 11.6, [0.06, 0.06, 0.06]);
    }
    y -= 1;
    drawWrapped((frMode ? 'Langues : ' : 'Languages: ') + m.languagesLine, MX, MW, 'F2', 8.6, 11.4, [0.10, 0.10, 0.10]);

    /* ── Minimal ATS Page Footer ──────────────────────────────────────── */
    const totalPages = pages.length;
    pages.forEach((cmds, idx) => {
      const foot = `${m.contact.name} · ${m.viewName} · Page ${idx + 1} / ${totalPages}`;
      cmds.push(`0.750 0.750 0.750 RG 0.50 w ${MX.toFixed(2)} 30.00 m ${(W - MX).toFixed(2)} 30.00 l S`);
      cmds.push(`BT /F1 7.6 Tf 0.300 0.300 0.300 rg ${MX.toFixed(2)} 20.00 Td ${pdfStr(foot)} Tj ET`);
      /* the address the portfolio is actually served from, read from the same
         contact record the footer uses — it used to be hardcoded to the
         subdomain the first build lived on */
      const siteUrl = m.contact.site;
      const uw = estimateWidth(siteUrl, 7.6, false);
      cmds.push(`BT /F1 7.6 Tf 0.300 0.300 0.300 rg ${(W - MX - uw).toFixed(2)} 20.00 Td ${pdfStr(siteUrl)} Tj ET`);
    });

    /* ── Build PDF 1.4 Byte Buffer ────────────────────────────────────── */
    const objects = [];
    const addObj = body => {
      objects.push(body);
      return objects.length;
    };

    const f1 = addObj('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>');
    const f2 = addObj('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>');
    const f3 = addObj('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Oblique /Encoding /WinAnsiEncoding >>');

    const pageIds = [];
    const pagesPlaceholderIdx = addObj('PAGES_PLACEHOLDER');

    pages.forEach(cmds => {
      const streamStr = cmds.join('\n');
      const contentId = addObj(`<< /Length ${streamStr.length} >>\nstream\n${streamStr}\nendstream`);
      const pageId = addObj(
        `<< /Type /Page /Parent ${pagesPlaceholderIdx} 0 R /MediaBox [0 0 ${W} ${H}] ` +
        `/Resources << /Font << /F1 ${f1} 0 R /F2 ${f2} 0 R /F3 ${f3} 0 R >> >> ` +
        `/Contents ${contentId} 0 R >>`
      );
      pageIds.push(pageId);
    });

    objects[pagesPlaceholderIdx - 1] = `<< /Type /Pages /Count ${pageIds.length} /Kids [${pageIds.map(id => `${id} 0 R`).join(' ')}] >>`;
    const catalogId = addObj(`<< /Type /Catalog /Pages ${pagesPlaceholderIdx} 0 R >>`);

    let pdf = '%PDF-1.4\n';
    const offsets = [0];
    for (let i = 0; i < objects.length; i++) {
      offsets.push(pdf.length);
      pdf += `${i + 1} 0 obj\n${objects[i]}\nendobj\n`;
    }
    const xrefStart = pdf.length;
    pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
    for (let i = 1; i <= objects.length; i++) {
      pdf += String(offsets[i]).padStart(10, '0') + ' 00000 n \n';
    }
    pdf += `trailer\n<< /Size ${objects.length + 1} /Root ${catalogId} 0 R >>\nstartxref\n${xrefStart}\n%%EOF\n`;

    const bytes = new Uint8Array(pdf.length);
    for (let i = 0; i < pdf.length; i++) bytes[i] = pdf.charCodeAt(i) & 0xFF;

    return {
      bytes,
      model: m,
      pageCount: pages.length,
    };
  }

  function download(opts = {}) {
    const { bytes, model, pageCount } = generatePdfBytes(opts);
    const filename = `Mohamed_Amine_Chafik_CV_${model.slugHint}.pdf`;
    const blob = new Blob([bytes], { type: 'application/pdf' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 5000);
    return {
      filename,
      viewName: model.viewName,
      focusCount: model.focusSkills.length,
      coreCount: model.coreSkills.length,
      topProjects: model.topProjects.map(p => p.id),
      internships: model.internships.map(p => p.id),
      pageCount,
    };
  }

  window.CV_GEN = {
    ALWAYS_SKILLS,
    WORK_BULLETS,
    buildModel,
    generatePdfBytes,
    download,
  };
})();
