# Kettlebell tracker (web)

Home-screen web app version of the claude.ai "Kettlebell routines" artifact.

- `src/artifact.html` – snapshot of the artifact page.
- `build.py` – patches the snapshot into `site/index.html` (run `python3 build.py src/artifact.html site/index.html`).
- `site/shim.js` – provides the artifact's `window.claude.use(...)` API on top of Supabase (login, data, files) and the Spotify Web API (PKCE).
- `site/config.js` – Supabase URL + publishable key, Spotify Client ID.
- Vercel serves the `site/` folder. Supabase: shared hub project `gifteo` (Sydney). This app's objects are prefixed `kb_`: table `kb_docs(coll,id,data)`, functions `kb_is_owner`/`kb_claim_app`, owner row in `kb_app_owner`, bucket `kb-media`. Sign in with the hub account; only the owner in `kb_app_owner` gets in. Photos are condensed before upload (800px, greyscale, JPEG q0.6).

## Supplements + nutrition

- `src/nav.js` – keeps the tab bar pinned to the bottom of the screen, including after the iPhone keyboard closes.
- `src/home.js` – the Start a session section on Home: swipeable dark workout cards, each with its own Start button, or one Resume card while a workout runs. The rest of Home is in `src/artifact.html`.
- `src/look.js` – name and initials, light or dark mode, primary and secondary colours (`prefs/look`, copy in localStorage `kb-look`). Workouts always run dark.
- `src/ux.js` – UX review changes: leaving a workout running with a Resume bar, going back to Lock in after a weigh-in, fairer numbers, named tabs and larger tap areas.
- `src/breathe.js` – the breathing guide at rest (patterns; a line unfolds to an octagon and back) and the edge glow: red in a set, blue at rest. The choice stays on the phone (localStorage `kb-breathe`).
- `src/gymlog.js` – the weight after the steam room, and the time the gym pass was opened, matched to a session (`gymlog/{id}`).
- `src/account.js`, `api/product.js` – the Account screen and gym gear, filled in from a product link (`gear/{slot}`).
- `src/library.js` – the Workouts tab: routines, modules, My Exercises and the full Library behind one sliding pill. A star or a swipe adds or removes; removing sets `off: true` and keeps the exercise.
- `src/modules.js` – modules: groups of 3 or 4 exercises for one or two muscle groups, trained alone or combined. Saved as `modules/{id}`.
- `src/standard.js` – 34 standard kettlebell moves to browse and add, plus form guides with sources.
- `src/fuel.js` – the Nutrition tab. The plan and log stay on the phone (localStorage `kb-fuel`) and are backed up by `src/fuelsync.js` to `kb_docs` (coll `fuel`), which the nightly backup copies.
- `src/fuelinfo.js` – what each ingredient and supplement contains, daily amounts, benefits and sources.
- `supabase/functions/kb-remind` – lock-screen reminders (Web Push), run every minute by the `kb-remind` cron job in `supabase/migrations`. Test with `deno test supabase/functions/kb-remind/handler_test.ts`. Deploy it with JWT checking off: the app has no login.

## Body map artwork

The muscle map shapes are traced from the BodyParts3D / Z-Anatomy 3D model, as packaged in BodyExplorer (github.com/JohanBellander/BodyExplorer):
- BodyParts3D, © The Database Center for Life Science, CC BY-SA 2.1 Japan
- Z-Anatomy by Gauthier Kervyn, CC BY-SA 4.0

The derived shapes (src/body.js, tools/body3d/traced.json) are shared under CC BY-SA 4.0. To regenerate them, see tools/body3d/: render.html and rend.js render ID maps, trace.py traces them, and make_bodyjs.py writes src/body.js.

## Sign-in and backups (kb-v41)

- Syncing needs the owner's sign-in; the app still opens and records without one, and sends everything up afterwards.
- `supabase/migrations/20261228000000_kb_backups.sql`: nightly copy (`kb_backups`, 90 days) and the old version of anything deleted (`kb_trash`).
- `supabase/migrations/20261228000100_kb_require_sign_in.sql` closes the open access. Apply it only after the phone has signed in on kb-v41 or later.
