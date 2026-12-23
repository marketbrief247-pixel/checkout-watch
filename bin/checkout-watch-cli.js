#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { runHttpDiagnostic } from "../src/runner.mjs";

const PRO_CHECKOUT_URL = "https://buy.polar.sh/polar_cl_p4S8EhBUNL6CvAt7fwy5JRuJvUCJdcZviPU9501dIMQ";

/**
 * Format diagnostic findings into a concise human-readable report with upgrade CTA.
 */
export function formatCliReport(report) {
  const lines = [
    `Checkout Watch Diagnostic — ${report.storeUrl}`,
    `Status: ${report.overallStatus} (critical: ${report.counts.critical}, high: ${report.counts.high}, medium: ${report.counts.medium})`,
    `Checked at: ${report.checkedAt}`
  ];

  if (report.findings.length > 0) {
    lines.push("", "Findings:");
    for (const f of report.findings) {
      lines.push(`- [${f.severity}] ${f.code} (${f.page}): ${f.detail}`);
    }
    lines.push(
      "",
      `Automate hourly checkout + Mobile Safari monitoring & Slack/Discord alerts ($19/mo): ${PRO_CHECKOUT_URL}`
    );
  } else {
    lines.push(
      "",
      "No HTTP, mixed-content, disabled-submit, or missing-CTA issues detected in this read-only check.",
      `Need continuous hourly browser/checkout checks + Slack/Discord alerts ($19/mo)? ${PRO_CHECKOUT_URL}`
    );
  }

  return lines.join("\n");
}

/**
 * Execute CLI arguments against an owner-authorized storefront URL.
 */
export async function runCli(argv = process.argv.slice(2), { fetchImpl = fetch, out = console.log, errOut = console.error } = {}) {
  const jsonMode = argv.includes("--json");
  const targetUrl = argv.find((arg) => !arg.startsWith("-"));

  if (!targetUrl) {
    errOut("Usage: checkout-watch <https://yourstore.com> [--json]");
    return 2;
  }

  try {
    const report = await runHttpDiagnostic(targetUrl, { fetchImpl });
    if (jsonMode) {
      out(JSON.stringify({ ...report, proCheckoutUrl: PRO_CHECKOUT_URL }, null, 2));
    } else {
      out(formatCliReport(report));
    }
    return report.overallStatus === "CRITICAL" ? 1 : 0;
  } catch (err) {
    errOut(`Checkout Watch error: ${err.message}`);
    return 2;
  }
}

if (process.argv[1]) {
  const invoked = fs.existsSync(process.argv[1]) ? fs.realpathSync(process.argv[1]) : path.resolve(process.argv[1]);
  if (invoked === fs.realpathSync(fileURLToPath(import.meta.url))) {
    runCli().then((code) => {
      process.exitCode = code;
    });
  }
}
