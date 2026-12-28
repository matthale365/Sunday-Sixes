# Sunday Sixes

A top-down, five-on-five arcade football game for phones, drawn as retro pixel art.

**Play it:** https://matthale365.github.io/Sunday-Sixes/

- **Play:** practice any play, a one-quarter quick game, or a full game against a bot
- **Season:** six teams, five games, then the top four play off for a trophy
- **Career:** saved totals and 40 goals that unlock balls, fields, trails, touchdown dances, jersey styles and teams
- **Your own teams:** win a game to make one, finish a season to make up to 20
- **Champion perks:** seven of them, earned at 1, 2, 3, 4, 5, 7 and 10 championships
- Music, touchdown dances, instant replays, and vibration on Android (iPhones only up to iOS 26.4, on button presses)
- **Teams:** six built in, plus a designer for your own names, jerseys and players
- **Multiplayer:** link two phones with Join nearby (same Wi-Fi), a 5-letter code, QR code or invite link
- **Five a side:** quarterback, two linemen and two receivers (one lines up as the running back on runs) against two linemen, two corners and a safety
- **Timeouts:** two each half, and only the team that calls one can change its play
- Tackle, jump, sprint and stamina, plus a push for linemen: tap it fast to beat a blocker
- 10 seconds to pick a play and snap it, a 3% chance of a penalty per side each play

## Files

- `index.html`: the page and its styles
- `game.js`: rules, players, drawing and menus
- `net.js`: linking two phones
- `icons/`, `manifest.webmanifest`: home screen app icon
- `lib/`: [PeerJS](https://peerjs.com) (MIT) and qrcode-generator (MIT)

## How online play works

PeerJS's free server matches the code, then the two phones talk directly. The phone that created the game runs it. The other sends its joystick and taps and mirrors the field. If two phones cannot connect on some networks, add a TURN relay to `PEER` at the top of `net.js`.

## Tutorial

Play > Tutorial, offered to first-time players. The lessons are small scripts in `LESSONS` in `game.js`; `G.ez` is the light help used only in the tutorial.

## Name filter

Team names typed here, and names arriving from other phones, go through `naughty()` in `game.js`. Its word lists are stored in ROT13.

## Offline

`sw.js` saves the whole game on the phone the first time it opens, so everything but multiplayer works with no internet. The Jersey fonts (SIL Open Font License) are built into `index.html`.

For each release, raise the `?v=` numbers in `index.html` and `V` in `sw.js` to the same new number.
