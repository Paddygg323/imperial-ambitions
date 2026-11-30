# Android playtest

[Download Imperial Ambitions 0.2.78 for Android](https://github.com/Paddygg323/imperial-ambitions/releases/download/android-v0.2.78/Imperial-Ambitions-0.2.78.apk)

Open the link on the Pixel, then open the downloaded APK and use Android's
installation prompt. This is a signed development build, not a Play Store release.
It contains the standalone game and can run solo campaigns offline. Online
campaigns require a connection.

The app opens directly, without Chrome's address bar. System bars are hidden
during play and can be temporarily revealed with the system edge gesture.
The game is labelled Imperial Ambitions in the launcher. The package identifier
and existing signing identity are retained so it can update earlier development
builds without erasing their saves. Install as an update; do not uninstall the
previous app or clear its data to resolve a problem.

## Bring a solo campaign from Chrome

1. In the browser game, tap the map to restore controls if hidden.
2. Choose Menu → Export save and keep the downloaded JSON file.
3. Open the Android app and choose Load save from the main menu, then that file.

Browser and Android solo saves are separate. Export/import transfers the campaign;
installing the app alone does not move it or remove the browser copy.
Existing online seats are also tied to the browser/app that joined them. Seat
transfer is not yet implemented; keep using the original browser for an existing
online seat, or start/join a new room from the app.

## This build

- Main menu with Continue, New campaign, Load save and Multiplayer.
- Map controls start hidden when entering a campaign and when each turn starts.
  One map tap restores them; dragging/pinching keeps them hidden.
- Turn news and required diplomacy, battle and trade decisions still appear.
- Signed APK and runtime assets verified; solo/multiplayer flows checked in
  isolated desktop/phone-sized browsers. This release has not been tested on
  the physical Pixel. It does not establish overall game/store readiness.
