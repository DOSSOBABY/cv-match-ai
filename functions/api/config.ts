type Env = { STRIPE_SECRET_KEY?: string; CV_PRICE_CENTS?: string; CV_CURRENCY?: string };
type Context = { env: Env };

export function onRequestGet({ env }: Context) {
  return Response.json({
    ready: Boolean(env.STRIPE_SECRET_KEY),
    amount: Number(env.CV_PRICE_CENTS || '499'),
    currency: (env.CV_CURRENCY || 'eur').toUpperCase(),
  }, {
    headers: { 'Cache-Control': 'no-store' },
  });
}
