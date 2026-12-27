# e01s01 — Clipper download site (Pages + rolling release)

Story: greenfield integration. Modifies one file in `../clipper` (CI workflow) and creates the full `clipper-website` repo.

## Zoom-out

- **Purpose (site):** public download page; **Purpose (workflow change):** publish pipeline output to a stable public URL.
- **Callers:** end-user browsers (site); GitHub web/`curl` (release URLs). No existing modules in this repo — greenfield.
- **Contracts:**
  1. clipper CI publishes a rolling GitHub Release, tag `latest`, exactly 3 assets, on every green `main` push.
  2. Site links the fixed pattern `https://github.com/Garipov-Amir/clipper/releases/latest/download/<asset>` — no API needed for downloads.
  3. Optional read-only display contract: `GET https://api.github.com/repos/Garipov-Amir/clipper/releases/latest` (60 req/h/IP unauthenticated — acceptable for a version label; degrades silently).

**Assets produced by clipper CI** (from `ci-and-package.yml`, do not rename):

- `SmartVideoClipper-linux-x64.tar.gz`
- `SmartVideoClipper-windows-x64.zip`
- `SmartVideoClipper-macos-arm64.zip`

## Requirements (net-new → ADDED only)

### R1 — ADDED: Rolling release publishing in clipper CI

A job `release-latest` in `../clipper/.github/workflows/ci-and-package.yml`:

- `needs: [build-and-package]`, `runs-on: ubuntu-latest`
- **Gate:** `if: github.event_name == 'push' && github.ref == 'refs/heads/main'` (never PRs, never feat/**)
- **Permissions:** job-scoped `contents: write` only (top-level stays `contents: read`)
- Steps: `actions/download-artifact@v4` with `path: dist` + `merge-multiple: true`; delete previous rolling release `gh release delete latest --cleanup-tag || true`; publish with the preinstalled `gh` CLI:

```yaml
  release-latest:
    name: Publish rolling latest release
    needs: build-and-package
    if: github.event_name == 'push' && github.ref == 'refs/heads/main'
    permissions:
      contents: write
    runs-on: ubuntu-latest
    steps:
      - name: Download all packaged artifacts
        uses: actions/download-artifact@v4
        with:
          path: dist
          merge-multiple: true
      - name: Delete previous rolling release
        env:
          GH_TOKEN: ${{ github.token }}
        run: gh release delete latest --repo "$GITHUB_REPOSITORY" --yes --cleanup-tag || true
      - name: Publish rolling latest release
        env:
          GH_TOKEN: ${{ github.token }}
        run: |
          gh release create latest dist/* \
            --repo "$GITHUB_REPOSITORY" \
            --title "Latest build (run #${{ github.run_number }})" \
            --notes "Automated build of commit ${{ github.sha }}. Bundles FFmpeg built under LGPL-2.1-or-later — source: https://github.com/Garipov-Amir/clipper"
```

Note: NOT `--prerelease` — prereleases are excluded from the `releases/latest` redirect.
Ceiling: if versioned stable releases are added later, the newest non-prerelease wins `releases/latest`; revisit tag strategy then.

### R2 — ADDED: Static download page (this repo, `index.html`)

Single self-contained file, no build step, no external packages:

- Three download cards, links exactly:
  - `https://github.com/Garipov-Amir/clipper/releases/latest/download/SmartVideoClipper-linux-x64.tar.gz` (Linux, x64, .tar.gz)
  - `https://github.com/Garipov-Amir/clipper/releases/latest/download/SmartVideoClipper-windows-x64.zip` (Windows, x64, .zip)
  - `https://github.com/Garipov-Amir/clipper/releases/latest/download/SmartVideoClipper-macos-arm64.zip` (macOS, Apple Silicon/arm64, .zip)
- Inline JS: fetch the releases API, render release `name` + `published_at` as a version/date line; on any failure hide that line — download links are plain anchors and always work.
- Footer: "Bundles FFmpeg (LGPL-2.1-or-later)" + source link `https://github.com/Garipov-Amir/clipper` (corresponding-source pointer for LGPL distribution).

### R3 — ADDED: Pages deployment (this repo, `.github/workflows/pages.yml`)

Standard GitHub Pages workflow: on push to `main` + `workflow_dispatch`; permissions `contents: read, pages: write, id-token: write`; steps: checkout → `actions/configure-pages@v5` → `actions/upload-pages-artifact@v3` (path `.`) → `actions/deploy-pages@v4`. Site URL: `https://garipov-amir.github.io/clipper-website/`.

### R4 — ADDED: Repo bootstrap

`git init` this repo, create public GitHub repo `Garipov-Amir/clipper-website`, push `main`, enable Pages with `build_type=workflow` via `gh api`. Push of the clipper workflow change to `Garipov-Amir/clipper` main auto-triggers the release pipeline (existing `on: push: branches: [main]`).

## Steps (implementation order — mirrors tasks.yaml)

1. Create `index.html` → verify: greps for all 3 download URLs + JS syntax check via node.
2. Create `.github/workflows/pages.yml` → verify: YAML parses; contains `deploy-pages@v4`.
3. Add `release-latest` job to `../clipper/.github/workflows/ci-and-package.yml` (needs write grant for ../clipper) → verify: YAML parses; job present; main-only gate; job-scoped write; no third-party actions.
4. Bootstrap + push both repos, enable Pages → verify: `gh repo view` ok; Pages `build_type == workflow`.
5. Wait for the clipper CI run to complete, then end-to-end: release exists with 3 assets, all `releases/latest/download/...` URLs return 200, Pages site returns 200 → verify: chained `gh release view` + `curl -s -o /dev/null -w` checks.

## Risks

- **P1:** clipper workflow edit is the highest-blast change (delivery pipeline; job-scoped write permission is a privilege increase → structural greps enforce main-only gate + scoped perms).
- **P2:** CI matrix `fail-fast: false` — one OS failing skips the whole release (correct: all-or-nothing is intended).
- Long first CI run (FFmpeg build) — E2E verify only after run completion.
- Intel-Mac / Win-arm users have no build — page labels must say arm64/x64 explicitly (no fix, matrix is what it is).

## Out of scope

Versioned stable releases, release archives/history, auto-update feed, website analytics, any framework or build tooling. Add when a real need shows up.
