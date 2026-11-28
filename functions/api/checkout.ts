type Env = { STRIPE_SECRET_KEY?: string; CV_PRICE_CENTS?: string; CV_CURRENCY?: string };
type Context = { request: Request; env: Env };

const json = (body: unknown, status = 200) => Response.json(body, {
  status,
  headers: { 'Cache-Control': 'no-store' },
});

export async function onRequestPost({ request, env }: Context) {
  if (!env.STRIPE_SECRET_KEY) return json({ error: 'Le paiement n’est pas encore configuré.' }, 503);
  if (request.headers.get('Origin') !== new URL(request.url).origin) return json({ error: 'Requête refusée.' }, 403);

  const orderId = crypto.randomUUID();
  const amount = Number(env.CV_PRICE_CENTS || '499');
  const currency = (env.CV_CURRENCY || 'eur').toLowerCase();
  if (!Number.isInteger(amount) || amount < 100 || amount > 100000 || !/^[a-z]{3}$/.test(currency)) {
    return json({ error: 'Le tarif configuré est invalide.' }, 500);
  }

  const site = new URL(request.url).origin;
  const form = new URLSearchParams({
    mode: 'payment',
    success_url: `${site}/?payment=success&session_id={CHECKOUT_SESSION_ID}&order_id=${orderId}`,
    cancel_url: `${site}/?payment=cancelled&order_id=${orderId}`,
    client_reference_id: orderId,
    'metadata[order_id]': orderId,
    'line_items[0][quantity]': '1',
    'line_items[0][price_data][currency]': currency,
    'line_items[0][price_data][unit_amount]': String(amount),
    'line_items[0][price_data][product_data][name]': 'CV adapté à une offre d’emploi',
  });

  const response = await fetch('https://api.stripe.com/v1/checkout/sessions', {
    method: 'POST',
    headers: { Authorization: `Bearer ${env.STRIPE_SECRET_KEY}`, 'Content-Type': 'application/x-www-form-urlencoded' },
    body: form,
  });
  const session = await response.json() as { url?: string; error?: { message?: string } };
  if (!response.ok || !session.url) return json({ error: 'Impossible de créer le paiement pour le moment.' }, 502);
  return json({ url: session.url, order_id: orderId });
}
