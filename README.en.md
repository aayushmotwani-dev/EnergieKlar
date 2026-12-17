# EnergieKlar

[Deutsch](README.md) · **English**

[![Tests](https://github.com/aayushmotwani-dev/EnergieKlar/actions/workflows/test.yml/badge.svg)](https://github.com/aayushmotwani-dev/EnergieKlar/actions/workflows/test.yml)

EnergieKlar is a web app about the electricity bill of a sample household. It shows how much the household will probably have to pay at the end of the year, and what changes if it pays more in advance or uses less electricity. You can click the appliances in a 3D apartment.

**[Open the live demo](https://aayushmotwani-dev.github.io/EnergieKlar/)** (no sign-in). It starts in German. Select **English** (**EN** on small screens) at the top.

The app is also available as a [single HTML file](https://github.com/aayushmotwani-dev/EnergieKlar/releases/latest/download/EnergieKlar.html) of about 0.5 MB that runs without internet access. All data is made up.

![The mouse points at appliances in the apartment and selects them with a click](docs/interaction.gif)

## Features

- Forecast for 2026 with annual cost, payments made and the balance due or credit
- Change the monthly payment, the meter reading or the appliance use and compare the result
- The Energy Lab shows step by step how the previous balance becomes the new one.
- Extra costs and a balance due are red, savings and credits are green. The text next to them says the same, so you do not need to tell the colours apart.
- 3D apartment drawn in the browser without a 3D library. The live demo can also load the same apartment in Unity WebGL.
- Keyboard and screen reader support, dark mode and a print view
- If 3D graphics or Unity do not run, you select the appliances with the buttons below.

The app is built with React 19, TypeScript and Vite, and the second 3D view with Unity 6 and C#. Every push runs 31 unit tests (Vitest) and 64 browser tests (Playwright) in five browser profiles.

![English dashboard showing the €104 balance, €944 annual cost and monthly consumption chart](docs/overview.png)

More pictures: [dark mode (German)](docs/nacht.png) and [Energy Lab](docs/apartment.png)

## Examples

Restore the original values under **Demo** before each example.

| Change | Input | Annual cost | Balance due |
| --- | --- | ---: | ---: |
| none | Open **Overview** | €944.00 | €104.00 |
| higher payment | Under **Payments**, accept €96 | €944.00 | €0.00 |
| lower usage | In **Energy Lab**, lower the dryer from three cycles a week to two and apply it to the forecast | €932.44 | €92.44 |
| different meter reading | Under **Meter**, enter `014100` and update the forecast | €970.86 | €130.86 |

With a higher payment the household only pays earlier. The annual cost drops only when it uses less.

## Calculation

- The annual cost is 2,400 kWh × €0.34/kWh + €128 fixed charge = €944.
- By August €560 is paid, followed by four payments of €70. That leaves €104.
- One dryer cycle less per week saves 2 kWh × 17 weeks = 34 kWh by the end of the year, which is €11.56.
- The monthly payment can be between €0 and €1,000. A reading below July’s 13,835 kWh is rejected, and more than 5,000 kWh in one month needs a confirmation.
- The calculation assumes one meter and a fixed tariff. Feed-in, meter replacement and time-of-use prices are not included.

## Architecture

| Area | Implementation |
| --- | --- |
| Calculation | [energy.ts](src/energy.ts) holds every price and formula. Money is stored in whole cents to avoid rounding errors. A [test](src/numbers.test.ts) keeps prices out of the rest of the code. |
| Interface | [main.tsx](src/main.tsx) manages the shared state. Each screen has its own file: [Overview](src/Overview.tsx), [Bill](src/Invoice.tsx), [Payments](src/Payment.tsx), [Meter](src/Meter.tsx) and [Energy Lab](src/Lab.tsx). |
| Language | [locale.tsx](src/locale.tsx) provides texts, numbers and amounts in German and English. |
| Local 3D view | [Room.tsx](src/Room.tsx) draws 3,026 triangles with its own depth buffer on a canvas and detects the appliance under the mouse. |
| Unity | [EnergyRoom.cs](Unity/Assets/EnergyRoom.cs) builds the same model and redraws only when something changes. |
| Connection | The web app and Unity exchange messages. The app checks the window, origin, version and appliance ID. All calculations stay in TypeScript. |

## Run locally

Tested with Node.js 24 on Windows.

```sh
npm ci
npm run dev
```

Build and browser tests:

```sh
npm run build
npx playwright install chromium firefox webkit
npm run test:ui
```

The build checks the types, runs the unit tests and creates `dist/EnergieKlar.html`. The browser tests run in Chromium, Firefox, WebKit and the simulated iPhone 13 and Pixel 5, at widths from 320 to 1,440 pixels. [GitHub Actions](.github/workflows/test.yml) runs both on every push to `main` and keeps the screenshots.

The [random test](ui/monkey.spec.ts) clicks and types at random in the app and then recalculates every amount. `EK_STEPS` sets the number of actions per run and `EK_SEED` the starting value.

With `EK_BROWSER=chrome` or `EK_BROWSER=msedge` the Chromium profile uses the installed browser. `EK_INTER_FILE` points the font test to a local Inter TTF.

The build targets Chrome and Edge 107+, Firefox 104+ and Safari 16+. The app has not been checked on real phones or in Safari itself yet.

<details>
<summary><b>Open, build and publish the Unity project</b></summary>

### Open and check

1. In Unity Hub choose **Add → Add project from disk** and open the `Unity/` folder with Unity **6000.5.3f1** and Web Build Support.
2. Load the scene [Wohnung.unity](Unity/Assets/Wohnung.unity) and press Play. The model is created at startup.
3. For the [scene check](Unity/Assets/Editor/EnergyRoomCheck.cs), leave Play Mode and choose **EnergieKlar → Test apartment in Play Mode**. It checks the model, the shader and the selection of all four appliances from three angles. The result is in `Unity/Logs/RoomCheck.txt`.

### Build for the web

Switch the Build Profile to Web, then choose **EnergieKlar → Build WebGL**. Afterwards, in the repository root:

```sh
npm run build
node scripts/integrate.mjs
node scripts/test-webgl.mjs
npm run preview -- --host 127.0.0.1
```

Choose **Unity WebGL** in the Energy Lab. Adding `/?unity=1` starts Unity there without the click. In the live demo Unity downloads about 5 MB (17 MB unpacked), so it loads only on request. Devices reporting 2 GB of memory or less keep the local view.

The [WebGL test](scripts/test-webgl.mjs) checks the real Unity player. `EK_ENGINE` selects `chromium`, `firefox` or `webkit`, and `EK_DEVICE` optionally `iPhone 13` or `Pixel 5`.

### Publish

```sh
npm run deploy
npm run deploy -- --push
```

The first command collects the files in `site/`. It stops if a file is missing or not allowed. Only `--push` publishes them to the `gh-pages` branch.

### Change the model

[room.mjs](Unity/Tools/room.mjs) creates the geometry. Then update the copy for the browser:

```sh
node Unity/Tools/room.mjs
node -e "require('node:fs').copyFileSync('Unity/Assets/Resources/Room.json','src/room.json')"
```

</details>

## More files

- [Study guide (German)](research/Studienleitfaden.html): a template for user tests. No test has taken place yet.
- [NOTICE.txt](NOTICE.txt): licenses of the bundled libraries and icons.

A project by [Aayush Motwani](https://aayushmotwani.vercel.app/).
