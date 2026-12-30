# ForgeDesk

Gloria Iesu Studio · In GOD we trust  
Built with faith. Shared with love.  
See [studio mission and principles](branding/STUDIO.md).


A personal development workspace with a desktop code review workflow and mobile brief companions. No subscription, ads, or hosted AI account is built into the app.

## Desktop

Install Node.js 24 and run `npm ci`, then `npm start`. Install Ollama separately and pull a local model suitable for coding. Open Local AI, enter the local server URL and installed model name. Choose a workspace, inspect it, optionally specify a file for context, and describe the change. Review each proposed complete file before applying it. Build and test commands require confirmation and execute the selected project's code. Use version control before applying changes.

Official documentation can be read from the supported HTTPS documentation domains listed in desktop/main.cjs. Only the selected file, filenames, request and loaded documentation are sent to the configured AI endpoint. Device inspection uses adb and, on macOS, xcrun devicectl when installed. Build support covers common Gradle, npm, Swift and Xcode project roots.

Run `npm test` for workspace safety tests. Use `npm run build:mac` or `npm run build:win` to package desktop apps. Unsigned packages may require OS approval. Windows signing and native platform toolchains are not bundled.

## Mobile

Android provides a brief-sharing companion. Build with the Android SDK and `cd android && ./gradlew assembleDebug`. The iOS SwiftUI project is in ios/ForgeDesk.xcodeproj and requires full Xcode and signing. Mobile companions share requests to the desktop and do not execute arbitrary builds on the device.

## Limits and privacy

Local model quality varies and generated code requires review. The app does not include a model, paid API, autonomous shell agent, or universal platform compiler. Local AI hardware and storage costs apply. Keep credentials out of selected files and prompts. Original project code is MIT licensed. Third-party dependencies retain their own licenses.

## Public beta

This is a testing release. Report reproducible bugs through Issues and sensitive vulnerabilities through Security → Report a vulnerability. See [Privacy](PRIVACY.md), [Security](SECURITY.md) and [License](LICENSE).

## Optional studio support

All features remain free. Voluntary contributions help cover store registration, hosting and development.

- [PayPal support](https://paypal.me/piyushjaiswal)
- [India · UPI QR](https://piyushjaiswal94.github.io/GloriaIesu-Studio/#support) — Piyush Kumar, `piyushjaiswal@oksbi`
