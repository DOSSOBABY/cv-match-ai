type Env = { STRIPE_SECRET_KEY?: string };
type Context = { request: Request; env: Env };

const json = (body: unknown, status = 200) => Response.json(body, {
  status,
  headers: { 'Cache-Control': 'no-store' },
});

const ignored = new Set('avec dans pour par sur chez sous sans entre depuis pendant vers comme plus moins tres bien votre vos nous vous notre nos leur leurs elles ils elle lui les des une un aux du de la le et ou est sont sera etre avoir faire fait ses ces qui que quoi dont peut peuvent devra devront afin ainsi alors aussi autre autres chaque plusieurs toutes tous tout toute certains certaines experience profil poste missions mission candidat candidate recherche recherchez souhaite souhaitons requis requise requises minimum ideal ideale connaissance competences competence capacite capacites maitrise maitriser environnement equipe entreprise personne participer assurer responsable responsabilite responsabilites annee annees niveau formation diplome travail travaille travailler contribuer monde secteur emploi candidature'.split(' '));

function normalize(value: string) {
  return value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9+#.]+/g, ' ').replace(/\s+/g, ' ').trim();
}

export async function onRequestPost({ request, env }: Context) {
  if (!env.STRIPE_SECRET_KEY) return json({ error: 'Le paiement n’est pas encore configuré.' }, 503);
  if (request.headers.get('Origin') !== new URL(request.url).origin) return json({ error: 'Requête refusée.' }, 403);

  let payload: { session_id?: string; order_id?: string; resume?: string; job?: string };
  try {
    payload = await request.json() as typeof payload;
  } catch {
    return json({ error: 'Requête invalide.' }, 400);
  }
  if (!payload.session_id || !payload.order_id || !payload.resume || !payload.job || payload.resume.length > 30000 || payload.job.length > 20000) {
    return json({ error: 'Les textes du CV ou de l’offre sont incomplets.' }, 400);
  }

  const paymentResponse = await fetch(`https://api.stripe.com/v1/checkout/sessions/${encodeURIComponent(payload.session_id)}`, {
    headers: { Authorization: `Bearer ${env.STRIPE_SECRET_KEY}` },
  });
  if (!paymentResponse.ok) return json({ error: 'Impossible de vérifier ce paiement.' }, 502);
  const session = await paymentResponse.json() as { payment_status?: string; metadata?: { order_id?: string }; client_reference_id?: string };
  if (session.payment_status !== 'paid' || session.metadata?.order_id !== payload.order_id || session.client_reference_id !== payload.order_id) {
    return json({ error: 'Paiement non confirmé pour cette commande.' }, 402);
  }

  const terms = Array.from(new Set(normalize(payload.job).split(' ').filter((word) => word.length >= 4 && !ignored.has(word) && !/^\d+$/.test(word))));
  const paragraphs = payload.resume.split(/\n+/).map((text) => text.trim()).filter(Boolean).map((text, index) => ({
    text,
    index,
    score: terms.reduce((total, term) => total + (normalize(text).includes(` ${term} `) ? 1 : 0), 0),
  }));
  const relevant = paragraphs.filter((paragraph) => paragraph.score > 0).sort((a, b) => b.score - a.score || a.index - b.index);
  const other = paragraphs.filter((paragraph) => paragraph.score === 0);
  return json({
    title: 'CV adapté à l’offre',
    relevant: relevant.map(({ text }) => text),
    other: other.map(({ text }) => text),
    matched: terms.filter((term) => relevant.some((paragraph) => normalize(paragraph.text).includes(` ${term} `))).slice(0, 15),
    method: 'Réorganisation des passages du CV selon les mots présents dans l’offre. Aucun contenu n’a été inventé ni reformulé par une IA.',
  });
}
