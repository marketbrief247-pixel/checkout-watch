import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { runHttpDiagnostic } from "./runner.mjs";

const PRO_CHECKOUT_URL = "https://buy.polar.sh/polar_cl_p4S8EhBUNL6CvAt7fwy5JRuJvUCJdcZviPU9501dIMQ";
const LANDING_URL = "https://marketbrief247-pixel.github.io/checkout-watch/";

function parseBool(value, defaultValue) {
  if (value === undefined || value === null || value === "") return defaultValue;
  return String(value).trim().toLowerCase() !== "false";
}

function getInput(env, kebabName, defaultValue) {
  const snake = kebabName.toUpperCase().replace(/-/g, "_");
  const hyphen = kebabName.toUpperCase();
  const raw = env[`INPUT_${hyphen}`] ?? env[`INPUT_${snake}`];
  return raw !== undefined && raw !== "" ? raw : defaultValue;
}

function appendOutput(outputPath, key, value) {
  if (!outputPath) return;
  const text = String(value);
  if (text.includes("\n")) {
    const delimiter = `EOF_${Date.now()}_${Math.random().toString(16).slice(2)}`;
    fs.appendFileSync(outputPath, `${key}<<${delimiter}\n${text}\n${delimiter}\n`, "utf8");
  } else {
    fs.appendFileSync(outputPath, `${key}=${text}\n`, "utf8");
  }
}

/**
 * Execute the Checkout Watch read-only storefront guard GitHub Action.
 */
export async function runAction(options = {}) {
  const env = options.env || process.env;
  const storeUrl = options.storeUrl ?? getInput(env, "store-url", "");
  const rawPaths = options.paths ?? getInput(env, "paths", "/,/cart,/checkout");
  const failOnCritical =
    options.failOnCritical !== undefined
      ? Boolean(options.failOnCritical)
      : parseBool(getInput(env, "fail-on-critical", "true"), true);
  const rawTimeout = options.timeoutMs ?? getInput(env, "timeout-ms", "10000");
  const timeoutMs = Number.isFinite(Number(rawTimeout)) && Number(rawTimeout) > 0 ? Number(rawTimeout) : 10000;
  const log = options.log || console.log;

  if (!String(storeUrl || "").trim()) {
    throw new Error("'store-url' input is required.");
  }

  const parsedPaths = Array.isArray(rawPaths)
    ? rawPaths.map((p) => String(p).trim()).filter(Boolean)
    : String(rawPaths)
        .split(",")
        .map((p) => p.trim())
        .filter(Boolean);
  const paths = parsedPaths.length > 0 ? parsedPaths : ["/", "/cart", "/checkout"];

  const report = await runHttpDiagnostic(storeUrl, {
    paths,
    fetchImpl: options.fetchImpl || fetch,
    timeoutMs
  });

  for (const f of report.findings) {
    if (f.severity === "CRITICAL") {
      log(`::error title=Checkout Watch (${f.code})::[${f.page}] ${f.detail}`);
    } else {
      log(`::warning title=Checkout Watch (${f.code})::[${f.page}] ${f.detail}`);
    }
  }

  const githubOutput = options.githubOutput ?? env.GITHUB_OUTPUT;
  appendOutput(githubOutput, "overall_status", report.overallStatus);
  appendOutput(githubOutput, "critical_count", report.counts.critical);
  appendOutput(githubOutput, "high_count", report.counts.high);
  appendOutput(githubOutput, "summary_json", JSON.stringify(report));

  const githubSummary = options.githubSummary ?? env.GITHUB_STEP_SUMMARY;
  if (githubSummary) {
    const rows = report.findings.map(
      (f) => `| ${f.severity} | \`${f.code}\` | \`${f.page}\` | ${f.detail} |`
    );
    const summaryMd = [
      `## Checkout Watch — ${report.storeUrl}`,
      `- **Status**: **${report.overallStatus}** (critical: ${report.counts.critical}, high: ${report.counts.high}, medium: ${report.counts.medium})`,
      `- **Paths Checked**: ${paths.map((p) => `\`${p}\``).join(", ")}`,
      "",
      report.findings.length > 0
        ? [
            "| Severity | Code | Page | Detail |",
            "|---|---|---|---|",
            ...rows
          ].join("\n")
        : "No HTTP, mixed-content, disabled-submit, or missing-CTA issues detected in this read-only check.",
      "",
      `- **Live Docs & Sample Report**: ${LANDING_URL}`,
      `- **Pro Hourly Monitoring ($19/mo — Slack/Discord alerts & Mobile Safari checks)**: ${PRO_CHECKOUT_URL} (private onboarding via \`marketbrief247@gmail.com\` — never post webhook URLs in public issues)`,
      ""
    ].join("\n");
    fs.appendFileSync(githubSummary, summaryMd, "utf8");
  }

  const exitCode = failOnCritical && report.overallStatus === "CRITICAL" ? 1 : 0;
  return { exitCode, report };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  runAction()
    .then((res) => {
      process.exitCode = res.exitCode;
    })
    .catch((err) => {
      console.error(`::error::Checkout Watch failed: ${err.message}`);
      process.exitCode = 1;
    });
}
