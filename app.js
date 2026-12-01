(() => {
  const PROGRESS_KEY = "leonida-progress";
  const PREFS_KEY = "leonida-prefs";

  const $ = (id) => document.getElementById(id);
  const main = $("main");

  const load = (key, fallback) => {
    try { return JSON.parse(localStorage.getItem(key)) || fallback; }
    catch { return fallback; }
  };
  const save = (key, value) => {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* opslag niet beschikbaar */ }
  };

  let content = null;
  let progress = load(PROGRESS_KEY, {});
  let prefs = Object.assign({ chapter: null, onlyMissable: false, hideDone: false, open: {}, showSpoilers: {}, platform: "ps" }, load(PREFS_KEY, {}));
  if (!prefs.open) prefs.open = {};
  if (!prefs.showSpoilers) prefs.showSpoilers = {};
  delete prefs.closed;
  let query = "";

  // ---------- Hulpfuncties ----------
  const keyFor = (chapter, item) => `${chapter.id}:${item.id}`;
  const isChapter = (c) => typeof c.number === "number";
  const isRubric = (c) => !isChapter(c);
  const laterThanUnlocked = (obj) => typeof obj.chapter === "number" && obj.chapter > prefs.unlocked;
  // In rubrieken blijven items uit latere hoofdstukken zichtbaar, maar wazig, tot je spoilers toont.
  const isSpoiler = (chapter, section, item) =>
    isRubric(chapter) && !prefs.showSpoilers[chapter.id] && (laterThanUnlocked(item) || laterThanUnlocked(section));
  const visibleChapters = () => content.chapters.filter((c) => isRubric(c) || c.number <= prefs.unlocked);
  const nextLocked = () => content.chapters.find((c) => isChapter(c) && c.number === prefs.unlocked + 1);
  const currentChapter = () => {
    const vis = visibleChapters();
    return vis.find((c) => c.id === prefs.chapter) || vis[0];
  };

  // Knoppen: in de inhoud staan PlayStation-namen tussen accolades, bv. {square} of {R2}.
  const BUTTONS = {
    ps:   { square: ["□", "Vierkant"], cross: ["✕", "Kruis"], circle: ["○", "Cirkel"], triangle: ["△", "Driehoek"],
            L1: ["L1"], R1: ["R1"], L2: ["L2"], R2: ["R2"], L3: ["L3"], R3: ["R3"] },
    xbox: { square: ["X"], cross: ["A"], circle: ["B"], triangle: ["Y"],
            L1: ["LB"], R1: ["RB"], L2: ["LT"], R2: ["RT"], L3: ["LS"], R3: ["RS"] },
  };
  function rich(text) {
    const frag = document.createDocumentFragment();
    const platform = prefs.platform === "xbox" ? "xbox" : "ps";
    let last = 0;
    for (const m of String(text).matchAll(/\{(square|cross|circle|triangle|L1|R1|L2|R2|L3|R3)\}/g)) {
      if (m.index > last) frag.append(text.slice(last, m.index));
      const [label, name] = BUTTONS[platform][m[1]];
      const kbd = document.createElement("kbd");
      kbd.className = `btn btn-${platform} btn-${m[1].toLowerCase()}`;
      kbd.textContent = label;
      kbd.setAttribute("aria-label", name || label);
      frag.append(kbd);
      last = m.index + m[0].length;
    }
    if (last < text.length) frag.append(text.slice(last));
    return frag;
  }

  function el(tag, attrs = {}, children = []) {
    const node = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs)) {
      if (k === "class") node.className = v;
      else if (k === "text") node.textContent = v;
      else if (v !== false && v != null) node.setAttribute(k, v === true ? "" : v);
    }
    for (const child of [].concat(children)) if (child) node.append(child);
    return node;
  }

  // Spoilerbescherming: bij het eerste gebruik zijn alleen hoofdstukken zichtbaar
  // waarin je al iets hebt afgevinkt (minstens Hoofdstuk 1).
  function initUnlocked() {
    if (typeof prefs.unlocked === "number") return;
    let n = 1;
    for (const c of content.chapters) {
      if (isChapter(c) && Object.keys(progress).some((k) => k.startsWith(`${c.id}:`))) n = Math.max(n, c.number);
    }
    prefs.unlocked = n;
    save(PREFS_KEY, prefs);
  }


  function countChapter(chapter) {
    let total = 0, done = 0;
    for (const s of chapter.sections) {
      if (s.info) continue;
      for (const item of s.items) {
        total++;
        if (progress[keyFor(chapter, item)]) done++;
      }
    }
    return { total, done };
  }

  // ---------- Kop ----------
  function renderHeader() {
    const chapter = currentChapter();
    const vis = visibleChapters();
    const tabButton = (c) => {
      const b = el("button", { type: "button", text: c.title, "aria-current": c.id === chapter.id ? "true" : "false" });
      b.addEventListener("click", () => { prefs.chapter = c.id; save(PREFS_KEY, prefs); render(); });
      return b;
    };
    const tabs = vis.filter(isChapter).map(tabButton);
    const next = nextLocked();
    if (next) {
      const lock = el("button", { type: "button", class: "locked", text: `🔒 ${next.title}` });
      lock.addEventListener("click", () => {
        const ok = confirm(`Ben je al aan ${next.title} begonnen?\n\nDan wordt dit hoofdstuk zichtbaar, met missienamen en details die het verhaal kunnen verklappen.`);
        if (!ok) return;
        prefs.unlocked = next.number;
        prefs.chapter = next.id;
        save(PREFS_KEY, prefs);
        render();
      });
      tabs.push(lock);
    }
    tabs.push(...vis.filter(isRubric).map(tabButton));
    $("chapterTabs").replaceChildren(...tabs);

    $("chapterSub").textContent = chapter.subtitle || "";
    const rubric = isRubric(chapter);
    $("onlyMissable").hidden = rubric;
    const hasSpoilerItems = chapter.sections.some((sec) =>
      typeof sec.chapter === "number" || sec.items.some((i) => typeof i.chapter === "number"));
    const hasCheckables = chapter.sections.some((sec) => !sec.info && sec.items.length);
    $("showSpoilers").hidden = !rubric || !hasSpoilerItems;
    $("hideDone").hidden = !hasCheckables;
    $("resetChapter").hidden = !hasCheckables;
    $("platformSwitch").hidden = !chapter.platformSwitch;
    for (const b of $("platformSwitch").querySelectorAll("button")) {
      b.setAttribute("aria-checked", String(b.dataset.platform === (prefs.platform === "xbox" ? "xbox" : "ps")));
    }
    $("showSpoilers").setAttribute("aria-pressed", String(!!prefs.showSpoilers[chapter.id]));
    $("resetChapter").textContent = rubric ? "Vinkjes van deze rubriek wissen" : "Vinkjes van dit hoofdstuk wissen";
    const { total, done } = countChapter(chapter);
    $("progressText").textContent = total ? `${done} van ${total} afgevinkt` : "";
    $("horizonFill").style.width = total ? `${(done / total) * 100}%` : "0%";

    $("spoilerNote").textContent = prefs.unlocked > 1
      ? `Spoilerbescherming: hoofdstuk 1 tot en met ${prefs.unlocked} zichtbaar.`
      : "Spoilerbescherming: alleen Hoofdstuk 1 zichtbaar.";
    $("relock").hidden = prefs.unlocked <= 1;
  }

  // ---------- Items en secties ----------
  function matches(item) {
    if (!query) return true;
    return `${item.title} ${item.text || ""}`.toLowerCase().includes(query);
  }

  function renderItem(chapter, section, item) {
    const done = !!progress[keyFor(chapter, item)];
    const spoiler = isSpoiler(chapter, section, item);
    const fromChapter = typeof item.chapter === "number" ? item.chapter : section.chapter;
    const hidden = spoiler ? { "aria-hidden": "true" } : {};
    const textBits = [
      spoiler ? el("span", { class: "visually-hidden", text: "Verborgen spoiler." }) : null,
      el("span", { class: "item-title", ...hidden }, rich(item.title)),
      item.text ? el("span", { class: "item-text", ...hidden }, rich(item.text)) : null,
      item.image ? el("img", { src: item.image, alt: spoiler ? "" : (item.imageAlt || ""), loading: "lazy", ...hidden }) : null,
      isRubric(chapter) && typeof fromChapter === "number"
        ? el("span", { class: `item-meta${spoiler ? " is-spoiler" : ""}`, text: spoiler ? `Spoiler · vanaf hoofdstuk ${fromChapter}` : `Vanaf hoofdstuk ${fromChapter}` })
        : null,
      item.missable && !section.info && !spoiler ? el("span", { class: "item-tag", text: isRubric(chapter) ? "Kun je missen" : "Verdwijnt na dit hoofdstuk" }) : null,
    ];

    if (section.info) return el("li", { class: `item${spoiler ? " spoiler" : ""}` }, el("div", {}, textBits));

    const box = el("input", { type: "checkbox", disabled: spoiler, "aria-label": spoiler ? "Verborgen spoiler" : null });
    box.checked = done;
    const li = el("li", { class: `item${item.missable && !spoiler ? " missable" : ""}${done ? " done" : ""}${spoiler ? " spoiler" : ""}` },
      el("label", {}, [box, el("span", {}, textBits)]));
    box.addEventListener("change", () => {
      const k = keyFor(chapter, item);
      if (box.checked) progress[k] = true; else delete progress[k];
      save(PROGRESS_KEY, progress);
      if (prefs.hideDone) render();
      else { li.classList.toggle("done", box.checked); renderHeader(); updateCounts(); }
    });
    return li;
  }

  function filterItems(chapter, section) {
    const onlyMissable = prefs.onlyMissable && isChapter(chapter);
    return section.items.filter((item) => {
      if (!matches(item)) return false;
      if (section.info) return !onlyMissable || !!query;
      if (onlyMissable && !item.missable) return false;
      if (prefs.hideDone && progress[keyFor(chapter, item)]) return false;
      return true;
    });
  }

  function renderSection(chapter, section, items, title) {
    const openKey = `${chapter.id}:${section.id}`;
    const details = el("details", { class: `section${section.info ? " info" : ""}`, open: query ? true : !!prefs.open[openKey] });
    details.addEventListener("toggle", () => {
      if (query) return;
      if (details.open) prefs.open[openKey] = true; else delete prefs.open[openKey];
      save(PREFS_KEY, prefs);
    });
    const kids = [el("h2", { class: "section-title", text: title })];
    if (!section.info) kids.push(el("span", { class: "section-count", "data-count": openKey }));
    details.append(el("summary", {}, kids));
    details.append(el("ul", { class: "items" }, items.map((i) => renderItem(chapter, section, i))));
    return details;
  }

  function updateCounts() {
    for (const chapter of content.chapters) {
      for (const s of chapter.sections) {
        if (s.info) continue;
        const counter = main.querySelector(`[data-count="${chapter.id}:${s.id}"]`);
        if (!counter) continue;
        const items = s.items;
        const done = items.filter((i) => progress[keyFor(chapter, i)]).length;
        counter.textContent = `${done}/${items.length}`;
        counter.classList.toggle("complete", items.length > 0 && done === items.length);
      }
    }
  }

  // ---------- Weergave ----------
  function render() {
    if (!content) return;
    renderHeader();
    const frag = document.createDocumentFragment();
    let shown = 0;

    if (query) {
      // Zoeken in de hele gids (alleen ontgrendelde hoofdstukken)
      for (const chapter of visibleChapters()) {
        for (const section of chapter.sections) {
          const items = filterItems(chapter, section);
          if (!items.length) continue;
          shown += items.length;
          frag.append(renderSection(chapter, section, items, `${chapter.title} · ${section.title}`));
        }
      }
    } else {
      const chapter = currentChapter();
      for (const section of chapter.sections) {
        const items = filterItems(chapter, section);
        if (!items.length) continue;
        shown += items.length;
        frag.append(renderSection(chapter, section, items, section.title));
      }
    }

    main.replaceChildren(frag);
    if (!shown) {
      const chapter = currentChapter();
      const msg = query
        ? `Niets gevonden voor “${query}” in de hele gids. Probeer een ander woord.`
        : prefs.hideDone ? "Alles hier is afgevinkt. Zet “Verberg afgevinkt” uit om alles weer te zien."
        : isRubric(chapter) ? "Deze rubriek heeft nog geen inhoud." : "Dit hoofdstuk heeft nog geen inhoud.";
      main.append(el("p", { class: "empty", text: msg }));
    }
    updateCounts();
  }

  function renderLinks() {
    const nav = $("topLinks");
    const links = Array.isArray(content.links) ? content.links.filter((l) => l && l.url && l.label) : [];
    nav.replaceChildren(...links.map((l) => el("a", { href: l.url, target: "_blank", rel: "noopener", text: l.label })));
    nav.hidden = !links.length;
  }

  function setupControls() {
    const bindToggle = (id, prop) => {
      const b = $(id);
      b.setAttribute("aria-pressed", String(prefs[prop]));
      b.addEventListener("click", () => {
        prefs[prop] = !prefs[prop];
        b.setAttribute("aria-pressed", String(prefs[prop]));
        save(PREFS_KEY, prefs);
        render();
      });
    };
    bindToggle("onlyMissable", "onlyMissable");
    bindToggle("hideDone", "hideDone");

    for (const b of $("platformSwitch").querySelectorAll("button")) {
      b.addEventListener("click", () => {
        prefs.platform = b.dataset.platform;
        save(PREFS_KEY, prefs);
        render();
      });
    }

    $("showSpoilers").addEventListener("click", () => {
      if (!content) return;
      const chapter = currentChapter();
      prefs.showSpoilers[chapter.id] = !prefs.showSpoilers[chapter.id];
      if (!prefs.showSpoilers[chapter.id]) delete prefs.showSpoilers[chapter.id];
      save(PREFS_KEY, prefs);
      render();
    });

    $("search").addEventListener("input", (e) => {
      query = e.target.value.trim().toLowerCase();
      render();
    });

    $("resetChapter").addEventListener("click", () => {
      if (!content) return;
      const chapter = currentChapter();
      if (!confirm(`Alle vinkjes van ${chapter.title} wissen?`)) return;
      for (const k of Object.keys(progress)) if (k.startsWith(`${chapter.id}:`)) delete progress[k];
      save(PROGRESS_KEY, progress);
      render();
    });

    $("relock").addEventListener("click", () => {
      if (!confirm("Alleen Hoofdstuk 1 nog tonen? Je vinkjes blijven bewaard.")) return;
      prefs.unlocked = 1;
      save(PREFS_KEY, prefs);
      render();
    });

    const syncOnline = () => { $("offlineNote").hidden = navigator.onLine; };
    window.addEventListener("online", syncOnline);
    window.addEventListener("offline", syncOnline);
    syncOnline();
  }

  async function loadContent() {
    try {
      const res = await fetch("content.json", { cache: "no-cache" });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      content = await res.json();
      if (!Array.isArray(content.chapters) || !content.chapters.length) throw new Error("geen hoofdstukken");
      if (content.updated) $("updated").textContent = `Inhoud bijgewerkt op ${content.updated}`;
      initUnlocked();
      renderLinks();
      render();
    } catch (err) {
      main.replaceChildren(el("p", { class: "empty",
        text: `De gids kon niet geladen worden (${err.message}). Controleer of content.json geldige JSON is en herlaad de pagina.` }));
    }
  }

  // Uitnodiging om de gids als app te installeren
  function setupInstall() {
    const box = $("installBox"), btn = $("installBtn"), help = $("installHelp");
    const standalone = window.matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;
    if (standalone || prefs.installDismissed) return;
    const isIOS = /iphone|ipad|ipod/i.test(navigator.userAgent) ||
      (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
    let deferred = null;

    window.addEventListener("beforeinstallprompt", (e) => {
      e.preventDefault();
      deferred = e;
      box.hidden = false;
    });
    if (isIOS) box.hidden = false;

    btn.addEventListener("click", async () => {
      if (deferred) {
        deferred.prompt();
        const { outcome } = await deferred.userChoice;
        deferred = null;
        if (outcome === "accepted") box.hidden = true;
      } else if (isIOS) {
        help.textContent = "Tik op de deelknop (het vierkantje met de pijl omhoog) en kies ‘Zet op beginscherm’.";
        help.hidden = false;
      }
    });
    window.addEventListener("appinstalled", () => { box.hidden = true; });
    $("installClose").addEventListener("click", () => {
      box.hidden = true;
      prefs.installDismissed = true;
      save(PREFS_KEY, prefs);
    });
  }

  setupInstall();
  setupControls();
  loadContent();

  if ("serviceWorker" in navigator) {
    window.addEventListener("load", () => {
      navigator.serviceWorker.register("sw.js").catch(() => {});
    });
  }
})();
