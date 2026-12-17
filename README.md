# ORASCRIBE

**A local transcription studio for Windows.** ORASCRIBE turns recordings into timed,
editable transcripts entirely on your own computer — no account, no API key, no upload.

[Website](https://orascribe.github.io) ·
[Download](https://orascribe.github.io/#download) ·
[Releases](https://github.com/ORASCRIBE/orascribe.github.io/releases/latest) ·
[GitHub organization](https://github.com/ORASCRIBE)

![The ORASCRIBE workspace with a loaded recording, a selected model and the export panel](assets/img/workspace-ready.webp)

## What ORASCRIBE does

Most transcription tools are web apps: the recording leaves your machine, waits in
someone else's queue, and comes back as text. ORASCRIBE keeps the whole job local. Create
a project, drop in a recording, run a speech model on your own CPU, read along as it
plays, and export the result in a format your editor, spreadsheet or archive already
opens.

It is a single native Windows application written in Rust, not a browser shell.

## Features

- **Strict transcript detail** — every word gets a start and end time, aligned from
  Whisper token timestamps. Choose one word per line, exactly N words per line or all
  words in each time window; the cue list and every export follow that choice. Click a
  word to seek to it during playback.
- **Playback with follow-along** — a native player highlights the active words as the
  recording plays, with seeking and speed presets.
- **Language selection** — Auto-detect is the default, and any of 100 Whisper languages
  can be chosen from the Language section. Choosing a language triggers Smart Check and
  filters recommendations to models that support it. A model/language mismatch shows a
  warning and compatible alternatives instead of silently resetting the language.
- **Smart Check** — reads CPU, RAM and GPU, then recommends three language-compatible
  tiers: the heaviest, most capable model the machine can run reliably, the best balance
  of accuracy and speed, and the fastest runnable model. It runs automatically at startup
  when no runnable model is installed and on the first model download. GPU detection
  informs the recommendation only; inference stays on the CPU.
- **Model library** — 144 catalogued models, 40 runnable in this build, 104 marked
  preview-only. Speech weights are not bundled; GGML models download on demand from
  Hugging Face without a token, transfers resume, and preview architectures cannot be
  selected or run.
- **Background transcription** — switching projects or returning to the launcher does
  not cancel a running transcript; a second job waits as Queued until the active model
  unloads. Closing the app cancels and joins jobs, unloads model weights and releases
  playback.
- **Speaker turns** — the English-only TDRZ model labels alternating Speaker 1 /
  Speaker 2 turns. This is not full diarization and does not separate overlapping voices;
  every other model is single-speaker, writes all voices as Speaker 1, and the interface
  says so before you run it.
- **Projects** — the recording, model, transcript and export setting stay together and
  reopen where you left off.
- **Twelve exports** — Markdown, SRT, VTT, DOCX, DOC, TXT, JSON, CSV, TSV, HTML, LRC and
  RTF, all generated from the same transcript. There is no PDF export.
- **Native audio decoding** — WAV, MP3, FLAC, OGG, M4A, MP4, MOV, WebM, MKV, AIFF and CAF;
  recordings up to eight hours. The original file is never modified.

## Requirements

| Requirement | Detail |
| --- | --- |
| Operating system | Windows 10 or Windows 11, 64-bit |
| CPU | AVX2 and FMA — Intel Haswell (2013) or newer, AMD Excavator (2015) or newer |
| Inference | CPU only in this build |
| Disk | About 19 MB for the installed app, plus whichever models you download (31 MB to about 3 GB each) |
| Network | Needed to download the release and the models you choose; transcription works offline once a model is downloaded |

The 1.0.0 builds are unsigned, so Windows SmartScreen may warn on first launch. Choose
**More info** → **Run anyway**, or verify the file against `SHA256SUMS.txt` first.

## Download and install

The recommended build is the per-user installer. It needs no administrator rights and
installs to `%LOCALAPPDATA%\Programs\Orascribe`.

1. Download `Orascribe-1.0.0-Setup.exe` from the
   [v1.0.0 release](https://github.com/ORASCRIBE/orascribe.github.io/releases/tag/v1.0.0)
   or the [download section](https://orascribe.github.io/#download).
2. Run it and follow the wizard. It creates a Start menu entry, an optional desktop
   shortcut and an uninstall entry in **Settings → Apps**.
3. Launch ORASCRIBE, create a project and pick a language and model. Smart Check scans
   the PC at startup when no runnable model is installed; the model downloads once and
   works offline after that.

Neither build bundles speech models. The installer is about 9.5 MB and the portable ZIP
is about 9.5 MB.

**Portable option:** `orascribe-1.0.0-windows-x64.zip` contains the same application,
docs and branding. Unzip it anywhere, including a USB drive, and run `Orascribe.exe`.
Projects, settings and downloaded models live in `%LOCALAPPDATA%\Orascribe`. To remove
the app, delete the folder.

**Verify the download.** The release publishes `SHA256SUMS.txt` beside the binaries:

```powershell
Get-FileHash .\Orascribe-1.0.0-Setup.exe -Algorithm SHA256
```

Compare the result with the matching line in
[SHA256SUMS.txt](https://github.com/ORASCRIBE/orascribe.github.io/releases/latest/download/SHA256SUMS.txt).

## Privacy and your data

- No account, no sign-in and no API key.
- Audio is decoded and transcribed locally; nothing is uploaded.
- No telemetry and no analytics.
- Network access is used only for a model download you explicitly start, from the URL
  shown in the app.
- Transcription works offline once a model is downloaded.

| What | Where |
| --- | --- |
| Application (installer) | `%LOCALAPPDATA%\Programs\Orascribe` |
| Application (portable) | wherever you unzipped it |
| Projects and transcripts | `%LOCALAPPDATA%\Orascribe\projects` |
| Downloaded models | `%LOCALAPPDATA%\Orascribe\models` |
| Settings | `%LOCALAPPDATA%\Orascribe\settings.json` |
| Exports | your Downloads folder by default |

Projects and downloaded models live outside the install folder, so upgrading or
uninstalling the application does not remove your transcripts.

## Official links

- Website — <https://orascribe.github.io>
- Downloads and checksums — <https://github.com/ORASCRIBE/orascribe.github.io/releases>
- GitHub organization — <https://github.com/ORASCRIBE>
- Maintainer — <https://github.com/ohidurORA>

## This repository

This repository contains the source of the ORASCRIBE **website** at
<https://orascribe.github.io>. It is not the desktop application: the application's source
code is not published in this repository, and nothing here builds or ships
`Orascribe.exe`. Application downloads are published through GitHub Releases.

The site is plain HTML, CSS and JavaScript with no framework, package manager or build
step. Fonts, screenshots and the launch film are served from this repository, so a normal
page view makes no third-party requests.

```text
index.html            home page: hero, launch film, features, workflow and downloads
about/ features/ ...  section pages (models, install, FAQ, privacy, changelog and guides)
assets/css/site.css   design tokens, layout, motion and reduced-motion fallbacks
assets/js/config.js   release URLs and optional demo video URL
assets/js/site.js     navigation, reveals, counters and the film player
assets/fonts/         self-hosted Alata, Instrument Sans and Spline Sans Mono
assets/img/           screenshots, logo, icon and social card
assets/video/         the 61-second launch film, self-hosted
favicon.ico favicon.png ORASCRIBE app-icon favicons for browser tabs and search results
404.html              not-found page
robots.txt            crawl rules and sitemap location
sitemap.xml           sitemap for all public pages
llms.txt llms-full.txt concise and full machine-readable site summaries
```

### Local preview

```powershell
python -m http.server 4173 --bind 127.0.0.1
```

Then open <http://127.0.0.1:4173/>. There is no build step: edit a file and reload.
Python's server does not support range requests, so seeking inside the launch film is
smoother on a server that does.

## License

The website source in this repository is released under the [MIT License](LICENSE).

The desktop application is a separate product distributed through
[GitHub Releases](https://github.com/ORASCRIBE/orascribe.github.io/releases) under the
MIT license. The MIT license above covers this repository's website source.
