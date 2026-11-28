# CVmatch

CVmatch compare localement le texte d’un CV avec celui d’une offre d’emploi. Les fichiers ne sont pas téléversés sur un serveur et aucune clé API n’est requise.

## Fonctionnalités

- Import de CV PDF textuels, DOCX, TXT ou Markdown (10 Mo maximum).
- Collage manuel du CV et de l’offre pour les documents scannés ou difficiles à lire.
- Extraction du texte et comparaison dans le navigateur.
- Résultats séparant les termes trouvés et ceux à vérifier, avec une méthode expliquée.
- Mise en page adaptée aux téléphones et aux ordinateurs.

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

La compilation statique écrit le site dans `out/`. La configuration Cloudflare est dans `wrangler.jsonc`.

Pour publier avec Wrangler :

```bash
npx wrangler login
npx wrangler pages project create cv-match-ai
npx wrangler pages deploy out
```

Le premier déploiement nécessite un compte Cloudflare connecté. Le site sera servi sur `cv-match-ai.pages.dev` si ce nom est disponible. La comparaison des CV se fait côté navigateur : aucune variable d’environnement ni service de génération de texte n’est nécessaire.
