# Lantern · The Island Letter

A six-page illustrated story with hands-free page turns. Built for the December 2026 Presage SmartSpectra SDK Challenge. This is an experimental reading interface. It does not assess health, attention or ability.

## Run locally

Use Windows x64 with Node.js 22 and npm, a modern Chrome browser, a default webcam and network access for Presage. No GPU or external AI account required.

1. Run **npm ci --ignore-scripts**, then **npm test**. The tests encode synthetic blink samples and decode them with the installed SmartSpectra SDK. They require no key or camera.
2. Run **npm start**. Open http://127.0.0.1:4391/ on the same machine. Read with arrow keys or buttons. Try a simulated pair to see the interaction without a camera.
3. For a real run, obtain your own API key at https://physiology.presagetech.com/auth/register. Confirm free credits are available before scanning. Paste the key into the local masked field. The server also accepts SMARTSPECTRA_API_KEY at startup. Never commit a key.
4. Sit alone facing the camera with even light. Choose the longer interval if useful. Recording is optional. Review the consent notice, check the consent box and select Start camera. Grant OS camera permission if prompted.
5. Let a single blink expire. Then blink twice, reopening your eyes between blinks. The cue should change and the boat should move one page. Wait at least 1.5 seconds between pairs. Back undoes a turn. Natural pairs can cause unintended turns, and detection varies with lighting and individual movement. Use manual controls whenever preferred.
6. Stop with Esc, Stop camera, or by leaving the tab. Sessions end after 45 seconds. Review and discard or save any optional WebM. Stop the server with Ctrl+C to clear the in-memory key.

## Signal path

server.mjs uses @smartspectra/node-sdk 3.5.0, CameraSelection.default and MetricType.BLINKING. The metrics callback decodes face.blinking and applies gesture.mjs to timestamped samples. It ignores duplicate timestamps, sustained closures, explicitly unstable samples and very short intervals. Two rising edges 140–900 ms apart (up to 1350 ms in extended mode) produce a turn, followed by a cooldown. Signal time is independent of batch delivery. A loopback stream sends the browser only cues, status and turn events. The simulated button never opens a camera and is hidden during live use.

## Consent and data handling

Use on a trusted single-user machine. One local session at a time. No microphone, camera preview, frame storage, user database, analytics or additional AI service. The SDK accesses the camera and contacts Presage. Treat derived signals as potentially transmitted. Optional SDK telemetry and accumulated output are disabled. This does not disable service authentication, processing or quota tracking. Presage controls its own retention and deletion processes. Review [the privacy policy](https://presagetech.com/legal/privacy-policy) and [SDK telemetry](https://presagetech.com/docs/smartspectra-sdk/telemetry-and-privacy) before use.

The app holds short-lived detector state in process memory. Stop releases the session. Optional recording captures only the illustrated canvas, including blink cues. Discard or reload to release the in-browser recording. Delete any downloaded copy yourself. A public video may be copied by others. Only share a recording you have reviewed and consented to release.

## Troubleshooting

If no cues appear, stop and check free credits, the camera permission for desktop apps, framing, whether another app is using the camera and SDK compatibility. A simulated pair is a UI check only. Live behavior requires an actual human signal. A session error or manual turn cannot establish live detection.

## Recorded camera test

Watch the status in the top right. A real blink opened the gesture window at 17.579 s. At 17.681 s SmartSpectra flagged multiple faces and Lantern stopped before a second blink. The two stills at the end repeat those frames for clarity. This take shows the single-blink cue and the privacy stop. It contains zero live page turns.



https://github.com/user-attachments/assets/f351464d-be09-4e3b-8ad2-c5d973fea4e2

