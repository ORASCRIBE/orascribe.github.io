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

- **Word-level timing** — every word gets a start and end time, aligned from Whisper
  token timestamps. Click a word to seek to it, or group the transcript by seconds,
  minutes, hours or word count.
- **Playback with follow-along** — a native player highlights the active words as the
  recording plays, with seeking and speed presets.
- **Smart Check** — reads CPU, RAM and GPU, then recommends models sized for the machine.
  GPU detection informs the recommendation only; inference stays on the CPU.
- **Model library** — 144 catalogued models, 40 runnable in this build, 104 marked
  preview-only. GGML weights download from Hugging Face without a token, and transfers
  resume. Preview architectures cannot be selected or run.
- **Two bundled models** — Whisper Small (`ggml-small.bin`, 465 MB) and Faster Whisper
  Small Q5_1 (`ggml-small-q5_1.bin`, 181 MB), so the first transcription needs no
  download. Q5_1 is the same model with quantized weights, not a reduced-feature build.
- **Speaker turns** — the English-only TDRZ model labels alternating speakers as
  Speaker 1 and Speaker 2. This is speaker-turn detection, not full diarization; every
  other model writes all voices as Speaker 1, and the interface says so before you run it.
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
| Disk | ≈ 665 MB installed, including both bundled models |
| Network | Not required after installation; used only for model downloads you start |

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
3. Launch ORASCRIBE and create a project.

**Portable option:** `orascribe-1.0.0-windows-x64.zip` contains the same application and
the same two models. Unzip it anywhere, keep `Orascribe.exe` and the `models` folder
together, and run `Orascribe.exe`. To remove it, delete the folder.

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
- The application works offline after installation.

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
index.html            the page: hero, launch film, features, workflow and downloads
assets/css/site.css   design tokens, layout, motion and reduced-motion fallbacks
assets/js/config.js   release and demo video URLs
assets/js/site.js     navigation, reveals, counters and the film player
assets/fonts/         self-hosted Alata, Instrument Sans and Spline Sans Mono
assets/img/           screenshots, logo, icon and social card
assets/video/         the 61-second launch film, self-hosted
404.html              not-found page
robots.txt            crawl rules and sitemap location
sitemap.xml           the single public page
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
[GitHub Releases](https://github.com/ORASCRIBE/orascribe.github.io/releases). The MIT
license above covers this repository's website source only; the application is
distributed under its own applicable license and terms.
