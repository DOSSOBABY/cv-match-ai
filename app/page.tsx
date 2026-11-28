'use client';

import { ChangeEvent, useEffect, useState } from 'react';
import { ArrowUpRight, Check, FileText, LockKeyhole, ScanSearch, Upload, X } from 'lucide-react';

type Adaptation = { title: string; detail: string; quote?: string; kind: 'highlight' | 'verify' };
type Analysis = { score: number; matched: string[]; missing: string[]; total: number; adaptations: Adaptation[] };
type AdaptedResume = { title: string; relevant: string[]; other: string[]; matched: string[]; method: string };

const skillCatalog: { label: string; aliases: string[] }[] = [
  { label: 'Gestion de projet', aliases: ['gestion de projet', 'project management', 'pilotage de projet', 'conduite de projet'] },
  { label: 'Communication', aliases: ['communication', 'communication ecrite', 'communication orale', 'presentation orale'] },
  { label: 'Relation client', aliases: ['relation client', 'service client', 'customer service', 'support client', 'customer success'] },
  { label: 'Analyse de données', aliases: ['analyse de donnees', 'data analysis', 'analyse statistique', 'data analytics'] },
  { label: 'Excel', aliases: ['excel', 'tableur', 'spreadsheet'] },
  { label: 'Suite Microsoft Office', aliases: ['microsoft office', 'microsoft 365', 'powerpoint', 'word'] },
  { label: 'SQL', aliases: ['sql', 'postgresql', 'mysql'] },
  { label: 'Python', aliases: ['python'] },
  { label: 'JavaScript', aliases: ['javascript', 'js'] },  { label: 'TypeScript', aliases: ['typescript', 'type script'] },
  { label: 'React', aliases: ['react', 'reactjs'] },
  { label: 'Développement web', aliases: ['developpement web', 'html', 'css', 'front end', 'frontend', 'back end', 'backend'] },
  { label: 'Marketing digital', aliases: ['marketing digital', 'marketing numerique', 'seo', 'referencement naturel', 'sea', 'reseaux sociaux'] },
  { label: 'Vente et négociation', aliases: ['vente', 'negociation commerciale', 'prospection commerciale', 'developpement commercial'] },
  { label: 'Gestion budgétaire', aliases: ['gestion budgetaire', 'gestion de budget', 'budget', 'budgeting'] },
  { label: 'Comptabilité', aliases: ['comptabilite', 'accounting', 'facturation'] },
  { label: 'Gestion d’équipe', aliases: ['gestion d equipe', 'management d equipe', 'encadrement', 'team management'] },
  { label: 'Leadership', aliases: ['leadership', 'management'] },
  { label: 'Organisation', aliases: ['organisation', 'organise', 'organisee', 'organiser', 'priorisation'] },
  { label: 'Travail en équipe', aliases: ['travail en equipe', 'esprit d equipe', 'teamwork', 'collaboration'] },
  { label: 'Anglais', aliases: ['anglais', 'english'] },
  { label: 'Espagnol', aliases: ['espagnol', 'spanish'] },
  { label: 'Figma', aliases: ['figma'] },
  { label: 'Adobe Creative Suite', aliases: ['adobe creative suite', 'photoshop', 'illustrator', 'indesign'] },
  { label: 'Permis B', aliases: ['permis b', 'permis de conduire'] },
];

const stopWords = new Set(
  'avec dans pour par sur chez sous sans entre depuis pendant vers comme plus moins tres bien votre vos nous vous notre nos leur leurs elles ils elle lui les des une un aux du de la le et ou est sont sera etre avoir faire fait ses ces qui que quoi dont peut peuvent devra devront afin ainsi alors aussi autre autres chaque plusieurs toutes tous tout toute certains certaines experience profil poste missions mission candidat candidate recherche recherchez souhaite souhaitons requis requise requises minimum ideal ideale connaissance competences competence capacite capacites maitrise maitriser environnement equipe entreprise personne participer assurer responsable responsabilite responsabilites annee annees niveau formation diplome travail travaille travailler contribuer monde secteur emploi candidature'.split(' '),
);

function normalize(value: string) {
  return value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9+#.]+/g, ' ').replace(/\s+/g, ' ').trim();
}

function hasTerm(text: string, term: string) {
  const normalizedText = ' ' + normalize(text) + ' ';
  const normalizedTerm = normalize(term);
  return normalizedText.includes(' ' + normalizedTerm + ' ');
}

