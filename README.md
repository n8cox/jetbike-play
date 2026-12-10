# JetBike Jousting — play it

**https://n8cox.github.io/jetbike-play/** — the AI ACTIVE TESTING build: every release lands here, and its loot stays here.
**https://n8cox.github.io/jetbike-play/verified/** — the LAST HUMAN VERIFICATION: a release a person played and signed off (verified/verified.json).

Phone, iPad, Steam Deck or desktop browser; touch or a Bluetooth controller.

## Testing it

### iPad
1. Open the link in **Safari**.
2. Share → **Add to Home Screen** → open **JetBike** from the home screen. It runs full screen, with no browser bars.
3. Portrait or landscape both work.

### Controllers on iPad (iPadOS 16 or later)
Pair the controller in **Settings → Bluetooth**, then open the game.

| Controller | Works? | Pairing |
|---|---|---|
| PlayStation 4 (DualShock 4) / PS5 (DualSense) | Yes | Hold **PS + Share** (PS4) or **PS + Create** (PS5) until the light flashes |
| Nintendo Switch **Pro Controller** | Yes | Hold the small **sync** button on top |
| Xbox Wireless (Series / One, Bluetooth model) | Yes | Hold the **pair** button on top |
| **PlayStation 3 (DualShock 3)** | **No, not on iPad** | Apple has never supported it on iOS/iPadOS. It works on the Steam Deck (or a Mac/PC through Steam) |

### Steam Deck
- **Quickest:** Desktop Mode → open the link in the browser (Firefox or Chrome) → press **F11** for full screen. The Deck's
  own sticks, triggers and buttons work as the controller.
- **From Game Mode:** in Desktop Mode, install Chrome from Discover → Steam → *Add a Non-Steam Game* → Chrome → in its
  Properties set the launch options to `--kiosk https://n8cox.github.io/jetbike-play/`. Back in Game Mode it launches straight
  into the game. Pads paired to the Deck (PS3, PS4, Switch Pro) work through Steam Input.

### Controls

| | Controller | Touch |
|---|---|---|
| **Joust:** aim the lance | right stick | slide a finger |
| couch the lance (hold) | **L2 / ZL / LT** | LANCE |
| boost (and the launch: on GO!) | **R2 / ZR / RT** or **✕ / B / A** | BOOST |
| lean: brace into the rail / dodge | left stick ◀ ▶ | tilt the iPad |
| **Infinite 8 / Journey:** steer (hard over rolls) | left stick | tilt |
| aim / boost | right stick / R2 or ✕ | slide / BOOST |
| **Menus:** move / select / back | d-pad or left stick / **✕ B A** / **○ A B** | tap |
| leave a mode | **OPTIONS / + / MENU** | ◀ |

A Switch pad uses positions, not letters: the **bottom** face button selects, as it would on the others. The game shows
your controller's own button names on screen.

### Feedback
- The first launch asks whether to share **anonymous play data**: the device type, controller, what you played, scores,
  frame rate and errors. It never sends names, emails or location. Either answer is fine.
- **💬 FEEDBACK** (bottom right, in the garage and menus) sends a written note, along with what you were doing.

---
This repository holds only the built game. Release `f09b595` (build 1796909829210), 2026-12-10: FTUE aim hand-over: the game's held aim lands like the DEMO rider's (0.9); the tutorial's steadying damps a mistimed beat's shake by the same share; the fade steps 0.75 → 0.65 → 0.5 (8 novice probe seeds: blank bouts 4/32 → 1/32, first bout won 8/8)
