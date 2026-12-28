import { describe, it } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PLUGIN_DIR = path.resolve(__dirname, "..", "wordpress-plugin", "checkout-watch-monitor");
const ZIP_PATH = path.resolve(__dirname, "..", "wordpress-plugin", "checkout-watch-monitor-0.1.0.zip");

describe("Checkout Watch WordPress.org Companion Plugin MVP", () => {
  it("contains valid WordPress plugin headers, security guards, and escaping", () => {
    const php = fs.readFileSync(path.join(PLUGIN_DIR, "checkout-watch-monitor.php"), "utf8");
    assert.match(php, /Plugin Name:\s+Checkout Watch Monitor/);
    assert.match(php, /Version:\s+0\.1\.0/);
    assert.match(php, /License:\s+GPLv2 or later/);
    assert.match(php, /if\s*\(\s*!\s*defined\(\s*'ABSPATH'\s*\)\s*\)\s*\{\s*exit;\s*\}/);
    assert.match(php, /current_user_can\(\s*'manage_options'\s*\)/);
    assert.match(php, /check_admin_referer\(\s*'chkwm_run_diagnostic'/);
    assert.match(php, /wp_safe_remote_get\(/);
    assert.equal(/\bcwm_/.test(php), false, "Expected no legacy 3-letter cwm_ prefixes");
    assert.match(php, /esc_html\(/);
    assert.match(php, /esc_url\(/);
    assert.equal(/\b(eval|exec|shell_exec|passthru|system)\s*\(/.test(php), false);
  });

  it("contains valid WordPress.org readme.txt and packaged zip archive", () => {
    const readme = fs.readFileSync(path.join(PLUGIN_DIR, "readme.txt"), "utf8");
    assert.match(readme, /=== Checkout Watch Monitor ===/);
    assert.match(readme, /Tested up to:\s+7\.2/);
    assert.match(readme, /Stable tag:\s+0\.1\.0/);
    assert.match(readme, /License:\s+GPLv2 or later/);
    assert.match(readme, /== External Services ==/);
    assert.match(readme, /== Changelog ==/);
    assert.equal(fs.existsSync(ZIP_PATH), true, "Expected packaged plugin zip to exist");
    assert.ok(fs.statSync(ZIP_PATH).size > 1000, "Expected non-empty zip archive");
  });
});
