# US Health Plan Showdown

[Open Live App](https://peterkuo.github.io/us-plan-showdown/) · [TaiOne Web Apps Directory](https://peterkuo.github.io/webApps/)

Compare US employer or ACA **HDHP + HSA** (including employer HSA match and payroll tax savings) against **PPO** plans across total annual gross medical bills from **$0 to $50,000**. 100% local in your browser with zero uploads, zero accounts, and zero lead-gen.

## Scope & Statutory Constants (US-Only)

- **Region classification:** Class (A) hard region-locked (`US` / `en-US` only; `data-region="US"` in the public directory).
- **2026 IRS Limits (Rev. Proc. 2025-19):**
  - HSA annual contribution limit (employer + employee combined): **$4,400** (Self-Only) / **$8,750** (Family), plus **$1,000** catch-up if age 55+.
  - HSA-eligible HDHP minimum deductible: **$1,700** (Self-Only) / **$3,400** (Family).
  - HDHP out-of-pocket maximum cap: **$8,500** (Self-Only) / **$17,000** (Family).
- **Disclaimer:** Local estimate only — not official tax, legal, or medical advice.

## Features

- **Exact cost curves ($0–$50,000):** Piecewise-linear out-of-pocket calculation across deductible, coinsurance, and out-of-pocket maximum.
- **Analytical break-even solver:** Automatically identifies exact crossover spends where HDHP+HSA and PPO switch places.
- **Interactive scrubber & itemized breakdown:** Drag on the chart, scrub the slider, or tap quick spend chips (`$0`, `$3k`, `$10k`, `$25k`, `$50k`).
- **Shareable URL hash:** Tap **Share** to encode your scenario into `#` parameters locally (never sent to any server).

## Page views

On the official site, [GoatCounter](https://www.goatcounter.com/help/privacy) counts online page visits under the fixed path `/us-plan-showdown/`. The request uses a fixed title and a random cache buster. It excludes URL parameters, fragments, user input and actions. Local previews, offline launches and downloaded files skip counting.

## Updates and offline use

Browser tabs check for a new release each time you open or reload the page. An installed app keeps a separate copy. Use **? → Check for updates and install** in the installed app to upgrade it. Both modes can use their last complete copy offline.

With the page focused, use `Ctrl+S`, `⌘S` or **? → Download offline HTML** to save a portable single-file HTML copy.

For iPhone and iPad, use Safari’s Share menu and Add to Home Screen. For Android phones and tablets, open Chrome’s menu and choose Install or Add to Home screen.

## Development

Use Node.js 22.15+ or 24+ and Git. Run from the project root.

```sh
node tools/icons.mjs
node tools/prepare-preview.mjs
node --test tools/verify.mjs
node tools/preview.mjs
```

## Author and license

I write under the pen name TaiOne, which sounds like Taiwan. If these little tools make your day a bit easier, I hope they’ll bring Taiwan a little closer to your heart.

[MIT License](LICENSE) · [Handoff](docs/HANDOFF.md)
