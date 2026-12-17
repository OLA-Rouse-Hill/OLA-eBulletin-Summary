# OLA Online Bulletin

Turns the weekly printed bulletins of Our Lady of the Angels Parish (English, Chinese, sometimes Spanish)
into a short online bulletin in each language, ready to check, edit and (later) publish on the parish website.

- `index.html`, `app.js`, `prompt.js`, `style.css`, `config.js`: the web page (GitHub Pages).
- `backend/summarise.py`: runs on GitHub Actions (`.github/workflows/summarise.yml`). It checks the Google sign-in
  against the allowed list and asks the AI (Gemini by default).
- Uploads and results live in a separate private repository.

Setting it up: see [SETUP.md](SETUP.md).
