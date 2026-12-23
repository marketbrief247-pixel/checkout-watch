const PRIVATE_HOST_PATTERNS = [
  /^localhost$/i,
  /\.local$/i,
  /^127\./,
  /^10\./,
  /^192\.168\./,
  /^169\.254\./,
  /^172\.(1[6-9]|2\d|3[01])\./,
  /^0\./,
  /^::1$/,
  /^\[::1\]$/
];

/**
 * Validate owner-supplied storefront URLs strictly to prevent SSRF or non-HTTP schemes.
 */
export function validateStoreUrl(rawUrl) {
  let parsed;
  try {
    parsed = new URL(String(rawUrl || "").trim());
  } catch {
    return { ok: false, reason: "INVALID_URL" };
  }

  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    return { ok: false, reason: "UNSUPPORTED_SCHEME" };
  }

  const host = parsed.hostname.toLowerCase();
  if (PRIVATE_HOST_PATTERNS.some((re) => re.test(host))) {
    return { ok: false, reason: "PRIVATE_HOST_BLOCKED" };
  }

  return { ok: true, url: parsed.toString(), hostname: host };
}

/**
 * Analyze a storefront diagnostic snapshot (HTTP, JS console, network, forms, mobile CTA)
 * and classify actionable revenue-risk findings. Never completes real payments.
 */
export function analyzeStoreSnapshot(snapshot = {}, { slowThresholdMs = 3500 } = {}) {
  const findings = [];

  const pages = Array.isArray(snapshot.pages) ? snapshot.pages : [];
  for (const p of pages) {
    const label = p.label || p.url || "page";
    if (typeof p.status === "number" && (p.status === 0 || p.status >= 400)) {
      findings.push({
        severity: p.critical ? "CRITICAL" : "HIGH",
        code: "CHECKOUT_HTTP_ERROR",
        page: label,
        detail: `${label} returned HTTP ${p.status} (${p.url || "unknown URL"}).`
      });
    }
    if (typeof p.loadMs === "number" && p.loadMs > slowThresholdMs) {
      findings.push({
        severity: "MEDIUM",
        code: "SLOW_LOAD",
        page: label,
        detail: `${label} loaded in ${p.loadMs}ms (above ${slowThresholdMs}ms threshold).`
      });
    }
    if (p.hasMixedContentForm) {
      findings.push({
        severity: "HIGH",
        code: "MIXED_CONTENT_FORM",
        page: label,
        detail: `HTTPS ${label} contains a form submitting over insecure http:// action URL.`
      });
    }
    if (p.missingCheckoutCta) {
      findings.push({
        severity: "CRITICAL",
        code: "MISSING_OR_OBSTRUCTED_CTA",
        page: label,
        detail: `Primary cart/checkout CTA missing or obstructed on ${label} (${p.viewport || "desktop"}).`
      });
    }
    if (p.disabledSubmitButton) {
      findings.push({
        severity: "HIGH",
        code: "DISABLED_SUBMIT_BUTTON",
        page: label,
        detail: `Form or checkout submit button appears permanently disabled on ${label}.`
      });
    }
  }

  for (const err of snapshot.consoleErrors || []) {
    findings.push({
      severity: /stripe|paypal|checkout|cart|wc-ajax|payment/i.test(String(err)) ? "CRITICAL" : "HIGH",
      code: "JS_CONSOLE_ERROR",
      page: snapshot.storeUrl || "storefront",
      detail: `Runtime JS error: ${String(err).slice(0, 220)}`
    });
  }

  for (const req of snapshot.failedRequests || []) {
    const reqUrl = String(req.url || "");
    const isCheckoutCritical = /wc-ajax|\/cart|\/checkout|stripe|paypal|payments|shopify/i.test(reqUrl);
    findings.push({
      severity: isCheckoutCritical ? "CRITICAL" : "HIGH",
      code: "FAILED_NETWORK_REQUEST",
      page: reqUrl,
      detail: `Network failure (${req.status ?? "network"}) on ${reqUrl.slice(0, 180)}`
    });
  }

  const criticalCount = findings.filter((f) => f.severity === "CRITICAL").length;
  const highCount = findings.filter((f) => f.severity === "HIGH").length;
  const mediumCount = findings.filter((f) => f.severity === "MEDIUM").length;

  let overallStatus = "HEALTHY";
  if (criticalCount > 0) overallStatus = "CRITICAL";
  else if (highCount > 0) overallStatus = "WARNING";
  else if (mediumCount > 0) overallStatus = "DEGRADED";

  return {
    storeUrl: snapshot.storeUrl || "",
    checkedAt: snapshot.checkedAt || new Date().toISOString(),
    overallStatus,
    counts: {
      total: findings.length,
      critical: criticalCount,
      high: highCount,
      medium: mediumCount
    },
    findings
  };
}

/**
 * Inspect raw storefront HTML safely (HTTP-only diagnostic mode without browser execution).
 */
export function inspectStoreHtml(html = "", { pageUrl = "https://example.com/", label = "page", status = 200, loadMs = 0, critical = false } = {}) {
  const text = String(html || "");
  const isHttps = String(pageUrl).startsWith("https://");
  const hasMixedContentForm = isHttps && /<form[^>]+action=["']http:\/\//i.test(text);
  const disabledSubmitButton =
    /<button[^>]+type=["']submit["'][^>]*\bdisabled\b/i.test(text) ||
    /<input[^>]+type=["']submit["'][^>]*\bdisabled\b/i.test(text);

  const isCartOrCheckout = /cart|checkout/i.test(label) || /\/(cart|checkout)\b/i.test(String(pageUrl));
  const hasCtaText = /(add to cart|proceed to checkout|place order|checkout|buy now|カート|購入|注文)/i.test(text);
  const missingCheckoutCta = isCartOrCheckout && status >= 200 && status < 400 && text.length > 0 && !hasCtaText;

  return {
    label,
    url: pageUrl,
    status,
    loadMs,
    critical,
    viewport: "http-html",
    hasMixedContentForm,
    disabledSubmitButton,
    missingCheckoutCta
  };
}

/**
 * Build Slack & Discord compatible webhook alert payloads for detected checkout failures.
 */
export function formatAlertPayload(report, target = "slack") {
  const header = `[${report.overallStatus}] Checkout Watch alert for ${report.storeUrl} (${report.counts.critical} critical, ${report.counts.high} high)`;
  const lines = report.findings
    .slice(0, 8)
    .map((f) => `- [${f.severity}] ${f.code}: ${f.detail}`);
  const bodyText = [header, ...lines].join("\n");

  if (target === "discord") {
    return { content: bodyText };
  }
  return {
    text: bodyText,
    blocks: [
      {
        type: "section",
        text: { type: "mrkdwn", text: `*${header}*\n${lines.join("\n")}` }
      }
    ]
  };
}
