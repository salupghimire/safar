# SAFAR — Some roads lead us back home.

A nostalgic night-highway music experience: old Nepali, Hindi, Punjabi and Bhojpuri songs, native-script poetry and shayari, five vehicles, a driver-seat view and a calm Driving Mode. Frontend only (React + Vite + Tailwind + Framer Motion + Lucide). No backend, database or accounts.

Designed & Developed by [Salup Ghimire](https://salupghimire.com.np).

## Features
- Cinematic night-highway hero whose atmosphere changes with your vehicle (Truck, Bus, EV, Jeep/SUV, Motorcycle)
- Poetry and shayari in Nepali, Hindi, Punjabi and Bhojpuri (original lines, shown in native script with English below; copy and share)
- Start the journey: pick a vehicle, hear its horn, and songs in your selected language play on shuffle from the **default** playlist or **your own** playlists (all of them, or the one you choose). Switching language while music plays switches the songs too
- Live 3D driving simulator (three.js): a continuous procedural highway with curves, hills, banked turns, guardrails, bridges, tunnels, roadside dhabas, lamps and signs; physically simulated vehicles (each with its own mass, tyres, power, gearing and suspension); a chase camera and a real 3D cabin camera for every vehicle (steering wheel, working instruments, mirrors, wipers). Weather (clear / rain / fog) and time of day (night / dusk / day) can be changed while driving. A game, not driving guidance
- Persistent bottom player bar and Driving Mode with Screen Wake Lock. The YouTube player is kept off-screen (not shown to visitors)
- Installable PWA ("Download SAFAR"), SEO metadata, responsive and reduced-motion friendly

## Quick start
Requires Node.js 18+ (20 recommended).
```
npm install
npm run sounds     # optional: download the CC0 horn recordings into public/sounds
npm run dev        # http://localhost:5173
npm run build      # creates dist/
npm run preview    # test the production build
```

## Driving controls (driver seat view)
With no input the vehicle cruises at its own default speed (bus 60, truck 50, EV 75, SUV 70, motorbike 80 km/h) and a lane-keeping assist follows the road, so it never drifts off by itself. Your input temporarily overrides it; release and it returns smoothly.

| Action | Keyboard | Mobile |
|---|---|---|
| Accelerate (release to return to cruise) | W / Up | Gas button |
| Steer (moves your lane position) | A / D | Left / right buttons |
| Slow down; at a standstill, reverse (not the motorcycle) | S / Down | Slow button |
| Brake (overrides everything, brake lights) | Space | Brake button |
| Chase / cabin camera | C | Camera button |

Run `npm test` (or `npm run test:controls`, `test:physics`, `test:engine`) to verify the movement model, the vehicle physics and the whole 3D engine headlessly.

## Hero photo
The landing page tries, in order: `public/images/hero-<vehicle>-1600.jpg` (e.g. `hero-truck-1600.jpg`), `public/images/hero-night-highway-1600.jpg`, then a night-road photograph from Unsplash (a truck on a road under a starry sky by Dre Erwin, Unsplash License, loaded from images.unsplash.com), and finally the illustrated scene if none can load. For a real photo of your own, drop a licensed image (about 1600px wide, under 300 KB) into `public/images/` with one of those names; the vehicle atmosphere is tinted on top of it.

## Playlists
Default playlists live in `src/data/sources.js` (one YouTube playlist ID per language). Visitors can add their own public playlists (optionally with a name) with **+ Add playlist** and choose which one plays, or all of them on shuffle; they are saved in the browser. Playlists must be public and their videos must allow embedding.
All songs play through the official YouTube IFrame Player, which runs off-screen. Note: YouTube's terms ask that the player stay visible to users, so hiding it is a policy risk for your site; it is your call. SAFAR never downloads or extracts audio, and YouTube controls availability and ads.

## Horn sounds
Horns use real CC0 (public domain) recordings from [BigSoundBank](https://bigsoundbank.com) by Joseph Sardin and Pierre Sibanarco. Order of playback: local file in `public/sounds/` → BigSoundBank URL → synthesized horn. Run `npm run sounds` to self-host them (recommended). Bus, EV and motorcycle use the same recordings pitch-shifted; to use your own, edit `file` and `rate` in `src/data/vehicles.js`. Only use original or properly licensed sounds.

## Before you launch
1. Replace `https://safar.example.com` with your domain in `index.html`, `public/robots.txt` and `public/sitemap.xml`.
2. Have a native speaker review `src/data/poetry.js`.
3. Run `npm run sounds`, then `npm run build`.

## Deploy (static)
- **Netlify:** import the repo (settings come from `netlify.toml`), or drag the `dist` folder onto app.netlify.com/drop.
- **Vercel:** import the repo; framework Vite, build `npm run build`, output `dist` (see `vercel.json`).
- **GitHub Pages:** push to `main`; the workflow in `.github/workflows/deploy.yml` builds and publishes. In repository Settings → Pages, set Source to "GitHub Actions".

## Project structure
```
src/components   Hero, Poetry, Vehicles, Journey, DriverView, Drive3D (3D view), Drive (2D fallback), DrivingMode, Playlists, Music (player bar), Install, Extras (nav, how-to, footer)
src/data         poetry.js, sources.js (default playlists), vehicles.js (horns)
src/hooks        useYouTubePlayer.js, useLocalStorage.js
src/game         vehicleControl.js, useDriveInput.js (keyboard + touch input, 2D fallback model)
src/sim          roadModel, vehicleConfigs, vehiclePhysics, world3d, vehicles3d, cabins3d, driveEngine, themes, textures
public           manifest, service worker, icons, og.png, robots.txt, sitemap.xml, sounds/
```

## Safety
Use Driving Mode and the driver-seat view while parked or as a passenger. Never browse, tap or type while a vehicle is moving. The simulator is entertainment only and not driving instruction.

## Not included
Live listener count (needs a server) and ambience sounds (engine, rain). The hero uses an illustration unless a photo loads.

## Credits and license
Code and design © 2026 Salup Ghimire, MIT License (see `LICENSE`). Songs and videos belong to their owners and play via YouTube. Horn recordings: CC0, BigSoundBank.com. Fonts: Google Fonts (Fraunces, Inter, Noto Sans Devanagari/Gurmukhi).

## 3D driving simulator
Everything shares one road model and one physics state:
- `src/sim/roadModel.js` - the road in world coordinates (curvature, hills, banking, bridge and tunnel zones, dhaba pads, friction and bump per surface). Physics, meshes, scenery, traffic and cameras all ask it, so they cannot disagree.
- `src/sim/vehiclePhysics.js` - fixed 120 Hz step: bicycle-model dynamics with load-sensitive tyres and a friction circle, engine/gearbox (or EV motor with regen), aero and rolling drag, gravity on slopes, a 3-DOF sprung body (heave, pitch, roll) fed by the real ground height under each wheel, surface friction (asphalt, gravel, grass, wet), impulse collisions with traffic, obstacles and guardrails. Per-vehicle data is in `vehicleConfigs.js` (truck and bus are heavy with tall centres of gravity, the EV has instant torque and regen, the SUV has ground clearance, the motorcycle leans).
- `src/sim/world3d.js` / `vehicles3d.js` / `cabins3d.js` - the 3D scene: continuous road and terrain ribbons rebuilt in place, scenery pinned to world coordinates, five exterior models, five 3D cabins.
- `src/sim/driveEngine.js` - the loop: physics substeps, wheels placed on the actual ground, chase and cabin cameras on the same state, mirror render targets (disabled on weak devices), weather and time of day. `Drive3D.jsx` is a thin React wrapper; if WebGL fails SAFAR falls back to the 2D views.
- Physics decision: a small purpose-built solver is used instead of adding a physics engine such as Rapier, to keep the bundle light and the behaviour predictable for mobile.
