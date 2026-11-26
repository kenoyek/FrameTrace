# Connected Android test APK — 26 November 2026

The verified internal-preview APK now embeds:
https://frametrace-private-test.onrender.com

GitHub Actions run 45814669994 passed the actual HTTPS health check from its runner.
Direct requests from this cloud machine remain blocked by its separate network policy;
that policy denial was not treated as a Render service failure. Remote recognition with
a tester key and physical-phone installation have not been tested.

The local native build completed successfully in 1m 33s. APK signature, package ID,
ARM64 libraries, embedded JavaScript and non-debuggable preview variant passed verification.
The exact API URL and tester-access code were found in the embedded bundle. The signer
matches the previous offline APK. Metro is not required.

File: FrameTrace-connected-arm64.apk (32,763,940 bytes)
SHA256: 5ee1cdd9a403b585f2829877e43b1814bc00341de4033e2186b7636104b2c869
App source revision: 8319e0780cdd4bcd52aa2728311298da536ae886

The artifact and connected-build-info.json are delivered on the apk-testing branch under
builds/android. The older FrameTrace-test-arm64.apk remains there as an offline artifact;
choose the filename containing connected for the online service.

## Phone test

1. Install the connected ARM64 APK, updating the earlier test installation.
2. In your Render service's Environment page, reveal/copy FRAMETRACE_BETA_ACCESS_KEY.
   Enter it directly into the app at Settings → Private test access → Save tester key.
   Do not paste it into chat or GitHub. It is stored securely and is not embedded in APKs.
3. Settings → Check connection checks API/database health. A sleeping free service can
   take time to wake; wait and retry if the initial check times out.
4. Download https://frametrace-private-test.onrender.com/demo/clean.mp4 to the phone and
   choose it from the gallery. Review, then Identify: expected source is the original
   synthetic demo at second four. The /demo/negative.mp4 clip should return no match.

## In-house demo build with preconfigured access

Set `FRAMETRACE_BETA_ACCESS_KEY` in the build environment to the current Render demo key.
After Android prebuild, run from the repository root:

```sh
.venv/bin/python scripts/build_android.py --variant internal-preview --with-demo-key
```

The resulting APK uses the bundled key on first launch against the FrameTrace Render
demo URL. A tester key saved in Settings takes precedence. Removing that saved key
restores the bundled default. Share the APK with the intended demo audience. The demo
key is readable from the APK, and changing it in Render requires rebuilding the APK
for automatic access with the new key.

This service searches its indexed catalog, initially the original demo. It is not a
universal movie/internet-video identifier. Free-service sleep, quotas and temporary data
loss still apply. Public production, broad catalog accuracy and device acceptance remain
open as described in HOSTED_PRIVATE_TEST.md and SECURITY.md.

The workflow now defaults to this public API address, with manual input and repository
variable overrides still available. The integration could not write Actions repository
variables (HTTP 403), so the public default is saved in the workflow source instead.
No secret key was requested, embedded or committed. A hosted build's passed health step
is not claimed to be a completed hosted APK build; this delivered artifact was built and
verified locally. This configuration-only change did not rerun unchanged backend/mobile
unit suites; native build/content/signature and workflow YAML checks were performed.
