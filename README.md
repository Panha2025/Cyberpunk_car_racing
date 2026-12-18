# NEON / Midnight City 0.6

Open index.html directly in Chrome with WebGL 2 enabled. The game runs offline. Choose Start for Summit Rush or press the right arrow once and choose Drive to explore.

## NEON FM

Choose Radio, Garage or Start to begin playback. The music starts at 40% volume and cycles through three original instrumentals. Pacific Pulse plays at 118 BPM, Redline at 142 BPM and Afterglow at 94 BPM. Everything is embedded in the offline HTML.

Press N to skip or K to mute and resume the music. Tap the music note during a race to pause driving and open the radio. Use the arrows to choose tracks, drag the volume slider, or toggle the engine and other sound effects independently. Music continues during pause and replay. Switching away from the tab pauses playback. Track choice, music volume, mute and effects settings are saved with your progress.

## Summit Rush

The new 4.4 km race takes you from Pacific Bridge up Kiri Pass, through the neon tunnel and down to Runway 09. It is a separate course selected from the menu. The city remains available in Free Drive.

- Hold W to accelerate. The road guides your heading. Tap the steering keys to pick a lane and counter the outward slide on curves. Slow down when the navigation prompt says Brake. Use the handbrake and steer for a sharper slide.
- Stay in the slipstream of a rival about 5 to 25 meters ahead to rebuild nitro. Save boost for the bridge and the runway. Each of the three speed traps pays 125 credits at 160 km/h or faster when you finish.
- Choose Watch replay on the results screen. The camera switches every six seconds. Use C or Camera to change angles and Escape or Exit to return. The most recent three minutes are held in memory until you start another run.
- Win Summit Rush, Neon Sprint and City Grand Prix in any order for the Midnight Cup. Your first complete set pays 1,000 bonus credits. Cup progress starts with this version.

## City Grand Prix

You start in the orange Kaze R7 with five racers ahead and two beside you. Hold W during the countdown. The first gate is straight ahead at 240 m. Watch the navigation prompt for the next turn. Brake before the junction, steer through it and boost on the way out. The minimap shows rivals in their paint colors, local racers in orange, traffic in gray and the next gate in white.

| Control | Action |
| --- | --- |
| WASD or arrow keys | Accelerate, steer, brake and reverse |
| Space | Handbrake drift while steering at speed |
| Shift and throttle | Boost. Release Shift to recharge nitro. |
| C | Cycle chase, cockpit and wide cameras |
| M or minimap | Map and Free Drive travel |
| R | Repair and return to the last gate or nearby intersection, except during Pursuit |
| Escape | Pause or resume during a run |

On touch devices, use the on-screen controls. Landscape makes more of the road visible. The pause menu includes recovery. In Settings, select Low graphics to turn off planar reflections, change the sky or switch off rain. Audio starts after an input.

## V0.6 mobile play

On phones and tablets, rotate to landscape for play. The game asks for fullscreen and landscape locking when the browser supports those APIs; iPhone Safari may require rotating manually and does not always allow page fullscreen. Safe-area insets protect the controls from the notch and Dynamic Island. The first mobile race has a short controls prompt.

Pause and open Settings to choose Touch, Tilt or Wheel steering, adjust tilt sensitivity, recalibrate the phone, toggle automatic acceleration, change touch button size and opacity, or switch to 30 FPS battery saver. Tilt permission is requested by the control selection gesture on iOS. If permission is unavailable or denied, the game selects touch controls. W/A/S/D and arrow-key controls continue to work on desktop. Engine and environment levels are in Settings; music volume and track selection remain in Radio. Intense boost lowers music volume briefly.

Progress remains in the existing `neon.v2` browser save, so cars, credits, tuning, records, music choice and event progress carry forward. Procedural vehicle and effects audio runs locally with Web Audio; no network service or paid API is required.

### Device checks

Automated tests cover vehicle simulation, analog steering and tilt permission/calibration logic. The build does not simulate physical gyroscopes, iPhone Safari fullscreen behavior, thermal limits or speakers. Before release, manually check portrait-to-landscape rotation and safe-area placement on iPhone Safari, Android Chrome and a tablet; grant and deny motion permission on iOS; try multi-touch, wheel steering, automatic acceleration and audio in a race; and compare 60 FPS with battery saver on representative hardware.

## City and events

The street grid spans 1.44 km in each direction, with 144 blocks and nine districts. A total of 256 vehicles circulate across the map. The game draws nearby traffic to reduce GPU load. In races, seven additional computer-controlled rivals steer around traffic and compete for position. Play is single-player and offline.

- **City Grand Prix** covers 5.4 km from Star Harbor to Midtown. Pass 19 gates in order. The results list shows the running order when you finish, including the remaining distance for drivers still racing.
- **Neon Sprint** is a shorter eight-car race through eight gates downtown.
- **Free Drive** lets you travel by clicking a district name on the map. Try Sakura for cherry trees, East Docks for container cranes and Star Harbor for the Ferris wheel. Collect 24 cyan rings for 160 credits each, with 400 extra for the last one. Controlled slides earn 25 credits per 100 points.
- **Tunnel Run** gives you 65 seconds to reach ten gates.
- **Drift Rush** requires 1,500 points in 60 seconds.
- **Pursuit** lasts 60 seconds. Watch the rear camera and the capture meter. Two extra patrol cars join at 20 and 40 seconds.
- **Skyway GP** is a 2.19 km solo lap against your saved ghost. The road guides your heading. Steer into bends to counter outward slip. Each of the 12 cyan pads refills nitro, gives a short surge under throttle and earns 30 credits on your first pass. Finish within 42 seconds for gold or 50 for silver. Bronze requires finishing before the four-minute limit. In Free Drive, use the map to enter or leave the elevated course.

## Garage and saves

The Kaze R7, Luma S and Ryu 86 are available immediately. Earn credits to buy five more cars. Drag across the car to rotate it. Choose a paint color, cycle Trim for matching rims and underglow, then select the car to save the look. Each car has three tuning levels. Impacts reduce top speed until you recover or start a new run.

Progress lives in the current browser profile under neon.v2. The game can read an earlier save at the same origin. A new file path, HTTP address or browser profile may start a separate save. If storage is blocked, progress lasts for the session. To keep a stable local address during development, run `python3 -m http.server 8000` in this folder and open http://localhost:8000.

## Development

Use Node 20 or newer. Run `npm ci`, `npm test` and `npm run build`. The build embeds Three.js, styles, fonts, licenses and game logic into index.html. For simulation tests alone, run `node tests.mjs` without installing packages. See HANDOFF.md for the source guide and test coverage.
