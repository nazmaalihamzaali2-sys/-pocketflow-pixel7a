# PocketFlow for Pixel 7a

PocketFlow is an installable, phone-first PKR pocket-money tracker designed for Android. It runs as a static Progressive Web App (PWA), stores data in this browser on this device, and supports offline use after its first successful load.

## Features

- Overview with available-to-spend, cash balance, set-asides, spending and daily allowance.
- Daily budget with adjustable end date and 7-day spending chart.
- Add income and expenses with whole-PKR validation, category, date and note.
- Searchable history with month/type filters, expandable notes and deletion confirmation.
- Gift, gym and movie-ticket commitments.
- Monthly cycle rollover and archived cycle summaries.
- JSON backup/import, dark and light themes, and offline app-shell caching.

## Privacy

This repository deliberately contains **no personal transactions or private notes**. User data is stored in local browser storage and is not sent to a PocketFlow server. Do not commit your private backup JSON file here. GitHub Pages websites are publicly accessible.

## Deploy

1. Open **Settings → Pages**.
2. Under **Build and deployment**, select **GitHub Actions** as the source.
3. The workflow at `.github/workflows/pages.yml` deploys on each push to `main` and can also be run manually from the Actions tab.
4. When the deployment finishes, open the URL shown in the `github-pages` deployment/environment or under **Settings → Pages**.
5. On the Pixel 7a, open the HTTPS URL in Chrome, tap the three-dot menu, then choose **Install app** (or **Add to Home screen**).

## Restore a private ledger

1. Open the installed app on your Pixel.
2. Use the **•••** menu and select **Import backup**.
3. Choose your private PocketFlow JSON backup stored on your device.
4. Confirm the import, then verify Overview and History.

Keep the private backup on your device. Never upload it to this public repository.

## Local development

Run `python -m http.server 8080` in this folder and open `http://localhost:8080`. Service workers and install prompts require HTTPS or localhost.
