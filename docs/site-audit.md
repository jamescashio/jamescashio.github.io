# Browser audit

Run the audit before publishing a site or changing shared styling. It opens the target at 1440px and 390px, checks for horizontal scrolling, tests the first keyboard focus, and reports automated WCAG findings. The screenshot test compares the rendered page with a reviewed baseline for that width and operating system.

## Built Cashio.us preview

With the repository's Node dependencies installed, run:

```sh
npm run build
npm run audit:site -- --update-snapshots
```

Review the two images under `artifacts/site-audit/`, then use `npm run audit:site` to compare later previews. Review any differences before updating the baseline. The screenshot stylesheet hides animated canvases and preserves their layout so the interface remains visible. Use `npm run test:v45` to exercise the Heart of Gold scenes and controls.

The public-site workflow runs this audit before the legacy browser checks and attaches the preview screenshots.

## Another preview or published site

Set `CASHIO_AUDIT_URL` to the exact HTTP or HTTPS page URL before running the same command. The first visit to each target needs its own reviewed baseline.

```powershell
$env:CASHIO_AUDIT_URL = 'https://cashio-thermal-frontier.hotsaucecashio.chatgpt.site/'
npm run audit:site -- --update-snapshots
npm run audit:site
```

The runner uses installed Chrome by default. If Chrome is in a custom location, set `CHROME_PATH` to the browser executable. Screenshots and diffs stay in the ignored `artifacts/` directory. Clear `CASHIO_AUDIT_URL` to return to the local Cashio.us preview.
