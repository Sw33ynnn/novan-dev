/* NOVAN.DEV — progressive enhancement only. Content stays readable without JS. */
(() => {
  "use strict";
  const root = document.documentElement;
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const STORE = "novan-lang";

  /* ---------- language (EN / ID) ---------- */
  const swapAttrs = ["alt", "aria-label"];

  function applyLang(lang, persist) {
    const id = lang === "id";
    root.setAttribute("data-lang", id ? "id" : "en");
    root.setAttribute("lang", id ? "id" : "en");

    document.querySelectorAll("[data-set-lang]").forEach((btn) => {
      btn.setAttribute("aria-pressed", String(btn.dataset.setLang === (id ? "id" : "en")));
    });

    swapAttrs.forEach((attr) => {
      const idKey = "data-" + attr + "-id";
      const enKey = "data-" + attr + "-en";
      document.querySelectorAll("[" + idKey + "]").forEach((el) => {
        if (!el.hasAttribute(enKey)) el.setAttribute(enKey, el.getAttribute(attr) || "");
        el.setAttribute(attr, el.getAttribute(id ? idKey : enKey));
      });
    });

    document.querySelectorAll("[data-id]").forEach((el) => {
      const isTitle = el.tagName === "TITLE";
      if (!el.hasAttribute("data-en")) {
        el.setAttribute("data-en", isTitle ? el.textContent : el.getAttribute("content") || "");
      }
      const value = el.getAttribute(id ? "data-id" : "data-en");
      if (isTitle) el.textContent = value;
      else el.setAttribute("content", value);
    });

    if (persist) {
      try { localStorage.setItem(STORE, id ? "id" : "en"); } catch (e) { /* storage unavailable */ }
    }
  }

  let initial = "en";
  try {
    const saved = localStorage.getItem(STORE);
    if (saved === "id" || saved === "en") initial = saved;
    else if ((navigator.language || "").toLowerCase().indexOf("id") === 0) initial = "id";
  } catch (e) {
    if ((navigator.language || "").toLowerCase().indexOf("id") === 0) initial = "id";
  }
  applyLang(initial, false);

  document.querySelectorAll("[data-set-lang]").forEach((btn) => {
    btn.addEventListener("click", () => applyLang(btn.dataset.setLang, true));
  });

  /* ---------- mobile navigation ---------- */
  const toggle = document.querySelector(".nav-toggle");
  const nav = document.getElementById("site-nav");

  function setNav(open) {
    if (!toggle || !nav) return;
    nav.classList.toggle("open", open);
    toggle.setAttribute("aria-expanded", String(open));
  }

  if (toggle && nav) {
    toggle.addEventListener("click", () => setNav(!nav.classList.contains("open")));
    nav.querySelectorAll("a").forEach((a) => a.addEventListener("click", () => setNav(false)));
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && nav.classList.contains("open")) {
        setNav(false);
        toggle.focus();
      }
    });
    window.addEventListener("resize", () => { if (window.innerWidth >= 900) setNav(false); });
  }

  /* ---------- scroll spy (home page only) ---------- */
  const navLinks = Array.from(document.querySelectorAll("[data-nav]"));
  const isHome = !!document.getElementById("home");
  if (isHome && "IntersectionObserver" in window && navLinks.length) {
    const spy = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        navLinks.forEach((link) => {
          if (link.dataset.nav === entry.target.id) link.setAttribute("aria-current", "true");
          else link.removeAttribute("aria-current");
        });
      });
    }, { rootMargin: "-40% 0px -55% 0px" });
    navLinks.forEach((link) => {
      const target = document.getElementById(link.dataset.nav);
      if (target) spy.observe(target);
    });
  }

  /* ---------- subtle reveal ---------- */
  const revealTargets = document.querySelectorAll(
    ".section-head, .skill-grid, .timeline, .project-grid, .shelf, .interest-grid, .future, .contact-grid"
  );
  if ("IntersectionObserver" in window && !reduceMotion) {
    const io = new IntersectionObserver((entries, obs) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("in");
          obs.unobserve(entry.target);
        }
      });
    }, { threshold: 0.08 });
    revealTargets.forEach((el) => {
      el.setAttribute("data-reveal", "");
      io.observe(el);
    });
  }

  /* ---------- project filter ---------- */
  const filterButtons = document.querySelectorAll("[data-filter]");
  const cards = document.querySelectorAll(".card[data-category]");
  const status = document.querySelector("[data-filter-status]");
  filterButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      const filter = btn.dataset.filter;
      filterButtons.forEach((b) => b.setAttribute("aria-pressed", String(b === btn)));
      let shown = 0;
      cards.forEach((card) => {
        const match = filter === "all" || card.dataset.category === filter;
        card.hidden = !match;
        if (match) shown += 1;
      });
      if (status) {
        const id = root.getAttribute("data-lang") === "id";
        status.textContent = id ? "Menampilkan " + shown + " proyek." : "Showing " + shown + (shown === 1 ? " project." : " projects.");
      }
    });
  });

  /* ---------- copy email ---------- */
  const copyBtn = document.querySelector("[data-copy-email]");
  const copyStatus = document.querySelector("[data-copy-status]");
  if (copyBtn && copyStatus) {
    copyBtn.addEventListener("click", async () => {
      const email = copyBtn.dataset.copyEmail;
      const id = root.getAttribute("data-lang") === "id";
      try {
        await navigator.clipboard.writeText(email);
        copyStatus.textContent = id ? "Alamat email disalin." : "Email address copied.";
      } catch (e) {
        copyStatus.textContent = (id ? "Salin manual: " : "Copy manually: ") + email;
      }
    });
  }

  /* ---------- image lightbox ---------- */
  const box = document.getElementById("lightbox");
  if (box && typeof box.showModal === "function") {
    const big = box.querySelector("img");
    const cap = box.querySelector("[data-lightbox-caption]");
    document.querySelectorAll("a[data-lightbox]").forEach((link) => {
      link.addEventListener("click", (e) => {
        const thumb = link.querySelector("img");
        if (!thumb) return;
        e.preventDefault();
        big.src = thumb.currentSrc || thumb.src;
        big.alt = thumb.alt;
        big.width = thumb.getAttribute("width") || 720;
        big.height = thumb.getAttribute("height") || 1508;
        const fig = link.closest("figure");
        const caption = fig && fig.querySelector("figcaption");
        cap.textContent = link.dataset.caption || (caption ? caption.innerText : "");
        box.showModal();
      });
    });
    box.addEventListener("click", (e) => {
      if (e.target === box || e.target.classList.contains("lightbox-body")) box.close();
    });
  }
})();
