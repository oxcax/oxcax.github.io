/* ==========================================================================
   Oscar Sitges de la Sotilla — Interactive Trilingual Portfolio Engine
   Zero external dependencies · Works identically on GitHub Pages & file://
   ========================================================================== */

(function () {
  "use strict";

  const DATA = window.PORTFOLIO_DATA;
  if (!DATA) return;

  const SUPPORTED_LANGS = ["en", "es", "de"];
  const state = {
    lang: "en",
    filter: "all",
    cvTab: "experience",
    activeProjectId: null,
    lastFocusedEl: null,
  };

  const els = {
    html: document.documentElement,
    scrollProgress: document.getElementById("scroll-progress"),
    langButtons: document.querySelectorAll(".lang-btn"),
    themeToggle: document.getElementById("theme-toggle"),
    menuToggle: document.getElementById("menu-toggle"),
    mobileDrawer: document.getElementById("mobile-drawer"),
    navLinks: document.querySelectorAll(".main-nav a"),
    heroPillars: document.getElementById("hero-pillars"),
    heroPortraitCard: document.getElementById("hero-portrait-card"),
    marqueeTrack: document.getElementById("marquee-track"),
    metricsStrip: document.getElementById("metrics-strip"),
    projectFilters: document.getElementById("project-filters"),
    projectsGrid: document.getElementById("projects-grid"),
    aiLabGrid: document.getElementById("ai-lab-grid"),
    cvTabs: document.querySelectorAll(".cv-tab"),
    cvPanels: {
      experience: document.getElementById("cv-panel-experience"),
      education: document.getElementById("cv-panel-education"),
      credentials: document.getElementById("cv-panel-credentials"),
    },
    experienceTimeline: document.getElementById("experience-timeline"),
    educationDegrees: document.getElementById("education-degrees"),
    educationTeaching: document.getElementById("education-teaching"),
    credentialsGrid: document.getElementById("credentials-grid"),
    skillsGrid: document.getElementById("skills-grid"),
    languagesList: document.getElementById("languages-list"),
    aboutProse: document.getElementById("about-prose"),
    principlesGrid: document.getElementById("principles-grid"),
    interestsTags: document.getElementById("interests-tags"),
    printCvBtn: document.getElementById("print-cv-btn"),
    copyEmailBtn: document.getElementById("copy-email-btn"),
    modal: document.getElementById("project-modal"),
    modalOrg: document.getElementById("modal-org"),
    modalPeriod: document.getElementById("modal-period"),
    modalBody: document.getElementById("modal-body"),
    modalClose: document.getElementById("modal-close"),
    toast: document.getElementById("toast"),
  };

  /* ---------- Utilities ---------- */
  function getNested(obj, path) {
    return path.split(".").reduce((acc, k) => (acc ? acc[k] : undefined), obj);
  }

  function esc(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function loc(field) {
    if (field && typeof field === "object" && state.lang in field) {
      return field[state.lang];
    }
    return field || "";
  }

  function showToast(msg) {
    if (!els.toast) return;
    els.toast.textContent = msg;
    els.toast.classList.add("is-visible");
    clearTimeout(showToast._t);
    showToast._t = setTimeout(() => {
      els.toast.classList.remove("is-visible");
    }, 2400);
  }

  /* ---------- Language & Theme ---------- */
  function detectInitialLang() {
    try {
      const q = new URLSearchParams(window.location.search).get("lang");
      if (q && SUPPORTED_LANGS.includes(q.toLowerCase())) return q.toLowerCase();
      const saved = localStorage.getItem("os_lang");
      if (saved && SUPPORTED_LANGS.includes(saved)) return saved;
    } catch (_) {}
    return "en";
  }

  function setLanguage(lang) {
    if (!SUPPORTED_LANGS.includes(lang)) return;
    state.lang = lang;
    try {
      localStorage.setItem("os_lang", lang);
    } catch (_) {}

    const t = DATA.i18n[lang];
    els.html.setAttribute("lang", lang);
    document.title = t.metaTitle;
    const desc = document.querySelector('meta[name="description"]');
    if (desc) desc.setAttribute("content", t.metaDescription);

    els.langButtons.forEach((btn) => {
      btn.setAttribute("aria-pressed", String(btn.dataset.lang === lang));
    });

    document.querySelectorAll("[data-i18n]").forEach((node) => {
      const val = getNested(t, node.getAttribute("data-i18n"));
      if (typeof val === "string") node.textContent = val;
    });

    document.querySelectorAll("[data-i18n-html]").forEach((node) => {
      const val = getNested(t, node.getAttribute("data-i18n-html"));
      if (typeof val === "string") node.innerHTML = val;
    });

    renderDynamicSections();

    if (state.activeProjectId) {
      renderProjectModal(state.activeProjectId);
    }
  }

  function toggleTheme() {
    const cur = els.html.getAttribute("data-theme") || "light";
    const next = cur === "dark" ? "light" : "dark";
    els.html.setAttribute("data-theme", next);
    try {
      localStorage.setItem("os_theme", next);
    } catch (_) {}
  }

  /* ---------- Renderers ---------- */
  function renderMarquee() {
    if (!els.marqueeTrack) return;
    const list = [...DATA.profile.marqueeBrands, ...DATA.profile.marqueeBrands];
    els.marqueeTrack.innerHTML = list
      .map(
        (b) => `
        <span class="marquee-item">
          <span>${esc(b)}</span>
          <span class="marquee-dot" aria-hidden="true"></span>
        </span>`
      )
      .join("");
  }

  function renderHeroAndMetrics() {
    const t = DATA.i18n[state.lang];
    els.heroPillars.innerHTML = t.hero.pillars
      .map(
        (p) => `
        <div class="pillar-item">
          <span class="mono pillar-code">${esc(p.code)}</span>
          <span class="pillar-label">${esc(p.label)}</span>
        </div>`
      )
      .join("");

    els.metricsStrip.innerHTML = t.metrics
      .map(
        (m) => `
        <div class="metric-card">
          <span class="metric-value">${esc(m.value)}</span>
          <span class="metric-label">${esc(m.label)}</span>
        </div>`
      )
      .join("");
  }

  function renderProjectFilters() {
    const filters = DATA.i18n[state.lang].projects.filters;
    els.projectFilters.innerHTML = filters
      .map(
        (f) => `
        <button
          type="button"
          class="filter-btn"
          role="tab"
          aria-selected="${state.filter === f.id}"
          data-filter="${esc(f.id)}"
        >${esc(f.label)}</button>`
      )
      .join("");
  }

  function renderProjects() {
    const pCopy = DATA.i18n[state.lang].projects;
    const list =
      state.filter === "all"
        ? DATA.projects
        : DATA.projects.filter((p) => p.category === state.filter);

    els.projectsGrid.innerHTML = list
      .map((p) => {
        const quickMedia = p.media.slice(0, 3);
        const remaining = Math.max(0, p.media.length - quickMedia.length);

        const pressStrip =
          p.media.length > 0
            ? `<div class="card-press-strip">
                ${quickMedia
                  .map(
                    (m) => `
                  <a class="press-chip" href="${esc(m.url)}" target="_blank" rel="noopener noreferrer">
                    ${
                      m.type === "video"
                        ? `<svg viewBox="0 0 24 24" width="11" height="11" fill="currentColor" aria-hidden="true"><polygon points="6 4 20 12 6 20 6 4"/></svg>`
                        : `<svg viewBox="0 0 24 24" width="11" height="11" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/></svg>`
                    }
                    <span>${esc(m.outlet)}</span>
                  </a>`
                  )
                  .join("")}
                ${
                  remaining > 0
                    ? `<button type="button" class="press-chip" data-open-project="${esc(p.id)}">+${remaining} ${esc(pCopy.mediaBadge)}</button>`
                    : ""
                }
              </div>`
            : "";

        return `
        <article class="project-card">
          <div class="project-visual" data-open-project="${esc(p.id)}">
            <img src="${esc(p.image)}" alt="${esc(loc(p.title))}" width="1600" height="900" loading="lazy"${p.imagePosition ? ` style="object-position: ${esc(p.imagePosition)}"` : ""} />
            <div class="project-visual-badges">
              <span class="badge-num mono">${esc(p.number)}</span>
              ${
                p.media.length > 0
                  ? `<span class="badge-press mono">${p.media.length} ${esc(pCopy.mediaBadge)}</span>`
                  : ""
              }
            </div>
          </div>

          <div class="project-body">
            <div class="project-meta mono">
              <span class="project-org">${esc(p.org)}</span>
              <span>${esc(loc(p.period))}</span>
            </div>

            <h3 class="project-title">
              <button type="button" data-open-project="${esc(p.id)}">${esc(loc(p.title))}</button>
            </h3>

            <p class="project-summary">${esc(loc(p.summary))}</p>

            <div class="project-kpis">
              ${p.kpis
                .map(
                  (k) => `
                <div class="project-kpi">
                  <strong>${esc(k.value)}</strong>
                  <span>${esc(loc(k.label))}</span>
                </div>`
                )
                .join("")}
            </div>

            ${pressStrip}

            <div class="project-footer">
              <div class="tag-row">
                ${p.tags
                  .slice(0, 3)
                  .map((tag) => `<span class="tag">${esc(tag)}</span>`)
                  .join("")}
              </div>
              <button type="button" class="project-open-btn" data-open-project="${esc(p.id)}">
                <span>${esc(pCopy.openCta)}</span>
                <span aria-hidden="true">→</span>
              </button>
            </div>
          </div>
        </article>`;
      })
      .join("");
  }

  function renderCV() {
    els.experienceTimeline.innerHTML = DATA.experience
      .map(
        (exp) => `
        <article class="timeline-item">
          <div class="timeline-rail">
            <span class="timeline-period mono">${esc(loc(exp.period))}</span>
            <span class="timeline-loc">${esc(loc(exp.location))}</span>
          </div>
          <div>
            <h4 class="timeline-company">${esc(exp.company)}</h4>
            <p class="timeline-role">${esc(loc(exp.role))}</p>
            <ul class="timeline-bullets">
              ${loc(exp.highlights)
                .map((b) => `<li>${esc(b)}</li>`)
                .join("")}
            </ul>
            <div class="tag-row">
              ${exp.tags.map((tag) => `<span class="tag">${esc(tag)}</span>`).join("")}
            </div>
          </div>
        </article>`
      )
      .join("");

    els.educationDegrees.innerHTML = DATA.education.degrees
      .map(
        (edu) => `
        <article class="edu-card">
          <div class="edu-top">
            <h4>${esc(edu.institution)}</h4>
            <span class="edu-period mono">${esc(loc(edu.period))}</span>
          </div>
          <span class="edu-loc">${esc(loc(edu.location))}</span>
          <p class="edu-title">${esc(loc(edu.title))}</p>
          <p class="edu-detail">${esc(loc(edu.detail))}</p>
        </article>`
      )
      .join("");

    els.educationTeaching.innerHTML = DATA.education.teaching
      .map(
        (edu) => `
        <article class="edu-card">
          <div class="edu-top">
            <h4>${esc(edu.institution)}</h4>
            <span class="edu-period mono">${esc(loc(edu.period))}</span>
          </div>
          <span class="edu-loc">${esc(loc(edu.location))}</span>
          <p class="edu-title">${esc(loc(edu.title))}</p>
          <p class="edu-detail">${esc(loc(edu.detail))}</p>
        </article>`
      )
      .join("");

    els.credentialsGrid.innerHTML = DATA.credentials
      .map(
        (c) => `
        <article class="cred-card">
          <div class="cred-top mono">
            <span class="cred-kind">${esc(loc(c.kind))}</span>
            <span class="cred-year">${esc(c.year)}</span>
          </div>
          <h4>${esc(loc(c.title))}</h4>
          <span class="cred-issuer">${esc(c.issuer)}</span>
          ${
            c.url
              ? `<a class="cred-link" href="${esc(c.url)}" target="_blank" rel="noopener noreferrer">CEAS · ceas.org ↗</a>`
              : ""
          }
        </article>`
      )
      .join("");
  }

  function renderSkills() {
    els.skillsGrid.innerHTML = DATA.skills
      .map(
        (pillar) => `
        <article class="skill-pillar" data-accent="${esc(pillar.accent)}">
          <div class="skill-head">
            <span class="skill-code mono">${esc(pillar.code)}</span>
            <h3>${esc(loc(pillar.title))}</h3>
          </div>
          <p class="skill-desc">${esc(loc(pillar.description))}</p>
          <div class="skill-chips">
            ${loc(pillar.items)
              .map((item) => `<span class="skill-chip">${esc(item)}</span>`)
              .join("")}
          </div>
        </article>`
      )
      .join("");

    const langs = DATA.i18n[state.lang].skills.languages;
    els.languagesList.innerHTML = langs
      .map(
        (l) => `
        <div class="lang-item">
          <strong>${esc(l.name)}</strong>
          <span>${esc(l.level)}</span>
        </div>`
      )
      .join("");
  }

  function renderAbout() {
    const about = DATA.i18n[state.lang].about;
    els.aboutProse.innerHTML = about.paragraphs
      .map((p) => `<p>${esc(p)}</p>`)
      .join("");

    els.principlesGrid.innerHTML = about.principles
      .map(
        (pr) => `
        <article class="principle-card">
          <span class="mono principle-num">${esc(pr.num)}</span>
          <h4>${esc(pr.title)}</h4>
          <p>${esc(pr.text)}</p>
        </article>`
      )
      .join("");

    els.interestsTags.innerHTML = about.interests
      .map((item) => `<span class="tag">${esc(item)}</span>`)
      .join("");
  }

  function renderAiLab() {
    if (!els.aiLabGrid || !DATA.aiLabProjects) return;
    const labCopy = DATA.i18n[state.lang].aiLab;

    els.aiLabGrid.innerHTML = DATA.aiLabProjects.map((item) => {
      const statusClass = item.liveUrl ? "lab-status lab-status-live mono" : "lab-status mono";
      const statusHtml = `<span class="${statusClass}"><span class="lab-status-dot" aria-hidden="true"></span>${esc(loc(item.status))}</span>`;
      const tagsHtml = `<div class="tag-row">${item.tags.map((t) => `<span class="tag">${esc(t)}</span>`).join("")}</div>`;

      if (item.featured) {
        return `
        <article class="lab-card lab-card-featured">
          <div class="lab-card-main">
            <div class="lab-card-top">
              <span class="mono lab-domain">${esc(loc(item.domain))}</span>
              ${statusHtml}
            </div>
            <h4>${esc(loc(item.title))}</h4>
            <p>${esc(loc(item.description))}</p>
            ${tagsHtml}
          </div>
          <div class="lab-featured-aside">
            <ul class="lab-highlight-list">
              ${loc(item.highlights)
                .map((h) => `<li><span>${esc(h)}</span></li>`)
                .join("")}
            </ul>
            ${
              item.liveUrl
                ? `<a class="lab-live-link" href="${esc(item.liveUrl)}" target="_blank" rel="noopener noreferrer">
                    <span>${esc(labCopy.visitLive)}</span>
                    <span aria-hidden="true">↗</span>
                  </a>`
                : ""
            }
          </div>
        </article>`;
      }

      return `
      <article class="lab-card">
        <div class="lab-card-top">
          <span class="mono lab-domain">${esc(loc(item.domain))}</span>
          ${statusHtml}
        </div>
        <h4>${esc(loc(item.title))}</h4>
        <p>${esc(loc(item.description))}</p>
        ${tagsHtml}
      </article>`;
    }).join("");
  }

  function renderDynamicSections() {
    renderHeroAndMetrics();
    renderProjectFilters();
    renderProjects();
    renderAiLab();
    renderCV();
    renderSkills();
    renderAbout();
  }

  /* ---------- CV Tabs ---------- */
  function setCvTab(tabId) {
    if (!els.cvPanels[tabId]) return;
    state.cvTab = tabId;
    els.cvTabs.forEach((btn) => {
      const active = btn.dataset.cvTab === tabId;
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-selected", String(active));
    });
    Object.entries(els.cvPanels).forEach(([key, panel]) => {
      if (panel) panel.classList.toggle("is-active", key === tabId);
    });
  }

  /* ---------- Case Study Modal & Lite YouTube Player ---------- */
  function renderProjectModal(projectId) {
    const project = DATA.projects.find((p) => p.id === projectId);
    if (!project) return;

    const m = DATA.i18n[state.lang].projects.modal;
    els.modalOrg.textContent = `${project.number} · ${project.org}`;
    els.modalPeriod.textContent = loc(project.period);

    const videos = project.media.filter((item) => item.type === "video" && item.youtubeId);
    const press = project.media.filter((item) => item.type !== "video");

    const pressHtml =
      project.media.length > 0
        ? `
        <div class="press-gallery">
          <h4 class="modal-h4">${esc(m.pressTitle)}</h4>
          ${
            videos.length > 0
              ? `<div class="video-grid">
                  ${videos
                    .map(
                      (v) => `
                    <div class="video-card">
                      <div class="video-thumb-wrap" data-yt-container="${esc(v.youtubeId)}">
                        <img src="https://i.ytimg.com/vi/${esc(v.youtubeId)}/hqdefault.jpg" alt="${esc(v.title)}" width="480" height="360" loading="lazy" />
                        <button type="button" class="video-play-btn" data-play-yt="${esc(v.youtubeId)}" aria-label="${esc(m.watchInline)}: ${esc(v.title)}">
                          <span class="video-play-circle">
                            <svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor" aria-hidden="true"><polygon points="8 5 19 12 8 19 8 5"/></svg>
                          </span>
                        </button>
                      </div>
                      <div class="video-info">
                        <span class="video-outlet">${esc(v.outlet)} · ${esc(m.videoTag)}</span>
                        <h5 class="video-title">${esc(v.title)}</h5>
                        <a class="video-ext" href="${esc(v.url)}" target="_blank" rel="noopener noreferrer">${esc(m.openYouTube)} ↗</a>
                      </div>
                    </div>`
                    )
                    .join("")}
                </div>`
              : ""
          }
          ${
            press.length > 0
              ? `<div class="press-list">
                  ${press
                    .map(
                      (a) => `
                    <a class="press-link-card" href="${esc(a.url)}" target="_blank" rel="noopener noreferrer">
                      <div>
                        <small>${esc(a.outlet)} · ${esc(a.type === "paper" ? m.paperTag : m.pressTag)}</small>
                        <strong>${esc(a.title)}</strong>
                      </div>
                      <span class="press-arrow" aria-hidden="true">↗</span>
                    </a>`
                    )
                    .join("")}
                </div>`
              : ""
          }
        </div>`
        : "";

    els.modalBody.innerHTML = `
      <img class="modal-hero-img" src="${esc(project.image)}" alt="${esc(loc(project.title))}" width="1600" height="900"${project.imagePosition ? ` style="object-position: ${esc(project.imagePosition)}"` : ""} />
      <h3 class="modal-title" id="modal-title">${esc(loc(project.title))}</h3>

      <div class="modal-meta-grid">
        <div class="modal-meta-item">
          <small>${esc(m.role)}</small>
          <strong>${esc(loc(project.role))}</strong>
        </div>
        <div class="modal-meta-item">
          <small>${esc(m.location)}</small>
          <strong>${esc(loc(project.location))}</strong>
        </div>
        <div class="modal-meta-item">
          <small>${esc(m.scope)}</small>
          <strong>${esc(loc(project.headlineMetric))}</strong>
        </div>
      </div>

      <div class="modal-story-grid">
        <div>
          <h4 class="modal-h4">${esc(m.challenge)}</h4>
          <p class="modal-text">${esc(loc(project.challenge))}</p>
        </div>
        <div>
          <h4 class="modal-h4">${esc(m.execution)}</h4>
          <p class="modal-text">${esc(loc(project.execution))}</p>
        </div>
      </div>

      <h4 class="modal-h4">${esc(m.outcomes)}</h4>
      <ul class="modal-outcomes">
        ${loc(project.outcomes)
          .map((o) => `<li>${esc(o)}</li>`)
          .join("")}
      </ul>

      <div class="tag-row">
        ${project.tags.map((t) => `<span class="tag">${esc(t)}</span>`).join("")}
      </div>

      ${pressHtml}
    `;

    els.modalBody.scrollTop = 0;
  }

  function openProjectModal(projectId) {
    state.lastFocusedEl = document.activeElement;
    state.activeProjectId = projectId;
    renderProjectModal(projectId);
    els.modal.setAttribute("aria-modal", "true");
    els.modal.classList.add("is-open");
    els.modal.setAttribute("aria-hidden", "false");
    document.body.classList.add("modal-open");
    if (els.modalClose) els.modalClose.focus();
  }

  function closeProjectModal() {
    state.activeProjectId = null;
    if (els.modalClose && document.activeElement === els.modalClose) {
      els.modalClose.blur();
    }
    els.modal.classList.remove("is-open");
    els.modal.removeAttribute("aria-modal");
    els.modal.setAttribute("aria-hidden", "true");
    document.body.classList.remove("modal-open");
    els.modalBody.innerHTML = "";
    if (state.lastFocusedEl && typeof state.lastFocusedEl.focus === "function") {
      state.lastFocusedEl.focus();
      state.lastFocusedEl = null;
    }
  }

  /* ---------- Drawer ---------- */
  function toggleDrawer(force) {
    const next = typeof force === "boolean" ? force : !els.mobileDrawer.classList.contains("is-open");
    els.mobileDrawer.classList.toggle("is-open", next);
    els.mobileDrawer.setAttribute("aria-hidden", String(!next));
    els.menuToggle.setAttribute("aria-expanded", String(next));
    document.body.classList.toggle("drawer-open", next);
  }

  /* ---------- Scroll Progress, Reveal & Spy ---------- */
  function setupObservers() {
    const reveals = document.querySelectorAll(".reveal");
    if ("IntersectionObserver" in window) {
      const obs = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              entry.target.classList.add("is-visible");
              obs.unobserve(entry.target);
            }
          });
        },
        { threshold: 0.08, rootMargin: "0px 0px -24px 0px" }
      );
      reveals.forEach((el) => obs.observe(el));
    } else {
      reveals.forEach((el) => el.classList.add("is-visible"));
    }

    const sections = Array.from(document.querySelectorAll("main section[id]"));
    if ("IntersectionObserver" in window && sections.length) {
      const spy = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              const id = entry.target.getAttribute("id");
              els.navLinks.forEach((a) => {
                a.classList.toggle("is-active", a.dataset.nav === id);
              });
            }
          });
        },
        { rootMargin: "-30% 0px -60% 0px" }
      );
      sections.forEach((s) => spy.observe(s));
    }
  }

  function setupScrollProgress() {
    const onScroll = () => {
      const d = document.documentElement;
      const max = d.scrollHeight - d.clientHeight;
      const pct = max > 0 ? (window.scrollY / max) * 100 : 0;
      els.scrollProgress.style.width = `${Math.min(100, Math.max(0, pct))}%`;
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
  }

  function setupPortraitTilt() {
    if (!els.heroPortraitCard) return;
    if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    els.heroPortraitCard.addEventListener("mousemove", (e) => {
      const r = els.heroPortraitCard.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - 0.5;
      const y = (e.clientY - r.top) / r.height - 0.5;
      els.heroPortraitCard.style.transform = `perspective(950px) rotateY(${x * 5}deg) rotateX(${-y * 5}deg)`;
    });
    els.heroPortraitCard.addEventListener("mouseleave", () => {
      els.heroPortraitCard.style.transform = "";
    });
  }

  /* ---------- Event Wiring ---------- */
  function bindEvents() {
    els.langButtons.forEach((btn) => {
      btn.addEventListener("click", () => setLanguage(btn.dataset.lang));
    });

    if (els.themeToggle) {
      els.themeToggle.addEventListener("click", toggleTheme);
    }

    if (els.menuToggle) {
      els.menuToggle.addEventListener("click", () => toggleDrawer());
    }
    if (els.mobileDrawer) {
      els.mobileDrawer.querySelectorAll("a").forEach((a) => {
        a.addEventListener("click", () => toggleDrawer(false));
      });
    }

    if (els.projectFilters) {
      els.projectFilters.addEventListener("click", (e) => {
        const btn = e.target.closest("[data-filter]");
        if (!btn) return;
        state.filter = btn.dataset.filter;
        renderProjectFilters();
        renderProjects();
      });
    }

    if (els.projectsGrid) {
      els.projectsGrid.addEventListener("click", (e) => {
        const trigger = e.target.closest("[data-open-project]");
        if (!trigger) return;
        openProjectModal(trigger.dataset.openProject);
      });
    }

    els.cvTabs.forEach((btn) => {
      btn.addEventListener("click", () => setCvTab(btn.dataset.cvTab));
    });

    if (els.modalBody) {
      els.modalBody.addEventListener("click", (e) => {
        const playBtn = e.target.closest("[data-play-yt]");
        if (!playBtn) return;
        const ytId = playBtn.dataset.playYt;
        const container = playBtn.closest("[data-yt-container]");
        if (!container || !ytId) return;
        container.innerHTML = `<iframe class="video-iframe" src="https://www.youtube-nocookie.com/embed/${encodeURIComponent(ytId)}?autoplay=1&rel=0" title="YouTube video player" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen></iframe>`;
      });
    }

    if (els.modalClose) {
      els.modalClose.addEventListener("click", closeProjectModal);
    }
    if (els.modal) {
      els.modal.addEventListener("click", (e) => {
        if (e.target === els.modal) closeProjectModal();
      });
    }

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        if (state.activeProjectId) closeProjectModal();
        if (els.mobileDrawer && els.mobileDrawer.classList.contains("is-open")) toggleDrawer(false);
      }
    });

    if (els.printCvBtn) {
      els.printCvBtn.addEventListener("click", () => window.print());
    }

    if (els.copyEmailBtn) {
      els.copyEmailBtn.addEventListener("click", async () => {
        try {
          await navigator.clipboard.writeText(DATA.profile.email);
          showToast(DATA.i18n[state.lang].contact.copiedToast);
        } catch (_) {
          window.location.href = `mailto:${DATA.profile.email}`;
        }
      });
    }
  }

  /* ---------- Init ---------- */
  renderMarquee();
  bindEvents();
  setLanguage(detectInitialLang());
  setCvTab("experience");
  setupObservers();
  setupScrollProgress();
  setupPortraitTilt();
})();
