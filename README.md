# Checkout Watch (`checkout-watch`)

**Live Landing & Sample Report**: https://marketbrief247-pixel.github.io/checkout-watch/  
**Pro Hourly Monitoring ($19/mo)**: [Subscribe via Polar.sh](https://buy.polar.sh/polar_cl_p4S8EhBUNL6CvAt7fwy5JRuJvUCJdcZviPU9501dIMQ)

Functional monitoring for **WooCommerce, Shopify, and custom storefronts** — catching silent failures (`wc-ajax=checkout` 500s, JS payment script crashes, obstructed Mobile Safari CTAs, broken contact forms) that basic `200 OK` uptime monitors miss.

## Instant 1-Shot Diagnostic (Zero Clone)
Run a safe, read-only HTTP, mixed-content, and CTA diagnostic against an owner-authorized storefront:

```bash
npx github:marketbrief247-pixel/checkout-watch https://yourstore.com
```

## After Checkout (2-Minute Private Setup)
1. Complete checkout on [Polar.sh ($19/mo)](https://buy.polar.sh/polar_cl_p4S8EhBUNL6CvAt7fwy5JRuJvUCJdcZviPU9501dIMQ) (cancel anytime).
2. Send your authorized storefront URL(s) and Slack/Discord webhook privately via [email (`marketbrief247@gmail.com`)](mailto:marketbrief247@gmail.com?subject=Checkout%20Watch%20Store%20Monitoring%20Setup) (never post secret webhook URLs in public issues; [public GitHub setup form](https://github.com/marketbrief247-pixel/checkout-watch/issues/new?title=Checkout+Watch+Store+Monitoring+Setup) is also available for non-secret requests).
3. Hourly monitoring alerts go live within 24 hours.

## Safety & Authorization
- Strictly inspects **owner-authorized storefronts only**.
- **Never completes real payments** or submits spam orders.
- Built-in SSRF protection blocks `localhost`, `.local`, and private IP ranges.

## Validation Roadmap ($0 First)
- **Phase 1 ($0)**: Free 1-shot diagnostic + landing page (GitHub Pages) + WordPress.org companion plugin + existing Polar.sh checkout (`$19/mo` hourly checks, `$49/mo` agency 10 stores).
- **Phase 2 (Optional `$19` approval after Phase 1 traction)**: Shopify App Store native billing (`0%` fee up to `$1M` lifetime + `2.9%` processing).

## Commands

```powershell
npm test
npm run build-landing
```

## License
MIT
