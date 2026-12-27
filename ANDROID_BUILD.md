# Android APK & AAB Export Guide — SPARTAK STICKMAN

The **Capacitor 7 Android project (`android/`)** is already generated and fully configured in this repository:

- **Application name:** `SPARTAK STICKMAN`
- **Package ID:** `com.spartakstudio.spartakstickman`
- **Version:** `1.0.0` (`versionCode 1`)
- **Orientation:** Fullscreen immersive `sensorLandscape` (with display cutout `shortEdges` support and keep-screen-on)
- **Offline mode:** All game assets and logic are bundled locally inside `dist/` → `android/app/src/main/assets/public/`
- **Local persistence:** Uses on-device `localStorage` (no backend, no accounts, no ads, no trackers)
- **Permissions:** Zero unnecessary permissions (`INTERNET` permission removed from `AndroidManifest.xml`)
- **Native lifecycle:** Automatic pause + audio suspension on background/home button, proper resume, hardware back-button routing, status bar hiding, and splash screen auto-hide
- **Icons & Splash Screens:** Generated across all Android densities (`mipmap-mdpi` through `mipmap-xxxhdpi`, adaptive round/foreground icons, and landscape/portrait `splash.png` drawables) from `resources/icon.png` and `resources/splash.png`
- **SDK targets:** `minSdkVersion 23`, `compileSdkVersion 35`, `targetSdkVersion 35`

> **Important Build Status:** Java JDK and the Android SDK (`JAVA_HOME` / `ANDROID_HOME`) are **not** installed in this cloud workspace, so **no `.apk` or `.aab` binary has been compiled here**. The complete, ready-to-compile Android Studio / Capacitor project is included below.

---

## Prerequisites (Local Computer)

- **Node.js** 20 or 22 LTS (Capacitor 7 supports Node 20/22 cleanly)
- **Android Studio** (latest stable, with **Android SDK Platform 35** and **Build-Tools**)
- **JDK 17 or 21** (bundled with Android Studio)

---

## Step-by-Step APK & AAB Build Commands

### 1. Install dependencies & sync the latest web build into Android

```bash
npm install
npm run cap:sync
```

*(Or run explicitly: `npm run build && npx cap sync android`)*

### 2. Build a Debug APK (installable directly on any Android phone)

```bash
cd android
./gradlew assembleDebug
```

Windows PowerShell / Command Prompt:

```bat
cd android
gradlew.bat assembleDebug
```

Output file:

```text
android/app/build/outputs/apk/debug/app-debug.apk
```

### 3. Build a Release APK or Google Play AAB

Open the project in Android Studio:

```bash
npx cap open android
```

Then inside Android Studio:
- **Test / Sideload APK:** `Build → Build Bundle(s) / APK(s) → Build APK(s)`
- **Signed Release APK:** `Build → Generate Signed Bundle / APK → APK`
- **Google Play Store AAB:** `Build → Generate Signed Bundle / APK → Android App Bundle`

Or via Gradle CLI (after creating a signing keystore):

```bash
cd android
./gradlew bundleRelease
```

Signed release AAB output:

```text
android/app/build/outputs/bundle/release/app-release.aab
```

---

## Offline Notes

- All 3D geometry, procedural PBR textures, combat logic, Web Audio synthesis, 13 campaign levels, and EN/RU/TG localization are bundled inside the APK/AAB.
- `index.html` references `Cinzel` and `Plus Jakarta Sans` Google Fonts for browser previews; because the Android manifest removes `android.permission.INTERNET`, the offline Android WebView immediately falls back to built-in system serif/sans-serif fonts without blocking startup.
