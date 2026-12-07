# TechSomadhan — Android App Directory

Live website: https://techsomadhan-bd.github.io/TechSomadhan--APK-Hub/

TechSomadhan is a lightweight, mobile-friendly Android app directory hosted on GitHub Pages. The GitHub repository is the content store for the catalogue, public settings, brand assets and small uploaded files. No separate database or paid hosting service is required.

## Storefront features
- Responsive layout for phones, tablets and desktops
- Search across app names, categories, developers and descriptions
- Category filters generated from the live catalogue
- Featured app panel and detailed app information
- Direct APK download links with Android compatibility details
- Dark and light themes, with the selected theme remembered on the device
- Accessible keyboard interactions, modal dismissal and reduced-motion support
- Search-engine metadata, sitemap, crawler rules, custom favicon and web app manifest

## Project files
- `index.html` — storefront markup and metadata
- `style.css` — responsive visual design
- `script.js` — catalogue rendering, search, filters, settings and downloads
- `apps.json` — live app catalogue stored in GitHub
- `settings.json` — public website settings (never store secrets here)
- `admin-v4.html` — browser-based GitHub Contents API management page
- `manifest.webmanifest` / `favicon.svg` — install metadata and brand icon
- `sitemap.xml` / `robots.txt` — search engine discovery
- `uploads/` — app icons, screenshots and APK files

## Adding and updating apps
1. Open the admin page: https://techsomadhan-bd.github.io/TechSomadhan--APK-Hub/admin-v4.html
2. Use a fine-grained GitHub token restricted to this repository. The admin page keeps the token in page memory only; it is not saved in browser storage.
3. Add accurate app details and a real download link. A direct upload is limited to 25 MB per file.
4. For larger APKs, attach the file to a GitHub Release and paste the release asset download URL into the APK URL field. This keeps large binaries out of the source-code history.
5. Publish and allow GitHub Pages a short time to refresh the catalogue.

The live catalogue currently contains the real **Amar Taka** app only. Demo/test listings have been removed. Add further apps through the admin page when their real details and download files are ready.

## Security and publishing notes
- Never save, commit or share GitHub tokens. Use a fine-grained token with only the repository permissions required for Contents API writes.
- The admin uploader validates APK/image file types and limits each upload to 25 MB.
- APK links are supplied by the administrator. The site does not scan APKs or independently verify authenticity, signatures or safety.
- Publish only software and media that you have the right to distribute. Verify the version, file and download destination before publishing.
- The app suggestion/request form was removed because it had no backend and could not actually submit or save requests.
- Telegram and support contact links remain hidden until valid site-specific details are configured in `settings.json`.

## Validation
GitHub Actions checks JavaScript syntax, admin script syntax, catalogue/settings JSON, unique app IDs, HTTP(S) media/download URLs, required storefront elements and the absence of persisted admin tokens on every push to `main`.


## Package formats and website notices

The admin panel accepts APK, XAPK, APKM and APKS files (up to 25 MB per direct upload); larger files should be attached to a GitHub Release and their asset URL added to the app listing. The storefront labels the package format and shows a note when a split-package installer is needed.

The Site Settings tab contains two optional homepage pop-up slots. Each can display an announcement and optionally link directly to an app already published in the catalogue. Active notices appear once per browser session.

Android build outputs are produced by the **Build TechSomadhan Android APKs** workflow under Actions. The installer and admin wrapper are separate APKs.
