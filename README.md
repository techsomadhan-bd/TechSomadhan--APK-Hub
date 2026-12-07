# TechSomadhan — Android APK & App Store

Live website: https://techsomadhan-bd.github.io/TechSomadhan--APK-Hub/

TechSomadhan is a static Android app directory hosted on GitHub Pages.

## Project files
- `index.html` — storefront markup
- `style.css` — storefront styling
- `script.js` — app listing, search, categories, settings and downloads
- `apps.json` — app catalogue data
- `settings.json` — public website settings (do not put secrets here)
- `admin-v4.html` — browser-based GitHub Contents API management page
- `uploads/` — uploaded icons, screenshots and APK files

## Managing content
The admin page uses a GitHub token entered by the administrator to read and update repository contents. Use a fine-grained token restricted to this repository and grant only the permissions required for the operations you perform. Do not save tokens in shared devices, commit them, or paste them into public issues or chats. Revoke the token when it is no longer needed.

Changes committed to the default branch are published by GitHub Pages after the Pages build completes. Keep changes small, review the commit history, and avoid committing credentials.

## Important download and content notes
- Download links are supplied by the site administrator/uploader. The site does not perform malware scanning or independently verify APK authenticity.
- Check every APK's source, signature and integrity before publishing.
- Some catalogue entries may be placeholders until a real icon, screenshot and download URL are supplied.
- App requests submitted by the current static form are not stored on a server.

## Site settings
`settings.json` contains public presentation settings only. Never put API tokens, passwords, private keys or other credentials in this file.
