# TechSomadhan — Android APK & App Store

Live website: https://techsomadhan-bd.github.io/TechSomadhan--APK-Hub/

TechSomadhan is a static Android app catalogue hosted on GitHub Pages. The repository itself stores the catalogue, public settings, images and APK files; no separate database or request backend is required for the current design.

## Project files
- `index.html` — storefront markup
- `style.css` — storefront styling
- `script.js` — app listing, search, categories, settings and downloads
- `apps.json` — app catalogue data stored in GitHub
- `settings.json` — public website settings (never store secrets here)
- `admin-v4.html` — browser-based GitHub Contents API management page
- `uploads/` — uploaded icons, screenshots and APK files

## Adding and updating apps
1. Open the admin page and enter a fine-grained GitHub token restricted to this repository.
2. Add app information, then either upload a small APK (the admin uploader currently allows files up to 25 MB) or paste a direct HTTP/HTTPS download URL.
3. For APKs larger than 25 MB, attach the file as a GitHub Release asset and paste its download URL into the APK URL field. This avoids the browser uploader's size limit and keeps large binaries out of the source-code history.
4. Keep the catalogue record in `apps.json`. An empty download URL is allowed and displays a demo listing without a download button.

The site reads `apps.json` and `settings.json` directly from the GitHub Pages repository. GitHub is the content store; there is no separate database.

## Security and file limits
- Never save, commit, or share GitHub tokens. The admin page keeps the entered token in page memory only; it is not stored in LocalStorage.
- The admin browser uploader is limited to 25 MB per file. GitHub also enforces per-file and repository limits; use GitHub Releases or another direct host for files too large for repository upload.
- Download URLs are supplied by the administrator. The site does not perform malware scanning or independently verify APK authenticity or signatures.
- Confirm that you have the right to distribute each APK and that the download URL is correct before publishing it.

## Demo catalogue and requests
Some app entries are demo records used to test the catalogue layout. They intentionally have no download URL until one is added by the administrator.
The app-request form is a front-end preview only; requests are not stored or sent anywhere.
