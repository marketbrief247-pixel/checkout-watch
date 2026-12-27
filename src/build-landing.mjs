import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PROJECT_ROOT = path.resolve(__dirname, "..");

function escapeHtml(str) {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/**
 * Generate the static Checkout Watch landing & sample diagnostic page.
 */
export function buildLanding({
  outDir = path.join(PROJECT_ROOT, "docs"),
  siteUrl = "https://marketbrief247-pixel.github.io/checkout-watch"
} = {}) {
  fs.mkdirSync(outDir, { recursive: true });
  const normalizedSiteUrl = siteUrl.replace(/\/+$/, "");
  const generatedAt = new Date().toISOString();
  const description = "24/7 functional monitoring for WooCommerce, Shopify, and custom storefronts. Catch broken checkout buttons, wc-ajax 500s, JS crashes, and mobile Safari layout traps that basic uptime pingers miss.";
  const jsonLd = JSON.stringify({
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: "Checkout Watch",
    url: `${normalizedSiteUrl}/`,
    description
  });

  const sampleFindings = [
    { sev: "CRITICAL", code: "FAILED_NETWORK_REQUEST", msg: "POST /?wc-ajax=checkout returned HTTP 500 after plugin update (homepage still returned 200 OK)." },
    { sev: "CRITICAL", code: "MISSING_OR_OBSTRUCTED_CTA", msg: "Sticky chat widget overlapped the Mobile Safari 'Place Order' button (390×844 viewport)." },
    { sev: "HIGH", code: "JS_CONSOLE_ERROR", msg: "TypeError in payment script prevented Stripe Elements iframe from mounting." },
    { sev: "HIGH", code: "MIXED_CONTENT_FORM", msg: "HTTPS checkout page contained an insecure http:// form action URL blocked by browsers." }
  ];

  const rowsHtml = sampleFindings
    .map(
      (f) => `<tr>
        <td><span class="badge ${f.sev === "CRITICAL" ? "crit" : "high"}">${escapeHtml(f.sev)}</span></td>
        <td><code>${escapeHtml(f.code)}</code></td>
        <td>${escapeHtml(f.msg)}</td>
      </tr>`
    )
    .join("\n");

  const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Checkout Watch — Catch Broken Cart, Checkout &amp; Form Flows Before Customers Do</title>
  <meta name="description" content="${escapeHtml(description)}" />
  <link rel="canonical" href="${escapeHtml(normalizedSiteUrl)}/" />
  <meta property="og:title" content="Checkout Watch — Catch Broken Cart, Checkout &amp; Form Flows Before Customers Do" />
  <meta property="og:description" content="${escapeHtml(description)}" />
  <meta property="og:type" content="website" />
  <meta property="og:url" content="${escapeHtml(normalizedSiteUrl)}/" />
  <script type="application/ld+json">${jsonLd}</script>
  <style>
    :root { --bg: #0f172a; --card: #1e293b; --border: #334155; --fg: #f1f5f9; --muted: #94a3b8; --accent: #10b981; }
    body { font-family: system-ui, -apple-system, sans-serif; background: var(--bg); color: var(--fg); margin: 0; padding: 36px 20px; line-height: 1.6; }
    main { max-width: 900px; margin: 0 auto; }
    h1 { font-size: 2rem; line-height: 1.2; margin: 0 0 12px; }
    h2 { margin-top: 28px; }
    .sub { color: var(--muted); }
    .card { background: var(--card); border: 1px solid var(--border); border-radius: 10px; padding: 18px 20px; margin: 18px 0; }
    .grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(230px, 1fr)); gap: 12px; margin: 18px 0; }
    .price { font-size: 1.6rem; font-weight: 700; color: var(--accent); }
    .cta-btn { display: inline-block; background: var(--accent); color: #052e16; font-weight: 700; text-decoration: none; padding: 10px 18px; border-radius: 6px; }
    table { width: 100%; border-collapse: collapse; margin-top: 10px; font-size: 0.92rem; }
    th, td { text-align: left; padding: 10px; border-bottom: 1px solid var(--border); vertical-align: top; }
    th { color: var(--muted); }
    code { background: rgba(148,163,184,0.16); padding: 2px 6px; border-radius: 4px; }
    .badge { padding: 2px 7px; border-radius: 4px; font-size: 0.76rem; font-weight: 700; }
    .crit { background: #991b1b; color: #fecaca; }
    .high { background: #92400e; color: #fde68a; }
    .nav-links { display: flex; flex-wrap: wrap; gap: 14px; margin: 0 0 18px; font-size: 0.9rem; }
    .nav-links a { color: #38bdf8; text-decoration: none; }
    .nav-links a:hover { text-decoration: underline; }
    pre { background: #0b1220; border: 1px solid var(--border); border-radius: 6px; padding: 12px; overflow-x: auto; font-size: 0.84rem; margin: 10px 0 0; }
    .calc-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(170px, 1fr)); gap: 12px; margin-top: 10px; }
    .calc-field label { display: block; font-size: 0.82rem; color: var(--muted); margin-bottom: 4px; }
    .calc-field input { width: 100%; box-sizing: border-box; background: var(--bg); color: var(--fg); border: 1px solid var(--border); border-radius: 6px; padding: 8px 10px; font-size: 0.95rem; }
    .calc-out { margin-top: 14px; padding-top: 12px; border-top: 1px solid var(--border); display: flex; flex-wrap: wrap; gap: 20px; align-items: baseline; }
    .calc-num { font-size: 1.45rem; font-weight: 700; color: var(--accent); }
  </style>
</head>
<body>
  <main>
    <nav class="nav-links" aria-label="Resources">
      <a href="https://github.com/marketbrief247-pixel/checkout-watch" rel="noopener noreferrer">GitHub Source (MIT)</a>
      <a href="https://github.com/marketbrief247-pixel/checkout-watch/tree/main/wordpress-plugin" rel="noopener noreferrer">WordPress / WooCommerce Companion Plugin</a>
      <a href="https://dev.to/marketbrief247pixel/why-http-200-uptime-monitors-miss-broken-checkouts-wc-ajaxcheckout-js-crashes-mobile-ctas-2dg9" rel="noopener noreferrer">Technical Guide (Dev.to)</a>
    </nav>
    <h1>Your Store Returns <code>200 OK</code> — While Checkout Is Quietly Broken</h1>
    <p class="sub">Basic uptime pingers miss broken Add-to-Cart buttons, <code>wc-ajax=checkout</code> 500s, JS payment crashes, and Mobile Safari overlays. Checkout Watch monitors the real buying path safely without ever completing real payments.</p>

    <div class="grid">
      <div class="card">
        <strong>Free 1-Shot Diagnostic</strong>
        <div class="price">$0</div>
        <p class="sub">HTTP, form action, mixed-content, and CTA presence check for your storefront URL (owner-authorized stores only).</p>
        <a class="cta-btn" style="background:#334155;color:#f1f5f9;" href="https://github.com/marketbrief247-pixel/checkout-watch/issues/new?title=Free+Store+Diagnostic+Request" rel="noopener noreferrer">Request Free Check</a>
      </div>
      <div class="card" style="border-color:var(--accent);">
        <strong>Pro Hourly Monitoring</strong>
        <div class="price">$19/mo</div>
        <p class="sub">Hourly checkout &amp; cart path checks, Mobile Safari viewport validation, and instant Slack / Discord / email failure alerts (cancel anytime).</p>
        <a class="cta-btn" href="https://buy.polar.sh/polar_cl_p4S8EhBUNL6CvAt7fwy5JRuJvUCJdcZviPU9501dIMQ" rel="noopener noreferrer">Subscribe to Pro ($19/mo)</a>
      </div>
      <div class="card">
        <strong>Agency Plan (10 Stores)</strong>
        <div class="price">$49/mo</div>
        <p class="sub">Catch client checkout failures before angry emails arrive — plus a 1-page monthly reliability summary per store.</p>
        <a class="cta-btn" style="background:#334155;color:#f1f5f9;" href="https://github.com/marketbrief247-pixel/checkout-watch/issues/new?title=Agency+10-Store+Monitoring+Inquiry" rel="noopener noreferrer">Inquire for Agencies</a>
      </div>
    </div>

    <div class="card">
      <strong>Interactive Checkout Downtime Revenue Loss Calculator</strong>
      <p class="sub" style="margin:6px 0 0;">Estimate how much a single undetected silent checkout failure costs compared to $19/mo monitoring.</p>
      <div class="calc-grid">
        <div class="calc-field">
          <label for="cwOrders">Daily Orders</label>
          <input id="cwOrders" type="number" min="1" step="1" value="40" />
        </div>
        <div class="calc-field">
          <label for="cwAov">Average Order Value (USD)</label>
          <input id="cwAov" type="number" min="1" step="1" value="85" />
        </div>
        <div class="calc-field">
          <label for="cwHours">Hours Undetected</label>
          <input id="cwHours" type="number" min="1" max="168" step="1" value="6" />
        </div>
      </div>
      <div class="calc-out">
        <div><span class="sub">Est. Lost Revenue / Incident:</span> <span id="cwLost" class="calc-num">$850</span></div>
        <div><span class="sub">Months of Pro ($19/mo) Covered:</span> <span id="cwMonths" class="calc-num">44.7</span></div>
      </div>
    </div>

    <div class="card">
      <strong>Instant CLI Check (Zero Clone)</strong>
      <p class="sub">Run a read-only 1-shot HTTP, mixed-content, and CTA check against your authorized storefront right now:</p>
      <code>npx github:marketbrief247-pixel/checkout-watch https://yourstore.com</code>
    </div>

    <div class="card">
      <strong>GitHub Action (Post-Deploy / Hourly Cron)</strong>
      <p class="sub" style="margin:6px 0 0;">Run automated read-only checkout checks after every deploy or on an hourly schedule without placing real orders:</p>
      <pre><code>name: Checkout Watch Guard
on:
  schedule:
    - cron: "0 * * * *"
  workflow_dispatch:
jobs:
  check:
    runs-on: ubuntu-latest
    steps:
      - uses: marketbrief247-pixel/checkout-watch@v1
        with:
          store-url: "https://yourstore.com"
          paths: "/,/cart,/checkout"
          fail-on-critical: "true"</code></pre>
    </div>

    <div class="card">
      <strong>WordPress / WooCommerce Companion Plugin (Free Local Check)</strong>
      <p class="sub" style="margin:6px 0 10px;">Run zero-telemetry checks directly inside WP-Admin (<strong>Tools &rarr; Checkout Watch</strong>), including WooCommerce <code>wc-ajax</code> health.</p>
      <p style="margin:0 0 10px;"><a class="cta-btn" style="background:#334155;color:#f1f5f9;" href="https://github.com/marketbrief247-pixel/checkout-watch/raw/main/wordpress-plugin/checkout-watch-monitor-0.1.0.zip" rel="noopener noreferrer">Download Plugin ZIP (v0.1.0)</a></p>
      <ol class="sub" style="margin:0 0 0 18px;padding:0;">
        <li>In WordPress Admin, open <strong>Plugins &rarr; Add New &rarr; Upload Plugin</strong>.</li>
        <li>Upload <code>checkout-watch-monitor-0.1.0.zip</code> and click <strong>Activate Plugin</strong>.</li>
        <li>Open <strong>Tools &rarr; Checkout Watch</strong> and run the read-only diagnostic anytime.</li>
      </ol>
    </div>

    <div class="card">
      <strong>After Checkout (2-Minute Private Setup)</strong>
      <ol class="sub" style="margin:8px 0 0 18px;padding:0;">
        <li>Complete checkout on Polar.sh ($19/mo, cancel anytime, global VAT handled automatically).</li>
        <li>Send your authorized storefront URL(s) + Slack/Discord webhook privately via <a style="color:#38bdf8;" href="mailto:marketbrief247@gmail.com?subject=Checkout%20Watch%20Store%20Monitoring%20Setup&amp;body=Polar%20Order%20Email%3A%20%0AStorefront%20URL(s)%3A%20%0ASlack%20or%20Discord%20Webhook%20URL%20(kept%20private)%3A%20">private email</a> (or use the <a style="color:#38bdf8;" href="https://github.com/marketbrief247-pixel/checkout-watch/issues/new?title=Checkout+Watch+Store+Monitoring+Setup" rel="noopener noreferrer">public setup link</a> for non-secret requests).</li>
        <li>Hourly checkout &amp; form health alerts go live within 24 hours.</li>
      </ol>
    </div>

    <div class="card">
      <strong>Sample Silent Failures Caught (That UptimeRobot Misses)</strong>
      <table>
        <thead><tr><th>Severity</th><th>Detector</th><th>Real-World Failure Pattern</th></tr></thead>
        <tbody>${rowsHtml}</tbody>
      </table>
    </div>

    <div class="card">
      <strong>Safety First</strong>
      <p class="sub">Checkout Watch only inspects owner-authorized storefronts and stops before payment submission. No fake orders, no card charges, and zero SSRF risk (private IPs/localhost strictly blocked).</p>
    </div>
  </main>
  <script>
    (function () {
      var ordersEl = document.getElementById("cwOrders");
      var aovEl = document.getElementById("cwAov");
      var hoursEl = document.getElementById("cwHours");
      var lostEl = document.getElementById("cwLost");
      var monthsEl = document.getElementById("cwMonths");
      function update() {
        var orders = Math.max(0, Number(ordersEl.value) || 0);
        var aov = Math.max(0, Number(aovEl.value) || 0);
        var hours = Math.max(0, Number(hoursEl.value) || 0);
        var lost = Math.round((orders / 24) * aov * hours);
        var months = lost / 19;
        lostEl.textContent = "$" + lost.toLocaleString("en-US");
        monthsEl.textContent = months.toFixed(1);
      }
      ordersEl.addEventListener("input", update);
      aovEl.addEventListener("input", update);
      hoursEl.addEventListener("input", update);
      update();
    })();
  </script>
</body>
</html>
`;

  const outPath = path.join(outDir, "index.html");
  fs.writeFileSync(outPath, html, "utf8");
  const robotsTxt = `User-agent: *\nAllow: /\nSitemap: ${normalizedSiteUrl}/sitemap.xml\n`;
  const sitemapXml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n  <url><loc>${escapeHtml(normalizedSiteUrl)}/</loc><lastmod>${generatedAt}</lastmod><changefreq>weekly</changefreq><priority>1.0</priority></url>\n</urlset>\n`;
  fs.writeFileSync(path.join(outDir, "robots.txt"), robotsTxt, "utf8");
  fs.writeFileSync(path.join(outDir, "sitemap.xml"), sitemapXml, "utf8");
  return { outPath, bytes: Buffer.byteLength(html, "utf8"), files: ["index.html", "robots.txt", "sitemap.xml"] };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  console.log(JSON.stringify(buildLanding(), null, 2));
}
