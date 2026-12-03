/* ==========================================================================
   Main Application — Gallery Rendering, Chronicles, 3D Tilt, Katana Reveal,
   Multi-Form Hinokami Transitions, Slideshow & Native Dialog Lightbox
   ========================================================================== */

import { CHAPTERS, DRIVE_FOLDER_URL, PHOTOS } from './data.js';
import { initAmbientEmbers } from './particles.js';
import { initCursorSlashTrail } from './cursor-slash.js';
import { createHinokamiSfx } from './sfx.js';
import { createHinokamiIntro } from './intro.js';
import { createKatanaTransition } from './transitions.js';

function normalizeVi(str) {
  return (str || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd');
}

document.addEventListener('DOMContentLoaded', () => {
  initAmbientEmbers();
  initCursorSlashTrail();

  const sfx = createHinokamiSfx();
  const intro = createHinokamiIntro(sfx);
  const slashTransition = createKatanaTransition(sfx);

  // Launch Tanjiro Hinokami Kagura opening slash immediately on page load!
  intro.play();

  // DOM References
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
  const startSlideshowBtn = document.getElementById('start-slideshow-btn');
  const dossierSlideshowBtn = document.getElementById('dossier-slideshow-btn');
  const copyAllBtn = document.getElementById('copy-all-btn');
  const soundToggleBtn = document.getElementById('sound-toggle-btn');
  const soundLabelEl = document.getElementById('sound-toggle-label');
  const scrollBladeFill = document.getElementById('scroll-blade-fill');

  // Native <dialog> Lightbox references
  const lightbox = document.getElementById('photo-lightbox');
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
  const lbCopyBtn = document.getElementById('lb-copy-btn');
  const lbPlayBtn = document.getElementById('lb-play-btn');
  const lbCloseBtn = document.getElementById('lb-close-btn');
  const lbPrevBtn = document.getElementById('lb-prev-btn');
  const lbNextBtn = document.getElementById('lb-next-btn');
  const lbSlideshowFill = document.getElementById('lb-slideshow-fill');
  const copyToast = document.getElementById('copy-toast');

  // Bind Drive links
  document.querySelectorAll('[data-drive-link]').forEach((el) => {
    el.setAttribute('href', DRIVE_FOLDER_URL);
  });

  // State
  let activeChapter = 'all';
  let searchQuery = '';
  let filteredPhotos = [...PHOTOS];
  let activeLightboxIndex = 0;
  let stepTimer = null;
  let toastTimeout = null;

  // Slideshow state
  const SLIDESHOW_DURATION_MS = 4800;
  let isSlideshowRunning = false;
  let slideshowRaf = null;
  let slideshowStart = 0;

  function showToast(message) {
    if (!copyToast) return;
    copyToast.textContent = message;
    copyToast.classList.add('is-shown');
    clearTimeout(toastTimeout);
    toastTimeout = setTimeout(() => copyToast.classList.remove('is-shown'), 2600);
  }

  // Scroll Progress Nichirin Blade Bar
  function updateScrollBlade() {
    if (!scrollBladeFill) return;
    const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
    const pct = maxScroll > 0 ? Math.min(100, (window.scrollY / maxScroll) * 100) : 0;
    scrollBladeFill.style.width = `${pct.toFixed(2)}%`;
  }
  window.addEventListener('scroll', updateScrollBlade, { passive: true });
  updateScrollBlade();

  // Sound Effects Toggle
  if (soundToggleBtn) {
    soundToggleBtn.addEventListener('click', () => {
      const active = sfx.toggle();
      soundToggleBtn.setAttribute('aria-pressed', String(active));
      if (soundLabelEl) soundLabelEl.textContent = active ? 'Âm thanh: Bật' : 'Âm thanh: Tắt';
      showToast(active ? 'Đã bật hiệu ứng âm thanh Hơi Thở Mặt Trời!' : 'Đã tắt âm thanh hiệu ứng');
    });
  }

  // Scroll Reveal Observer for Katana Card Entrance
  const revealObserver = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-revealed');
          revealObserver.unobserve(entry.target);
        }
      }
    },
    { threshold: 0.08, rootMargin: '0px 0px -24px 0px' }
  );

  // Switch active chapter with signature Hinokami Breathing Form slash transition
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
          gallerySection.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      },
      ch.transitionStyle || 'waltz'
    );
  }

  // Render 6-Event Biên Hòa Chronicles Showcase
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

  // Build Chapter Filter Tabs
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

  // Filter & Render Gallery Grid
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

    const useFeaturedLayout = activeChapter === 'all' && !q;

    filteredPhotos.forEach((photo, idx) => {
      const article = document.createElement('article');
      const isFeatured = useFeaturedLayout && photo.featured;
      article.className = `gallery-card reveal-katana${isFeatured ? ' gallery-card--featured' : ''}`;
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

      // Interactive pointer-tracking flame glow + subtle 3D katana tilt
      article.addEventListener('pointermove', (e) => {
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

      const openThis = () => openLightbox(idx, false);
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
    if (!filteredPhotos.length) return;
    isSlideshowRunning = true;
    slideshowStart = performance.now();
    if (lbPlayBtn) {
      lbPlayBtn.textContent = '⏸ Tạm dừng trình chiếu';
      lbPlayBtn.setAttribute('aria-pressed', 'true');
    }
    if (lbStageBadge) {
      lbStageBadge.textContent = '🔥 ĐANG TRÌNH CHIẾU TỰ ĐỘNG';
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

  // Lightbox Logic (Native <dialog> + Hinokami Slash Transition)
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

  function openLightbox(idx, autoPlay = false) {
    const photo = filteredPhotos[idx];
    if (!photo) return;
    const ch = CHAPTERS.find((c) => c.id === photo.chapter);
    const style = ch?.transitionStyle || 'waltz';

    slashTransition.run(
      photo.chapterLabel,
      photo.jpTag,
      () => {
        populateLightbox(idx);
        if (!lightbox.open) {
          lightbox.showModal();
        }
        if (autoPlay) {
          startSlideshow();
        } else {
          stopSlideshow();
        }
      },
      style
    );
  }

  function stepLightbox(delta, fromSlideshow = false) {
    if (!filteredPhotos.length) return;
    if (!fromSlideshow) {
      sfx.playChime(delta > 0 ? 698.46 : 587.33);
      if (isSlideshowRunning) {
        slideshowStart = performance.now();
      }
    }
    const nextIdx = (activeLightboxIndex + delta + filteredPhotos.length) % filteredPhotos.length;
    clearTimeout(stepTimer);
    lbImg.style.opacity = '0.2';
    lbImg.style.transform = `translateX(${delta > 0 ? '-18px' : '18px'}) scale(0.98)`;
    stepTimer = setTimeout(() => {
      populateLightbox(nextIdx);
      lbImg.style.opacity = '1';
      lbImg.style.transform = 'none';
    }, 135);
  }

  // Start full 16-photo presentation slideshow
  function launchFullPresentation() {
    activeChapter = 'all';
    searchQuery = '';
    if (searchInput) searchInput.value = '';
    renderTabs();
    renderChronicles();
    renderGallery();
    openLightbox(0, true);
  }

  if (startSlideshowBtn) startSlideshowBtn.addEventListener('click', launchFullPresentation);
  if (dossierSlideshowBtn) dossierSlideshowBtn.addEventListener('click', launchFullPresentation);

  // Clicking or pressing Enter/Space on the featured hero 325-year Biên Hòa frame opens that photo
  if (heroFrame) {
    const openHeroPhoto = () => {
      activeChapter = 'all';
      searchQuery = '';
      if (searchInput) searchInput.value = '';
      renderTabs();
      renderChronicles();
      renderGallery();
      const idx = filteredPhotos.findIndex((p) => p.id === 'anh-sang-01');
      openLightbox(idx >= 0 ? idx : 0, false);
    };
    heroFrame.addEventListener('click', openHeroPhoto);
    heroFrame.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        openHeroPhoto();
      }
    });
  }

  // Fallback backdrop click dismiss (complements HTML closedby="any")
  lightbox.addEventListener('click', (e) => {
    if (e.target === lightbox) {
      lightbox.close();
    }
  });

  lightbox.addEventListener('close', () => {
    stopSlideshow();
  });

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
    } else if (e.key === ' ') {
      const tag = document.activeElement?.tagName;
      if (tag !== 'BUTTON' && tag !== 'A') {
        e.preventDefault();
        toggleSlideshow();
      }
    }
  });

  // Copy Single Journalism Caption + Citation
  lbCopyBtn.addEventListener('click', async () => {
    const photo = filteredPhotos[activeLightboxIndex];
    if (!photo) return;
    const text = `${photo.title}\n${photo.caption}\nĐịa điểm: ${photo.location} | Sự kiện: ${photo.occasion}\n(Nguồn: ${photo.sourceName} – ${photo.sourceUrl})`;
    try {
      await navigator.clipboard.writeText(text);
      sfx.playChime(880);
      showToast('Đã sao chép chú thích & nguồn báo chí!');
    } catch {
      showToast('Không thể tự copy – bạn hãy bôi đen chú thích bên trên nhé!');
    }
  });

  // Copy Complete 16-Photo Press Bibliography for Teacher Submission
  if (copyAllBtn) {
    copyAllBtn.addEventListener('click', async () => {
      const header = `BỘ SƯU TẦM 16 ẢNH SỰ KIỆN NỔI BẬT BIÊN HÒA – ĐỒNG NAI\nCLB Truyền Thông Báo Chí Đa Phương Tiện – Lớp 12A5\nGoogle Drive: ${DRIVE_FOLDER_URL}\n${'='.repeat(64)}\n\n`;
      const body = PHOTOS.map(
        (p) =>
          `[${p.index}] ${p.title}\n- Sự kiện: ${p.chapterLabel} (${p.occasion})\n- Địa điểm: ${p.location}\n- Chú thích: ${p.caption}\n- Nguồn: ${p.sourceName} (${p.sourceUrl})`
      ).join('\n\n');

      try {
        await navigator.clipboard.writeText(header + body);
        sfx.playChime(880);
        showToast('Đã sao chép trọn bộ danh mục 16 ảnh & nguồn trích dẫn!');
      } catch {
        showToast('Trình duyệt chặn clipboard – hãy mở Google Drive để xem file danh mục nhé!');
      }
    });
  }

  // Live Search
  searchInput.addEventListener('input', (e) => {
    searchQuery = e.target.value;
    renderGallery();
  });

  // Replay Tanjiro Opening Slash (with sound!)
  const replay = () => {
    sfx.unlock();
    window.scrollTo({ top: 0, behavior: 'instant' });
    intro.play();
  };
  if (replayIntroBtn) replayIntroBtn.addEventListener('click', replay);
  if (heroReplayBtn) heroReplayBtn.addEventListener('click', replay);

  // Initial Render
  renderChronicles();
  renderTabs();
  renderGallery();
});