function analyzeTexts(resume: string, posting: string): Analysis {
  const normalizedPosting = normalize(posting);
  let requirements = skillCatalog.filter((skill) => skill.aliases.some((alias) => hasTerm(normalizedPosting, alias))).map((skill) => skill.label);

  if (requirements.length === 0) {
    const frequencies = new Map<string, number>();
    normalizedPosting.split(' ').forEach((word) => {
      if (word.length >= 5 && !stopWords.has(word) && !/^\d+$/.test(word)) {
        frequencies.set(word, (frequencies.get(word) ?? 0) + 1);
      }
    });
    requirements = Array.from(frequencies.entries()).sort((a, b) => b[1] - a[1] || b[0].length - a[0].length).slice(0, 12).map(([word]) => word);
  }

  const matched = requirements.filter((term) => {
    const skill = skillCatalog.find((entry) => entry.label === term);
    return skill ? skill.aliases.some((alias) => hasTerm(resume, alias)) : hasTerm(resume, term);
  });
  const missing = requirements.filter((term) => !matched.includes(term));
  const sentences = resume.split(/(?<=[.!?])\s+|\n+/).map((sentence) => sentence.trim()).filter(Boolean);
  const adaptations: Adaptation[] = [
    ...matched.slice(0, 5).map((term) => {
      const skill = skillCatalog.find((entry) => entry.label === term);
      const quote = sentences.find((sentence) => skill ? skill.aliases.some((alias) => hasTerm(sentence, alias)) : hasTerm(sentence, term));
      return {
        title: `Fais ressortir ${term}`,
        detail: 'Garde cette expérience et place-la près du haut du CV ou dans la rubrique la plus pertinente pour ce poste.',
        quote: quote ? quote.slice(0, 260) : undefined,
        kind: 'highlight' as const,
      };
    }),
    ...missing.slice(0, 5).map((term) => ({
      title: `Vérifie ${term} avant de l’ajouter`,
      detail: `Ce critère n’apparaît pas dans le texte fourni. S’il correspond réellement à ton expérience, ajoute un exemple concret et vérifiable. Sinon, ne l’ajoute pas.`,
      kind: 'verify' as const,
    })),
  ];
  return { score: requirements.length ? Math.round((matched.length / requirements.length) * 100) : 0, matched, missing, total: requirements.length, adaptations };
}

async function extractResumeText(file: File) {
  if (file.size > 10 * 1024 * 1024) throw new Error('Le fichier dépasse la limite de 10 Mo.');
  const extension = file.name.split('.').pop()?.toLowerCase();

  if (extension === 'txt' || extension === 'md') return file.text();

  if (extension === 'docx') {
    const mammoth = await import('mammoth');
    const result = await mammoth.default.extractRawText({ arrayBuffer: await file.arrayBuffer() });
    return result.value;
  }

  if (extension === 'pdf') {
    const pdfjs = await import('pdfjs-dist');
    pdfjs.GlobalWorkerOptions.workerSrc = new URL('pdfjs-dist/build/pdf.worker.min.mjs', import.meta.url).toString();
    const pdf = await pdfjs.getDocument({ data: new Uint8Array(await file.arrayBuffer()), isEvalSupported: false }).promise;
    try {
      const pages: string[] = [];
      for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber += 1) {
        const page = await pdf.getPage(pageNumber);
        const content = await page.getTextContent();
        pages.push(content.items.map((item) => ('str' in item ? item.str : '')).join(' '));
      }
      return pages.join('\n');
    } finally {
      await pdf.destroy();
    }
  }

  throw new Error('Format non pris en charge. Choisis un PDF, DOCX ou fichier texte.');
}

