/** Public merchant-owned payment pages. A payment-page visit never confirms a sale. */
export function merchantCheckoutUrl(input: string, totalCents: number, reference: string): string | null {
  if (!Number.isSafeInteger(totalCents) || totalCents <= 0 || input.length > 500) return null;
  try {
    const url = new URL(input.trim());
    if (url.protocol !== 'https:' || url.username || url.password || url.port || url.search || url.hash) return null;
    if (url.hostname === 'pay.yoco.com' && /^\/[a-z0-9_-]+\/?$/i.test(url.pathname)) {
      url.searchParams.set('amount', (totalCents / 100).toFixed(2));
      url.searchParams.set('reference', reference);
      return url.href;
    }
    if (url.hostname === 'paystack.com' && /^\/pay\/[a-z0-9_-]+\/?$/i.test(url.pathname)) return url.href;
    return null;
  } catch {
    return null;
  }
}
