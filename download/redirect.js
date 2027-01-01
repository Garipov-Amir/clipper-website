(() => {
  'use strict';

  const RELEASES_REPO = 'Garipov-Amir/clipper-website';
  const LATEST_RELEASE_API = `https://api.github.com/repos/${RELEASES_REPO}/releases/latest`;
  const LATEST_RELEASE_PAGE = `https://github.com/${RELEASES_REPO}/releases/latest`;
  const ALLOWED_DOWNLOAD_PREFIX = `/${RELEASES_REPO}/releases/download/`;

  const PLATFORMS = {
    macos: {
      label: 'macOS (Apple Silicon)',
      match: (name) =>
        /-macos-arm64\.dmg$/i.test(name) || /\.dmg$/i.test(name),
    },
    windows: {
      label: 'Windows (x64)',
      match: (name) =>
        /-windows-x64-setup\.exe$/i.test(name) || /\.exe$/i.test(name),
    },
    linux: {
      label: 'Linux (Ubuntu / Debian x64)',
      match: (name) => /_amd64\.deb$/i.test(name) || /\.deb$/i.test(name),
    },
  };

  function toSafeDownloadUrl(rawUrl) {
    if (typeof rawUrl !== 'string' || !rawUrl) return null;
    try {
      const parsed = new URL(rawUrl);
      if (
        parsed.protocol === 'https:' &&
        parsed.hostname === 'github.com' &&
        parsed.pathname.startsWith(ALLOWED_DOWNLOAD_PREFIX)
      ) {
        return parsed.href;
      }
    } catch (_) {}
    return null;
  }

  function formatMegabytes(bytes) {
    if (typeof bytes !== 'number' || !Number.isFinite(bytes) || bytes <= 0) {
      return '';
    }
    return `${(bytes / 1048576).toFixed(1)} MB`;
  }

  const root = document.documentElement;
  const platformKey = root.dataset.platform || '';
  const platform = PLATFORMS[platformKey];

  const statusEl = document.getElementById('dl-status');
  const fileEl = document.getElementById('dl-file');
  const actionLink = document.getElementById('dl-link');
  const checksumsLink = document.getElementById('dl-checksums');

  if (!platform) {
    if (statusEl) {
      statusEl.textContent = 'Select your installer from the latest release on GitHub.';
    }
    return;
  }

  fetch(LATEST_RELEASE_API, {
    headers: { Accept: 'application/vnd.github+json' },
  })
    .then((response) => (response.ok ? response.json() : Promise.reject(response.status)))
    .then((release) => {
      if (!release || typeof release !== 'object') {
        throw new Error('Invalid release payload');
      }

      const tag = typeof release.tag_name === 'string' ? release.tag_name.trim() : '';
      const assets = Array.isArray(release.assets) ? release.assets : [];

      const asset = assets.find(
        (item) => item && typeof item.name === 'string' && platform.match(item.name)
      );
      const safeUrl = asset ? toSafeDownloadUrl(asset.browser_download_url) : null;

      const checksumAsset = assets.find(
        (item) => item && item.name === 'SHA256SUMS.txt'
      );
      const safeChecksumUrl = checksumAsset
        ? toSafeDownloadUrl(checksumAsset.browser_download_url)
        : null;
      if (checksumsLink && safeChecksumUrl) {
        checksumsLink.setAttribute('href', safeChecksumUrl);
      }

      if (!asset || !safeUrl) {
        if (statusEl) {
          statusEl.textContent = `Could not locate the ${platform.label} installer automatically. Open the latest release page below.`;
        }
        if (actionLink) {
          actionLink.setAttribute('href', LATEST_RELEASE_PAGE);
          actionLink.textContent = 'Open latest release on GitHub';
        }
        return;
      }

      const sizeText = formatMegabytes(asset.size);
      if (fileEl) {
        fileEl.textContent = sizeText ? `${asset.name} · ${sizeText}` : asset.name;
      }
      if (actionLink) {
        actionLink.setAttribute('href', safeUrl);
        actionLink.textContent = tag
          ? `Download Clippy ${tag} for ${platform.label}`
          : `Download Clippy for ${platform.label}`;
      }
      if (statusEl) {
        statusEl.textContent = tag
          ? `Starting download of Clippy ${tag} for ${platform.label}…`
          : `Starting download for ${platform.label}…`;
      }

      window.location.replace(safeUrl);
    })
    .catch(() => {
      if (statusEl) {
        statusEl.textContent =
          'Could not contact GitHub Releases right now. Click below to open the latest release page directly.';
      }
      if (actionLink) {
        actionLink.setAttribute('href', LATEST_RELEASE_PAGE);
        actionLink.textContent = 'Open latest release on GitHub';
      }
    });
})();
