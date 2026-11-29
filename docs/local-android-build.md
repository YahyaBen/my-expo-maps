# Local Android release build

Run this procedure from the repository root when a task requests a local
Android release or requires one for verification. Execute the build and wait
for its result. If a required input is missing, report the exact blocker.

## Check the toolchain and release configuration

1. Use a Node version supported by `package.json`. Run `npm ci` if dependencies
   are missing or out of sync with `package-lock.json`.
2. Set `JAVA_HOME` to JDK 17 or a compatible newer JDK and `ANDROID_HOME` to the
   SDK root. For the current Expo SDK 58 and React Native 0.88 checkout, install
   Android SDK Platform 37.0, Build Tools `37.0.0`, Platform-Tools, NDK
   `27.1.12297006`, and CMake `3.22.1` using Android Studio's SDK Manager.
   After an SDK upgrade, check `app.json` and React Native's installed
   `gradle/libs.versions.toml` for the current toolchain versions.
3. Check the production package, version, Android `versionCode`, and EAS project
   ID in [config/app.js](../config/app.js). Confirm the production Firebase file
   matches the package if configured. The command selects the production variant
   and update channel. If preparing a Play upload, confirm the next version code
   exceeds the latest uploaded one. Check the intended API and Google OAuth
   settings before verifying live sign-in.

On Windows, verify the tools in PowerShell before building.

```powershell
node --version
npm --version
& "$env:JAVA_HOME\bin\java.exe" -version
Test-Path "$env:JAVA_HOME\bin\keytool.exe"
Test-Path "$env:JAVA_HOME\bin\jarsigner.exe"
Get-ChildItem -Path "$env:ANDROID_HOME\platforms", "$env:ANDROID_HOME\build-tools", "$env:ANDROID_HOME\ndk", "$env:ANDROID_HOME\cmake" -Name
```

[Expo local environment setup](https://docs.expo.dev/get-started/set-up-your-environment/)

## Use the release upload key

Use the approved upload keystore for this Android package. If EAS manages it,
obtain the existing Android production credentials through the project's
authorized credential holder. If the key or credential file is unavailable,
report the signing blocker. A Play release requires the registered upload key.
[Expo Android release signing](https://docs.expo.dev/guides/local-app-production/#create-an-upload-key)

This checkout's ignored `credentials.json` points to the existing Maps upload
keystore. The local build command reads both files by default. Pick a new output
filename for each run.

```powershell
npm run build:android:local -- --output "dist\app-release.aab"
```

For a new app without an existing upload key, create one from a private directory.
`keytool` prompts for the password.

```powershell
& "$env:JAVA_HOME\bin\keytool.exe" -genkeypair -keystore upload.jks `
  -alias upload -keyalg RSA -keysize 2048 -validity 10000
```

Keep the keystore and credentials Markdown in a private location outside the
repository. Pass paths to the command and keep the values out of chat and shell
arguments. The file needs these exact field labels.

```text
- Android upload keystore password: <password>
- Android key alias: <alias>
- Android key password: <password>
```

If the keystore and key share a password, use that value in both password fields.

## Build and verify

To use credentials from a private Markdown file, pass both paths explicitly.
The build refuses to overwrite an output file.

```powershell
npm run build:android:local -- --credentials "C:\private\keystore-credentials.md" `
  --keystore "C:\private\upload.jks" `
  --output "dist\app-release.aab"
```

After verifying access to the keystore, the command increments the patch version
and Android `versionCode` in `config/app.js` before Expo prebuild. For example,
`1.0.11` and `19` become `1.0.12` and `20`. Each attempt that reaches prebuild
reserves its pair, including failed attempts. The patch version also sets the
Expo Update runtime for that build under the `appVersion` policy.
[Expo runtime version policies](https://docs.expo.dev/eas-update/runtime-versions/)

Expo prebuild recreates the generated `android/` directory by default. The
helper rebuilds the production JavaScript bundle, runs Gradle `:app:bundleRelease`,
and verifies the AAB signature and certificate before copying the artifact. A lock
prevents overlapping builds in the same checkout. If a terminated process leaves
`.expo/local-release/build.lock` behind, remove it after confirming the build has
stopped. Make native changes through Expo config and config plugins. The signing
plugin configures Gradle to read credentials from the local environment. On Windows,
the helper temporarily maps a free drive letter to keep C++ build paths short.

Check the exit status and the requested artifact path. Report the AAB path,
package, app version, version code, and signing result. On failure, inspect the
first relevant error in `.expo/local-release/build.log` when present and retry
after correcting it. Early prerequisite and credential failures appear in the
command output.
Gradle needs write access to its cache and network access when dependencies are
missing. If the agent sandbox blocks either, report which access failed or retry
with the required permissions.
Use `--reuse-native` if a compatible Android project already exists and the
identity, dependencies, and other native settings are still current. Expo
prebuild applies the new version while retaining the generated directory.

An AAB can go to Play or be converted to installable APKs with `bundletool`.
Report device and live-backend checks separately from the signed build. Store
submission requires a separate request.
[Android bundletool](https://developer.android.com/tools/bundletool)
