# Kettlebell tracker (web)

Home-screen web app version of the claude.ai "Kettlebell routines" artifact.

- `src/artifact.html` – snapshot of the artifact page.
- `build.py` – patches the snapshot into `site/index.html` (run `python3 build.py src/artifact.html site/index.html`).
- `site/shim.js` – provides the artifact's `window.claude.use(...)` API on top of Supabase (login, data, files) and the Spotify Web API (PKCE).
- `site/config.js` – Supabase URL + publishable key, Spotify Client ID.
- Vercel serves the `site/` folder. Supabase project `kettlebell-tracker` (Sydney): table `docs(coll,id,data)`, bucket `media`, first account to sign up owns the app.
