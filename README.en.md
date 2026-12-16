# EnergieKlar

[Deutsch](README.md) · **English**

**[Open the live demo](https://aayushmotwani-dev.github.io/EnergieKlar/)** · No sign-in or installation required. The demo uses fictional data. Energy Lab can also show the apartment in Unity WebGL.

The app opens in German on first use. Select **English** (**EN** on smaller screens) at the top. Switching languages keeps your current screen, entries and forecast. Your browser remembers the language when local storage is available.

A household expects to **owe €104 at year-end** after its monthly electricity payments. Would paying more each month save money? What would change if the household ran the dryer less often?

EnergieKlar lets you try both choices on the same fictional account. The dashboard shows annual cost, payments and the remaining balance side by side. The interactive apartment lets you choose appliances and see how weekly habits affect the forecast.

![English dashboard showing the €104 balance, €944 annual cost and monthly consumption chart](docs/overview.png)

**Light and dark modes** · The app follows your device’s appearance until you choose a theme. Select the moon or sun next to the language switch to change it without losing your edits. Your browser saves the choice when storage is available.

[Preview the dashboard in dark mode (German)](docs/nacht.png)

## Try it offline

[Download the standalone HTML file](https://github.com/aayushmotwani-dev/EnergieKlar/releases/latest/download/EnergieKlar.html) and open it in a browser. No installation, account or external data is required. For a live demo, open the downloaded file in a current desktop browser. If a viewer blocks JavaScript, the file includes a static summary. Some email clients block HTML attachments entirely.

Start each experiment from **Demo → Restore original values** or reload the page.

| Experiment | What to do in the app | Annual cost | Balance due |
| --- | --- | ---: | ---: |
| Baseline | Open **Overview** | €944.00 | €104.00 |
| Increase monthly payments | Under **Payments**, accept €96 for each remaining month | €944.00 | €0.00 |
| Reduce consumption | In **Energy Lab**, lower **Dryer** from three cycles a week to two, then select **Apply to forecast** | €932.44 | €92.44 |
| Correct a meter reading | Under **Meter**, enter `014100` for August and update the forecast | €970.86 | €130.86 |

Increasing the payment spreads the same annual cost over the remaining months. Reducing dryer use cuts the cost by €11.56. The meter correction changes the measured consumption for August. All three experiments leave the sample 2025 invoice unchanged.

## Explore the apartment

Choose an appliance in **Your apartment** on the overview to open **Energy Lab** with it selected. The room also opens automatically in the lab. Click the dryer, washing machine, TV or lamp. Adjust the view with **Viewing angle**. Hover with a mouse or pen to see weekly use. The thicker green outline marks the selection. The four buttons below the room provide the same selection by keyboard. You can experiment with several devices before applying the changes.

![The mouse points at appliances in the apartment and selects them with a click](docs/interaction.gif)

The live demo offers two views below the room. **Local 3D view** appears at once. **Unity WebGL** downloads about 17 MB on the first click.

[View Energy Lab at full size](docs/apartment.png)

## How the forecast works

The scenario starts on 31 August 2026. All figures are illustrative.

- **Annual cost** comes to 2,400 kWh × €0.34/kWh + €128 fixed charge = **€944**.
- **Payments** include €560 already paid and four planned payments of €70. That leaves €104 outstanding. Paying €96 for each of the four months covers the full amount.
- **Appliance changes** affect 17 full weeks. One fewer 2 kWh dryer cycle a week saves 34 kWh. The separate 52-week comparison is for context.
- **Monthly payments** can be set from €0 to €1,000 in the demo.
- **Meter validation** rejects readings below July’s 13,835 kWh. An increase above 5,000 kWh requires confirmation. This threshold is specific to the demo.

The model assumes a single import meter and a fixed tariff. It excludes feed-in, time-of-use pricing and meter replacement. The app never changes a real energy contract.

## Run locally

Tested on Windows with Node.js 24.

```sh
npm ci
npm run dev
```

For a production build and the browser suite, run the following from the repository root.

```sh
npm run build
npx playwright install chromium firefox webkit
npm run test:ui
```

The build runs TypeScript checks and 29 Vitest tests, then creates `dist/EnergieKlar.html`. Playwright runs Chromium, Firefox, WebKit and the iPhone 13 and Pixel 5 profiles. Set `EK_BROWSER=chrome` for installed Chrome. Set `EK_INTER_FILE` to a local Inter TTF to test that face when it is unavailable on the system. They cover the main screens at viewport widths from 320 to 1,440 pixels, both themes, language switching, keyboard navigation, validation, the 3D picker and the embedded player’s message contract. The tests use a simulated Unity loader for the bridge. On every push to `main`, [GitHub Actions](.github/workflows/test.yml) runs the build and all browser tests and keeps the screenshots.

## Architecture

| Area | Implementation |
| --- | --- |
| Forecast | [energy.ts](src/energy.ts) uses integer cents for money and watt-hours for appliance differences. |
| Language | [locale.tsx](src/locale.tsx) handles language preferences and formats amounts in euros for each language. |
| Web interface | [main.tsx](src/main.tsx) holds the shared state, header and dialogs. Each screen has its own file: [Overview](src/Overview.tsx), [Invoice](src/Invoice.tsx), [Payment](src/Payment.tsx), [Meter](src/Meter.tsx) and [Lab](src/Lab.tsx). |
| Portable 3D view | [Room.tsx](src/Room.tsx) projects the mesh onto a canvas and uses a depth buffer for visibility and picking. |
| Unity | [EnergyRoom.cs](Unity/Assets/EnergyRoom.cs) builds the same mesh at runtime and handles camera rotation and appliance selection. |
| WebGL bridge | [integrate.mjs](scripts/integrate.mjs) generates a same-origin host. The app checks the sender window, origin, message version and device ID. All cost calculations stay in TypeScript. |

### Optional Unity build

The portable demo runs independently of Unity. The Unity 6000.5.3f1 Play Mode check verifies the 3,026-triangle mesh, shader, camera and all 12 combinations of appliance and viewing angle. The separate [WebGL test](scripts/test-webgl.mjs) loads the exported player at widths of 320, 390 and 1,440 pixels. It has passed in Chromium, Firefox and WebKit and with the iPhone 13 and Pixel 5 profiles. It switches languages, selects each appliance in the scene, checks that the buttons and angle slider change the rendered image while the page has focus, and verifies the €92.44 forecast.

1. In Unity Hub, choose **Add → Add project from disk** and select the `Unity/` folder inside this repository. Open it with Unity **6000.5.3f1** and Web Build Support installed.
2. Open [Wohnung.unity](Unity/Assets/Wohnung.unity) and press Play. The apartment appears at runtime. To run the [scene check](Unity/Assets/Editor/EnergyRoomCheck.cs), exit Play Mode and choose **EnergieKlar → Test apartment in Play Mode**. It checks all four appliance targets at three camera angles, verifies the shader and mesh, and writes the result to `Unity/Logs/RoomCheck.txt`. A successful run saves the camera view to `Unity/Logs/Apartment.png`.
3. Switch the active Build Profile to Web and select **EnergieKlar → Build WebGL**. This creates an uncompressed player under `Unity/Build/Room`.
4. Run these commands in order. Vite clears its output directory on each build.

```sh
npm run build
node scripts/integrate.mjs
node scripts/test-webgl.mjs
npm run preview -- --host 127.0.0.1
```

Open the local preview address, go to **Energy Lab** and choose **Unity WebGL**. Adding `/?unity=1` starts Unity there without the click. If the player fails, loses its graphics context or times out, the local 3D view takes over. Choose **Local 3D view** to switch back at any time. If the browser also blocks canvas rendering, use the device buttons below the room. These changes preserve your current selections.

### Publish the live demo

```sh
npm run deploy
npm run deploy -- --push
```

The first command builds the app and collects the files in `site/`. It needs a current Unity build. The script prints the list and stops if a file is missing or not allowed. Only `--push` publishes the folder to the `gh-pages` branch.

### Edit the apartment

To edit the apartment, change [room.mjs](Unity/Tools/room.mjs), regenerate the mesh and synchronize the copy used by the browser.

```sh
node Unity/Tools/room.mjs
node -e "require('node:fs').copyFileSync('Unity/Assets/Resources/Room.json','src/room.json')"
```

## Research and credits

The [German study guide](research/Studienleitfaden.html) is a blank template for moderated sessions. No participant results are included. Keep exported notes outside the repository.

[Third-party notices](NOTICE.txt) cover the bundled libraries and icons.

**Browser and memory support** · The build targets Chrome and Edge 107+, Firefox 104+ and Safari 16+. Devices reporting 2 GB of memory or less stay on the portable renderer. For the WebGL test set `EK_ENGINE` to `webkit`, `firefox` or `chromium`. Optionally use `EK_DEVICE` with `iPhone 13` for WebKit or `Pixel 5` for Chromium. Device profiles are simulations. The app has not been checked on real phones, in Safari or in Edge yet.
