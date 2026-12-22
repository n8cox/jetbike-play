[![JetBike Jousting](keyart.jpg)](https://n8cox.github.io/jetbike-play/)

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
Opened straight from Desktop Mode, the Deck sends the browser a mouse and keyboard, not a controller. Set it up once:

1. **Desktop Mode:** install **Google Chrome** from Discover.
2. Open **Konsole** and run this, so Chrome is allowed to see controllers:
   `flatpak --user override --filesystem=/run/udev:ro com.google.Chrome`
3. Right-click Chrome in the app menu → **Add to Steam**.
4. In Steam, right-click that shortcut → **Properties** → at the end of the launch options add
   `--kiosk "https://n8cox.github.io/jetbike-play/"` (keep what is already there).
5. Same shortcut → **Controller layout** → **Templates** → **Gamepad with Mouse Trackpad** → apply.
6. Close Chrome if it's open, start the game **from Steam** (Game Mode is best) and press **A**.

Using Edge instead? The same steps work with `com.microsoft.Edge`. Pads paired to the Deck (PS3, PS4, Switch Pro) come through Steam Input.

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
- To send a note, open **SETTINGS → FEEDBACK → SEND FEEDBACK**, or tap the **wall phone** in the garage. It goes along
  with what you were doing. Notes only send while **Share anonymous play data** is ticked, in
  that same window.

---
This repository holds only the built game. Release `c68a89b` (build 1797978018283), 2026-12-22: Merge controls-menu: Controls: drawn controllers with tap to reassign labels, tilt or thumb stick steering, the grip gauge round a new BOOST button, and training's launch counts down by itself
