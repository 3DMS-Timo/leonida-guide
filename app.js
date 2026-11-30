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
  let prefs = Object.assign({ chapter: null, onlyMissable: false, hideDone: false, open: {} }, load(PREFS_KEY, {}));
  if (!prefs.open) prefs.open = {};
  delete prefs.closed;
  let query = "";

  const keyFor = (chapter, item) => `${chapter.id}:${item.id}`;
  const currentChapter = () =>
    content.chapters.find((c) => c.id === prefs.chapter) || content.chapters[0];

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

  function renderHeader() {
    const chapter = currentChapter();
    const tabs = $("chapterTabs");
    tabs.replaceChildren(
      ...content.chapters.map((c) => {
        const b = el("button", { type: "button", text: c.title, "aria-current": c.id === chapter.id ? "true" : "false" });
        b.addEventListener("click", () => {
          prefs.chapter = c.id; save(PREFS_KEY, prefs); render();
        });
        return b;
      })
    );
    $("chapterSub").textContent = chapter.subtitle || "";
    const isTips = chapter.kind === "tips";
    $("onlyMissable").hidden = isTips;
    $("search").placeholder = isTips ? "Zoek in deze rubriek" : "Zoek in dit hoofdstuk";
    $("resetChapter").textContent = isTips ? "Vinkjes van deze rubriek wissen" : "Vinkjes van dit hoofdstuk wissen";
    const { total, done } = countChapter(chapter);
    $("progressText").textContent = total ? `${done} van ${total} afgevinkt` : "";
    $("horizonFill").style.width = total ? `${(done / total) * 100}%` : "0%";
  }

  function matches(item) {
    if (!query) return true;
    const hay = `${item.title} ${item.text || ""}`.toLowerCase();
    return hay.includes(query);
  }

  function renderItem(chapter, section, item) {
    const done = !!progress[keyFor(chapter, item)];
    const textBits = [
      el("span", { class: "item-title", text: item.title }),
      item.text ? el("span", { class: "item-text", text: item.text }) : null,
      item.image ? el("img", { src: item.image, alt: item.imageAlt || "", loading: "lazy" }) : null,
      item.missable && !section.info ? el("span", { class: "item-tag", text: "Verdwijnt na dit hoofdstuk" }) : null,
    ];

    if (section.info) {
      return el("li", { class: "item" }, el("div", {}, textBits));
    }

    const box = el("input", { type: "checkbox" });
    box.checked = done;
    box.addEventListener("change", () => {
      const k = keyFor(chapter, item);
      if (box.checked) progress[k] = true; else delete progress[k];
      save(PROGRESS_KEY, progress);
      if (prefs.hideDone) render(); else { li.classList.toggle("done", box.checked); renderHeader(); updateCounts(); }
    });
    const li = el("li", { class: `item${item.missable ? " missable" : ""}${done ? " done" : ""}` },
      el("label", {}, [box, el("span", {}, textBits)]));
    return li;
  }

  function updateCounts() {
    const chapter = currentChapter();
    for (const s of chapter.sections) {
      if (s.info) continue;
      const counter = main.querySelector(`[data-count="${s.id}"]`);
      if (!counter) continue;
      const done = s.items.filter((i) => progress[keyFor(chapter, i)]).length;
      counter.textContent = `${done}/${s.items.length}`;
      counter.classList.toggle("complete", done === s.items.length);
    }
  }

  function render() {
    if (!content) return;
    renderHeader();
    const chapter = currentChapter();
    const onlyMissable = prefs.onlyMissable && chapter.kind !== "tips";
    const frag = document.createDocumentFragment();
    let shown = 0;

    for (const section of chapter.sections) {
      const items = section.items.filter((item) => {
        if (!matches(item)) return false;
        if (section.info) return !onlyMissable || !!query;
        if (onlyMissable && !item.missable) return false;
        if (prefs.hideDone && progress[keyFor(chapter, item)]) return false;
        return true;
      });
      if (!items.length) continue;
      shown += items.length;

      const openKey = `${chapter.id}:${section.id}`;
      const details = el("details", { class: `section${section.info ? " info" : ""}`, open: query ? true : !!prefs.open[openKey] });
      details.addEventListener("toggle", () => {
        if (query) return;
        if (details.open) prefs.open[openKey] = true; else delete prefs.open[openKey];
        save(PREFS_KEY, prefs);
      });

      const summaryKids = [el("h2", { class: "section-title", text: section.title })];
      if (!section.info) summaryKids.push(el("span", { class: "section-count", "data-count": section.id }));
      details.append(el("summary", {}, summaryKids));
      details.append(el("ul", { class: "items" }, items.map((i) => renderItem(chapter, section, i))));
      frag.append(details);
    }

    main.replaceChildren(frag);
    if (!shown) {
      const msg = query
        ? `Niets gevonden voor “${query}”. Probeer een ander woord.`
        : prefs.hideDone ? "Alles hier is afgevinkt. Zet “Verberg afgevinkt” uit om alles weer te zien."
        : chapter.kind === "tips" ? "Deze rubriek heeft nog geen inhoud." : "Dit hoofdstuk heeft nog geen inhoud.";
      main.append(el("p", { class: "empty", text: msg }));
    }
    updateCounts();
  }

  function renderLinks() {
    const nav = $("topLinks");
    const links = Array.isArray(content.links) ? content.links.filter((l) => l && l.url && l.label) : [];
    nav.replaceChildren(...links.map((l) =>
      el("a", { href: l.url, target: "_blank", rel: "noopener", text: l.label })));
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
      renderLinks();
      render();
    } catch (err) {
      main.replaceChildren(el("p", { class: "empty",
        text: `De gids kon niet geladen worden (${err.message}). Controleer of content.json geldige JSON is en herlaad de pagina.` }));
    }
  }

  setupControls();
  loadContent();

  if ("serviceWorker" in navigator) {
    window.addEventListener("load", () => {
      navigator.serviceWorker.register("sw.js").catch(() => {});
    });
  }
})();
