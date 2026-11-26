# FrameTrace Android test APKs

## Connected APK — use this for the online service

Download **FrameTrace-connected-arm64.apk** with GitHub's Download raw file button.
It embeds https://frametrace-private-test.onrender.com, targets ARM64 phones, and includes
JavaScript so Metro is not required. Its signature and embedded API URL were verified.

Install/update it, then enter the generated Render FRAMETRACE_BETA_ACCESS_KEY directly
at Settings → Private test access → Save tester key. Do not paste the key into chat or
GitHub. Settings → Check connection checks the API/database; allow time for free hosting
to wake and retry if needed.

For a real demo test, download the service's /demo/clean.mp4 into the phone gallery, choose
it and tap Identify. Expected result: original synthetic demo at second four. The
/demo/negative.mp4 clip should return no match. The catalog currently contains the demo;
it does not identify every movie or internet video.

See ../../docs/CONNECTED_ANDROID_APK.md and connected-build-info.json for verification
scope. Phone installation and remote recognition with the tester key are not yet verified.
This is development-signed, not a production/store release.

## Older offline APK

FrameTrace-test-arm64.apk is the earlier build with no API address. Keep it only for
local UI/intake testing. Its original metadata remains in build-info.json.

From the repository root, run `sha256sum -c builds/android/SHA256SUMS` to check both files.
