(() => {
  const PROGRESS_KEY = "leonida-progress";
  const PREFS_KEY = "leonida-prefs";
  const OVERVIEW = "voortgang";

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

  // Vinkjes uit de vroegere 100%-sectie van Verzamelobjecten verhuizen naar de rubriek 100%
  const MOVED = {
    "verzamel:v-kaarten": "honderd:h-kaartsets", "verzamel:v-wainK": "honderd:h-wainK",
    "verzamel:v-flamingos": "honderd:h-flamingos", "verzamel:v-onderwater": "honderd:h-onderwater",
    "verzamel:v-lezen": "honderd:h-lezen", "verzamel:v-meditatie": "honderd:h-meditatie",
    "verzamel:v-styles": "honderd:h-styles", "verzamel:v-playlists": "honderd:h-playlists",
    "verzamel:v-bret-decks": "honderd:h-bret", "verzamel:v-basketbal": "honderd:h-basketbal",
    "verzamel:v-stunts": "honderd:h-stunts", "verzamel:v-dieren": "honderd:h-dieren",
    "verzamel:v-voertuigen": "honderd:h-voertuigen", "verzamel:v-wapens": "honderd:h-wapens",
  };
  function migrateProgress() {
    let changed = false;
    for (const [from, to] of Object.entries(MOVED)) {
      if (!(from in progress)) continue;
      if (progress[from] === true) progress[to] = true;
      delete progress[from];
      changed = true;
    }
    if (changed) save(PROGRESS_KEY, progress);
  }
  migrateProgress();
  let prefs = Object.assign(
    { group: null, chapter: null, lastByGroup: {}, onlyMissable: false, hideDone: false, open: {}, showSpoilers: {}, platform: "ps", scheme: "default" },
    load(PREFS_KEY, {})
  );
  for (const k of ["open", "showSpoilers", "lastByGroup"]) if (!prefs[k]) prefs[k] = {};
  delete prefs.closed;
  let query = "";
  delete prefs.lang;

  // ---------- Teksten ----------
  const STR = {
    nl: {
      appName: "Leonida Gids", banner: "Deze gids kan spoilers bevatten", loading: "Gids laden…",
      installText: "Zet de gids op je startscherm. Hij werkt dan als een app, ook offline.",
      installBtn: "Installeer als app", installClose: "Niet meer tonen",
      installIOS: "Tik op de deelknop (het vierkantje met de pijl omhoog) en kies ‘Zet op beginscherm’.",
      search: "Zoeken", searchPh: "Zoek in de hele gids", onlyMissable: "Verdwijnt na hoofdstuk",
      showSpoilers: "Spoilers weergeven", hideDone: "Verberg afgevinkt", offline: "Je bent offline. Je ziet de laatst geladen versie van de gids.",
      resetChapter: "Vinkjes van dit hoofdstuk wissen", resetRubric: "Vinkjes van deze rubriek wissen", relock: "Terugzetten",
      footer: "Onofficiële fangids. Niet verbonden aan Rockstar Games.", updated: "Laatst bijgewerkt:",
      navGroups: "Categorieën", navParts: "Onderdelen", navLinks: "Externe links", controller: "Controller", language: "Taal",
      unlockConfirm: (t) => `Ben je al aan ${t} begonnen?\n\nDan wordt dit hoofdstuk zichtbaar, met missienamen en details die het verhaal kunnen verklappen.`,
      overviewSub: "Je voortgang in de hele gids, en een backup van je vinkjes.",
      progress: (d, t, all) => `${d} van ${t} afgevinkt${all ? " in totaal" : ""}`,
      spoilerAll: (n) => `Spoilerbescherming: hoofdstuk 1 tot en met ${n} zichtbaar.`, spoilerOne: "Spoilerbescherming: alleen Hoofdstuk 1 zichtbaar.",
      metaSpoilerCh: (n) => `Spoiler · vanaf hoofdstuk ${n}`, metaSpoiler: "Spoiler", metaFrom: (n) => `Vanaf hoofdstuk ${n}`,
      hiddenSpoiler: "Verborgen spoiler.", tagRubric: "Kun je missen", tagChapter: "Verdwijnt na dit hoofdstuk",
      lockedNote: "Volgende hoofdstukken zijn nog vergrendeld. Je ontgrendelt ze onder Chapters.",
      goal: (l, d, t) => `${l}: ${d} van ${t}`, target: (t) => `Doel: ${t}`,
      bkTitle: "Backup van je vinkjes",
      bkText: (n) => `Je ${n} vinkjes staan alleen in de browser op dit toestel. Download af en toe een backup, zodat je ze niet kwijtraakt als je van gsm wisselt of je browsergegevens wist.`,
      bkLast: (d, old) => `Laatste backup: ${d}${old ? ". Tijd voor een nieuwe." : "."}`, bkNone: "Je hebt nog geen backup gemaakt.",
      bkExport: "Backup downloaden", bkImport: "Backup terugzetten",
      bkHint: "Terugzetten voegt de vinkjes uit de backup toe aan wat je al hebt. Er gaat niets verloren.",
      importDone: (n) => n ? `${n} vinkjes teruggezet.` : "Alles uit deze backup stond al aangevinkt.",
      importFail: (m) => `Dit bestand kon niet gelezen worden (${m}).`, importBad: "geen backup van de Leonida Gids",
      emptySearch: (q) => `Niets gevonden voor “${q}” in de hele gids. Probeer een ander woord.`,
      emptyDone: "Alles hier is afgevinkt. Zet “Verberg afgevinkt” uit om alles weer te zien.",
      emptyRubric: "Deze rubriek heeft nog geen inhoud.", emptyChapter: "Dit hoofdstuk heeft nog geen inhoud.",
      loadFail: (m) => `De gids kon niet geladen worden (${m}). Controleer of content.json geldige JSON is en herlaad de pagina.`,
      relockConfirm: "Alleen Hoofdstuk 1 nog tonen? Je vinkjes blijven bewaard.", resetConfirm: (t) => `Alle vinkjes van ${t} wissen?`,
      btnNames: { square: "Vierkant", cross: "Kruis", circle: "Cirkel", triangle: "Driehoek" }, locale: "nl-BE",
      scheme: "Besturingsschema", leftStick: "linkerstick", rightStick: "rechterstick",
      imgOpen: (t) => `Afbeelding van ${t} vergroten`, imgCredit: "Afbeelding:", imgFooter: "Afbeeldingen:",
    },
  };
  const T = () => STR.nl;
  // Inhoud is een gewone tekst (oudere bestanden kunnen nog { nl, en } bevatten).
  const L = (v) => (v && typeof v === "object" ? (v.nl ?? "") : (v ?? ""));

  function applyStatic() {
    const t = T();
    document.documentElement.lang = "nl";
    document.title = t.appName;
    renderTitle(t.appName);
    for (const node of document.querySelectorAll("[data-i18n]")) node.textContent = t[node.dataset.i18n];
    for (const node of document.querySelectorAll("[data-i18n-ph]")) node.setAttribute("placeholder", t[node.dataset.i18nPh]);
    for (const node of document.querySelectorAll("[data-i18n-aria]")) node.setAttribute("aria-label", t[node.dataset.i18nAria]);
  }

  // ---------- Neontitel ----------
  // De titel bestaat uit losse letters, zodat ook één "kapotte buis" kan flikkeren.
  const titleEl = document.querySelector("h1");
  function renderTitle(name) {
    if (titleEl.dataset.name === name) return;
    titleEl.dataset.name = name;
    const sr = document.createElement("span");
    sr.className = "visually-hidden";
    sr.textContent = name;
    const neon = document.createElement("span");
    neon.className = "neon";
    neon.setAttribute("aria-hidden", "true");
    let i = 0;
    name.split(" ").forEach((word, wi) => {
      if (wi) neon.append(" ");
      const w = document.createElement("span");
      w.className = "w";
      for (const ch of word) {
        const l = document.createElement("span");
        l.className = "l";
        l.style.setProperty("--i", i++);
        l.textContent = ch;
        w.append(l);
      }
      neon.append(w);
    });
    titleEl.replaceChildren(sr, neon);
  }

  // Af en toe een andere neonstoring, nooit twee keer na elkaar dezelfde.
  const NEON_FX = ["stutter", "buzz", "buzz2", "surge", "wave", "dropout"];
  let neonTimer = null, lastFx = null;
  const rnd = (a, b) => a + Math.random() * (b - a);
  const pick = (list) => list[Math.floor(Math.random() * list.length)];
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

  function runNeonFx(name) {
    const neon = titleEl.querySelector(".neon");
    if (!neon) return;
    const letters = [...neon.querySelectorAll(".l")].filter((l) => l.textContent.trim());
    const words = [...neon.querySelectorAll(".w")];
    let targets = [], cls = `fx-${name}`, dur = 1000;
    if (name === "stutter") {
      targets = [neon]; dur = 900;
    } else if (name === "surge") {
      neon.style.setProperty("--surge", pick(["var(--orange)", "var(--yellow)", "var(--pink)"]));
      targets = [neon]; dur = 2200;
    } else if (name === "buzz") {
      targets = [pick(letters)]; dur = 1800;
    } else if (name === "buzz2") {
      const a = pick(letters);
      const b = pick(letters.filter((l) => l !== a));
      a.classList.add("fx-buzz");
      targets = [b]; cls = "fx-buzz-alt"; dur = 1800;
      setTimeout(() => a.classList.remove("fx-buzz"), dur + 200);
    } else if (name === "wave") {
      const n = letters.length, reverse = Math.random() < 0.5;
      neon.style.setProperty("--step", `${Math.round(rnd(45, 85))}ms`);
      letters.forEach((l, i) => l.style.setProperty("--d", reverse ? n - 1 - i : i));
      targets = letters; dur = 600 + n * 90;
    } else if (name === "dropout") {
      targets = [pick(words)]; dur = 2000;
    }
    for (const t of targets) t.classList.add(cls);
    setTimeout(() => { for (const t of targets) t.classList.remove(cls); }, dur + 200);
  }

  function scheduleNeon(first) {
    clearTimeout(neonTimer);
    neonTimer = setTimeout(() => {
      if (!document.hidden && !reduceMotion.matches) {
        const name = pick(NEON_FX.filter((f) => f !== lastFx));
        lastFx = name;
        runNeonFx(name);
      }
      scheduleNeon(false);
    }, first ? rnd(7000, 14000) : rnd(9000, 28000));
  }
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) clearTimeout(neonTimer); else scheduleNeon(false);
  });

  // ---------- Hulpfuncties ----------
  const keyFor = (chapter, item) => `${chapter.id}:${item.id}`;
  const isChapter = (c) => typeof c.number === "number";
  const isRubric = (c) => !isChapter(c);
  const laterThanUnlocked = (obj) => typeof obj.chapter === "number" && obj.chapter > prefs.unlocked;
  const isSpoiler = (chapter, section, item) =>
    isRubric(chapter) && !prefs.showSpoilers[chapter.id] &&
    ((chapter.spoilerAll && !section.info) || laterThanUnlocked(item) || laterThanUnlocked(section));

  const groupOf = (c) => c.group || (isChapter(c) ? "hoofdstukken" : "info");
  const groups = () => (Array.isArray(content.groups) && content.groups.length ? content.groups : [
    { id: "hoofdstukken", title: "Chapters" }, { id: "verzamelen", title: { en: "Collect", nl: "Verzamelen" } },
    { id: "info", title: "Info & tips" }, { id: OVERVIEW, title: { en: "Progress", nl: "Voortgang" } }]);
  const visibleChapters = () => content.chapters.filter((c) => isRubric(c) || c.number <= prefs.unlocked);
  const chaptersIn = (g) => visibleChapters().filter((c) => groupOf(c) === g);
  const nextLocked = () => content.chapters.find((c) => isChapter(c) && c.number === prefs.unlocked + 1);
  const isOverview = () => prefs.group === OVERVIEW;
  const currentChapter = () => {
    if (isOverview()) return null;
    const list = chaptersIn(prefs.group);
    return list.find((c) => c.id === prefs.chapter) || list[0] || visibleChapters()[0];
  };

  // Knoppen: in de inhoud staan PlayStation-namen tussen accolades, bv. {square} of {R2}.
  const BUTTONS = {
    ps:   { square: ["□"], cross: ["✕"], circle: ["○"], triangle: ["△"],
            L1: ["L1"], R1: ["R1"], L2: ["L2"], R2: ["R2"], L3: ["L3"], R3: ["R3"] },
    xbox: { square: ["X"], cross: ["A"], circle: ["B"], triangle: ["Y"],
            L1: ["LB"], R1: ["RB"], L2: ["LT"], R2: ["RT"], L3: ["LS"], R3: ["RS"] },
  };
  // Vechtacties per besturingsschema, uitgedrukt in PlayStation-knoppen.
  const SCHEMES = {
    default:  { attack: "square", dodge: "cross",  lock: "L2", grab: "R2", run: "L3",    loadout: "L1", move: "leftStick" },
    classic:  { attack: "circle", dodge: "square", lock: "L2", grab: "R2", run: "cross", loadout: "L1", move: "leftStick" },
    lefthand: { attack: "square", dodge: "cross",  lock: "R2", grab: "L2", run: "R3",    loadout: "R1", move: "rightStick" },
  };
  function rich(value) {
    const text = L(value);
    const frag = document.createDocumentFragment();
    const platform = prefs.platform === "xbox" ? "xbox" : "ps";
    let last = 0;
    const scheme = SCHEMES[prefs.scheme] || SCHEMES.default;
    for (const m of String(text).matchAll(/\{(square|cross|circle|triangle|L1|R1|L2|R2|L3|R3|attack|dodge|lock|grab|run|loadout|move)\}/g)) {
      if (m.index > last) frag.append(text.slice(last, m.index));
      last = m.index + m[0].length;
      let key = m[1];
      if (scheme[key]) key = scheme[key];
      if (key === "leftStick" || key === "rightStick") { frag.append(T()[key]); continue; }
      const [label] = BUTTONS[platform][key];
      const name = platform === "ps" ? T().btnNames[key] : null;
      const kbd = document.createElement("kbd");
      kbd.className = `btn btn-${platform} btn-${key.toLowerCase()}`;
      kbd.textContent = label;
      kbd.setAttribute("aria-label", name || label);
      frag.append(kbd);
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
  function initState() {
    if (typeof prefs.unlocked !== "number") {
      let n = 1;
      for (const c of content.chapters) {
        if (isChapter(c) && Object.keys(progress).some((k) => k.startsWith(`${c.id}:`))) n = Math.max(n, c.number);
      }
      prefs.unlocked = n;
    }
    const valid = groups().map((g) => g.id);
    if (!valid.includes(prefs.group)) {
      const sel = content.chapters.find((c) => c.id === prefs.chapter);
      prefs.group = sel ? groupOf(sel) : "hoofdstukken";
    }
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
  function countSections(chapter, ids) {
    let done = 0;
    for (const s of chapter.sections) {
      if (!ids.includes(s.id)) continue;
      for (const item of s.items) if (progress[keyFor(chapter, item)]) done++;
    }
    return done;
  }

  function selectChapter(c) {
    prefs.group = groupOf(c);
    prefs.chapter = c.id;
    prefs.lastByGroup[prefs.group] = c.id;
    save(PREFS_KEY, prefs);
    render();
    window.scrollTo({ top: 0 });
  }

  // ---------- Kop ----------
  function renderHeader() {
    // Categorieën
    $("groupTabs").replaceChildren(...groups().map((g) => {
      const b = el("button", { type: "button", text: L(g.title), "aria-current": prefs.group === g.id ? "true" : "false" });
      b.addEventListener("click", () => {
        prefs.group = g.id;
        if (g.id !== OVERVIEW) prefs.chapter = prefs.lastByGroup[g.id] || (chaptersIn(g.id)[0] || {}).id;
        save(PREFS_KEY, prefs);
        render();
      });
      return b;
    }));

    const chapter = currentChapter();
    const overview = isOverview();

    // Subtabs
    const tabs = [];
    if (!overview) {
      for (const c of chaptersIn(prefs.group)) {
        const b = el("button", { type: "button", text: L(c.title), "aria-current": c.id === chapter.id ? "true" : "false" });
        b.addEventListener("click", () => selectChapter(c));
        tabs.push(b);
      }
      const next = nextLocked();
      if (prefs.group === "hoofdstukken" && next) {
        const lock = el("button", { type: "button", class: "locked", text: `🔒 ${L(next.title)}` });
        lock.addEventListener("click", () => {
          const ok = confirm(T().unlockConfirm(L(next.title)));
          if (!ok) return;
          prefs.unlocked = next.number;
          selectChapter(next);
        });
        tabs.push(lock);
      }
    }
    $("chapterTabs").replaceChildren(...tabs);
    $("chapterTabs").hidden = overview;

    // Ondertitel en voortgang
    let total = 0, done = 0;
    if (overview) {
      for (const c of visibleChapters()) { const r = countChapter(c); total += r.total; done += r.done; }
      $("chapterSub").textContent = T().overviewSub;
    } else {
      ({ total, done } = countChapter(chapter));
      $("chapterSub").textContent = L(chapter.subtitle);
    }
    $("progressText").textContent = total ? T().progress(done, total, overview) : "";
    $("horizonFill").style.width = total ? `${(done / total) * 100}%` : "0%";

    // Werkbalk: alleen knoppen die hier iets doen
    const rubric = !overview && isRubric(chapter);
    const hasSpoilerItems = !overview && (chapter.spoilerAll || chapter.sections.some((sec) =>
      typeof sec.chapter === "number" || sec.items.some((i) => typeof i.chapter === "number")));
    const hasCheckables = !overview && chapter.sections.some((sec) => !sec.info && sec.items.length);
    $("onlyMissable").hidden = overview || rubric;
    $("showSpoilers").hidden = !rubric || !hasSpoilerItems;
    $("showSpoilers").setAttribute("aria-pressed", String(!overview && !!prefs.showSpoilers[chapter.id]));
    $("hideDone").hidden = !hasCheckables;
    $("resetChapter").hidden = !hasCheckables;
    $("resetChapter").textContent = rubric ? T().resetRubric : T().resetChapter;
    // controlSwitch: controller én besturingsschema; platformSwitch: alleen PS/Xbox
    $("platformSwitch").hidden = overview || !(chapter.controlSwitch || chapter.platformSwitch);
    $("schemeSwitch").hidden = overview || !chapter.controlSwitch;
    for (const b of $("schemeSwitch").querySelectorAll("button")) {
      b.setAttribute("aria-checked", String(b.dataset.scheme === (SCHEMES[prefs.scheme] ? prefs.scheme : "default")));
    }
    for (const b of $("platformSwitch").querySelectorAll("button")) {
      b.setAttribute("aria-checked", String(b.dataset.platform === (prefs.platform === "xbox" ? "xbox" : "ps")));
    }

    $("spoilerNote").textContent = prefs.unlocked > 1 ? T().spoilerAll(prefs.unlocked) : T().spoilerOne;
    $("relock").hidden = prefs.unlocked <= 1;
  }

  // ---------- Items en secties ----------
  function matches(item) {
    if (!query) return true;
    return `${L(item.title)} ${L(item.text)}`.toLowerCase().includes(query);
  }

  function renderItem(chapter, section, item) {
    const done = !!progress[keyFor(chapter, item)];
    const spoiler = isSpoiler(chapter, section, item);
    const fromChapter = typeof item.chapter === "number" ? item.chapter : section.chapter;
    const hidden = spoiler ? { "aria-hidden": "true" } : {};
    let meta = null;
    // Een hoofdstuk dat voor de hele sectie geldt, staat al bij de sectietitel
    if (isRubric(chapter) && (typeof item.chapter === "number" || spoiler)) {
      const label = spoiler
        ? (typeof fromChapter === "number" ? T().metaSpoilerCh(fromChapter) : T().metaSpoiler)
        : T().metaFrom(fromChapter);
      meta = el("span", { class: `item-meta${spoiler ? " is-spoiler" : ""}`, text: label });
    }
    const textBits = [
      spoiler ? el("span", { class: "visually-hidden", text: T().hiddenSpoiler }) : null,
      el("span", { class: "item-title", ...hidden }, rich(item.title)),
      item.text ? el("span", { class: "item-text", ...hidden }, rich(item.text)) : null,
      meta,
      item.missable && !section.info && !spoiler ? el("span", { class: "item-tag", text: isRubric(chapter) ? T().tagRubric : T().tagChapter }) : null,
    ];

    const thumb = item.image ? renderThumb(item, spoiler) : null;
    const imgCls = thumb ? ` has-img${item.imageShape === "portrait" ? " img-portrait" : ""}` : "";

    if (section.info) return el("li", { class: `item${spoiler ? " spoiler" : ""}${imgCls}` }, el("div", {}, [el("span", {}, textBits), thumb]));

    const box = el("input", { type: "checkbox", disabled: spoiler, "aria-label": spoiler ? T().hiddenSpoiler : null });
    box.checked = done;
    const li = el("li", { class: `item${item.missable && !spoiler ? " missable" : ""}${done ? " done" : ""}${spoiler ? " spoiler" : ""}${imgCls}` },
      el("label", {}, [box, el("span", {}, textBits), thumb]));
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
    if (isRubric(chapter) && typeof section.chapter === "number") {
      kids.push(el("span", { class: "section-from", text: T().metaFrom(section.chapter) }));
    }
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
        const d = s.items.filter((i) => progress[keyFor(chapter, i)]).length;
        counter.textContent = `${d}/${s.items.length}`;
        counter.classList.toggle("complete", s.items.length > 0 && d === s.items.length);
      }
    }
  }

  // ---------- Voortgangsoverzicht ----------
  function bar(done, total, target) {
    const pct = total ? Math.min(100, (done / total) * 100) : 0;
    const wrap = el("div", { class: "ov-bar", role: "progressbar", "aria-valuemin": "0", "aria-valuemax": String(total), "aria-valuenow": String(done) });
    const fill = el("div", { class: "ov-fill" });
    fill.style.width = `${pct}%`;
    wrap.append(fill);
    if (target && total) {
      const mark = el("div", { class: "ov-target", title: T().target(target) });
      mark.style.left = `${Math.min(100, (target / total) * 100)}%`;
      wrap.append(mark);
    }
    return wrap;
  }

  function renderOverview() {
    const frag = document.createDocumentFragment();
    for (const g of groups()) {
      if (g.id === OVERVIEW) continue;
      const list = chaptersIn(g.id).filter((c) => countChapter(c).total > 0);
      if (!list.length) continue;
      const block = el("section", { class: "ov-group" }, el("h2", { class: "ov-title", text: L(g.title) }));
      for (const c of list) {
        const { total, done } = countChapter(c);
        const row = el("button", { type: "button", class: `ov-row${done === total ? " complete" : ""}` }, [
          el("span", { class: "ov-name", text: L(c.title) }),
          el("span", { class: "ov-count", text: `${done}/${total}` }),
          bar(done, total),
        ]);
        row.addEventListener("click", () => selectChapter(c));
        block.append(row);
        for (const goal of c.goals || []) {
          const d = countSections(c, goal.sections);
          const totalIn = c.sections.filter((s) => goal.sections.includes(s.id)).reduce((n, s) => n + s.items.length, 0);
          block.append(el("div", { class: `ov-goal${d >= goal.target ? " complete" : ""}` }, [
            el("span", { class: "ov-name", text: T().goal(L(goal.label), Math.min(d, goal.target), goal.target) }),
            bar(d, totalIn, goal.target),
          ]));
        }
      }
      if (g.id === "hoofdstukken" && nextLocked()) {
        block.append(el("p", { class: "ov-note", text: T().lockedNote }));
      }
      frag.append(block);
    }

    // Backup
    const last = prefs.lastBackup ? new Date(prefs.lastBackup) : null;
    const days = last ? Math.floor((Date.now() - last.getTime()) / 864e5) : null;
    const count = Object.keys(progress).length;
    const exportBtn = el("button", { type: "button", class: "bk-btn", text: T().bkExport });
    const importBtn = el("button", { type: "button", class: "bk-btn ghost", text: T().bkImport });
    exportBtn.addEventListener("click", exportBackup);
    importBtn.addEventListener("click", () => $("importFile").click());
    frag.append(el("section", { class: "ov-group backup" }, [
      el("h2", { class: "ov-title", text: T().bkTitle }),
      el("p", { class: "bk-text", text: T().bkText(count) }),
      el("p", { class: `bk-last${!last || days > 14 ? " warn" : ""}`, text: last
        ? T().bkLast(last.toLocaleDateString(T().locale, { day: "numeric", month: "long", year: "numeric" }), days > 14)
        : T().bkNone }),
      el("div", { class: "bk-actions" }, [exportBtn, importBtn]),
      el("p", { class: "bk-hint", text: T().bkHint }),
    ]));
    return frag;
  }

  function exportBackup() {
    const data = { app: "leonida-gids", version: 1, exportedAt: new Date().toISOString(), unlocked: prefs.unlocked, progress };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = el("a", { href: url, download: `leonida-backup-${new Date().toISOString().slice(0, 10)}.json` });
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
    prefs.lastBackup = Date.now();
    save(PREFS_KEY, prefs);
    render();
  }

  async function importBackup(file) {
    try {
      const data = JSON.parse(await file.text());
      if (!data || data.app !== "leonida-gids" || typeof data.progress !== "object") throw new Error(T().importBad);
      let added = 0;
      for (const [k, v] of Object.entries(data.progress)) {
        if (v === true && !progress[k]) { progress[k] = true; added++; }
      }
      if (typeof data.unlocked === "number") prefs.unlocked = Math.max(prefs.unlocked, data.unlocked);
      migrateProgress();
      save(PROGRESS_KEY, progress);
      save(PREFS_KEY, prefs);
      render();
      alert(T().importDone(added));
    } catch (err) {
      alert(T().importFail(err.message));
    }
  }

  // ---------- Weergave ----------
  function render() {
    if (!content) return;
    applyStatic();
    renderHeader();
    const frag = document.createDocumentFragment();
    let shown = 0;

    if (query) {
      for (const chapter of visibleChapters()) {
        for (const section of chapter.sections) {
          const items = filterItems(chapter, section);
          if (!items.length) continue;
          shown += items.length;
          frag.append(renderSection(chapter, section, items, `${L(chapter.title)} · ${L(section.title)}`));
        }
      }
    } else if (isOverview()) {
      frag.append(renderOverview());
      shown = 1;
    } else {
      const chapter = currentChapter();
      for (const section of chapter.sections) {
        const items = filterItems(chapter, section);
        if (!items.length) continue;
        shown += items.length;
        frag.append(renderSection(chapter, section, items, L(section.title)));
      }
    }

    main.replaceChildren(frag);
    if (!shown) {
      const chapter = currentChapter();
      const msg = query ? T().emptySearch(query)
        : prefs.hideDone ? T().emptyDone
        : chapter && isRubric(chapter) ? T().emptyRubric : T().emptyChapter;
      main.append(el("p", { class: "empty", text: msg }));
    }
    updateCounts();
  }

  // ---------- Afbeeldingen ----------
  // Afbeeldingen worden rechtstreeks van de bronsite geladen (niet gekopieerd naar deze site).
  function renderThumb(item, spoiler) {
    const img = el("img", { src: item.image, alt: "", loading: "lazy", decoding: "async", referrerpolicy: "no-referrer" });
    const btn = el("button", { type: "button", class: "thumb", disabled: spoiler,
      "aria-label": spoiler ? T().hiddenSpoiler : T().imgOpen(L(item.title)), "aria-hidden": spoiler ? "true" : null }, img);
    img.addEventListener("error", () => btn.remove(), { once: true });
    btn.addEventListener("click", (e) => {
      e.preventDefault();
      e.stopPropagation();
      openLightbox(item);
    });
    return btn;
  }

  function openLightbox(item) {
    const dlg = $("lightbox");
    const img = $("lightboxImg");
    img.src = item.imageLarge || item.image;
    img.alt = L(item.title);
    dlg.classList.toggle("portrait", item.imageShape === "portrait");
    $("lightboxTitle").textContent = L(item.title);
    const credit = content && content.imageCredit;
    const cap = $("lightboxCredit");
    cap.replaceChildren(...(credit ? [T().imgCredit, " ", el("a", { href: credit.url, target: "_blank", rel: "noopener", text: credit.label })] : []));
    if (typeof dlg.showModal === "function") dlg.showModal(); else dlg.setAttribute("open", "");
  }

  function setupLightbox() {
    const dlg = $("lightbox");
    const close = () => { if (dlg.open) dlg.close(); };
    $("lightboxClose").addEventListener("click", close);
    dlg.addEventListener("click", (e) => { if (e.target === dlg) close(); });
    dlg.addEventListener("close", () => { $("lightboxImg").removeAttribute("src"); });
  }

  function renderLinks() {
    const nav = $("topLinks");
    const links = Array.isArray(content.links) ? content.links.filter((l) => l && l.url && l.label) : [];
    nav.replaceChildren(...links.map((l) => el("a", { href: l.url, target: "_blank", rel: "noopener", text: L(l.label) })));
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

    for (const b of $("schemeSwitch").querySelectorAll("button")) {
      b.addEventListener("click", () => {
        prefs.scheme = b.dataset.scheme;
        save(PREFS_KEY, prefs);
        render();
      });
    }

    $("showSpoilers").addEventListener("click", () => {
      const chapter = currentChapter();
      if (!content || !chapter) return;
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
      const chapter = currentChapter();
      if (!content || !chapter) return;
      if (!confirm(T().resetConfirm(L(chapter.title)))) return;
      for (const k of Object.keys(progress)) if (k.startsWith(`${chapter.id}:`)) delete progress[k];
      save(PROGRESS_KEY, progress);
      render();
    });

    $("relock").addEventListener("click", () => {
      if (!confirm(T().relockConfirm)) return;
      prefs.unlocked = 1;
      save(PREFS_KEY, prefs);
      render();
    });

    $("importFile").addEventListener("change", (e) => {
      const file = e.target.files && e.target.files[0];
      if (file) importBackup(file);
      e.target.value = "";
    });

    const syncOnline = () => { $("offlineNote").hidden = navigator.onLine; };
    window.addEventListener("online", syncOnline);
    window.addEventListener("offline", syncOnline);
    syncOnline();
  }

  // Datum van de laatste inhoudsupdate, bovenaan op elke pagina
  function renderUpdated(iso) {
    const box = $("updatedTop");
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || "");
    if (!box || !m) return;
    const date = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
    const label = date.toLocaleDateString("nl-BE", { day: "numeric", month: "long", year: "numeric" });
    box.replaceChildren(T().updated, " ", el("time", { datetime: iso, text: label }));
    box.hidden = false;
  }

  async function loadContent() {
    try {
      const res = await fetch("content.json", { cache: "no-cache" });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      content = await res.json();
      if (!Array.isArray(content.chapters) || !content.chapters.length) throw new Error("no chapters");
      renderUpdated(content.updated);
      if (content.imageCredit) {
        $("imgCredit").replaceChildren(T().imgFooter, " ", el("a", { href: content.imageCredit.url, target: "_blank", rel: "noopener", text: content.imageCredit.label }));
      }
      initState();
      renderLinks();
      render();
    } catch (err) {
      main.replaceChildren(el("p", { class: "empty", text: T().loadFail(err.message) }));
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
        help.textContent = T().installIOS;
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

  applyStatic();
  setupLightbox();
  scheduleNeon(true);
  setupInstall();
  setupControls();
  loadContent();

  if ("serviceWorker" in navigator) {
    window.addEventListener("load", () => {
      navigator.serviceWorker.register("sw.js").catch(() => {});
    });
  }
})();
