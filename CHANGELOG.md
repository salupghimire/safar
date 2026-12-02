# Changelog
## 3.1
- Start the journey now asks for the route first, then the vehicle and playlist (the route section is gone from the landing page)
- Garage and Score buttons next to Start the journey open the garage and the journey score as popups
- The vintage radio now lives inside Driving Mode (stations switch the song language)
- Driving game: fuel box with a Refuel / Charge button (key F); simple passenger pickup on a green spot with a 3 second wait (no wait for bikes); passengers add to the journey score with two new missions
## 3.0
- New physics-based 3D driving simulator (`src/sim/`): continuous procedural highway with curves, hills, banked turns, guardrails, bridges, tunnels, dhabas, lamps and signs; per-vehicle physics (mass, tyres, power, gearing, suspension, weight transfer, regen, lean); wheels always on the real ground; collisions with traffic, obstacles and guardrails
- Real 3D cabins for all five vehicles (steering wheel that turns, speedometer/RPM needles, gear display, mirrors, wipers, lights) plus a smooth chase camera; switching cameras never resets the vehicle
- Weather (clear/rain/fog) and time of day (night/dusk/day) in the driving view
- Switching language while music plays now switches the songs too; choose which of your own playlists plays (and name them)
- Landing page: photo chain (your own file, then an Unsplash night-road photo, then the illustration); UI polish (navigation, How-to cards, smooth scrolling)
- Tests: `npm test` runs controls, physics and a headless run of the whole 3D engine
## 2.2
- New real-time 3D driving view (three.js), now the default driver view: all five vehicles are modelled in 3D (wheels that spin, front wheels that steer, body lean and pitch, working brake lights and headlights, shadows and reflections), with an angled third-person chase camera that follows smoothly and pulls back with speed. It uses the same movement model, keyboard and touch controls as before. Cabin view and Road view are still available from the view button, and the app falls back to them if WebGL is unavailable
- Added the `three` dependency (loaded only when the driver view opens)
## 2.1
- Driver seat view: automatic per-vehicle cruising, W/A/S/D + Space and mobile touch controls on one shared movement model, brake lights, tests (`npm run test:controls`)
- Fixed vehicles/dhabas overlapping (hero bus now travels in the scene lane; roadside objects scale with the road, keep spacing, and parked trucks no longer sit on the road)
- Fixed stale playlist after switching language (one-time reload when the player still holds the previous playlist)
- Optional real hero photo support
## 2.0
- Mobile-friendly layout, installable PWA with a "Download SAFAR" button, SEO metadata, sitemap and robots.txt
- YouTube player runs off-screen (hidden from visitors); Music Room removed
- Vehicle-specific landing atmospheres (truck, bus, EV, SUV, motorcycle)
- Rebuilt driver-seat view: detailed cabins per vehicle, road view, curves, traffic and obstacles
- Real CC0 horn recordings
## 1.x
- Night-highway hero, poetry in four languages, vehicles and horn, YouTube playlists (default + your own), Driving Mode
