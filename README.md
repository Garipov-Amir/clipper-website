# Clippy — Website

Static product showcase and download site for **Clippy**, a native desktop video clipping studio for macOS, Windows, and Linux.

The site mirrors Clippy's flat, zero-radius studio styling with White Mode (default) and Dark Mode support, plain HTML/CSS/vanilla JavaScript with no build step, automatic latest-release download resolution from GitHub Releases, and direct GitHub Pages deployment.

## Repository Structure

```text
.
├── index.html                  # Showcase & download page (Hero, Workspace tour, v1.0.2 Devlog, Features, Shortcuts, Downloads)
├── styles.css                  # Flat 0px White/Dark theme tokens, responsive layout, lightbox, reduced-motion styles
├── app.js                      # Theme switcher, workspace tabs, screenshot lightbox, and live latest-release download resolver
├── assets/
│   ├── icon-32.png             # Retro pixel-art Clippy favicon (32×32)
│   ├── icon-64.png             # Retro pixel-art Clippy header mark (64×64)
│   └── screenshots/
│       ├── light/              # 7 White Mode app screenshots (WebP, 2880×1800)
│       └── dark/               # 7 Dark Mode app screenshots (WebP, 2880×1800)
└── .github/
    └── workflows/
        └── pages.yml           # Stages only public site files into _site/ and deploys to GitHub Pages
```

## Automatic Latest Release Downloads

`app.js` queries `https://api.github.com/repos/Garipov-Amir/clipper-website/releases/latest` at page load, validates every download URL against `https://github.com/Garipov-Amir/clipper-website/releases/download/`, and automatically binds:

- Hero primary CTA and platform card highlight for the visitor's OS (`macOS`, `Windows`, `Linux`)
- Exact direct download URLs, installer filenames, and file sizes for `.dmg`, `-setup.exe`, and `_amd64.deb`
- Direct `SHA256SUMS.txt` checksum verification link and release tag/date badges

All links default to `https://github.com/Garipov-Amir/clipper-website/releases/latest` as a static fallback if JavaScript is disabled or the GitHub API is unreachable.

## Local Preview

Serve the repository root with any static HTTP server:

```bash
python3 -m http.server 8000
```

Then open `http://localhost:8000` in your browser.

## Screenshot Inventory & Refresh Guide

Every visual on the site is a high-DPI capture of **Clippy** at `16:10` (`1440×900` logical at `2×` → `2880×1800` WebP) in both `light/` and `dark/` directories. Toggling between White Mode and Dark Mode swaps all 7 inline screenshots and lightbox views to match the active theme.

| File (under `light/` & `dark/`) | Section | Application state |
| --- | --- | --- |
| `workspace-overview.webp` | Hero | Main workspace with Clips panel, source list, video preview, and multi-track timeline. |
| `transcript-speakers.webp` | Workspace — Transcripts | Transcript panel showing v1.0.2 click & Shift+click timestamp In/Out range synced to timeline. |
| `transcribe-offline.webp` | Workspace — Offline Speech-to-Text | Offline Speech-to-Text window showing track, language, model catalog, and speaker options. |
| `audio-mixer.webp` | Workspace — Audio Mixer | Audio Mixer panel showing per-track Mute, Solo, and volume sliders. |
| `topic-markers.webp` | Workspace — Topic Markers | Topic Markers panel synced with marker pins on the timeline. |
| `export-queue.webp` | Workspace — Batch Export | Batch Export Queue showing format options, subtitle toggles, and queued clips. |
| `command-palette.webp` | Shortcuts | Command Palette overlay showing searchable commands and shortcuts. |

### Refresh Checklist

1. Capture screens at `1440×900` logical (`2880×1800` at 2×) in both White Mode and Dark Mode.
2. Confirm no personal usernames, local scratch paths, or clipped text appear in any frame.
3. Convert captures to WebP:
   ```bash
   cwebp -q 88 -m 6 input.png -o assets/screenshots/<light|dark>/<name>.webp
   ```
4. Verify updated screenshots in both Light and Dark themes across desktop and mobile viewports.

## Deployment

Pushes to `main` (or manual runs via **Actions → Deploy Pages**) stage only `index.html`, `styles.css`, `app.js`, and `assets/` into `_site/` and publish that folder to GitHub Pages.
