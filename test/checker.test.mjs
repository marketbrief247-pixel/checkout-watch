import { describe, it } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { validateStoreUrl, analyzeStoreSnapshot, inspectStoreHtml, formatAlertPayload } from "../src/checker.mjs";
import { runHttpDiagnostic } from "../src/runner.mjs";
import { buildLanding } from "../src/build-landing.mjs";
import { runCli } from "../bin/checkout-watch-cli.js";

describe("Checkout Watch — Silent Cart, Checkout & Form Monitor", () => {
  it("blocks invalid schemes and private/localhost SSRF URLs", () => {
    assert.equal(validateStoreUrl("https://shop.example.com").ok, true);
    assert.equal(validateStoreUrl("http://127.0.0.1/admin").ok, false);
    assert.equal(validateStoreUrl("http://192.168.1.10/").ok, false);
    assert.equal(validateStoreUrl("http://localhost:8080/").ok, false);
    assert.equal(validateStoreUrl("file:///etc/passwd").ok, false);
  });

  it("detects critical checkout failures, JS errors, mobile CTA obstruction, and mixed content", () => {
    const report = analyzeStoreSnapshot({
      storeUrl: "https://shop.example.com",
      checkedAt: "2026-12-23T00:00:00Z",
      pages: [
        inspectStoreHtml('<form action="http://shop.example.com/pay"><button type="submit" disabled>Buy</button></form>', {
          pageUrl: "https://shop.example.com/checkout",
          label: "checkout",
          status: 200,
          loadMs: 4200,
          critical: true
        })
      ],
      consoleErrors: ["TypeError: Cannot read properties of undefined (Stripe payment)"],
      failedRequests: [{ url: "https://shop.example.com/?wc-ajax=checkout", status: 500 }]
    });

    assert.equal(report.overallStatus, "CRITICAL");
    const codes = new Set(report.findings.map((f) => f.code));
    assert.ok(codes.has("MIXED_CONTENT_FORM"));
    assert.ok(codes.has("DISABLED_SUBMIT_BUTTON"));
    assert.ok(codes.has("SLOW_LOAD"));
    assert.ok(codes.has("JS_CONSOLE_ERROR"));
    assert.ok(codes.has("FAILED_NETWORK_REQUEST"));

    const slack = formatAlertPayload(report, "slack");
    assert.match(slack.text, /CRITICAL/);
    assert.match(slack.text, /wc-ajax=checkout/);

    const discord = formatAlertPayload(report, "discord");
    assert.match(discord.content, /shop\.example\.com/);
  });

  it("runs mocked HTTP diagnostic and builds landing HTML cleanly", async () => {
    const mockFetch = async (url) => ({
      status: url.endsWith("/checkout") ? 500 : 200,
      async text() {
        return url.endsWith("/cart") ? "<html><body><h1>Your Cart</h1></body></html>" : "<html><body>OK</body></html>";
      }
    });

    const report = await runHttpDiagnostic("https://demo-store.example", { fetchImpl: mockFetch });
    assert.equal(report.overallStatus, "CRITICAL");
    const codes = new Set(report.findings.map((f) => f.code));
    assert.ok(codes.has("CHECKOUT_HTTP_ERROR"));
    assert.ok(codes.has("MISSING_OR_OBSTRUCTED_CTA"));

    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "checkout-watch-"));
    try {
      const built = buildLanding({ outDir: tmp });
      assert.ok(built.bytes > 1000);
      const html = fs.readFileSync(built.outPath, "utf8");
      const robots = fs.readFileSync(path.join(tmp, "robots.txt"), "utf8");
      const sitemap = fs.readFileSync(path.join(tmp, "sitemap.xml"), "utf8");
      assert.match(html, /wc-ajax=checkout/);
      assert.match(html, /\$19\/mo/);
      assert.match(html, /rel="canonical"/);
      assert.match(html, /property="og:title"/);
      assert.match(html, /buy\.polar\.sh\/polar_cl_p4S8EhBUNL6CvAt7fwy5JRuJvUCJdcZviPU9501dIMQ/);
      assert.match(robots, /Sitemap: https:\/\/marketbrief247-pixel\.github\.io\/checkout-watch\/sitemap\.xml/);
      assert.match(sitemap, /<loc>https:\/\/marketbrief247-pixel\.github\.io\/checkout-watch\/<\/loc>/);

      const logs = [];
      const cliCode = await runCli(["https://demo-store.example", "--json"], {
        fetchImpl: mockFetch,
        out: (line) => logs.push(line),
        errOut: () => {}
      });
      assert.equal(cliCode, 1);
      const parsed = JSON.parse(logs.join("\n"));
      assert.equal(parsed.overallStatus, "CRITICAL");
      assert.match(parsed.proCheckoutUrl, /polar_cl_p4S8EhBUNL6CvAt7fwy5JRuJvUCJdcZviPU9501dIMQ/);
    } finally {
      fs.rmSync(tmp, { recursive: true, force: true });
    }
  });
});
