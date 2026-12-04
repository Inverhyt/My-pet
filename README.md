# My Pet

A cozy pet game with three places to visit. In **Home**, adopt a pet, earn friendship hearts through care and play, practice habitat tricks, and keep a journal. Visit **Adventure House** to plan trips with Juniper the badger. In the **Park**, bring one pet to meet other players, hop on the stump, sniff flowers, and splash in the stream.

## Play the browser preview

Serve the repository root with `python -m http.server 3000` and open `http://localhost:3000`. No build is needed for the standalone preview. Its roster and trip timers are saved on this browser. Existing browser saves from the same origin retain their pets, hearts, and journal. Adventure rewards in this mode are preview coins. Another tab on the same origin can join the preview park with a different `?preview_player=name`.

## Adventure rules

- Juniper asks four questions. The route, supplies, detour, and way home affect the duration odds, the satchel, and which rare scenes can appear.
- Each trip uses 1–8 real hours. The roll is capped by the player’s remaining daily allowance. Multiple pets can be away at once, with one pet per trip. The full trip duration is charged at departure. The 8-hour allowance refills at noon Pacific, and trips in progress can finish after it refills.
- A pet returns with 10–100 coins. Hauls of 80 or more are rare. Opening a satchel in Discord credits the Arbiter card wallet in the server where the pet departed. Rare trail stories can become journal milestones.
- Friendship hearts still come from spending time with your pet. They unlock accessories and adoption slots. Pets stay healthy and happy between visits.

## Build for Discord

Run `npm ci` and `npm run build:discord` to bundle the Embedded App SDK into `vendor/discord-activity.mjs`. The standalone browser preview stays usable without that bundle.

Serve this checkout through the My Pet Activity cog in the Arbiter bot. Its deployment instructions cover the Discord application’s Activity URL mapping and the backend settings. In Discord, `/mypet` opens the animated game, account progress lives on the bot, the park shows players from the same server, and satchels use the bot’s existing card wallet.

## Checks

Run `npm test` for the shared adventure catalog and roll rules. To preview weather and lighting locally, use `?t=day&w=clear` or choose a different phase or weather.
