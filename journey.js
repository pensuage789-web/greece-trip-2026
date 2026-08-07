(function () {
  "use strict";

  const storage = {
    get(key, fallback) {
      try { return JSON.parse(localStorage.getItem(key)) ?? fallback; }
      catch (_) { return fallback; }
    },
    set(key, value) {
      try { localStorage.setItem(key, JSON.stringify(value)); }
      catch (_) { /* local files can disable storage; the page still works */ }
    }
  };

  const root = document.documentElement;
  const themeButton = document.querySelector("[data-theme-toggle]");
  const savedTheme = storage.get("greece-theme", null);
  const preferredNight = window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches;
  root.dataset.theme = savedTheme || (preferredNight ? "night" : "day");

  function refreshThemeLabel() {
    if (!themeButton) return;
    const night = root.dataset.theme === "night";
    themeButton.setAttribute("aria-label", night ? "切换为日间模式" : "切换为夜间模式");
    themeButton.textContent = night ? "☀" : "☾";
  }
  refreshThemeLabel();
  themeButton?.addEventListener("click", () => {
    root.dataset.theme = root.dataset.theme === "night" ? "day" : "night";
    storage.set("greece-theme", root.dataset.theme);
    refreshThemeLabel();
  });

  const navToggle = document.querySelector("[data-nav-toggle]");
  const nav = document.querySelector("[data-nav]");
  navToggle?.addEventListener("click", () => {
    const open = nav?.classList.toggle("is-open") || false;
    navToggle.setAttribute("aria-expanded", String(open));
    navToggle.setAttribute("aria-label", open ? "关闭导航" : "打开导航");
  });
  nav?.querySelectorAll("a").forEach(link => link.addEventListener("click", () => {
    nav.classList.remove("is-open");
    navToggle?.setAttribute("aria-expanded", "false");
    navToggle?.setAttribute("aria-label", "打开导航");
  }));

  const countdown = document.querySelector("[data-countdown]");
  if (countdown) {
    const departure = new Date("2026-10-01T02:40:00+08:00");
    const arrivalHome = new Date("2026-10-09T05:00:00+08:00");
    const now = new Date();
    if (now < departure) {
      const days = Math.ceil((departure - now) / 86400000);
      countdown.textContent = `${days} 天`;
      countdown.previousElementSibling.textContent = "距离出发";
    } else if (now < arrivalHome) {
      const parts = Object.fromEntries(new Intl.DateTimeFormat("en-US", {
        timeZone: "Europe/Athens",
        year: "numeric",
        month: "2-digit",
        day: "2-digit"
      }).formatToParts(now).filter(part => part.type !== "literal").map(part => [part.type, Number(part.value)]));
      const greekCalendarDay = Math.floor((Date.UTC(parts.year, parts.month - 1, parts.day) - Date.UTC(2026, 9, 1)) / 86400000) + 1;
      countdown.textContent = `旅途 D${Math.min(9, Math.max(1, greekCalendarDay))}`;
      countdown.previousElementSibling.textContent = "Aegean time";
    } else {
      countdown.textContent = "已归档";
      countdown.previousElementSibling.textContent = "旅程状态";
    }
  }

  document.querySelectorAll(".day-toggle").forEach(button => {
    button.addEventListener("click", () => {
      const panel = document.getElementById(button.getAttribute("aria-controls"));
      if (!panel) return;
      const expanded = button.getAttribute("aria-expanded") === "true";
      button.setAttribute("aria-expanded", String(!expanded));
      panel.hidden = expanded;
    });
  });

  document.querySelectorAll("[data-filter]").forEach(button => {
    button.setAttribute("aria-pressed", String(button.classList.contains("is-active")));
    button.addEventListener("click", () => {
      document.querySelectorAll("[data-filter]").forEach(item => {
        item.classList.remove("is-active");
        item.setAttribute("aria-pressed", "false");
      });
      button.classList.add("is-active");
      button.setAttribute("aria-pressed", "true");
      const filter = button.dataset.filter;
      document.querySelectorAll(".day-card").forEach(card => {
        const tags = (card.dataset.tags || "").split(" ");
        card.classList.toggle("is-filtered", filter !== "all" && !tags.includes(filter));
      });
    });
  });

  const savedDays = storage.get("greece-saved-days", []);
  document.querySelectorAll(".save-button").forEach(button => {
    const id = button.dataset.save;
    const sync = () => {
      const active = savedDays.includes(id);
      button.classList.toggle("is-saved", active);
      button.setAttribute("aria-pressed", String(active));
      button.setAttribute("aria-label", active ? "取消收藏这一天" : "收藏这一天");
      button.textContent = active ? "♥" : "♡";
    };
    sync();
    button.addEventListener("click", () => {
      const index = savedDays.indexOf(id);
      if (index >= 0) savedDays.splice(index, 1); else savedDays.push(id);
      storage.set("greece-saved-days", savedDays);
      sync();
    });
  });

  const lightbox = document.querySelector("#photo-lightbox");
  const lightboxImage = lightbox?.querySelector("img");
  const lightboxCaption = lightbox?.querySelector("[data-lightbox-caption]");
  const lightboxCredit = lightbox?.querySelector("[data-lightbox-credit]");
  document.querySelectorAll(".photo-button").forEach(button => {
    button.addEventListener("click", () => {
      if (!lightbox || !lightboxImage) return;
      const image = button.querySelector("img");
      lightboxImage.src = image.src;
      lightboxImage.alt = image.alt;
      lightboxCaption.textContent = button.dataset.caption || image.alt;
      lightboxCredit.textContent = button.dataset.credit || "";
      if (typeof lightbox.showModal === "function") lightbox.showModal();
    });
  });
  lightbox?.querySelector("[data-lightbox-close]")?.addEventListener("click", () => lightbox.close());
  lightbox?.addEventListener("click", event => { if (event.target === lightbox) lightbox.close(); });

  document.querySelectorAll("[data-copy]").forEach(button => {
    button.addEventListener("click", async () => {
      const text = button.dataset.copy;
      try { await navigator.clipboard.writeText(text); }
      catch (_) {
        const area = document.createElement("textarea");
        area.value = text; document.body.appendChild(area); area.select(); document.execCommand("copy"); area.remove();
      }
      const old = button.textContent;
      button.textContent = "已复制";
      setTimeout(() => { button.textContent = old; }, 1200);
    });
  });

  document.querySelectorAll("[data-route-tab]").forEach(button => {
    button.setAttribute("aria-pressed", String(button.classList.contains("is-active")));
    button.addEventListener("click", () => {
      const group = button.closest("[data-route-tabs]");
      if (!group) return;
      group.querySelectorAll("[data-route-tab]").forEach(tab => {
        tab.classList.remove("is-active");
        tab.setAttribute("aria-pressed", "false");
      });
      group.querySelectorAll("[data-route-panel]").forEach(panel => { panel.hidden = true; });
      button.classList.add("is-active");
      button.setAttribute("aria-pressed", "true");
      const panel = group.querySelector(`#${button.dataset.routeTab}`);
      if (panel) panel.hidden = false;
    });
  });

  const checks = Array.from(document.querySelectorAll(".journey-check input[type='checkbox'][data-check]"));
  if (checks.length) {
    const state = storage.get("greece-checklist-v1", {});
    checks.forEach(box => { box.checked = Boolean(state[box.dataset.check]); });
    const update = () => {
      checks.forEach(box => { state[box.dataset.check] = box.checked; });
      storage.set("greece-checklist-v1", state);
      const done = checks.filter(box => box.checked).length;
      const percent = Math.round((done / checks.length) * 100);
      const counter = document.querySelector("[data-check-count]");
      const ring = document.querySelector("[data-progress-ring]");
      if (counter) counter.textContent = `${done}/${checks.length}`;
      if (ring) {
        ring.style.setProperty("--progress", `${percent * 3.6}deg`);
        const value = ring.querySelector("strong");
        if (value) value.textContent = `${percent}%`;
      }
    };
    checks.forEach(box => box.addEventListener("change", update));
    update();
  }

  const budgetInputs = Array.from(document.querySelectorAll(".budget-input[data-currency]"));
  if (budgetInputs.length) {
    const savedBudget = storage.get("greece-budget-v1", {});
    budgetInputs.forEach(input => {
      if (savedBudget[input.name] !== undefined) input.value = savedBudget[input.name];
    });
    const updateBudget = () => {
      const totals = { CNY: 0, EUR: 0, USD: 0 };
      budgetInputs.forEach(input => {
        savedBudget[input.name] = input.value;
        if (input.dataset.count !== "false") totals[input.dataset.currency] += Number(input.value) || 0;
      });
      storage.set("greece-budget-v1", savedBudget);
      Object.entries(totals).forEach(([currency, value]) => {
        const output = document.querySelector(`[data-total='${currency}']`);
        if (output) output.textContent = new Intl.NumberFormat("zh-CN", { maximumFractionDigits: 2 }).format(value);
      });
    };
    budgetInputs.forEach(input => input.addEventListener("input", updateBudget));
    updateBudget();
  }

  document.querySelectorAll("[data-print]").forEach(button => button.addEventListener("click", () => window.print()));

  const reveals = document.querySelectorAll(".reveal");
  if ("IntersectionObserver" in window) {
    const observer = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) { entry.target.classList.add("is-visible"); observer.unobserve(entry.target); }
      });
    }, { threshold: .08 });
    reveals.forEach(element => observer.observe(element));
  } else {
    reveals.forEach(element => element.classList.add("is-visible"));
  }
})();
