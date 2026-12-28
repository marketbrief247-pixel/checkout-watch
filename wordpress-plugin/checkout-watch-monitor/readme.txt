=== Checkout Watch Monitor ===
Contributors: marketbrief247pixel
Tags: woocommerce, checkout, monitoring, diagnostic, uptime
Requires at least: 6.0
Tested up to: 7.2
Requires PHP: 7.4
Stable tag: 0.1.0
License: GPLv2 or later
License URI: https://www.gnu.org/licenses/gpl-2.0.html

Read-only WooCommerce & storefront checkout diagnostic for HTTP errors, mixed-content forms, disabled buttons, and wc-ajax latency.

== Description ==

Standard HTTP 200 uptime monitors miss silent checkout failures that cost stores revenue while dashboards stay green.

**Checkout Watch Monitor** adds a lightweight, zero-telemetry diagnostic screen under **Tools → Checkout Watch** that runs safe, read-only checks on demand:

* Verifies HTTPS enforcement on your storefront home URL.
* Checks HTTP status and latency for Home, Cart, and Checkout pages.
* Flags insecure `http://` form actions (mixed-content blocking) on HTTPS pages.
* Flags disabled checkout submit buttons in initial HTML.
* Checks WooCommerce `wc-ajax=get_refreshed_fragments` availability when WooCommerce is active.

**Privacy & Safety**

* 100% read-only: never creates orders, modifies carts, or processes payments.
* Sends zero external telemetry or tracking data from your WordPress site.
* Requires `manage_options` capability and WordPress CSRF nonce protection.

For store owners who want automated off-site hourly monitoring with Slack/Discord alerts, an optional external service (**Checkout Watch Pro**, $19/mo) is available via the documentation link.

== External Services ==

This plugin executes 100% locally against your own WordPress site's Home, Cart, Checkout, and `wc-ajax` URLs and sends **zero data** to any external server.

The admin screen includes optional outbound links to Checkout Watch documentation (`https://marketbrief247-pixel.github.io/checkout-watch/`) and the optional paid off-site monitoring service checkout hosted via Polar.sh (`https://polar.sh/legal/terms`, `https://polar.sh/legal/privacy`). Clicking those links opens an external page in the administrator's browser; no background requests are made to external services.

== Installation ==

1. Upload `checkout-watch-monitor` to `/wp-content/plugins/` or install the ZIP via **Plugins → Add New → Upload Plugin**.
2. Activate the plugin through the **Plugins** menu in WordPress.
3. Open **Tools → Checkout Watch** and click **Run Read-Only Diagnostic Now**.

== Frequently Asked Questions ==

= Does this place test orders or touch payment keys? =
No. Every check is strictly a read-only GET request and never submits forms, executes payments, or reads payment credentials.

= Does it send any data to third-party servers? =
No. All diagnostics run locally from your WordPress installation with zero external telemetry.

== Changelog ==

= 0.1.0 =
* Initial read-only diagnostic release supporting storefront HTTP checks, HTTPS enforcement, mixed-content form detection, disabled checkout button warnings, and WooCommerce `wc-ajax` availability checks.
