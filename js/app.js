/* ==========================================================================
   Main Application — Gallery, Chronicles, 3D Tilt, Katana Reveal,
   Ufotable Tanjiro Intro & Top-Layer Kimetsu no Yaiba Slideshow Presentation
   ========================================================================== */

(function () {
  const H = (window.Hinokami = window.Hinokami || {});

  function normalizeVi(str) {
    return (str || '')
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/đ/g, 'd');
  }

  const FULL_16_BENTO = [
    { span: 7, rowType: 'pair' },
    { span: 5, rowType: 'pair' },
    { span: 4, rowType: 'triple' },
    { span: 4, rowType: 'triple' },
    { span: 4, rowType: 'triple' },
    { span: 6, rowType: 'pair' },
    { span: 6, rowType: 'pair' },
    { span: 7, rowType: 'pair' },
    { span: 5, rowType: 'pair' },
    { span: 8, rowType: 'pair' },
    { span: 4, rowType: 'pair' },
    { span: 6, rowType: 'pair' },
    { span: 6, rowType: 'pair' },
    { span: 4, rowType: 'triple' },
    { span: 4, rowType: 'triple' },
    { span: 4, rowType: 'triple' },
  ];

  function computeBentoPlan(count, isAllUnfiltered) {
    if (isAllUnfiltered && count === FULL_16_BENTO.length) return FULL_16_BENTO;
    if (count === 1) return [{ span: 12, rowType: 'single' }];
    if (count === 2) return [{ span: 6, rowType: 'pair' }, { span: 6, rowType: 'pair' }];
    if (count === 4) return Array.from({ length: 4 }, () => ({ span: 6, rowType: 'pair' }));

    const plan = [];
    let remaining = count;
    if (remaining % 3 === 1) {
      for (let i = 0; i < 4; i++) plan.push({ span: 6, rowType: 'pair' });
      remaining -= 4;
    } else if (remaining % 3 === 2) {
      plan.push({ span: 6, rowType: 'pair' }, { span: 6, rowType: 'pair' });
      remaining -= 2;
    }
    for (let i = 0; i < remaining; i++) plan.push({ span: 4, rowType: 'triple' });
    return plan;
  }

  async function copyTextSafe(text) {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      try {
        await navigator.clipboard.writeText(text);
        return true;
      } catch {
        // Fallback below
      }
    }
    try {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.top = '-9999px';
      ta.style.left = '-9999px';
      document.body.appendChild(ta);
      ta.focus();
      ta.select();
      const ok = document.execCommand('copy');
      document.body.removeChild(ta);
      return ok;
    } catch {
      return false;
    }
  }

  document.addEventListener('DOMContentLoaded', () => {
    const { CHAPTERS, DRIVE_FOLDER_URL, PHOTOS } = H;

    if (H.initLiveWallpaper3D) H.initLiveWallpaper3D();
    H.initCursorSlashTrail();

    const sfx = H.createHinokamiSfx();
    const liveStage3D = H.initLiveStage3D ? H.initLiveStage3D(sfx) : null;
    const intro = H.createHinokamiIntro(sfx);
    const slashTransition = H.createKatanaTransition(sfx);
    const slideshowFx = H.createSlideshowFx(sfx);

    // Launch ufotable 3D Tanjiro Sun Breathing opening slash immediately!
    intro.play();

    // DOM References
    const siteHeader = document.querySelector('.site-header');
    const controlsSection = document.querySelector('.controls-section');
    const tabsContainer = document.getElementById('chapter-tabs');
    const chroniclesGrid = document.getElementById('chronicles-grid');
    const grid = document.getElementById('gallery-grid');
    const gallerySection = document.getElementById('gallery-section');
    const searchInput = document.getElementById('gallery-search');
    const chapterJpEl = document.getElementById('active-chapter-jp');
    const chapterTitleEl = document.getElementById('active-chapter-title');
    const chapterCountEl = document.getElementById('active-chapter-count');
    const replayIntroBtn = document.getElementById('replay-intro-btn');
    const heroReplayBtn = document.getElementById('hero-replay-btn');
    const heroFrame = document.getElementById('hero-featured-frame');
    const heroWallpaperBtn = document.getElementById('hero-wallpaper-btn');
    const wallpaperModeBtn = document.getElementById('wallpaper-mode-btn');
    const fpsToggleBtn = document.getElementById('fps-toggle-btn');
    const fpsLabelEl = document.getElementById('fps-toggle-label');
    const startSlideshowBtn = document.getElementById('start-slideshow-btn');
    const dossierSlideshowBtn = document.getElementById('dossier-slideshow-btn');
    const copyAllBtn = document.getElementById('copy-all-btn');
    const soundToggleBtn = document.getElementById('sound-toggle-btn');
    const soundLabelEl = document.getElementById('sound-toggle-label');
    const scrollBladeFill = document.getElementById('scroll-blade-fill');

    // Lightbox & Slideshow DOM references
    const lightbox = document.getElementById('photo-lightbox');
    const lbStage = document.getElementById('lb-stage');
    const lbImg = document.getElementById('lb-img');
    const lbJp = document.getElementById('lb-jp');
    const lbTitle = document.getElementById('lb-title');
    const lbCaption = document.getElementById('lb-caption');
    const lbEvent = document.getElementById('lb-event');
    const lbLocation = document.getElementById('lb-location');
    const lbOccasion = document.getElementById('lb-occasion');
    const lbSource = document.getElementById('lb-source');
    const lbSourceLink = document.getElementById('lb-source-link');
    const lbCounter = document.getElementById('lb-counter');
    const lbStageBadge = document.getElementById('lb-stage-badge');
    const lbStyleSelect = document.getElementById('lb-style-select');
    const lbTheaterBtn = document.getElementById('lb-theater-btn');
    const lbCopyBtn = document.getElementById('lb-copy-btn');
    const lbPlayBtn = document.getElementById('lb-play-btn');
    const lbCloseBtn = document.getElementById('lb-close-btn');
    const lbPrevBtn = document.getElementById('lb-prev-btn');
    const lbNextBtn = document.getElementById('lb-next-btn');
    const lbSlideshowFill = document.getElementById('lb-slideshow-fill');
    const copyToast = document.getElementById('copy-toast');

    function syncStickyMetrics() {
      if (!siteHeader) return;
      const headerHeight = Math.ceil(siteHeader.getBoundingClientRect().height);
      const controlsHeight = controlsSection
        ? Math.ceil(controlsSection.getBoundingClientRect().height)
        : 0;
      const isStickyControls =
        controlsSection && getComputedStyle(controlsSection).position === 'sticky';
      const stickyOffset = isStickyControls ? headerHeight + controlsHeight + 16 : 16;

      document.documentElement.style.setProperty('--header-sticky-top', `${headerHeight}px`);
      document.documentElement.style.setProperty('--sticky-offset', `${stickyOffset}px`);
    }

    syncStickyMetrics();
    window.addEventListener('resize', syncStickyMetrics, { passive: true });
    if (typeof ResizeObserver === 'function') {
      const ro = new ResizeObserver(syncStickyMetrics);
      if (siteHeader) ro.observe(siteHeader);
      if (controlsSection) ro.observe(controlsSection);
    }

    document.querySelectorAll('[data-drive-link]').forEach((el) => {
      el.setAttribute('href', DRIVE_FOLDER_URL);
    });

    // State
    let activeChapter = 'all';
    let searchQuery = '';
    let filteredPhotos = [...PHOTOS];
    let activeLightboxIndex = 0;
    let toastTimeout = null;
    let toastHidePopoverTimeout = null;

    // Slideshow state
    const SLIDESHOW_DURATION_MS = 5200;
    let isSlideshowRunning = false;
    let slideshowRaf = null;
    let slideshowStart = 0;

    function showToast(message) {
      if (!copyToast) return;
      clearTimeout(toastTimeout);
      clearTimeout(toastHidePopoverTimeout);
      copyToast.textContent = message;

      const hasPopoverApi =
        typeof copyToast.showPopover === 'function' && typeof copyToast.hidePopover === 'function';
      if (hasPopoverApi) {
        try {
          if (copyToast.matches(':popover-open')) copyToast.hidePopover();
          copyToast.showPopover();
        } catch {
          // Fallback
        }
      }

      requestAnimationFrame(() => copyToast.classList.add('is-shown'));
      toastTimeout = setTimeout(() => {
        copyToast.classList.remove('is-shown');
        if (hasPopoverApi) {
          toastHidePopoverTimeout = setTimeout(() => {
            try {
              if (copyToast.matches(':popover-open')) copyToast.hidePopover();
            } catch {
              // Ignore
            }
          }, 280);
        }
      }, 2600);
    }

    function updateScrollBlade() {
      if (!scrollBladeFill) return;
      const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
      const pct = maxScroll > 0 ? Math.min(100, (window.scrollY / maxScroll) * 100) : 0;
      scrollBladeFill.style.width = `${pct.toFixed(2)}%`;
    }
    window.addEventListener('scroll', updateScrollBlade, { passive: true });
    updateScrollBlade();

    if (soundToggleBtn) {
      soundToggleBtn.addEventListener('click', () => {
        const active = sfx.toggle();
        soundToggleBtn.setAttribute('aria-pressed', String(active));
        if (soundLabelEl) soundLabelEl.textContent = active ? 'Âm thanh' : 'Tắt tiếng';
        showToast(active ? 'Đã bật âm thanh kiếm Nhật Luân & Hơi Thở Mặt Trời!' : 'Đã tắt âm thanh hiệu ứng');
      });
    }

    // Cinema FPS Switcher (30 FPS default / 24 FPS Anime Film / 60 FPS Ultra)
    if (H.clock) {
      const syncFpsLabel = (fps) => {
        if (fpsLabelEl) fpsLabelEl.textContent = `${fps} FPS`;
      };
      syncFpsLabel(H.clock.getTargetFps());
      H.clock.onFpsChange(syncFpsLabel);

      if (fpsToggleBtn) {
        fpsToggleBtn.addEventListener('click', () => {
          const next = H.clock.cycleFps();
          sfx.playChime(next === 24 ? 587 : next === 30 ? 698 : 880);
          const desc =
            next === 24
              ? 'Chế độ Điện ảnh Anime 24 FPS — chuẩn nhịp phim chiếu rạp, cực nhẹ máy!'
              : next === 30
                ? 'Chế độ 3D Cinema 30 FPS — mượt mà chuẩn Live Wallpaper 4K, không giật lag!'
                : 'Chế độ Ultra 60 FPS — tốc độ khung hình tối đa cho màn hình tần số quét cao!';
          showToast(desc);
        });
      }
    }

    if (wallpaperModeBtn && liveStage3D) {
      wallpaperModeBtn.addEventListener('click', () => {
        if (lightbox.open) lightbox.close();
        liveStage3D.openWallpaperMode(liveStage3D.getHeroSceneId());
      });
    }

    if (heroWallpaperBtn && liveStage3D) {
      heroWallpaperBtn.addEventListener('click', () => {
        if (lightbox.open) lightbox.close();
        liveStage3D.openWallpaperMode(liveStage3D.getHeroSceneId());
      });
    }

    const revealObserver = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-revealed');
            revealObserver.unobserve(entry.target);
          }
        }
      },
      { threshold: 0.06, rootMargin: '0px 0px -16px 0px' }
    );

    function switchChapter(chapterId, scrollToGallery = false) {
      const ch = CHAPTERS.find((c) => c.id === chapterId) || CHAPTERS[0];
      if (ch.id === activeChapter && !scrollToGallery) return;

      activeChapter = ch.id;
      grid.classList.add('is-slashing');

      slashTransition.run(
        ch.name,
        ch.formJp || ch.jp,
        () => {
          renderTabs();
          renderChronicles();
          renderGallery();
          grid.classList.remove('is-slashing');
          if (scrollToGallery && gallerySection) {
            syncStickyMetrics();
            gallerySection.scrollIntoView({ behavior: 'smooth', block: 'start' });
          }
        },
        ch.transitionStyle || 'waltz'
      );
    }

    function renderChronicles() {
      if (!chroniclesGrid) return;
      chroniclesGrid.innerHTML = '';

      const eventChapters = CHAPTERS.filter((c) => c.id !== 'all');
      for (const ch of eventChapters) {
        const count = PHOTOS.filter((p) => p.chapter === ch.id).length;
        const card = document.createElement('button');
        card.type = 'button';
        card.className = `chronicle-card${ch.id === activeChapter ? ' is-current' : ''}`;
        card.setAttribute('aria-label', `Chuyển tới sự kiện ${ch.name} (${count} ảnh)`);

        const thumb = document.createElement('div');
        thumb.className = 'chronicle-thumb';

        const img = document.createElement('img');
        img.src = ch.coverSrc;
        img.alt = ch.name;
        img.loading = 'lazy';
        img.decoding = 'async';

        const numeral = document.createElement('span');
        numeral.className = 'chronicle-numeral';
        numeral.textContent = ch.numeral;

        thumb.append(img, numeral);

        const info = document.createElement('div');
        info.className = 'chronicle-info';

        const formTag = document.createElement('span');
        formTag.className = 'chronicle-form';
        formTag.textContent = ch.formJp;

        const nameEl = document.createElement('h3');
        nameEl.className = 'chronicle-name';
        nameEl.textContent = ch.name;

        const summaryEl = document.createElement('p');
        summaryEl.className = 'chronicle-summary';
        summaryEl.textContent = ch.summary;

        const footer = document.createElement('div');
        footer.className = 'chronicle-footer';

        const eraSpan = document.createElement('span');
        eraSpan.textContent = ch.era;

        const countSpan = document.createElement('span');
        countSpan.textContent = `${count} ảnh →`;

        footer.append(eraSpan, countSpan);
        info.append(formTag, nameEl, summaryEl, footer);
        card.append(thumb, info);

        card.addEventListener('click', () => switchChapter(ch.id, true));
        chroniclesGrid.appendChild(card);
      }
    }

    function renderTabs() {
      tabsContainer.innerHTML = '';
      for (const ch of CHAPTERS) {
        const count =
          ch.id === 'all' ? PHOTOS.length : PHOTOS.filter((p) => p.chapter === ch.id).length;
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `chapter-tab${ch.id === activeChapter ? ' is-active' : ''}`;
        btn.setAttribute('role', 'tab');
        btn.setAttribute('aria-selected', String(ch.id === activeChapter));

        const labelSpan = document.createElement('span');
        labelSpan.textContent = ch.short;

        const countSpan = document.createElement('span');
        countSpan.className = 'chapter-tab__count';
        countSpan.textContent = String(count);

        btn.append(labelSpan, countSpan);
        btn.addEventListener('click', () => switchChapter(ch.id, false));
        tabsContainer.appendChild(btn);
      }
    }

    function renderGallery() {
      const q = normalizeVi(searchQuery.trim());
      filteredPhotos = PHOTOS.filter((photo) => {
        const matchChapter = activeChapter === 'all' || photo.chapter === activeChapter;
        if (!matchChapter) return false;
        if (!q) return true;
        const haystack = normalizeVi(
          `${photo.title} ${photo.caption} ${photo.chapterLabel} ${photo.location} ${photo.occasion} ${photo.sourceName}`
        );
        return haystack.includes(q);
      });

      const chapterObj = CHAPTERS.find((c) => c.id === activeChapter) || CHAPTERS[0];
      chapterJpEl.textContent = chapterObj.jp;
      chapterTitleEl.textContent = chapterObj.name;
      chapterCountEl.textContent = `Hiển thị ${filteredPhotos.length} / ${PHOTOS.length} ảnh phóng sự`;

      grid.innerHTML = '';

      if (filteredPhotos.length === 0) {
        const empty = document.createElement('div');
        empty.className = 'empty-state';

        const heading = document.createElement('p');
        heading.style.fontSize = '1.1rem';
        heading.style.fontWeight = '700';
        heading.style.color = 'var(--fire-gold)';
        heading.style.marginBottom = '0.45rem';
        heading.textContent = `Không tìm thấy ảnh phù hợp với “${searchQuery}”`;

        const hint = document.createElement('p');
        hint.style.color = 'var(--washi-muted)';
        hint.style.fontSize = '0.9rem';
        hint.style.marginBottom = '1rem';
        hint.textContent =
          'Thử tìm bằng từ khóa khác như: Chùa Ông, Đình Tân Lân, Gốm, Ánh sáng, Pháo hoa, Đua thuyền...';

        const resetBtn = document.createElement('button');
        resetBtn.type = 'button';
        resetBtn.className = 'btn btn--ghost btn--sm';
        resetBtn.textContent = 'Đặt lại bộ lọc';
        resetBtn.addEventListener('click', () => {
          searchQuery = '';
          searchInput.value = '';
          activeChapter = 'all';
          renderTabs();
          renderChronicles();
          renderGallery();
        });

        empty.append(heading, hint, resetBtn);
        grid.appendChild(empty);
        return;
      }

      const isAllUnfiltered = activeChapter === 'all' && !q;
      const bentoPlan = computeBentoPlan(filteredPhotos.length, isAllUnfiltered);
      const hasOddCount = filteredPhotos.length % 2 === 1;

      filteredPhotos.forEach((photo, idx) => {
        const slot = bentoPlan[idx] || { span: 4, rowType: 'triple' };
        const classes = ['gallery-card', 'reveal-katana'];
        if (slot.span !== 4) classes.push(`gallery-card--span-${slot.span}`);
        if (slot.rowType === 'pair' || slot.rowType === 'triple') {
          classes.push(`gallery-card--row-${slot.rowType}`);
        }
        if (hasOddCount && idx === filteredPhotos.length - 1) {
          classes.push('gallery-card--tablet-full');
        }

        const article = document.createElement('article');
        article.className = classes.join(' ');
        article.tabIndex = 0;
        article.setAttribute('role', 'button');
        article.setAttribute('aria-label', `Xem chi tiết ảnh: ${photo.title}`);

        const media = document.createElement('div');
        media.className = 'card-media';

        const img = document.createElement('img');
        img.src = photo.src;
        img.alt = photo.title;
        img.loading = idx < 4 ? 'eager' : 'lazy';
        img.decoding = 'async';

        const scrim = document.createElement('div');
        scrim.className = 'card-media__scrim';

        const badges = document.createElement('div');
        badges.className = 'card-badges';

        const badge = document.createElement('span');
        badge.className = 'card-badge';
        badge.textContent = photo.chapterLabel;

        const idxBadge = document.createElement('span');
        idxBadge.className = 'card-index';
        idxBadge.textContent = `#${photo.index}`;

        badges.append(badge, idxBadge);

        const slashLine = document.createElement('div');
        slashLine.className = 'card-slash-line';

        media.append(img, scrim, badges, slashLine);

        const body = document.createElement('div');
        body.className = 'card-body';

        const title = document.createElement('h3');
        title.className = 'card-title';
        title.textContent = photo.title;

        const caption = document.createElement('p');
        caption.className = 'card-caption';
        caption.textContent = photo.caption;

        const meta = document.createElement('div');
        meta.className = 'card-meta';

        const loc = document.createElement('span');
        loc.textContent = photo.location;

        const srcPill = document.createElement('span');
        srcPill.className = 'card-source-pill';
        srcPill.textContent = photo.sourceName;

        meta.append(loc, srcPill);
        body.append(title, caption, meta);
        article.append(media, body);

        article.addEventListener('pointermove', (e) => {
          if (e.pointerType !== 'mouse' || document.body.classList.contains('reduced-fx')) return;
          const rect = article.getBoundingClientRect();
          const x = e.clientX - rect.left;
          const y = e.clientY - rect.top;
          article.style.setProperty('--mx', `${x}px`);
          article.style.setProperty('--my', `${y}px`);
          const rx = (y / rect.height - 0.5) * -4.5;
          const ry = (x / rect.width - 0.5) * 4.5;
          article.style.transform = `perspective(900px) rotateX(${rx}deg) rotateY(${ry}deg) translateY(-4px)`;
        });

        article.addEventListener('pointerleave', () => {
          article.style.transform = '';
        });

        const openThis = () => openLightbox(idx, false, false);
        article.addEventListener('click', openThis);
        article.addEventListener('keydown', (e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            openThis();
          }
        });

        grid.appendChild(article);
        revealObserver.observe(article);
      });
    }

    // Theater / Classroom Projector Fullscreen Mode Toggle
    function setTheaterMode(enabled) {
      lightbox.classList.toggle('is-theater', enabled);
      if (lbTheaterBtn) {
        lbTheaterBtn.textContent = enabled ? '✕ Thu gọn' : '⛶ Rạp Chiếu';
        lbTheaterBtn.setAttribute('aria-pressed', String(enabled));
      }
    }

    if (lbTheaterBtn) {
      lbTheaterBtn.addEventListener('click', () => {
        setTheaterMode(!lightbox.classList.contains('is-theater'));
        sfx.playChime(740);
      });
    }

    // Slideshow Engine inside Lightbox
    function stopSlideshow() {
      isSlideshowRunning = false;
      if (slideshowRaf) cancelAnimationFrame(slideshowRaf);
      slideshowRaf = null;
      if (lbSlideshowFill) lbSlideshowFill.style.width = '0%';
      if (lbPlayBtn) {
        lbPlayBtn.textContent = '▶ Tự động trình chiếu';
        lbPlayBtn.setAttribute('aria-pressed', 'false');
      }
      if (lbStageBadge) {
        lbStageBadge.textContent = 'ẢNH PHÓNG SỰ 12A5';
      }
    }

    function startSlideshow() {
      if (filteredPhotos.length <= 1) {
        showToast('Cần ít nhất 2 ảnh trong danh sách để trình chiếu tự động');
        return;
      }
      isSlideshowRunning = true;
      slideshowStart = performance.now();
      if (lbPlayBtn) {
        lbPlayBtn.textContent = '⏸ Tạm dừng trình chiếu';
        lbPlayBtn.setAttribute('aria-pressed', 'true');
      }
      if (lbStageBadge) {
        lbStageBadge.textContent = '🔥 TRÌNH CHIẾU HƠI THỞ MẶT TRỜI';
      }

      function tick(now) {
        if (!isSlideshowRunning || !lightbox.open) {
          stopSlideshow();
          return;
        }
        const elapsed = now - slideshowStart;
        const pct = Math.min(100, (elapsed / SLIDESHOW_DURATION_MS) * 100);
        if (lbSlideshowFill) lbSlideshowFill.style.width = `${pct}%`;

        if (elapsed >= SLIDESHOW_DURATION_MS) {
          slideshowStart = now;
          stepLightbox(1, true);
        }
        slideshowRaf = requestAnimationFrame(tick);
      }

      if (slideshowRaf) cancelAnimationFrame(slideshowRaf);
      slideshowRaf = requestAnimationFrame(tick);
    }

    function toggleSlideshow() {
      if (isSlideshowRunning) {
        stopSlideshow();
        sfx.playChime(523.25);
      } else {
        startSlideshow();
        sfx.playChime(783.99);
      }
    }

    function populateLightbox(idx) {
      const photo = filteredPhotos[idx];
      if (!photo) return;
      activeLightboxIndex = idx;

      lbImg.src = photo.src;
      lbImg.alt = photo.title;
      lbJp.textContent = photo.jpTag;
      lbTitle.textContent = photo.title;
      lbCaption.textContent = photo.caption;
      lbEvent.textContent = photo.chapterLabel;
      lbLocation.textContent = photo.location;
      lbOccasion.textContent = photo.occasion;
      lbSource.textContent = photo.sourceName;
      lbSourceLink.href = photo.sourceUrl;
      lbCounter.textContent = `Ảnh ${idx + 1} / ${filteredPhotos.length}`;
    }

    function openLightbox(idx, autoPlay = false, theaterMode = false) {
      const photo = filteredPhotos[idx];
      if (!photo) return;
      const ch = CHAPTERS.find((c) => c.id === photo.chapter);
      const style = ch?.transitionStyle || 'waltz';

      setTheaterMode(theaterMode);
      populateLightbox(idx);
      if (!lightbox.open) {
        lightbox.showModal();
        lightbox.focus({ preventScroll: true });
      }

      // Immediately ignite Top-Layer Kimetsu no Yaiba ambient embers + entry Breathing Form slash OVER the dialog!
      slideshowFx.startAmbient();
      slideshowFx.triggerSlideTransition(
        { preferredStyle: lbStyleSelect && lbStyleSelect.value !== 'auto' ? lbStyleSelect.value : style, direction: 1 },
        () => populateLightbox(idx)
      );

      if (autoPlay) {
        startSlideshow();
      } else {
        stopSlideshow();
      }
    }

    // EVERY slide step fires a full Top-Layer Kimetsu no Yaiba Breathing Form Slash + Cut-In Banner!
    function stepLightbox(delta, fromSlideshow = false) {
      if (filteredPhotos.length <= 1) return;
      if (!fromSlideshow && isSlideshowRunning) {
        slideshowStart = performance.now();
      }

      const nextIdx = (activeLightboxIndex + delta + filteredPhotos.length) % filteredPhotos.length;
      activeLightboxIndex = nextIdx;

      const preferredStyle = lbStyleSelect ? lbStyleSelect.value : 'auto';
      slideshowFx.triggerSlideTransition(
        { preferredStyle, direction: delta },
        () => {
          if (!lightbox.open) return;
          populateLightbox(activeLightboxIndex);
        }
      );
    }

    // Start Full-Screen Kimetsu no Yaiba Classroom Presentation Mode
    function launchFullPresentation() {
      activeChapter = 'all';
      searchQuery = '';
      if (searchInput) searchInput.value = '';
      renderTabs();
      renderChronicles();
      renderGallery();
      openLightbox(0, true, true);
    }

    if (startSlideshowBtn) startSlideshowBtn.addEventListener('click', launchFullPresentation);
    if (dossierSlideshowBtn) dossierSlideshowBtn.addEventListener('click', launchFullPresentation);

    if (heroFrame) {
      const activateHeroFrame = () => {
        if (liveStage3D && liveStage3D.getHeroSceneId() !== 'bien-hoa') {
          liveStage3D.openWallpaperMode(liveStage3D.getHeroSceneId());
          return;
        }
        activeChapter = 'all';
        searchQuery = '';
        if (searchInput) searchInput.value = '';
        renderTabs();
        renderChronicles();
        renderGallery();
        const idx = filteredPhotos.findIndex((p) => p.id === 'anh-sang-01');
        openLightbox(idx >= 0 ? idx : 0, false, false);
      };
      heroFrame.addEventListener('click', activateHeroFrame);
      heroFrame.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          activateHeroFrame();
        }
      });
    }

    lightbox.addEventListener('click', (e) => {
      if (e.target === lightbox) lightbox.close();
    });

    lightbox.addEventListener('close', () => {
      stopSlideshow();
      slideshowFx.stopAmbient();
      setTheaterMode(false);
    });

    // Touch swipe on Lightbox stage
    if (lbStage) {
      let touchStartX = 0;
      let touchStartY = 0;
      lbStage.addEventListener(
        'touchstart',
        (e) => {
          const t = e.touches[0];
          if (!t) return;
          touchStartX = t.clientX;
          touchStartY = t.clientY;
        },
        { passive: true }
      );
      lbStage.addEventListener(
        'touchend',
        (e) => {
          const t = e.changedTouches[0];
          if (!t) return;
          const dx = t.clientX - touchStartX;
          const dy = t.clientY - touchStartY;
          if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.4) {
            stepLightbox(dx < 0 ? 1 : -1);
          }
        },
        { passive: true }
      );
    }

    lbCloseBtn.addEventListener('click', () => lightbox.close());
    lbPrevBtn.addEventListener('click', () => stepLightbox(-1));
    lbNextBtn.addEventListener('click', () => stepLightbox(1));
    if (lbPlayBtn) lbPlayBtn.addEventListener('click', toggleSlideshow);

    document.addEventListener('keydown', (e) => {
      if (!lightbox.open) return;
      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        stepLightbox(-1);
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        stepLightbox(1);
      } else if (e.key === 'f' || e.key === 'F') {
        const active = document.activeElement;
        if (!active || active.tagName !== 'INPUT') {
          e.preventDefault();
          setTheaterMode(!lightbox.classList.contains('is-theater'));
        }
      } else if (e.key === ' ') {
        const active = document.activeElement;
        const keepDefault =
          active &&
          (active.tagName === 'A' ||
            active.tagName === 'INPUT' ||
            active.tagName === 'SELECT' ||
            active.id === 'lb-copy-btn' ||
            active.id === 'lb-close-btn' ||
            active.id === 'lb-play-btn' ||
            active.id === 'lb-theater-btn');
        if (!keepDefault) {
          e.preventDefault();
          toggleSlideshow();
        }
      }
    });

    lbCopyBtn.addEventListener('click', async () => {
      const photo = filteredPhotos[activeLightboxIndex];
      if (!photo) return;
      const text = `${photo.title}\n${photo.caption}\nĐịa điểm: ${photo.location} | Sự kiện: ${photo.occasion}\n(Nguồn: ${photo.sourceName} – ${photo.sourceUrl})`;
      const ok = await copyTextSafe(text);
      if (ok) {
        sfx.playChime(880);
        showToast('Đã sao chép chú thích & nguồn báo chí!');
      } else {
        showToast('Không thể tự copy – bạn hãy bôi đen chú thích bên trên nhé!');
      }
    });

    if (copyAllBtn) {
      copyAllBtn.addEventListener('click', async () => {
        const header = `BỘ SƯU TẦM 16 ẢNH SỰ KIỆN NỔI BẬT BIÊN HÒA – ĐỒNG NAI\nCLB Truyền Thông Báo Chí Đa Phương Tiện – Lớp 12A5\nGoogle Drive: ${DRIVE_FOLDER_URL}\n${'='.repeat(64)}\n\n`;
        const body = PHOTOS.map(
          (p) =>
            `[${p.index}] ${p.title}\n- Sự kiện: ${p.chapterLabel} (${p.occasion})\n- Địa điểm: ${p.location}\n- Chú thích: ${p.caption}\n- Nguồn: ${p.sourceName} (${p.sourceUrl})`
        ).join('\n\n');

        const ok = await copyTextSafe(header + body);
        if (ok) {
          sfx.playChime(880);
          showToast('Đã sao chép trọn bộ danh mục 16 ảnh & nguồn trích dẫn!');
        } else {
          showToast('Trình duyệt chặn clipboard – hãy mở Google Drive để xem file danh mục nhé!');
        }
      });
    }

    searchInput.addEventListener('input', (e) => {
      searchQuery = e.target.value;
      renderGallery();
    });

    const replay = () => {
      sfx.unlock();
      if (liveStage3D && liveStage3D.isWallpaperOpen()) liveStage3D.closeWallpaperMode();
      if (lightbox.open) lightbox.close();
      window.scrollTo({ top: 0, behavior: 'instant' });
      intro.play();
    };
    if (replayIntroBtn) replayIntroBtn.addEventListener('click', replay);
    if (heroReplayBtn) heroReplayBtn.addEventListener('click', replay);

    renderChronicles();
    renderTabs();
    renderGallery();
  });
})();
