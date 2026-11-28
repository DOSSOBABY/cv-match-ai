# CVmatch

CVmatch compare le texte d’un CV avec une offre, propose des pistes concrètes, puis réorganise le document après un paiement confirmé. L’analyse et les suggestions gratuites restent dans le navigateur. La préparation payante applique des règles déterministes, sans IA.

## Fonctionnalités

- Import de CV PDF textuels, DOCX, TXT ou Markdown (10 Mo maximum).
- Collage manuel du CV et de l’offre pour les documents scannés ou difficiles à lire.
- Extraction du texte et comparaison dans le navigateur.
- Résultats séparant les termes trouvés et ceux à vérifier, avec une méthode expliquée.
- Suggestions fondées sur les passages et critères réellement détectés, sans ajouter de compétences absentes.
- Paiement unique par Stripe avant la préparation du document final.
- Réorganisation des passages pertinents en premier, sans inventer ni reformuler les faits du CV.
- Mise en page adaptée aux téléphones et aux ordinateurs.

Le tarif par défaut est de 4,99 €. Le paiement est désactivé jusqu’à la configuration de Stripe dans Cloudflare. Après accord de la personne et confirmation du paiement, le texte du CV et l’offre sont transmis temporairement à la fonction Cloudflare pour produire le fichier réorganisé ; l’application ne les conserve pas dans une base de données. Le téléchargement est un fichier HTML ouvrable dans un navigateur ou un traitement de texte. Les captures d’écran ne peuvent pas être bloquées par un site web.

Le pourcentage est une mesure de couverture des mots-clés détectés, pas une prédiction de recrutement. Les recommandations doivent être vérifiées par la personne qui postule. Les PDF scannés en image ne sont pas reconnus automatiquement.

## Lancer en local

Prérequis : Node.js 20.9 ou plus récent.

```bash
npm install
npm run dev
```

Ouvre `http://localhost:3000`.

## Construire pour Cloudflare Pages

```bash
npm run typecheck
npm run build
```

La compilation statique écrit le site dans `out/`. La configuration Pages est dans `wrangler.jsonc`.

Pour activer les déploiements automatiques :

1. Pousse la branche `main` vers un dépôt GitHub ou GitLab.
2. Dans Cloudflare, ouvre **Workers & Pages**, choisis **Create application**, puis **Pages** et **Connect to Git**.
3. Sélectionne le dépôt CVmatch et configure `npm run build` comme commande de build, `out` comme dossier de sortie, et `main` comme branche de production.

Cloudflare publiera ensuite chaque mise à jour poussée sur `main`. Dans les paramètres du projet Pages, ajoute la variable secrète `STRIPE_SECRET_KEY` (clé Stripe de test pour les essais, clé live pour les paiements publics). Le tarif peut être modifié avec `CV_PRICE_CENTS` et `CV_CURRENCY` ; leurs valeurs par défaut sont `499` et `eur`. Les fonctions de paiement sont dans `functions/api/` ; un déploiement par téléversement direct ne les inclut pas.

La comparaison gratuite se fait dans le navigateur. Les Pages Functions utilisent Stripe pour créer la session de paiement et vérifier côté serveur que le paiement est confirmé avant de renvoyer le document. Pour simuler les fonctions localement, construis d’abord le site puis utilise Wrangler Pages avec le dossier `out` ; `npm run dev` seul démarre l’interface sans le paiement.
