# Oversteer • Phase 5
Open Oversteer.html directly in a WebGL 2 desktop browser or run npm run dev from this folder. The standalone version contains the HDRI. Keep the same browser origin to retain the garage and personal best. File URLs can have different storage rules.

## New in this build

- Selecting a stage automatically draws a fresh course. Restart and Rematch keep the same corners. Records and ghosts are tied to the layout and event distance.
- Frostpeak (snow), Pinecrest (asphalt), Blackwater (mud) and Azure Coast (coastal highway) offer 2.40 km sprints or solo Endless drives. Endless streams the road ahead, shows distance and allows checkpoint recovery every 600 m. Watch for orange jump markers as you travel between pine forest, meadow, stone gorge and village.
- On Blackwater, follow the markers through the shallow lake halfway through the stage. Expect more wheelspin on mud and extra drag in water. Azure Coast features cliffside passes and illuminated tunnels.
- Use H for high beams and F to hide the HUD for recording. Adjust camera shake and motion in Settings. Use Skip during the finish sequence to see results immediately.
- Open Radio in the main or pause menu to choose Alpine FM, Redline, Midnight Drive, Velocity, My Music or Radio Off. While driving, tap the radio badge or press T to change stations, N to mute or restore music, and [ or ] for the previous or next song. The default is Alpine FM in Endless and Off in races until you choose a station. Repeat loops one track and takes priority over shuffle.
- Add Music stores supported audio files in this browser using IndexedDB. Removing a song only removes its browser copy. The independent volume control leaves engine sounds unchanged. The eight instrumentals were generated using Sound. Hosted builds load tracks on demand and the standalone file embeds all eight. Playback uses [Howler.js](https://github.com/goldfire/howler.js) under the MIT license. Run npm run test:radio for playback and persistence checks.
- Ember Ring offers 2, 3 or 5 continuous laps of a 1.20 km circuit. Changing the lap count keeps the layout. Private duels use fixed courses on Frostpeak Sprint and two-lap Ember Ring.
- In Garage, use Previous Edition from the R4 for **Atlas X SUV**. It is available immediately. It has a taller driving view and more body roll. All models share the AWD chassis for fair races.
- Drive through the floating blue bottles, storing up to two charges. Tap **B**, left Shift or the boost button to spend one. Each burst lasts 1.65 seconds. Braking and pulling the handbrake interrupt thrust. Pickups are independent for each player.
- Touch controls support simultaneous gas, steering and drift. Slide between left and right without lifting. Landscape gives the best view. Touch devices default to Low graphics unless a preference is saved.
- **Multiplayer · 1v1** supports private rooms. Both players choose the same course, then one creates a room and privately shares its six-character code. The other enters it and joins. Keep both tabs in the foreground. There is a shared countdown. Exit leaves the race. Results compare local finish times and are unranked. The first finisher should stay until the other finishes.
- npm run dev and npm run preview use a same-origin WebSocket relay. Rooms last three minutes while waiting. The relay holds two connections per match and forwards position and timing updates in memory. Run both devices against the same server instance. For static hosting and the standalone file, the game uses PeerJS cloud signaling and a direct WebRTC channel. The other driver may see your IP. Networks blocking peer traffic may fail to connect. There is no authoritative server simulation or anti-cheat. The two-browser test uses the local WebSocket relay.

## Handling notes

The fixed-step chassis applies forces at all four contact patches. Rear lock initiates the slide. Rearward torque bias consumes lateral grip under power, while easing off or countersteering lets the rear recover. The chase view follows velocity so the angle between the hood and the road remains visible. This is assisted arcade handling with a simplified friction circle, not a calibrated tire simulation.

References from Stanford's Dynamic Design Lab
- [Dynamics and Control of Drifting in Automobiles](https://ddl.stanford.edu/publications/thesis/dynamics-and-control-drifting-automobiles) describes rear saturation, drive force coupling and yaw control.
- [Towards Automated Vehicle Control Beyond the Stability Limits](https://ddl.stanford.edu/publications/journal/towards-automated-vehicle-control-beyond-stability-limits-drifting-along) distinguishes path control through velocity direction from sideslip control through yaw acceleration.

## Race mode
Choose Solo Time Trial or race two AI drivers on Rookie, Club or Expert. Club is the default. Bot races and private duels start on a three-light countdown. The announcer uses four original clips generated locally with Fish Audio S2 Pro and plays through the SFX mixer. No runtime speech model or API key is needed. Hold the throttle before green to launch immediately. The clock stays at zero until GO. Solo time trials and Endless drives start immediately. Kai drives the gold R4 and Mira drives the blue R4. Arrows beside each name show whether that driver is ahead or behind, followed by the distance in metres. Run Details lists finish times or the remaining distance when you crossed the line.

The rivals use the same fixed-step Jolt simulation as the player. They brake for corners and ice and take separate lines when passing. Cars can pass through each other without contact. Snowbanks still affect handling. Bot times stay out of the leaderboards. Solo mode brings back your best-run ghost.

## Navigation
The arrow shows the direction and shape of the approaching bend. Green indicates an easy turn, yellow a medium turn and orange a sharp turn. The distance counts down to turn-in. A smaller arrow previews the next bend on wider screens. Ice and split notifications appear below the directions.

The minimap rotates with the car. White marks your position, orange traces the road ahead, and grey shows the route behind. Gold and cyan markers track Kai and Mira. Press M or tap the minimap to see all 2.40 km, the lake, timing splits and finish. The race continues with the map open.

## Controls
W or up accelerates, S or down brakes. A and D or the left and right arrows steer. Space is the handbrake. C cycles chase, low, hood, aerial and cinema. Escape pauses and resumes. R restarts. Use the garage before a run or while paused. The cinema camera orbits even during racing.

Ease off before tight corners. Turn in, briefly tap Space to rotate the rear, then countersteer as you reapply power. From 788 m to 990 m the icy lakeside road has less lateral grip. Rear tire tracks use a rolling texture, so only recent marks remain. Snow uses a wrapped light scattering approximation and screen-space occlusion. The car samples a local reflection probe periodically. The high-speed blur is radial. The lake reflection is planar. Asphalt smoke is available via spray(dt, d, 'asphalt') for a future dry stage. Ember Ring runs on packed snow.

## Stage menu and garage
The menu opens with a slow automatic camera move. Drag the car to take over the view.

In the service bay, drag left or right to orbit, drag vertically to adjust camera height, or use the angle slider. Scroll or press + to zoom. Open the hood to inspect the engine. The buttons for wheels, body kit, wing, edition and livery move the camera to show the change. Save & Return keeps unlocked selections in this browser.

## Daily challenges
Every finish counts toward the daily goal shown on the stage menu. Finish once for the Summit livery. Finish clean or complete three runs for Pure. Win a daily or finish five stages for the Alpine RS appearance package. Both editions use the same AWD drivetrain and handling. A preview stays in the garage until unlocked.

Run Details shows times, drift duration and snowbank impacts. Share Run opens the share sheet or offers a text copy. The device standings work offline. See [Phase 3 setup](PHASE3.md) for optional player-reported world rankings and the server-side configuration.

## Vehicle brief for a model generator
An original unbranded compact three-door AWD rally hatchback designed for a modern mountain snow stage. Aggressive wide stance, sculpted wide arches, visible functional hood vents, roof intake scoop, short front and rear overhangs, black splitter, removable tall rear wing, twin exhausts with heat-darkened tips, mud flaps, studded snow tires, silver forged wheels, brake calipers. Deep vermilion metallic body, satin black trim, dark tinted glass with a visible cage and bucket seats. Distinct red LED rear lights and white projector headlamps. Use restrained realistic wear, panel gaps, bolts and rubber seals. Emphasize rear three-quarter detail. Straight wheels, neutral studio lighting, no baked reflections, no logos, no ground, no environment or motion blur.

## Importing your model
Export a self-contained GLB with embedded PBR textures. Use meters, Y up, nose toward negative Z, origin on the ground midway between the axles, applied transforms, no compression extensions. Approximate targets are 4.2 m long, 1.95 m wide, wheelbase 2.70 m, track 1.876 m, wheel diameter 0.746 m. Keep around 40–80k triangles with 2K textures.

- Use four root-level wheel groups named Wheel_FL, Wheel_FR, Wheel_RL and Wheel_RR. FL is the driver's left facing forward, negative X. Center each pivot on the hub with X as the spin axis. Keep tire and rim geometry in that group.
- Name the body material Paint. Separate Spoiler and Bodykit objects can be toggled. Stock rim and aero designs are tailored to the included car. Importing a custom GLB does not produce matching design variants automatically.
- Garage → Import GLB loads the model locally for the session. Reload to return to the built-in car. Garage choices persist. An imported model still uses the stock handling, wheel positions, exhaust locations and stock ghost silhouette.

## Development
Run npm ci for a clean install. npm test simulates stage runs and checks drift recovery, braking, snowbank contacts and a gold finish without impacts. npm run build regenerates dist and Oversteer.html. npm run verify uses installed Chrome on Windows or Chromium on Linux (override CHROME_PATH) for browser smoke tests. npm run test:duel checks two browser clients with drawing skipped. node views.mjs makes temporary test-output views at selected route distances.
The phase1 folder preserves the earlier project. Its standalone HTML can be used for a direct handling comparison. The new leaderboard uses a separate local key so older times are preserved.

## Environment credit
[Snow Field 2 (Pure Sky)](https://polyhaven.com/a/snow_field_2_puresky) by Sergej Majboroda and Jarod Guest via Poly Haven (CC0). The car, road and trees are built in code, including Sculta-generated wheel and wing parts. Engine, induction, road noise and exhaust pops use procedural Web Audio.

## Jolt handling
The single active car uses Jolt Physics (MIT, see JOLT-LICENSE.txt) for X/Z translation and Y rotation at 120 Hz. Grade, road coordinates and snowbank response remain stage-specific. Each tire applies longitudinal and lateral forces at its contact location, with combined grip limits, speed-sensitive steering, Ackermann geometry and progressive rear slip. Pitch, roll and suspension remain visual approximations. State and imported wheels use FL, FR, RL, RR order. Jolt race times use their own save key.

Run npm test for comparison with the old handling, six full route simulations, and the parked steering check. With the dev server on 5182, node audio-browser.test.mjs http://127.0.0.1:5182/ checks both visible steering directions, automatic engine sound and acceleration. npm run verify exercises the offline game.

## Engine audio
The game creates eight built-in engine loops at first start. The mixer crossfades throttle and overrun at 1200, 3000, 4800 and 6600 RPM, with live combustion harmonics, turbo, tire and shift effects. No external files or downloads are needed.

## References
- https://github.com/jrouwe/JoltPhysics
- https://github.com/jrouwe/JoltPhysics.js
- https://vehicle-fundamentals.prototypeeverything.com/
- https://github.com/morluto/rea

## Rendering benchmark
Run node profile.mjs sample against the dev server on port 5182, with a test-output directory present. This measures four frames at each of two fixed stage poses in Chrome at 768 × 432. The first frame includes a camera jump and reflection refresh. The last three show steady drawing, including scheduled shadow and reflection updates. The third value is elapsed milliseconds including a forced pixel readback. Do not interpret this as in-game FPS.

| Stage | Mean draw calls before / after | Mean triangles before / after |
| --- | --- | --- |
| Forest at 360 m | 524 / 116 | 684,512 / 224,993 |
| Icy lake at 904 m | 477 / 117 | 589,564 / 162,261 |

Distant trees, car reflections and shadow geometry use simpler meshes. Resolution is fixed by default. In Settings, select Adaptive resolution → On to target 60 FPS on Medium or 30 FPS on Ultra. The internal render size can decrease under sustained load, which can soften fine detail. The HUD, shadows, reflections, MSAA, scenery and physics retain their original settings. The handbrake reaches 90% engagement after 9 simulation ticks (75 ms at 120 Hz). Regular left/right input retains the previous ramp.

## Graphics and steering
Use the Graphics list on the title screen or the preset selector beneath Pause. G cycles presets while driving. High is the initial setting. FPS and mean frame time in milliseconds use actual animation timestamps during the run. The display skips two frames after each change, then averages over at least 550 ms. Compare the same stretch with the same camera, browser zoom and window size. Presets also control draw distance, tree detail, snow count, reflections and anti-aliasing.

| Setting | Pixel ratio scale | Maximum width | Shadows | AO taps | Speed blur |
| --- | --- | --- | --- | --- | --- |
| Low | 66% | 1024 | Off | 0 | Off |
| Medium | 85% | 1440 | 768 | 3 | Off |
| High | 100% | 1920 | 1024 | 6 | On |
| Ultra | 120% | 2880 | 2048 | 9 | On |

Run `node performance.mjs fixed 1920 dry 12` and `node performance.mjs adaptive 1920 dry 12 on` after building, with CHROME_PATH pointing to Chrome. The benchmark uses a fixed route and records frame intervals, render dimensions, screenshots and the 95th and 99th percentile frame times under `test-output`.

The rendering height is also limited to 80% of the maximum width. A/D and the arrow keys use the most recent direction when keys overlap. Snowbanks slow outward motion and rotate the chassis through contact forces. Steering and braking still run at 120 simulation steps per second on all graphics presets.

## Sculta parts
The R4 chassis, wheel arches, bonnet, canopy, wing endplates and optional Glacier rims are generated in [Sculta](https://github.com/wrong-nebula/sculta). Choose Garage → Rims → Glacier to fit the optional vented bronze wheels. Run npm run models to regenerate models/*.sculta and the compact geometry data from model-parts.mjs. Only the exported meshes go into the browser build.

## Sound effects

[Interface Sounds 1.0 by Kenney](https://opengameart.org/content/interface-sounds), CC0. The pickup, boost and split cues use confirmation_001, maximize_004 and tick_002 converted to mono WAV. See sounds/LICENSE.txt.

## Endless weather and audio

Use the Day or Night button on an Endless stage to choose a starting time. A full day takes six minutes of driving. The weather brings mist, snow on Frostpeak and rain on Pinecrest. Headlights switch on automatically. Weather changes visibility and road appearance while preserving handling.

Open the radio from the menu or pause screen to adjust Music and SFX independently. SFX includes engine, tyres, impacts and race cues. The settings are saved in this browser.
