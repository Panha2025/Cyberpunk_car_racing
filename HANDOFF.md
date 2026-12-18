# NEON 0.5.1 development notes

Start with `node tests.mjs`. Edit src files and run `npm run build` after installing dependencies with `npm ci`. Keep the bundled index.html playable offline.

## Source guide

- src/radio.js plays a single media element through a gain node independent of the effects mix. The build embeds music/0.mp3 through music/2.mp3 as data URLs. The MP3 files are included, so rebuilding the game requires only the normal Node dependencies.
- To edit and render the original tracks, run python3 compose.py in music with NumPy, SciPy and ffmpeg installed. The renderer overwrites the three MP3s. Then rebuild the HTML from the project root.
- Browser checks covered track playback, auto-advance, volume and mute, switching sound effects independently, keyboard controls and saved preferences after reloading.

- src/pass.js samples a closed Catmull–Rom route at one-meter horizontal intervals. It handles elevation, steering assistance, opponent lane choices, drafting and speed traps. Summit Rush is event 7. Keep existing IDs stable for saves.
- src/coast.js creates the mountain scene with instanced scenery and separate road meshes. The city and pass share the player car, camera and seven rivals. src/main.js also captures the replay at 15 Hz and interpolates position for three camera views. Only trim and Cup progress persist alongside previous save fields. Replays are session-only.

- src/grid.js defines map bounds, districts, the long race, the opposing drivers and ambient traffic. The 208 straight-lane cars and 48 loop drivers share a simulation. src/fleet.js draws nearby vehicles with instancing.
- src/drive.js runs the fixed 120 Hz simulation, damage, event scoring, recovery and position estimates. src/ai.js handles rival lane choices and police interception.
- src/world.js draws city blocks and planar reflections. src/districts.js builds outer landmarks and the animated wheel. src/art.js creates textures and materials.
- src/track.js handles the elevated course, boost pads and ghost playback. src/skyline.js draws the deck, sky, harbor and bridge.
- src/main.js coordinates input, rendering, cameras, map, results, garage and browser saves. The old storage key and first five car IDs are preserved. src/car.js builds vehicles and the cockpit. src/sound.js generates engine, tire and siren audio.
- src/ui.html and src/ui.css contain the menus and HUD. The build copies the license notices from licenses.

## Testing and limitations

The automated drivers run all eight cars through the long race, sprint, tunnel run, elevated lap and Summit Rush. The tests also cover traffic bounds, full rival finishes, a runner-up reward, collision repair, pursuit reinforcements, drift, boost, recovery, tuning, timers and ghost interpolation. These tests check the game logic independently of rendering.

Browser checks used Chromium with software WebGL, desktop and emulated touch viewports. A separate test build advanced Summit Rush through the mountain and runway to verify results, replay and trim persistence. No test hooks are included in the game.

This is an arcade simulation. The position estimate interpolates between street gates. Race contact uses simplified speed and lane reactions. Vehicles can overlap in tight traffic or at junctions. The Skyway has steering assistance and uses map transfer. There is no online multiplayer. Frame rates on physical phones and Macs have not been measured.

For future optimization, measure GPU time with reflections on and off in dense districts and test camera changes on the target device before adjusting draw distances.