export default function Home() {
  const [resumeText, setResumeText] = useState('');
  const [jobText, setJobText] = useState('');
  const [fileName, setFileName] = useState('');
  const [analysis, setAnalysis] = useState<Analysis | null>(null);
  const [error, setError] = useState('');
  const [fileStatus, setFileStatus] = useState('');
  const [readingFile, setReadingFile] = useState(false);
  const [serviceReady, setServiceReady] = useState(false);
  const [priceLabel, setPriceLabel] = useState('4,99 €');
  const [consent, setConsent] = useState(false);
  const [delivering, setDelivering] = useState(false);
  const [deliveryError, setDeliveryError] = useState('');
  const [adaptedResume, setAdaptedResume] = useState<AdaptedResume | null>(null);

  useEffect(() => {
    fetch('/api/config').then((response) => response.json()).then((config: { ready?: boolean; amount?: number; currency?: string }) => {
      setServiceReady(Boolean(config.ready));
      if (Number.isFinite(config.amount) && config.currency === 'EUR') {
        setPriceLabel(new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR' }).format((config.amount || 0) / 100));
      }
    }).catch(() => setServiceReady(false));

    const params = new URLSearchParams(window.location.search);
    const sessionId = params.get('session_id');
    const orderId = params.get('order_id');
    if (params.get('payment') === 'success' && sessionId && orderId) {
      setDelivering(true);
      try {
        const saved = JSON.parse(localStorage.getItem('cvmatch-pending:' + orderId) || 'null') as { resume?: string; job?: string } | null;
        if (!saved?.resume || !saved.job) throw new Error('Les textes nécessaires ne sont plus présents dans ce navigateur. Recharge la page sur l’appareil utilisé pour préparer le paiement.');
        fetch('/api/generate', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ session_id: sessionId, order_id: orderId, resume: saved.resume, job: saved.job }),
        }).then(async (response) => {
          const body = await response.json();
          if (!response.ok) throw new Error(body.error || 'Le document n’a pas pu être préparé.');
          setAdaptedResume(body as AdaptedResume);
          localStorage.removeItem('cvmatch-pending:' + orderId);
          window.history.replaceState({}, '', window.location.pathname + window.location.hash);
          window.setTimeout(() => document.getElementById('delivery-result')?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 80);
        }).catch((cause: unknown) => setDeliveryError(cause instanceof Error ? cause.message : 'Le document n’a pas pu être préparé.'))
          .finally(() => setDelivering(false));
      } catch (cause) {
        setDeliveryError(cause instanceof Error ? cause.message : 'Session introuvable.');
        setDelivering(false);
      }
    } else if (params.get('payment') === 'cancelled') {
      setDeliveryError('Paiement annulé. Tu peux reprendre quand tu veux.');
      if (orderId) localStorage.removeItem('cvmatch-pending:' + orderId);
      window.history.replaceState({}, '', window.location.pathname + window.location.hash);
    }
  }, []);

  async function startCheckout() {
    setDeliveryError('');
    if (!consent || !resumeText || !jobText) return;
    setDelivering(true);
    try {
      const response = await fetch('/api/checkout', { method: 'POST' });
      const body = await response.json();
      if (!response.ok || !body.url) throw new Error(body.error || 'Paiement indisponible pour le moment.');
      localStorage.setItem('cvmatch-pending:' + body.order_id, JSON.stringify({ resume: resumeText, job: jobText }));
      window.location.assign(body.url);
    } catch (cause) {
      setDeliveryError(cause instanceof Error ? cause.message : 'Paiement indisponible pour le moment.');
      setDelivering(false);
    }
  }

  function downloadAdaptedResume() {
    if (!adaptedResume) return;
    const escapeHtml = (text: string) => text.replace(/[&<>"']/g, (character) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[character] || character);
    const makeSection = (heading: string, paragraphs: string[]) => paragraphs.length ? `<h2>${heading}</h2>${paragraphs.map((item) => `<p>${escapeHtml(item)}</p>`).join('')}` : '';
    const documentHtml = `<!doctype html><html lang="fr"><head><meta charset="utf-8"><title>${adaptedResume.title}</title><style>body{max-width:760px;margin:48px auto;padding:0 28px;color:#202a2d;font:15px/1.6 Arial,sans-serif}h1{border-bottom:2px solid #253538;padding-bottom:14px}h2{margin-top:30px;color:#34494b;font-size:18px}p{white-space:pre-wrap;margin:8px 0}@media print{body{margin:18mm auto}}</style></head><body><h1>${adaptedResume.title}</h1><p>Réorganisé selon les critères de l’offre, à relire avant envoi.</p>${makeSection('Expériences et compétences à faire ressortir', adaptedResume.relevant)}${makeSection('Autres éléments de ton CV', adaptedResume.other)}<hr><small>${escapeHtml(adaptedResume.method)}</small></body></html>`;
    const file = new Blob([documentHtml], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(file);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = 'CV-adapte.html';
    anchor.click();
    URL.revokeObjectURL(url);
  }

  async function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    setAnalysis(null);
    setError('');
    setReadingFile(true);
    setFileStatus('Lecture de ' + file.name + '…');
    try {
      const extractedText = (await extractResumeText(file)).replace(/\u0000/g, '').trim();
      if (extractedText.length < 40) {
        throw new Error('Aucun texte lisible trouvé. Si ton PDF est une image scannée, colle le texte du CV dans le champ ci-dessous.');
      }
      setResumeText(extractedText.slice(0, 30000));
      setFileName(file.name);
      setFileStatus('Texte extrait de ' + file.name);
    } catch (cause) {
      setFileName('');
      setFileStatus('');
      setError(cause instanceof Error ? cause.message : 'Impossible de lire ce fichier. Colle le texte du CV dans le champ.');
      event.target.value = '';
    } finally {
      setReadingFile(false);
    }
  }

  function runAnalysis() {
    setError('');
    setAnalysis(null);
    if (resumeText.trim().length < 40) {
      setError('Ajoute le texte de ton CV (au moins quelques phrases) ou importe un fichier lisible.');
      return;
    }
    if (jobText.trim().length < 30) {
      setError('Colle une offre assez complète pour repérer ses critères.');
      return;
    }

    const result = analyzeTexts(resumeText, jobText);
    if (!result.total) {
      setError('Je ne trouve pas de mots-clés exploitables dans cette offre. Ajoute le descriptif complet du poste.');
      return;
    }
    setAnalysis(result);
    window.setTimeout(() => document.getElementById('result')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 50);
  }

  function clearResume() {
    setResumeText('');
    setFileName('');
    setFileStatus('');
    setAnalysis(null);
    setError('');
  }

  function goToTool() {
    document.getElementById('tool')?.scrollIntoView({ behavior: 'smooth' });
  }

  return (
    <main>
      <a className="skip" href="#main">Aller au contenu</a>
      <nav className="nav container" aria-label="Navigation principale">
        <a className="wordmark" href="#main" aria-label="CVmatch, accueil"><span className="wordmark-mark">+</span><span>CVmatch</span></a>
        <div className="nav-links"><a href="#process">Le parcours</a><a href="#tool">L’outil</a><a href="#privacy">Confidentialité</a></div>
        <button className="button button--quiet nav-action" onClick={goToTool}>Analyser un CV <ArrowUpRight size={16} /></button>
      </nav>

      <div id="main">
        <section className="hero container">
          <div className="hero-copy">
            <p className="hero-kicker"><span className="signal" aria-hidden="true" /> lecture de candidature, dans ton navigateur</p>
            <h1>Vérifie les critères de l’offre dans ton CV.</h1>
            <p className="hero-lead">Compare le texte de ton CV avec le poste visé. Repère les mots-clés présents et ceux à vérifier avant d’envoyer ta candidature.</p>
            <div className="hero-actions"><button className="button button--primary" onClick={goToTool}>Comparer mon CV <ArrowUpRight size={17} /></button><span className="hero-note"><LockKeyhole size={14} /> tes documents restent sur cet appareil</span></div>
          </div>
          <div className="product-stage" aria-label="Aperçu du parcours d’analyse">
            <div className="stage-top"><span>comparaison locale</span><span className="stage-live"><span className="signal" aria-hidden="true" /> sur cet appareil</span></div>
            <div className="stage-main stage-flow">
              <div className="stage-entry"><FileText size={20} /><span>Ton CV</span><small>texte extrait ici</small></div>
              <div className="stage-entry"><ScanSearch size={20} /><span>L’offre visée</span><small>critères repérés</small></div>
              <div className="stage-entry stage-entry--result"><Check size={20} /><span>Comparaison</span><small>présent et à vérifier</small></div>
            </div>
            <div className="stage-footer"><span>PDF, DOCX ou texte</span><span>aucun compte requis</span></div>
          </div>
        </section>

        <section className="tool-band" id="tool">
          <div className="container tool-layout">
            <div className="tool-intro">
              <p className="section-index">01 / importer</p>
              <h2>Deux textes suffisent pour commencer.</h2>
              <p>Importe un CV lisible ou colle son texte. Ajoute ensuite l’offre complète pour comparer leurs critères.</p>
              <div className="privacy-note"><LockKeyhole size={15} /><span>La comparaison reste dans ton navigateur. Le CV n’est transmis temporairement au service qu’après ton accord et uniquement pour préparer le document payé.</span></div>
            </div>

            <div className="tool-card">
              <div className="tool-card-head"><span>Nouvelle comparaison</span><span>Sur cet appareil</span></div>
              <div className="resume-upload">
                <label className="upload-control">
                  <Upload size={18} />
                  <span>{readingFile ? 'Lecture du fichier…' : fileName ? 'Remplacer le fichier' : 'Importer un CV'}</span>
                  <input type="file" accept=".pdf,.docx,.txt,.md,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,text/plain,text/markdown" onChange={handleFileChange} disabled={readingFile} />
                </label>
                <span className="upload-formats">PDF, DOCX ou TXT · 10 Mo maximum</span>
                {fileStatus && <p className="file-status" role="status">{fileStatus}</p>}
                {fileName && <button type="button" className="text-button" onClick={clearResume}>Retirer le CV</button>}
              </div>
              <div className="inputs">
                <label className="text-field" htmlFor="resume-text"><span>Texte du CV</span><textarea id="resume-text" value={resumeText} onChange={(event) => { setResumeText(event.target.value.slice(0, 30000)); setFileName(''); setFileStatus(''); setAnalysis(null); }} placeholder="Ou colle ici le texte de ton CV" maxLength={30000} /><small>{resumeText.length} / 30 000 caractères</small></label>
                <label className="text-field" htmlFor="job-text"><span>Offre d’emploi</span><textarea id="job-text" value={jobText} onChange={(event) => { setJobText(event.target.value.slice(0, 20000)); setAnalysis(null); }} placeholder="Colle ici le descriptif complet du poste" maxLength={20000} /><small>{jobText.length} / 20 000 caractères</small></label>
              </div>
              {error && <p className="form-error" role="alert">{error}</p>}
              <button className="button button--primary analyze" onClick={runAnalysis} disabled={readingFile}>Comparer les textes <ArrowUpRight size={17} /></button>
              <p className="form-footnote">Les CV scannés en image ne sont pas reconnus. Copie leur texte dans le champ.</p>
            </div>
          </div>
        </section>

        {analysis && (
          <section className="result container" id="result" aria-live="polite">
            <div className="result-head"><p className="section-index">02 / résultat</p><p className="sample-note">Lecture des termes du CV et de l’offre</p></div>
            <div className="result-grid">
              <div className="result-score">
                <span>Critères repérés dans le CV</span>
                <strong>{analysis.score}</strong><small>/100</small>
                <div className="score-bar" role="img" aria-label={analysis.score + ' pour cent des critères repérés sont présents'}><i style={{ width: analysis.score + '%' }} /></div>
                <p>{analysis.matched.length} critère{analysis.matched.length === 1 ? '' : 's'} repéré{analysis.matched.length === 1 ? '' : 's'} sur {analysis.total} détecté{analysis.total === 1 ? '' : 's'} dans l’offre.</p>
              </div>
              <div className="result-findings">
                <div><h3>Présents dans ton CV</h3>{analysis.matched.length ? analysis.matched.map((item) => <p className="finding" key={item}><Check size={15} />{item}</p>) : <p className="finding-empty">Aucun des critères détectés n’apparaît clairement dans le texte fourni.</p>}</div>
                <div><h3>À vérifier si c’est vrai</h3>{analysis.missing.length ? analysis.missing.map((item) => <p className="finding finding--missing" key={item}><X size={15} />{item}</p>) : <p className="finding-empty">Tous les critères repérés dans cette offre apparaissent dans ton CV.</p>}</div>
              </div>
            </div>
            <p className="method-note">Ce pourcentage mesure uniquement la présence de mots-clés repérés. Il ne prédit pas une décision de recrutement et ne remplace pas une relecture humaine.</p>
            <div className="adaptation-plan">
              <div className="adaptation-heading">
                <div><p className="section-index">03 / adapter</p><h2>Des pistes concrètes pour cette offre.</h2></div>
                <p>Chaque suggestion part du texte fourni. Les critères absents restent à vérifier : CVmatch n’invente ni expérience ni compétence.</p>
              </div>
              <div className="adaptation-list">
                {analysis.adaptations.map((item, index) => (
                  <article className="adaptation-item" key={item.title}>
                    <span className="adaptation-number">0{index + 1}</span>
                    <div><h3>{item.title}</h3>{item.quote && <blockquote>« {item.quote} »</blockquote>}<p>{item.detail}</p></div>
                    <span className={'adaptation-tag adaptation-tag--' + item.kind}>{item.kind === 'highlight' ? 'Déjà présent' : 'À confirmer'}</span>
                  </article>
                ))}
                {!analysis.adaptations.length && <p className="finding-empty">Aucune adaptation fiable n’a pu être déduite des textes saisis.</p>}
              </div>
              <div className="locked-delivery">
                <div className="locked-icon"><LockKeyhole size={19} /></div>
                <div><p className="section-index">04 / recevoir</p><h3>Ton CV réorganisé, prêt à télécharger</h3><p>Pour {priceLabel}, les passages les plus pertinents seront placés en premier. Les règles locales conservent ton texte et n’inventent aucune expérience.</p><label className="consent-control"><input type="checkbox" checked={consent} onChange={(event) => setConsent(event.target.checked)} /><span>J’accepte que mon CV et l’offre soient transmis temporairement à CVmatch pour préparer le document après confirmation du paiement.</span></label><small>Le site ne peut pas empêcher une capture d’écran. Le paiement protège l’accès au fichier, pas ce qui est visible après livraison.</small>
                  {deliveryError && <p className="delivery-error" role="alert">{deliveryError}</p>}
                  {delivering && <p className="file-status" role="status">{serviceReady ? 'Préparation du paiement ou du document…' : 'Vérification de la configuration…'}</p>}
                </div>
                <button className="button button--primary" type="button" onClick={startCheckout} disabled={!serviceReady || !consent || delivering}>{delivering ? 'Un instant…' : `Payer ${priceLabel}`} <LockKeyhole size={16} /></button>
              </div>
            </div>
          </section>
        )}

        {(delivering || deliveryError || adaptedResume) && (
          <section className="delivery-result container" id="delivery-result" aria-live="polite">
            {delivering && <p role="status">Vérification du paiement et préparation du CV…</p>}
            {deliveryError && <p className="delivery-error" role="alert">{deliveryError}</p>}
            {adaptedResume && <div className="delivered-card"><div><p className="section-index">Document prêt</p><h2>Ton CV adapté à l’offre est prêt.</h2><p>{adaptedResume.method}</p></div><button className="button button--primary" type="button" onClick={downloadAdaptedResume}>Télécharger mon CV <ArrowUpRight size={17} /></button></div>}
          </section>
        )}

        <section className="process container" id="process">
          <div className="process-head"><p className="section-index">03 / le parcours</p><h2>Une comparaison, sans transfert de document.</h2><p>Les fichiers et les textes restent dans la page ouverte sur ton appareil.</p></div>
          <ol className="process-list">
            <li><span className="step-number">01</span><FileText size={20} /><div><h3>Importer ou coller</h3><p>PDF, DOCX ou texte brut, puis l’offre visée.</p></div></li>
            <li><span className="step-number">02</span><ScanSearch size={20} /><div><h3>Comparer les critères</h3><p>Le navigateur repère des compétences et mots-clés dans les deux textes.</p></div></li>
            <li><span className="step-number">03</span><Check size={20} /><div><h3>Relire avec discernement</h3><p>Ajoute un critère dans ton CV seulement s’il reflète ton expérience.</p></div></li>
            <li><span className="step-number">04</span><LockKeyhole size={20} /><div><h3>Recevoir le document adapté</h3><p>Après paiement, récupère une version réorganisée et personnalisée à l’offre.</p></div></li>
          </ol>
        </section>

        <section className="privacy-section" id="privacy">
          <div className="container privacy-content"><LockKeyhole size={21} /><div><h2>Confidentialité et limites</h2><p>La comparaison gratuite se fait dans ton navigateur. Si tu acceptes la préparation après paiement, le texte du CV et l’offre sont transmis à la fonction CVmatch de Cloudflare pour cette requête ; ils ne sont pas enregistrés dans une base de données par l’application. L’adaptation réorganise les passages et repère les mots partagés : elle peut manquer des synonymes et ne remplace pas une relecture. Un site ne peut pas empêcher les captures d’écran.</p></div></div>
        </section>
      </div>

      <footer className="footer container"><a className="wordmark" href="#main"><span className="wordmark-mark">+</span><span>CVmatch</span></a><p>Compare gratuitement, adapte et télécharge après paiement.</p><p>© 2026 CVmatch</p></footer>
    </main>
  );
}

