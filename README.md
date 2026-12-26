# AquaSense
Pool water quality tracker: manual pH and DPD1 → DPD3 entry, alerts, history, CSV, Bluetooth raw sensor reading.
Not a validated analytical instrument. No login or storage: data is lost on reload, so export the CSV.

## Deploy
1. Create a GitHub repository and upload everything in this folder.
2. On vercel.com: Add New → Project → import the repository → Deploy. No settings or environment variables needed.
3. Open the https address in Chrome (Android or desktop) or Edge. iPhone and iPad: manual entry only.

## Change the app
Edit `web/` or `shared/`, then run `npm run build` and `npm test` (Node 22.13+) and commit `public/index.html`.

## Device
Flash `firmware/aquasense/aquasense.ino` (needs Adafruit AS7341). Not yet compiled or hardware-tested.
