import { describe, it } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { runAction } from "../src/action.mjs";

describe("Checkout Watch GitHub Action", () => {
  it("writes outputs and summary table and respects fail-on-critical", async () => {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "checkout-watch-action-"));
    try {
      const outputPath = path.join(tmp, "github_output.txt");
      const summaryPath = path.join(tmp, "github_summary.md");
      fs.writeFileSync(outputPath, "", "utf8");
      fs.writeFileSync(summaryPath, "", "utf8");

      const mockFetch = async (url) => ({
        status: url.endsWith("/checkout") ? 500 : 200,
        async text() {
          return url.endsWith("/cart") ? "<html><body><h1>Your Cart</h1></body></html>" : "<html><body>OK</body></html>";
        }
      });

      const logs = [];
      const failRes = await runAction({
        storeUrl: "https://shop.example.com",
        paths: "/,/cart,/checkout",
        failOnCritical: true,
        fetchImpl: mockFetch,
        githubOutput: outputPath,
        githubSummary: summaryPath,
        log: (line) => logs.push(line)
      });

      assert.equal(failRes.exitCode, 1);
      assert.equal(failRes.report.overallStatus, "CRITICAL");
      assert.equal(failRes.report.counts.critical, 2);
      assert.ok(logs.some((l) => l.startsWith("::error title=Checkout Watch (CHECKOUT_HTTP_ERROR)::")));

      const outText = fs.readFileSync(outputPath, "utf8");
      assert.match(outText, /overall_status=CRITICAL/);
      assert.match(outText, /critical_count=2/);

      const summaryText = fs.readFileSync(summaryPath, "utf8");
      assert.match(summaryText, /\| Severity \| Code \| Page \| Detail \|/);
      assert.match(summaryText, /buy\.polar\.sh\/polar_cl_p4S8EhBUNL6CvAt7fwy5JRuJvUCJdcZviPU9501dIMQ/);
      assert.match(summaryText, /marketbrief247@gmail\.com/);

      const passRes = await runAction({
        storeUrl: "https://shop.example.com",
        paths: "/,/cart,/checkout",
        failOnCritical: false,
        fetchImpl: mockFetch,
        log: () => {}
      });
      assert.equal(passRes.exitCode, 0);
    } finally {
      fs.rmSync(tmp, { recursive: true, force: true });
    }
  });

  it("blocks private/localhost URLs via SSRF guard", async () => {
    await assert.rejects(
      () => runAction({ storeUrl: "http://127.0.0.1", log: () => {} }),
      /Invalid or blocked storefront URL/
    );
  });
});
