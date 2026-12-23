import { validateStoreUrl, inspectStoreHtml, analyzeStoreSnapshot } from "./checker.mjs";

/**
 * Safely run a lightweight read-only HTTP diagnostic against an owner-authorized storefront.
 * Never submits forms or executes payments.
 */
export async function runHttpDiagnostic(baseUrl, { paths = ["/", "/cart", "/checkout"], fetchImpl = fetch, timeoutMs = 10000 } = {}) {
  const validation = validateStoreUrl(baseUrl);
  if (!validation.ok) {
    throw new Error(`Invalid or blocked storefront URL (${validation.reason}): ${baseUrl}`);
  }

  const origin = new URL(validation.url).origin;
  const pages = [];

  for (const relPath of paths) {
    const targetUrl = new URL(relPath, origin).toString();
    const label = relPath === "/" ? "homepage" : relPath.replace(/^\//, "");
    const critical = /checkout|cart/i.test(relPath);
    const start = Date.now();
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);

    try {
      const res = await fetchImpl(targetUrl, {
        method: "GET",
        redirect: "follow",
        headers: { "User-Agent": "CheckoutWatch/0.1 (+authorized-store-diagnostic)" },
        signal: controller.signal
      });
      const html = await res.text();
      pages.push(
        inspectStoreHtml(html, {
          pageUrl: targetUrl,
          label,
          status: res.status,
          loadMs: Date.now() - start,
          critical
        })
      );
    } catch {
      pages.push({
        label,
        url: targetUrl,
        status: 0,
        loadMs: Date.now() - start,
        critical,
        viewport: "http-html",
        hasMixedContentForm: false,
        disabledSubmitButton: false,
        missingCheckoutCta: false
      });
    } finally {
      clearTimeout(timer);
    }
  }

  return analyzeStoreSnapshot({
    storeUrl: origin,
    checkedAt: new Date().toISOString(),
    pages,
    consoleErrors: [],
    failedRequests: []
  });
}
