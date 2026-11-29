# SAFAR — Some roads lead us back home.

A nostalgic night-highway music experience: old Nepali, Hindi, Punjabi and Bhojpuri songs, native-script poetry and shayari, five vehicles, a driver-seat view and a calm Driving Mode. Frontend only (React + Vite + Tailwind + Framer Motion + Lucide). No backend, database or accounts.

Designed & Developed by [Salup Ghimire](https://salupghimire.com.np).

## Features
- Cinematic night-highway hero whose atmosphere changes with your vehicle (Truck, Bus, EV, Jeep/SUV, Motorcycle)
- Poetry and shayari in Nepali, Hindi, Punjabi and Bhojpuri (original lines, shown in native script with English below; copy and share)
- Start the journey: pick a vehicle, hear its horn, and songs in your selected language play on shuffle from a **default** playlist or **your own** playlists
- Live driver-seat view: a detailed first-person cabin (per vehicle) or road view, with curves, roadside dhabas and lamps, a few slow vehicles or obstacles (about 2-3 per minute) to steer around (collision feedback and recovery) — a game, not driving guidance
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

## Playlists
Default playlists live in `src/data/sources.js` (one YouTube playlist ID per language). Visitors can add their own public playlists with **+ Add playlist**; they are saved in the browser. Playlists must be public and their videos must allow embedding.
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
src/components   Hero, Poetry, Vehicles, Journey, DriverView, Drive (canvas road + cabins), DrivingMode, Playlists, Music (player bar), Install, Extras (nav, how-to, footer)
src/data         poetry.js, sources.js (default playlists), vehicles.js (horns)
src/hooks        useYouTubePlayer.js, useLocalStorage.js
public           manifest, service worker, icons, og.png, robots.txt, sitemap.xml, sounds/
```

## Safety
Use Driving Mode and the driver-seat view while parked or as a passenger. Never browse, tap or type while a vehicle is moving. The simulator is entertainment only and not driving instruction.

## Not included
Live listener count (needs a server), ambience sounds (engine, rain), and built-in photos. Hero and cabin art are SVG illustrations.

## Credits and license
Code and design © 2026 Salup Ghimire, MIT License (see `LICENSE`). Songs and videos belong to their owners and play via YouTube. Horn recordings: CC0, BigSoundBank.com. Fonts: Google Fonts (Fraunces, Inter, Noto Sans Devanagari/Gurmukhi).
