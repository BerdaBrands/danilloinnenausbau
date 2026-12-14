(function () {
  "use strict";

  /* ---------- Language switch (DE / EN) ---------- */
  var nodes = document.querySelectorAll("[data-i18n]");
  var phNodes = document.querySelectorAll("[data-i18n-ph]");
  var LANG_KEY = "danillo-lang";

  // Take the German text straight from the page, so it is written only once.
  nodes.forEach(function (el) {
    var key = el.getAttribute("data-i18n");
    if (!(key in I18N.de)) I18N.de[key] = el.innerHTML.trim();
  });

  function t(key, lang) {
    var dict = I18N[lang] || I18N.de;
    return dict[key] != null ? dict[key] : I18N.de[key];
  }

  function setLang(lang) {
    if (!I18N[lang]) lang = "de";
    nodes.forEach(function (el) { el.innerHTML = t(el.getAttribute("data-i18n"), lang); });
    phNodes.forEach(function (el) { el.placeholder = t(el.getAttribute("data-i18n-ph"), lang); });
    document.documentElement.lang = lang;
    document.title = t("meta.title", lang);
    document.querySelectorAll(".lang__btn").forEach(function (b) {
      var on = b.dataset.lang === lang;
      b.classList.toggle("is-active", on);
      b.setAttribute("aria-pressed", on);
    });
    try { localStorage.setItem(LANG_KEY, lang); } catch (e) {}
    currentLang = lang;
    if (typeof updateThemeLabel === "function") updateThemeLabel();
  }

  var currentLang = "de";
  var saved = null;
  try { saved = localStorage.getItem(LANG_KEY); } catch (e) {}
  var urlLang = new URLSearchParams(location.search).get("lang");
  setLang(urlLang || saved || "de");

  document.querySelectorAll(".lang__btn").forEach(function (b) {
    b.addEventListener("click", function () { setLang(b.dataset.lang); });
  });

  /* ---------- Light / dark theme ---------- */
  // The starting theme is set by the small script in <head> (saved choice, else device setting).
  var THEME_KEY = "danillo-theme";
  var root = document.documentElement;
  var themeBtn = document.getElementById("themeToggle");

  function updateThemeLabel() {
    if (!themeBtn) return;
    var isDark = root.getAttribute("data-theme") === "dark";
    var label = t(isDark ? "theme.light" : "theme.dark", currentLang);
    themeBtn.setAttribute("aria-label", label);
    themeBtn.setAttribute("title", label);
    themeBtn.setAttribute("aria-pressed", isDark);
  }
  function setTheme(theme, save) {
    root.setAttribute("data-theme", theme);
    if (save) { try { localStorage.setItem(THEME_KEY, theme); } catch (e) {} }
    updateThemeLabel();
  }
  themeBtn.addEventListener("click", function () {
    setTheme(root.getAttribute("data-theme") === "dark" ? "light" : "dark", true);
  });
  // Follow the device setting live, until the visitor picks a theme themselves.
  var mq = window.matchMedia("(prefers-color-scheme: dark)");
  var onSystemChange = function (e) {
    var saved = null;
    try { saved = localStorage.getItem(THEME_KEY); } catch (err) {}
    if (!saved) setTheme(e.matches ? "dark" : "light", false);
  };
  if (mq.addEventListener) mq.addEventListener("change", onSystemChange);
  updateThemeLabel();

  /* ---------- Header ---------- */
  var header = document.querySelector(".header");
  function onScroll() { header.classList.toggle("is-scrolled", window.scrollY > 10); }
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  var burger = document.getElementById("burger");
  var nav = document.getElementById("nav");
  burger.addEventListener("click", function () {
    var open = nav.classList.toggle("is-open");
    burger.classList.toggle("is-open", open);
    burger.setAttribute("aria-expanded", open);
  });
  nav.querySelectorAll("a").forEach(function (a) {
    a.addEventListener("click", function () {
      nav.classList.remove("is-open");
      burger.classList.remove("is-open");
      burger.setAttribute("aria-expanded", "false");
    });
  });

  // Highlight the nav link of the section in view
  var links = document.querySelectorAll(".nav__link");
  var sections = Array.prototype.map.call(links, function (l) {
    var id = l.getAttribute("href");
    return id === "#top" ? document.querySelector(".hero") : document.querySelector(id);
  });
  var spy = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      if (!e.isIntersecting) return;
      var i = sections.indexOf(e.target);
      links.forEach(function (l, j) { l.classList.toggle("is-active", i === j); });
    });
  }, { rootMargin: "-45% 0px -50% 0px" });
  sections.forEach(function (s) { if (s) spy.observe(s); });

  /* ---------- Hero slider ---------- */
  var slider = document.getElementById("slider");
  var slides = slider.querySelectorAll(".slide");
  var dotsWrap = slider.querySelector(".slider__dots");
  var idx = 0, timer;

  slides.forEach(function (_, i) {
    var d = document.createElement("button");
    d.setAttribute("aria-label", "Slide " + (i + 1));
    d.addEventListener("click", function () { go(i); restart(); });
    dotsWrap.appendChild(d);
  });
  var dots = dotsWrap.querySelectorAll("button");

  function go(i) {
    idx = (i + slides.length) % slides.length;
    slides.forEach(function (s, j) { s.classList.toggle("is-active", j === idx); });
    dots.forEach(function (d, j) { d.classList.toggle("is-active", j === idx); });
  }
  function restart() { clearInterval(timer); timer = setInterval(function () { go(idx + 1); }, 6500); }
  slider.querySelector(".slider__arrow--prev").addEventListener("click", function () { go(idx - 1); restart(); });
  slider.querySelector(".slider__arrow--next").addEventListener("click", function () { go(idx + 1); restart(); });

  var touchX = null;
  slider.addEventListener("touchstart", function (e) { touchX = e.touches[0].clientX; }, { passive: true });
  slider.addEventListener("touchend", function (e) {
    if (touchX === null) return;
    var dx = e.changedTouches[0].clientX - touchX;
    if (Math.abs(dx) > 50) { go(idx + (dx < 0 ? 1 : -1)); restart(); }
    touchX = null;
  });
  go(0); restart();

  /* ---------- Service "Anfragen" links preselect the form ---------- */
  var select = document.getElementById("serviceSelect");
  document.querySelectorAll("[data-service]").forEach(function (a) {
    a.addEventListener("click", function () { select.value = a.dataset.service; });
  });

  /* ---------- Contact form → opens email app ---------- */
  var form = document.getElementById("contactForm");
  form.addEventListener("submit", function (e) {
    e.preventDefault();
    var f = form.elements, ok = true;
    ["name", "email", "message"].forEach(function (n) {
      var bad = !f[n].value.trim() || (n === "email" && !/^\S+@\S+\.\S+$/.test(f[n].value));
      f[n].classList.toggle("is-invalid", bad);
      if (bad) ok = false;
    });
    if (!ok) { alert(t("form.err", currentLang)); return; }

    var serviceText = select.options[select.selectedIndex].textContent;
    var body = [
      "Name: " + f.name.value,
      "Telefon / Phone: " + (f.phone.value || "-"),
      "E-Mail: " + f.email.value,
      "Leistung / Service: " + serviceText,
      "",
      f.message.value
    ].join("\n");
    window.location.href = "mailto:info@danillo-innenausbau.de?subject=" +
      encodeURIComponent(t("mail.subject", currentLang) + " – " + serviceText) +
      "&body=" + encodeURIComponent(body);
  });

  /* ---------- Reveal on scroll ---------- */
  var revealEls = document.querySelectorAll(".section__head, .why__item, .svc, .step, .proj, .about__media, .about__text, .faq__item, .form, .contact__info");
  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      if (e.isIntersecting) { e.target.classList.add("is-visible"); io.unobserve(e.target); }
    });
  }, { threshold: 0.12 });
  revealEls.forEach(function (el, i) {
    el.classList.add("reveal");
    el.style.transitionDelay = (i % 3) * 80 + "ms";
    io.observe(el);
  });

  document.getElementById("year").textContent = new Date().getFullYear();
})();
