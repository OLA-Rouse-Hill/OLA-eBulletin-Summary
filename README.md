# OLA Online Bulletin

Turns the weekly printed bulletins of Our Lady of the Angels Parish (English, Chinese, sometimes Spanish)
into a short online bulletin in each language, ready to check, edit and (later) publish on the parish website.

- `index.html`, `app.js`, `prompt.js`, `style.css`, `config.js`: the web page (GitHub Pages).
- `backend/summarise.py`: runs on GitHub Actions (`.github/workflows/summarise.yml`). It checks the Google sign-in
  against the allowed list and asks the AI (Gemini by default).
- `backend/publish.py` (`.github/workflows/publish.yml`): the Publish button. Saves the checked bulletin on the
  `published` branch: `bulletins/<date>.json` and `bulletins/index.json`.
- `bulletin/`: the public page (latest bulletin, `?date=YYYY-MM-DD`, `?archive`). It reads the `published` branch.
- `shared.js`, `theme.css`, `season.js`: shared by the tool and the public page.
- Uploads and results live in a separate private repository.

Setting it up: see [SETUP.md](SETUP.md).
