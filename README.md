# SECOND HAND

## Play

Catch rubies in the tracks of a pocket watch. Each loop ends when the brass hand finishes its ten-second turn. Collect the quota, then choose: leave through the crown and cash the seconds you have left, or stay and steal more.

- Tap or click anywhere on the dial to hop. Space, Enter, any arrow and Z work the same way.
- Hold as the turquoise marble approaches the hand. The lit arc accepts a press up to a quarter second early. Release on gold for a rewind and a shockwave. Each gold release also raises the one multiplier by one, up to ×10. It multiplies rubies, rewinds, broken teeth and the crown, and carries into the next loop.
- From loop two, the crown opens once the loop is won. Roll through it on the outer track to leave at once and cash every second left, worth one ruby each. Pass on the inner track to stay for more rubies, rewinds and multiplier. The first opening of a run spells this out. Stolen time is contested by extra teeth from loop three, and time that simply runs out pays nothing.
- Dodge black teeth. Each loop gives you one watch crystal to absorb a strike or overwind, and the multiplier falls back to ×1. A second mistake breaks the glass.
- R starts a new run immediately. M toggles sound. Esc returns to the menu. The information button pauses play and shows personal bests.

| Loop | Rubies | Extra challenge |
| --- | ---: | --- |
| 1 | 3 | Learn the hop and try a safe snap |
| 2 | 4 | Land a rewind |
| 3 | 5 | Protect the crystal |
| 4 | 6 | Read teeth moving in opposite directions |
| 5 | 7 | Take a detour through the double ruby |
| 6 | 8 | Rescue the star ruby that appears after ten seconds of orbit |

Daily starts a six-loop 10-Second Challenge seeded from the UTC date. The layout stays fixed for retries. Watch Demo plays the campaign through the ordinary input system. Demo scores never enter personal records. Records and the sound preference stay in local storage. Play also works when storage is unavailable.

## Run and verify

Serve this directory with a static HTTP server, for example `python3 -m http.server 8000`, and open the root page. The top-level build caches the game for offline play after the first load on localhost or a secure origin. Embedded play does not require a service worker.

Use a current Node release and run `npm test` and `npm run check`. No package installation is needed. The simulation advances in fixed 1/120 second increments. Tests group updates at both 60 and 120 Hz and drive the demo through the six authored loops and 30 UTC dates. These are automated playthroughs.

The browser archive includes only the root HTML, stylesheet, manifest, service worker and source modules. The repository also includes tests, validation scripts and the MIT license.

## AI disclosure

AI coding tools wrote most of the code and tests under the author's direction. All art and audio are generated procedurally in Canvas 2D and the Web Audio API. Zero external assets.
