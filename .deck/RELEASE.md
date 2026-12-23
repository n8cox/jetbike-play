JetBike Jousting as an app for the Steam Deck (and other 64-bit Linux PCs). One file, and it puts itself in Steam. An early test build: the one-press setup has not been tried on a real Deck yet.

1. On the Deck, hold **POWER → Switch to Desktop**.
2. Download **[JetBikeJousting-x86_64.AppImage](https://github.com/n8cox/jetbike-play/releases/latest/download/JetBikeJousting-x86_64.AppImage)** and open it. The Deck asks if it should start this program: press **Continue**.
3. Press **ADD TO STEAM**, then **GO TO GAME MODE**. The game is in **Library → Non-Steam**, with its pictures and its controls set.

**If the Deck won't open the file:** right-click it → **Properties → Permissions** → tick **Is executable**, then open it again.

**If the controls don't work:** press the **STEAM** button → **Controller Settings** and choose the **Gamepad** template.

**Still not working?** Open **CONTROLS → PAIR A CONTROLLER** and send a photo of it. It says whether Steam started the game and which controllers the Deck is offering.

- The app keeps its own save. Progress from the browser version does not carry over.
- It keeps itself up to date: with a network, it takes each new build and swaps to it at the menu. If you downloaded it before 2026-12-22, download it once more to get the one-press setup.
- To quit: **SETTINGS → QUIT THE GAME**.
- It sends no play data.
- The setup closes Steam for a moment and adds only this game. Your Steam lists are copied beside the originals first (`.before-jbj`).
