(() => {
  'use strict';

  const THEME_STORAGE_KEY = 'clippy-theme';
  const RELEASES_REPO = 'Garipov-Amir/clipper-website';
  const LATEST_RELEASE_API = `https://api.github.com/repos/${RELEASES_REPO}/releases/latest`;
  const ALLOWED_DOWNLOAD_PREFIX = `/${RELEASES_REPO}/releases/download/`;

  const PLATFORM_MATCHERS = {
    macos: {
      label: 'macOS',
      match: (name) =>
        /-macos-arm64\.dmg$/i.test(name) || /\.dmg$/i.test(name),
    },
    windows: {
      label: 'Windows',
      match: (name) =>
        /-windows-x64-setup\.exe$/i.test(name) || /\.exe$/i.test(name),
    },
    linux: {
      label: 'Linux',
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

  function detectVisitorPlatform() {
    const platformHint =
      (navigator.userAgentData && navigator.userAgentData.platform) ||
      navigator.platform ||
      navigator.userAgent ||
      '';
    if (/mac|iphone|ipad/i.test(platformHint)) return 'macos';
    if (/win/i.test(platformHint)) return 'windows';
    if (/linux|x11|cros/i.test(platformHint)) return 'linux';
    return null;
  }

  function formatMegabytes(bytes) {
    if (typeof bytes !== 'number' || !Number.isFinite(bytes) || bytes <= 0) {
      return '';
    }
    return `${(bytes / 1048576).toFixed(1)} MB`;
  }

  function initLatestReleaseDownloads() {
    const visitorOs = detectVisitorPlatform();
    const heroBtn = document.getElementById('hero-download-btn');
    const heroLabel = document.getElementById('hero-download-label');
    const releaseStatus = document.getElementById('release-status');
    const checksumsLink = document.getElementById('checksums-link');

    if (visitorOs && PLATFORM_MATCHERS[visitorOs]) {
      const currentCard = document.querySelector(
        `.download-card[data-os="${visitorOs}"]`
      );
      if (currentCard) {
        currentCard.classList.add('is-current');
        const cardBtn = currentCard.querySelector('.download-btn');
        if (cardBtn) {
          cardBtn.classList.remove('btn-secondary');
          cardBtn.classList.add('btn-primary');
        }
      }
      if (heroLabel) {
        heroLabel.textContent = `Download for ${PLATFORM_MATCHERS[visitorOs].label}`;
      }
    }

    fetch(LATEST_RELEASE_API, {
      headers: { Accept: 'application/vnd.github+json' },
    })
      .then((response) => (response.ok ? response.json() : Promise.reject(response.status)))
      .then((release) => {
        if (!release || typeof release !== 'object') return;

        const tag = typeof release.tag_name === 'string' ? release.tag_name.trim() : '';
        const published =
          typeof release.published_at === 'string' && release.published_at
            ? new Date(release.published_at).toLocaleDateString(undefined, {
                day: 'numeric',
                month: 'short',
                year: 'numeric',
              })
            : '';

        if (tag) {
          for (const el of document.querySelectorAll('[data-release-tag]')) {
            el.textContent = tag;
          }
          for (const el of document.querySelectorAll('[data-release-version]')) {
            el.textContent = tag;
          }
          if (releaseStatus) {
            releaseStatus.textContent = published
              ? `Latest release: ${tag} — published ${published}`
              : `Latest release: ${tag}`;
          }
        }

        const assets = Array.isArray(release.assets) ? release.assets : [];

        for (const [osKey, config] of Object.entries(PLATFORM_MATCHERS)) {
          const asset = assets.find(
            (item) => item && typeof item.name === 'string' && config.match(item.name)
          );
          if (!asset) continue;

          const safeUrl = toSafeDownloadUrl(asset.browser_download_url);
          const nameEl = document.querySelector(`[data-asset-name="${osKey}"]`);
          const sizeEl = document.querySelector(`[data-asset-size="${osKey}"]`);
          const linkEl = document.querySelector(`[data-asset-link="${osKey}"]`);

          if (nameEl) nameEl.textContent = asset.name;
          if (sizeEl) sizeEl.textContent = formatMegabytes(asset.size);
          if (linkEl && safeUrl) {
            linkEl.setAttribute('href', safeUrl);
          }

          if (visitorOs === osKey && heroBtn && safeUrl) {
            heroBtn.setAttribute('href', safeUrl);
            if (heroLabel) {
              heroLabel.textContent = tag
                ? `Download ${tag} for ${config.label}`
                : `Download for ${config.label}`;
            }
          }
        }

        const checksumAsset = assets.find(
          (item) => item && item.name === 'SHA256SUMS.txt'
        );
        const safeChecksumUrl = checksumAsset
          ? toSafeDownloadUrl(checksumAsset.browser_download_url)
          : null;
        if (checksumsLink && safeChecksumUrl) {
          checksumsLink.setAttribute('href', safeChecksumUrl);
        }
      })
      .catch(() => {
        // Static href fallbacks already point to /releases/latest.
      });
  }

  function initThemeSwitcher() {
    const root = document.documentElement;
    const toggleBtn = document.getElementById('theme-toggle');
    const toggleLabel = document.getElementById('theme-toggle-label');
    const themeColorMeta = document.querySelector('meta[name="theme-color"]');
    const lightbox = document.getElementById('lightbox');
    const lightboxImg = document.getElementById('lightbox-img');

    function syncScreenshots(theme) {
      const attr = theme === 'dark' ? 'data-dark-src' : 'data-light-src';

      const images = document.querySelectorAll('img[data-light-src][data-dark-src]');
      for (const img of images) {
        const nextSrc = img.getAttribute(attr);
        if (nextSrc && img.getAttribute('src') !== nextSrc) {
          img.setAttribute('src', nextSrc);
        }
      }

      const triggers = document.querySelectorAll(
        '[data-lightbox-src][data-light-src][data-dark-src]'
      );
      for (const trigger of triggers) {
        const nextSrc = trigger.getAttribute(attr);
        if (nextSrc) {
          trigger.setAttribute('data-lightbox-src', nextSrc);
        }
      }

      if (lightbox && lightbox.open && lightboxImg) {
        const activeTrigger = document.querySelector(
          `[data-lightbox-src="${lightboxImg.getAttribute('src')}"]`
        );
        if (activeTrigger) {
          const nextSrc = activeTrigger.getAttribute(attr);
          if (nextSrc) lightboxImg.setAttribute('src', nextSrc);
        }
      }
    }

    function applyTheme(theme, persist) {
      const resolved = theme === 'dark' ? 'dark' : 'light';
      root.dataset.theme = resolved;
      if (themeColorMeta) {
        themeColorMeta.setAttribute(
          'content',
          resolved === 'dark' ? '#121212' : '#EFEFED'
        );
      }
      if (toggleBtn) {
        const isDark = resolved === 'dark';
        toggleBtn.setAttribute('aria-pressed', isDark ? 'true' : 'false');
        toggleBtn.setAttribute(
          'aria-label',
          isDark ? 'Switch to white mode' : 'Switch to dark mode'
        );
      }
      if (toggleLabel) {
        toggleLabel.textContent = resolved === 'dark' ? 'Light' : 'Dark';
      }
      syncScreenshots(resolved);

      if (persist) {
        try {
          localStorage.setItem(THEME_STORAGE_KEY, resolved);
        } catch (_) {}
      }
    }

    const initialTheme = root.dataset.theme === 'dark' ? 'dark' : 'light';
    applyTheme(initialTheme, false);

    if (toggleBtn) {
      toggleBtn.addEventListener('click', () => {
        const next = root.dataset.theme === 'dark' ? 'light' : 'dark';
        applyTheme(next, true);
      });
    }
  }

  function initWorkspaceTabs() {
    const tablist = document.querySelector('[role="tablist"]');
    if (!tablist) return;

    const tabs = Array.from(tablist.querySelectorAll('[role="tab"]'));
    if (tabs.length === 0) return;

    function activateTab(nextTab, moveFocus) {
      for (const tab of tabs) {
        const isSelected = tab === nextTab;
        tab.setAttribute('aria-selected', isSelected ? 'true' : 'false');
        tab.tabIndex = isSelected ? 0 : -1;

        const panelId = tab.getAttribute('aria-controls');
        if (!panelId) continue;
        const panel = document.getElementById(panelId);
        if (panel) {
          panel.hidden = !isSelected;
        }
      }
      if (moveFocus) {
        nextTab.focus();
      }
    }

    for (const tab of tabs) {
      tab.addEventListener('click', () => {
        activateTab(tab, false);
      });
    }

    tablist.addEventListener('keydown', (event) => {
      if (event.altKey || event.ctrlKey || event.metaKey) return;
      const currentIndex = tabs.indexOf(document.activeElement);
      if (currentIndex === -1) return;

      let nextIndex = -1;
      if (event.key === 'ArrowRight') {
        nextIndex = (currentIndex + 1) % tabs.length;
      } else if (event.key === 'ArrowLeft') {
        nextIndex = (currentIndex - 1 + tabs.length) % tabs.length;
      } else if (event.key === 'Home') {
        nextIndex = 0;
      } else if (event.key === 'End') {
        nextIndex = tabs.length - 1;
      }

      if (nextIndex !== -1) {
        event.preventDefault();
        activateTab(tabs[nextIndex], true);
      }
    });
  }

  function initLightbox() {
    const dialog = document.getElementById('lightbox');
    const img = document.getElementById('lightbox-img');
    const caption = document.getElementById('lightbox-caption');
    const closeBtn = document.getElementById('lightbox-close');
    if (!dialog || !img || !caption || !closeBtn) return;

    let lastTrigger = null;

    const triggers = document.querySelectorAll('[data-lightbox-src]');
    for (const trigger of triggers) {
      trigger.addEventListener('click', () => {
        const src = trigger.getAttribute('data-lightbox-src');
        if (!src) return;

        lastTrigger = trigger;
        img.src = src;
        img.alt = trigger.getAttribute('data-lightbox-alt') || '';
        caption.textContent = trigger.getAttribute('data-lightbox-caption') || '';
        dialog.showModal();
      });
    }

    closeBtn.addEventListener('click', () => {
      dialog.close();
    });

    dialog.addEventListener('close', () => {
      img.removeAttribute('src');
      img.alt = '';
      if (lastTrigger && typeof lastTrigger.focus === 'function') {
        lastTrigger.focus();
      }
      lastTrigger = null;
    });

    // Fallback for browsers without native <dialog closedby="any"> support
    if (!('closedBy' in HTMLDialogElement.prototype)) {
      dialog.addEventListener('click', (event) => {
        if (event.target !== dialog) return;
        const rect = dialog.getBoundingClientRect();
        const isInsideDialog =
          rect.top <= event.clientY &&
          event.clientY <= rect.top + rect.height &&
          rect.left <= event.clientX &&
          event.clientX <= rect.left + rect.width;
        if (!isInsideDialog) {
          dialog.close();
        }
      });
    }
  }

  initThemeSwitcher();
  initWorkspaceTabs();
  initLightbox();
  initLatestReleaseDownloads();
})();
