# Android app

A thin app that opens https://shatranj-app.pages.dev full screen. Site changes reach it by themselves.
Rebuild only to change the name, icon or package (raise `versionCode` first).

Needs JDK 17 or newer, Gradle 8.13 or newer and the Android SDK (platform 36). In PowerShell, from this folder:

    $env:ANDROID_HOME = "C:\path\to\Android\Sdk"
    $env:SHATRANJ_KEYSTORE = "C:\path\to\shatranj.keystore"
    $env:SHATRANJ_KEY_PASSWORD = "the password"
    gradle assembleRelease

The app is at `app\build\outputs\apk\release\app-release.apk`.
Keep the keystore and password safe and private: without them the installed app cannot be updated.
`public/.well-known/assetlinks.json` carries the key's fingerprint, which hides the browser bar.
