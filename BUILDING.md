# WildPal Build Setup

Use a short local path for native Android builds on Windows:

```powershell
C:\dev\wildPal
```

Avoid OneDrive, Desktop, and Documents for the active build checkout. CMake and Ninja create deep paths under `node_modules`, and long paths can break native modules such as `react-native-audio-api`.

## Clean Setup On A New Machine

Run dependency install with the normal Windows PATH so `llama.rn` uses Windows `tar.exe`, not Git Bash `tar`.

```powershell
cd C:\dev\wildPal
where.exe tar
npm ci
npm run typecheck
```

If `where.exe tar` shows Git before `C:\Windows\System32\tar.exe`, open a fresh PowerShell before running `npm ci`.

## Regenerate Android

The `android/` folder is intentionally git-ignored. Regenerate it after checkout:

```powershell
npx expo prebuild --platform android
```

If you need Google Maps, put the real Android Maps key in `app.json` before prebuild.

## Build Android

After dependencies are installed and `android/` exists, load the Android build environment:

```powershell
.\setup-android-env.ps1
npx expo run:android
```

For direct Gradle:

```powershell
cd android
.\gradlew.bat app:assembleDebug -x lint -x test --configure-on-demand --build-cache -PreactNativeDevServerPort=8081 -PreactNativeArchitectures=arm64-v8a
```

## PATH Rule

- For `npm ci`: use normal Windows PATH.
- For Android Gradle builds: use `setup-android-env.ps1`, which adds Java, Android SDK tools, and Git Bash Unix tools.
