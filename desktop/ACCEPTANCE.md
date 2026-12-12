# Electron OAuth and media acceptance

## Automated checks

The repository CI test command now includes:

- OAuth origin allow-list tests for Supabase, Google and Microsoft.
- Assertions that external OAuth pages do not receive the privileged preload bridge.
- Camera, microphone and display-capture permission origin tests.
- Explicit screen-source picker and cancellation regression tests.
- Existing trusted-main-frame IPC tests.

These are source-level regression tests. They do not complete a live identity-provider login or prove that an operating-system media device is available.

## Packaged desktop test matrix

Run the actual packaged artifact on every supported OS and record OS version, Electron version, artifact SHA-256, device model, result and logs.

| Scenario | Windows | macOS | Linux | Expected result |
|---|---|---|---|---|
| Fresh install and restart | Required | Required | Required | App starts and local server becomes ready |
| Google OAuth | Required | Required | Required | Login returns to the configured app origin |
| Microsoft OAuth | Required | Required | Required | Login returns to the configured app origin |
| Supabase email login | Required | Required | Required | Session persists and sign-out clears it |
| OAuth external-page isolation | Required | Required | Required | Provider page has no drixDesktop bridge |
| Camera permission | Required | Required | Required | Trusted app can request camera after user consent |
| Microphone permission | Required | Required | Required | Trusted app can request microphone after user consent |
| Screen/window picker | Required | Required | Required | User selects exact source; Cancel yields no stream |
| Untrusted-origin media request | Required | Required | Required | Request is denied |
| Close during capture | Required | Required | Required | Capture tracks and child processes are cleaned up |

## Human-operated acceptance steps

1. Install the signed/release artifact, not electron . or the development server.
2. Sign in with a test Google account, sign out, then repeat with a test Microsoft account.
3. Inspect the provider window and verify the desktop bridge is absent while the origin is not the configured app.
4. Start a camera and microphone preview and verify the operating system permission flow.
5. Start screen sharing, choose a non-primary window, and confirm that exact window is captured.
6. Repeat and select Cancel; no capture stream should start.
7. Attempt a media request from an untrusted page/frame; it must be denied.
8. Close the app during capture and verify device indicators and child processes are released.

Do not use personal identity-provider accounts or production publishing credentials for acceptance. Record failures without copying access tokens, authorization codes, cookies or stream keys into logs.
