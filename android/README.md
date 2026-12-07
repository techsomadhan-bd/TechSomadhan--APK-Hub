# TechSomadhan Android tools

- **TechSomadhan Installer** installs a single APK and standard XAPK, APKM or APKS ZIP containers when they contain one base APK and compatible split APKs for one package.
- **TechSomadhan Admin** wraps the live GitHub Pages admin page in a native Android WebView, including support for its phone file chooser.

## Build
The GitHub Actions workflow at `.github/workflows/android-build.yml` builds both debug APKs with JDK 17 and Android SDK 35 and uploads them as 30-day workflow artifacts.

## Compatibility and limitations
- Minimum Android version: Android 8.0 (API 26).
- Android displays its own install confirmation and requires the user to allow this installer to install unknown apps.
- Standard split archives are supported. Multi-device APKS archives containing multiple competing variants may need to be re-exported as a device-specific APK set or a universal APK.
- XAPK OBB data is extracted and can be copied to a folder chosen via Android's Storage Access Framework. Android may block direct access to Android/obb on some devices; the installer does not bypass Android restrictions.
- These utilities do not scan packages for malware. Only install software from sources you trust.
- Admin loads the live site and still requires a GitHub token to publish. The app does not save that token separately.
- APKs produced by CI are debug-signed for testing. A production update channel needs a persistent private signing key stored as a GitHub Actions secret.

The current workflow uses the maintained Android SDK setup action and installs the Android 35 platform and build tools before compiling both modules.
