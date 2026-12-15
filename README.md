# ORASCRIBE — website

The static site behind <https://orascribe.github.io>. No build step, no framework, no
third-party requests: plain HTML, CSS and a little JavaScript, with the fonts and the
launch film served from this repository.

```
index.html                 the page (hero, film, features, workflow, downloads, footer)
assets/css/site.css        design tokens, layout, motion, reduced-motion fallback
assets/js/config.js        YouTube URL and release links — the one file to edit
assets/js/site.js          reveals, counters, mobile nav, film player and chapters
assets/fonts/              Alata, Instrument Sans, Spline Sans Mono
assets/img/                real ORASCRIBE screenshots (WebP), icon, logo, social card
assets/video/              the 61 s launch film (1920x1080, 30 fps, no voiceover)
og-source.html             source of assets/img/og.png (1200x630 social card)
publish.ps1                creates the repo, pushes main, enables Pages, uploads releases
```

## The YouTube slot

`assets/js/config.js` holds the demo URL:

```js
youtubeUrl: "[YOUTUBE_VIDEO_URL_PLACEHOLDER]"
```

While that value is the placeholder, the demo section plays the self-hosted launch film.
Paste a watch or share URL (`youtu.be/...`, `youtube.com/watch?v=...`, `/shorts/...`) and
the page swaps to a `youtube-nocookie.com` embed on the same click. Nothing is requested
from YouTube until a visitor presses play.

## Downloads

The download buttons point at the latest GitHub release of this repository:

- `Orascribe-1.0.0-Setup.exe` — per-user installer, no administrator prompt
- `orascribe-1.0.0-windows-x64.zip` — portable folder
- `SHA256SUMS.txt` — hashes published beside them

## Local preview

```powershell
python -m http.server 4173 --bind 127.0.0.1
```

Then open <http://127.0.0.1:4173/>. Python's server does not support range requests, so
chapter seeking inside the film needs a server that does (GitHub Pages does).

## Publishing

The publish script needs a GitHub token that can create a repository in the ORASCRIBE
organization and upload releases. A classic token with the `repo` scope is enough.

Either set it in the environment for one session:

```powershell
$env:GH_TOKEN = "..."   # never committed, never echoed by the script
powershell -ExecutionPolicy Bypass -File publish.ps1
```

or save it in `.token` beside `publish.ps1` (that file is ignored by git and deleted by
the script when the run ends), then run the same command without setting `GH_TOKEN`.

The script creates `ORASCRIBE/orascribe.github.io` when it is missing, pushes `main`,
enables Pages from the repository root, creates the `v1.0.0` release and uploads the
installer, the portable zip and the checksum file from `..\cadence\release`. It never
prints the token and never writes it to a file that git can see.

## Content rules

Everything on the page is checkable in the application: 40 runnable models out of 144
catalogued, twelve export formats, CPU-only inference, no account and no upload. There is
no PDF export, no GPU acceleration, no cloud sync and no telemetry — so the page does not
mention them.

## License

MIT. See [LICENSE](LICENSE).
