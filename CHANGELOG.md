# Changelog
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
