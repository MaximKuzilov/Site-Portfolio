/* VHS Videotheque Controller — CRT TV, 3D Cassettes & Paginated Broadcast UI */
const $ = (id) => document.getElementById(id);

const CHANNELS = [
  { key: "info", code: "01", ru: "Обо мне", en: "About" },
  { key: "work", code: "02", ru: "Портфолио", en: "Portfolio" },
  { key: "contact", code: "03", ru: "Связь", en: "Contact" },
  { key: "us", code: "04", ru: "О нас", en: "About Us", hidden: true },
];

// Curated 15 best projects — ALL unified into Portfolio (3 clean tables of 5 cassettes)
const CURATED_SLUGS = [
  "biosviaz-selfhelp",
  "biosviaz-breath",
  "void-studio",
  "msu-cluster",
  "kupiti-kover",
  "kover1",
  "lesnaya-lavka",
  "isoncom-kits",
  "rai-vologda",
  "pan-asia",
  "masterscada-opc",
  "cisco-vlan-stp",
  "hmi-sp300",
  "vba-visio-excel",
  "vkdispatch",
];

const activeProjects = CURATED_SLUGS
  .map((slug) => projects.find((p) => p.slug === slug))
  .filter(Boolean);

let lang = "ru";
try {
  lang = localStorage.getItem("mk-vhs-language") === "en" ? "en" : "ru";
} catch {}

const tr = (ru, en) => (lang === "ru" ? ru : en);

const CAT_MAP = {
  "Web Development": { ru: "Веб-разработка", en: "Web Development" },
  "Десктоп программирование": { ru: "Системы и ПО", en: "Systems & Software" },
  "Чертежи и проектирование": { ru: "Сети и проектирование", en: "Networks & CAD" },
  "1C / Базы данных": { ru: "1C / Базы данных", en: "1C / Databases" },
  "Дизайн и визуальный контент": { ru: "Дизайн и визуал", en: "Design & Visual" },
};
function trCat(cat) {
  return CAT_MAP[cat] ? CAT_MAP[cat][lang] : cat;
}

let section = "home"; // 'home' | 'info' | 'work' | 'lab' | 'contact'
let currentCase = null;
let lastShelf = "work";
let batch = 0;
let profilePage = 0;
let caseFrameIndex = 0;
let inspectedItem = null;
let busy = false;
let paging = false;
let studio = null;

function el(tag, text, className) {
  const n = document.createElement(tag);
  if (text !== undefined && text !== null) n.textContent = text;
  if (className) n.className = className;
  return n;
}

function vhsBurst(duration = 160) {
  studio?.pulseStatic(0.88);
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const c = $("burst");
  const g = c.getContext("2d");
  g.clearRect(0, 0, c.width, c.height);
  for (let i = 0; i < 46; i++) {
    const x = Math.random() * (c.width - 40);
    const y = Math.random() * c.height;
    const w = 10 + Math.random() * 95;
    ["#ee7460", "#b9f09f", "#7db8ff"].forEach((col, j) => {
      g.fillStyle = col;
      g.fillRect(x + j * w * 0.35, y, w * 0.5, 1 + (i % 3));
    });
  }
  c.getAnimations().forEach((a) => a.cancel());
  c.animate([{ opacity: 0.45 }, { opacity: 0 }], {
    duration,
    easing: "steps(4)",
  });
}

function triggerStaticClear() {
  const veil = $("crtStaticVeil");
  if (!veil) return;
  veil.classList.remove("clearing");
  void veil.offsetWidth;
  veil.classList.add("clearing");
}

function tvPowerAction() {
  if (currentCase) {
    exitToStudio("work");
  } else {
    exitToStudio("home");
  }
}

function tvPrevAction() {
  vhsBurst(95);
  if (currentCase) {
    caseFrameIndex--;
    renderCaseInCrt();
  } else if (section === "info") {
    const total = getAboutPages().length;
    profilePage = (profilePage - 1 + total) % total;
    renderAboutInCrt();
  }
}

function tvNextAction() {
  vhsBurst(95);
  if (currentCase) {
    caseFrameIndex++;
    renderCaseInCrt();
  } else if (section === "info") {
    const total = getAboutPages().length;
    profilePage = (profilePage + 1) % total;
    renderAboutInCrt();
  }
}

function command(key) {
  if (key === "tv-power") {
    tvPowerAction();
    return;
  }
  if (key === "tv-prev") {
    tvPrevAction();
    return;
  }
  if (key === "tv-next") {
    tvNextAction();
    return;
  }
  if (key === "home") {
    exitToStudio("home");
    return;
  }
  if (CHANNELS.some((c) => c.key === key)) {
    openChannel(key);
  }
}

try {
  studio = createStudio($("world"), command);
} catch (err) {
  console.warn("3D init error:", err);
}

// === HOVER PREVIEW ON 3D TV SCREEN (TURNS MONITOR ON TO THAT ACTUAL PAGE) ===
function previewChannel(key) {
  const ch = CHANNELS.find((c) => c.key === key);
  if (!ch) return;
  if (key === "info") {
    studio?.preview(
      tr(ch.ru, ch.en).toUpperCase(),
      tr("Full-Stack разработчик · 5+ лет", "Full-Stack Developer · 5+ yrs"),
      "public/avatar.png",
      { layout: "about", heroName: tr("МАКСИМ КУЗИЛОВ", "MAXIM KUZILOV") }
    );
    return;
  }
  if (key === "contact") {
    studio?.preview(
      tr(ch.ru, ch.en).toUpperCase(),
      "Telegram · Kwork · FL.ru · Email",
      null,
      { layout: "contact", heroName: tr("КАНАЛ СВЯЗИ", "DIRECT UPLINK") }
    );
    return;
  }
  if (key === "us") {
    studio?.preview(
      tr(ch.ru, ch.en).toUpperCase(),
      tr("ТРЕБУЕТСЯ КОД ДОСТУПА", "ACCESS CODE REQUIRED"),
      null,
      { layout: "us", heroName: tr("СЕКРЕТНАЯ КАССЕТА", "PRIVATE TAPE") }
    );
    return;
  }
  studio?.preview(
    tr(ch.ru, ch.en).toUpperCase(),
    tr("15 VHS КАССЕТ // КЕЙСЫ И ПРОЕКТЫ", "15 VHS TAPES // SELECTED WORKS"),
    null,
    { layout: "channel" }
  );
}

// === CHANNEL NAVIGATION WITH SMOOTH 3D CAMERA TRANSITIONS ===
function openChannel(key) {
  if (busy) return;
  vhsBurst(150);

  if (key === "info" || key === "contact" || key === "us") {
    busy = true;
    previewChannel(key);
    $("crtViewport").hidden = true;
    $("tableOverlay").hidden = true;
    document.body.classList.remove("table-mode", "webgl-watch");

    if (studio) {
      studio.shelf([], lang, () => {}, false);
      studio.move("zoom", () => {
        busy = false;
        location.hash = key;
        if (location.hash === "#" + key) route(true);
      });
    } else {
      busy = false;
      location.hash = key;
    }
    return;
  }

  studio?.preview(null);
  location.hash = key;
}

function exitToStudio(targetHash = "home") {
  if (busy) return;
  busy = true;
  vhsBurst(140);
  $("crtViewport").hidden = true;
  document.body.classList.remove("webgl-watch");
  studio?.preview(null); // Power off CRT screen immediately when pressing POWER

  const nextMode = targetHash === "work" || targetHash === "lab" ? "table" : "home";
  if (studio) {
    studio.move(nextMode, () => {
      busy = false;
      location.hash = targetHash;
      if (location.hash === "#" + targetHash) route(true);
    });
  } else {
    busy = false;
    location.hash = targetHash;
  }
}

// === BUILD PAGINATED ABOUT PAGES INSIDE ZOOMED CRT TV ===
function getAboutPages() {
  const d = profileCopy[lang];
  return [
    {
      type: "hero",
      title: tr("Максим Кузилов", "Maxim Kuzilov"),
      subtitle: d.subtitle,
      bio: d.bio,
      stats: d.stats,
      photo: "public/avatar.png", // Color formal portrait from original home page
    },
    {
      type: "comp",
      code: d.competencies[0].code,
      title: d.competencies[0].title,
      items: d.competencies[0].items,
    },
    {
      type: "comp",
      code: d.competencies[1].code,
      title: d.competencies[1].title,
      items: d.competencies[1].items,
    },
    {
      type: "comp",
      code: d.competencies[2].code,
      title: d.competencies[2].title,
      items: d.competencies[2].items,
    },
    {
      type: "stack",
      title: d.stackTitle,
      stack: d.stack,
    },
  ];
}

function renderAboutInCrt() {
  const pages = getAboutPages();
  const page = pages[profilePage];
  const stage = $("crtStage");
  const slide = el("div", null, "crt-dossier crt-page-slide");

  $("crtChannel").textContent = tr("PLAY > CH-01 // ОБО МНЕ", "PLAY > CH-01 // ABOUT");
  $("crtCounter").textContent = `${String(profilePage + 1).padStart(2, "0")} / ${String(pages.length).padStart(2, "0")}`;
  $("crtMeta").textContent = "HI-FI STEREO // SP // KWORK 4.7";
  $("crtHint").textContent = tr("[<<]/[>>] СТРАНИЦЫ // [PWR] ВЫХОД", "[<<]/[>>] PAGES // [PWR] EXIT");

  // Inverted broadcast header bar + 7-color SMPTE calibration strip
  const banner = el("div", null, "broadcast-banner");
  banner.append(
    el("span", page.type === "hero" ? page.title : `${page.code || "05"} // ${page.title}`),
    el("span", tr("ДОСЬЕ MK-2026", "DOSSIER MK-2026"), "tag")
  );
  const smpte = el("div", null, "smpte-bar");
  for (let i = 0; i < 7; i++) smpte.append(el("i"));
  slide.append(banner, smpte);

  if (page.type === "hero") {
    const hero = el("div", null, "about-hero");

    const frame = el("div", null, "monitor-frame");
    const photoWrap = el("div", null, "monitor-photo-wrap");
    const img = el("img");
    img.src = page.photo;
    img.alt = page.title;
    photoWrap.append(img);
    const cap = el("div", null, "monitor-caption");
    cap.append(el("span", "ID: MK-01"), el("span", "COLOR"));
    frame.append(photoWrap, cap);

    const right = el("div", null, "dossier-right");
    const table = el("div", null, "spec-table");
    const specs = [
      [tr("ПРОФИЛЬ", "ROLE"), "FULL-STACK / SYSTEMS"],
      [tr("ОПЫТ", "EXP"), tr("5+ ЛЕТ КОММЕРЦИИ", "5+ YRS COMMERCIAL")],
      ["KWORK", tr("86+ ЗАКАЗОВ / 4.7", "86+ ORDERS / 4.7")],
      [tr("НАДЁЖНОСТЬ", "RATE"), tr("93% СДАНО / 31% ПОВТ", "93% DONE / 31% REP")],
    ];
    for (const [k, v] of specs) {
      const row = el("div", null, "spec-row");
      row.append(
        el("span", k, "spec-key"),
        el("span", "", "spec-dots"),
        el("span", v, k === "KWORK" ? "spec-val accent" : "spec-val")
      );
      table.append(row);
    }

    const bioShort = tr(
      "Разрабатываю и дорабатываю сайты, десктопное ПО, скрипты автоматизации на Python/C#/C++ и промышленные SCADA/OPC системы.",
      "Building and modernizing websites, desktop software, Python/C#/C++ automation, and industrial SCADA/OPC systems."
    );
    right.append(table, el("p", bioShort, "crt-bio-box"));

    hero.append(frame, right);
    slide.append(hero);
  } else if (page.type === "comp") {
    const ul = el("ul", null, "comp-list");
    for (const line of page.items) {
      ul.append(el("li", `> ${line}`));
    }
    slide.append(ul);
  } else if (page.type === "stack") {
    const grid = el("div", null, "stack-grid");
    for (const grp of page.stack) {
      const row = el("div", null, "stack-row");
      row.append(el("span", grp.label, "stack-label"));
      const tags = el("div", null, "stack-tags");
      for (const tag of grp.tags) tags.append(el("span", tag));
      row.append(tags);
      grid.append(row);
    }
    slide.append(grid);
  }

  stage.replaceChildren(slide);
  studio?.screen({
    title: page.title,
    kicker: "PLAY > CH-01",
    image: page.type === "hero" ? page.photo : null,
    imgType: "portrait",
  });
}

function renderContactInCrt() {
  const stage = $("crtStage");
  const slide = el("div", null, "crt-dossier crt-page-slide");

  $("crtChannel").textContent = tr("PLAY > CH-03 // СВЯЗЬ", "PLAY > CH-03 // CONTACT");
  $("crtCounter").textContent = "01 / 01";
  $("crtMeta").textContent = tr("ДОСТУПЕН ДЛЯ ЗАКАЗОВ // ESCROW", "AVAILABLE FOR PROJECTS");
  $("crtHint").textContent = tr("[PWR] ВЫХОД В СТУДИЮ", "[PWR] POWER OFF");

  const banner = el("div", null, "broadcast-banner");
  banner.append(
    el("span", tr("КАНАЛ СВЯЗИ", "DIRECT UPLINK")),
    el("span", "ONLINE", "tag")
  );
  const smpte = el("div", null, "smpte-bar");
  for (let i = 0; i < 7; i++) smpte.append(el("i"));
  slide.append(banner, smpte);

  slide.append(
    el(
      "p",
      tr(
        "Безопасные сделки на Kwork и FL.ru. Прямая разработка и поэтапная оплата — по договорённости.",
        "Escrow transactions via Kwork and FL.ru preferred. Direct milestone-based work also available."
      ),
      "crt-bio-box"
    )
  );

  const links = [
    { label: "TELEGRAM", value: "@MKInteractive", href: "https://t.me/MKInteractive" },
    { label: "KWORK", value: "kwork.ru/user/maximkuzilov", href: "https://kwork.ru/user/maximkuzilov" },
    { label: "FL.RU", value: "fl.ru/users/maksimkuzilov", href: "https://www.fl.ru/users/maksimkuzilov/" },
    { label: "EMAIL", value: "maksimkuzilov@mail.ru", href: "mailto:maksimkuzilov@mail.ru" },
  ];
  const grid = el("div", null, "contact-grid");
  for (const item of links) {
    const a = el("a", null, "contact-card");
    a.href = item.href;
    a.target = "_blank";
    a.rel = "noopener noreferrer";
    const info = el("div");
    info.append(el("small", item.label), el("strong", item.value));
    a.append(info, el("span", ">"));
    grid.append(a);
  }
  slide.append(grid);
  stage.replaceChildren(slide);

  studio?.screen({ title: tr("Связь", "Contact"), kicker: "PLAY > CH-03" });
}

function fnv1aHash(str) {
  let h = 0x811c9dc5;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h;
}

const US_CODE_HASHES = new Set([0x55f127bd, 0xd3effa77]);

function renderUsInCrt() {
  const stage = $("crtStage");
  const slide = el("div", null, "crt-dossier crt-page-slide");

  $("crtChannel").textContent = tr("PLAY > CH-04 // О НАС", "PLAY > CH-04 // ABOUT US");
  $("crtCounter").textContent = "01 / 01";
  $("crtMeta").textContent = tr("ЗАКРЫТАЯ КАССЕТА // LOCKED", "PRIVATE TAPE // LOCKED");
  $("crtHint").textContent = tr("[ENTER] ВВОД // [PWR] ВЫХОД", "[ENTER] SUBMIT // [PWR] EXIT");

  const banner = el("div", null, "broadcast-banner");
  banner.append(
    el("span", tr("СЕКРЕТНАЯ КАССЕТА", "PRIVATE TAPE")),
    el("span", "LOCKED", "tag")
  );
  const smpte = el("div", null, "smpte-bar");
  for (let i = 0; i < 7; i++) smpte.append(el("i"));
  slide.append(banner, smpte);

  const gate = el("div", null, "us-gate");
  gate.append(
    el(
      "p",
      tr(
        "Введите пароль, чтобы запустить кассету.",
        "Enter the access code to play this tape."
      ),
      "crt-bio-box"
    )
  );

  const form = el("form", null, "us-form");
  const input = el("input", null, "us-input");
  input.type = "text";
  input.inputMode = "numeric";
  input.autocomplete = "off";
  input.spellcheck = false;
  input.maxLength = 16;
  input.placeholder = tr("ДД.ММ.ГГГГ", "DD.MM.YYYY");
  input.setAttribute("aria-label", tr("Код доступа", "Access code"));

  const btn = el("button", tr("▶ ОТКРЫТЬ", "▶ UNLOCK"), "us-submit");
  btn.type = "submit";
  form.append(input, btn);

  const status = el(
    "p",
    tr("ПОДСКАЗКА: ДАТА, С КОТОРОЙ ВСЁ НАЧАЛОСЬ", "HINT: THE DATE IT ALL STARTED"),
    "us-status"
  );

  form.onsubmit = (e) => {
    e.preventDefault();
    const digits = input.value.replace(/\D/g, "");
    if (US_CODE_HASHES.has(fnv1aHash(digits))) {
      vhsBurst(220);
      status.className = "us-status ok";
      status.textContent = tr(
        "ДОСТУП РАЗРЕШЁН // ЗАПУСК КАССЕТЫ...",
        "ACCESS GRANTED // LOADING TAPE..."
      );
      input.disabled = true;
      btn.disabled = true;
      try {
        sessionStorage.setItem("mk-us-unlocked", "1");
      } catch {}
      setTimeout(() => {
        location.href = "us/index.html";
      }, 520);
    } else {
      vhsBurst(150);
      status.className = "us-status err";
      status.textContent = tr(
        "ДОСТУП ЗАПРЕЩЁН // НЕВЕРНЫЙ КОД",
        "ACCESS DENIED // INVALID CODE"
      );
      form.classList.remove("shake");
      void form.offsetWidth;
      form.classList.add("shake");
      input.select();
    }
  };

  gate.append(form, status);
  slide.append(gate);
  stage.replaceChildren(slide);
  setTimeout(() => input.focus(), 80);

  studio?.screen({ title: tr("О нас", "About Us"), kicker: "PLAY > CH-04" });
}

// === CASE PLAYBACK INSIDE ZOOMED CRT TV ===
function renderCaseInCrt() {
  if (!currentCase) return;
  const meta = currentCase[lang];
  const images = currentCase.images || [];
  const total = Math.max(1, images.length);
  caseFrameIndex = ((caseFrameIndex % total) + total) % total;

  $("crtChannel").textContent = `PLAY > VHS // ${meta.year}`;
  $("crtCounter").textContent = `${String(caseFrameIndex + 1).padStart(2, "0")} / ${String(total).padStart(2, "0")}`;
  $("crtMeta").textContent = [meta.role, meta.stack].filter(Boolean).join(" // ");
  $("crtHint").textContent = tr("[<<]/[>>] КАДРЫ // [PWR] ИЗВЛЕЧЬ", "[<<]/[>>] FRAMES // [PWR] EJECT");

  const stage = $("crtStage");
  const wrap = el("div", null, "case-layout crt-page-slide");

  const head = el("div", null, "case-header");
  head.append(el("h2", meta.title), el("span", trCat(meta.category), "case-meta-line"));
  wrap.append(head);

  const media = el("div", null, "case-media");
  if (images.length) {
    const img = el("img");
    img.src = images[caseFrameIndex];
    img.alt = `${meta.title} — ${caseFrameIndex + 1}`;
    media.append(img);
  } else {
    media.append(el("p", meta.description, "crt-body"));
  }
  wrap.append(media);

  const foot = el("div", null, "case-footer");
  foot.append(el("p", meta.description, "case-desc"));
  const linkRow = el("div", null, "case-links");
  for (const lk of meta.links || []) {
    const a = el("a", `${lk.label} ↗`);
    a.href = lk.url;
    a.target = "_blank";
    a.rel = "noopener noreferrer";
    linkRow.append(a);
  }
  if (meta.link) {
    const a = el("a", tr("Открыть сайт ↗", "Visit site ↗"));
    a.href = meta.link;
    a.target = "_blank";
    a.rel = "noopener noreferrer";
    linkRow.append(a);
  }
  foot.append(linkRow);
  wrap.append(foot);

  stage.replaceChildren(wrap);
  studio?.screen({
    title: meta.title,
    kicker: `PLAY ►  ${meta.year}`,
    image: images[caseFrameIndex] || null,
  });
}

// === 3D TABLETOP CASSETTE SHELF (ALL 15 WORKS IN PORTFOLIO, MAX 5 PER TABLE) ===
function getPool() {
  return activeProjects;
}

function updateTableHud(pool) {
  const totalPages = Math.max(1, Math.ceil(pool.length / 5));
  batch = Math.max(0, Math.min(totalPages - 1, batch));
  $("batchPrev").disabled = batch === 0;
  $("batchNext").disabled = batch + 1 >= totalPages;
  $("tableBack").textContent = tr("← В СТУДИЮ", "← STUDIO");
  $("tableBadge").textContent = tr("CH-02 // ПОРТФОЛИО", "CH-02 // PORTFOLIO");
  $("batchCounter").textContent = `${String(batch + 1).padStart(2, "0")} / ${String(totalPages).padStart(2, "0")}`;
  $("tableHint").textContent = tr(
    "Нажмите на кассету для осмотра · Стрелки — следующие кассеты",
    "Click a cassette to inspect · Arrows for next batch"
  );
  return pool.slice(batch * 5, batch * 5 + 5);
}

function loadShelf(animateDrop = true) {
  const pool = getPool();
  const visible = updateTableHud(pool);
  studio?.shelf(visible, lang, (item, srcGroup) => openInspection(item, srcGroup), animateDrop);
}

function switchBatch(step) {
  if (paging || busy) return;
  const pool = getPool();
  const totalPages = Math.max(1, Math.ceil(pool.length / 5));
  const nextBatch = batch + step;
  if (nextBatch < 0 || nextBatch >= totalPages) return;

  paging = true;
  batch = nextBatch;
  const visible = updateTableHud(pool);
  vhsBurst(110);

  if (studio) {
    studio.sweepShelf(step, visible, lang, (item, srcGroup) => openInspection(item, srcGroup));
    setTimeout(() => {
      paging = false;
    }, 620);
  } else {
    paging = false;
  }
}

$("tableBack").onclick = () => exitToStudio("home");
$("batchPrev").onclick = () => switchBatch(-1);
$("batchNext").onclick = () => switchBatch(1);

// === 3D CASSETTE CLOSE-UP INSPECTION & FLIP ===
const dialog = $("inspection");
const heldZone = $("heldTape");
let yaw = 0;
let pitch = 0;
let drag = null;

function openInspection(item, sourceGroup) {
  if (busy) return;
  inspectedItem = item;
  yaw = 0;
  pitch = 0;
  document.body.classList.add("webgl-inspect");
  $("tableOverlay").hidden = true;
  $("playTape").textContent = tr("▶ Посмотреть работу", "▶ Watch project");
  $("inspectHint").textContent = tr(
    "Зажмите и покрутите кассету · Переверните для названия",
    "Drag to rotate cassette · Flip for project title"
  );
  dialog.showModal();
  studio?.inspect(item, lang, sourceGroup);
}

function closeInspection(restoreTable = true) {
  if (dialog.open) dialog.close();
  document.body.classList.remove("webgl-inspect");
  if (restoreTable) {
    studio?.inspect(null);
    if (section === "work" || section === "lab") {
      $("tableOverlay").hidden = false;
    }
  }
}

heldZone.onpointerdown = (e) => {
  drag = { id: e.pointerId, x: e.clientX, y: e.clientY };
  heldZone.setPointerCapture(e.pointerId);
};
heldZone.onpointermove = (e) => {
  if (!drag || drag.id !== e.pointerId) return;
  yaw += (e.clientX - drag.x) * 0.011;
  pitch = Math.max(-1.15, Math.min(1.15, pitch + (e.clientY - drag.y) * 0.008));
  drag.x = e.clientX;
  drag.y = e.clientY;
  studio?.rotateHeld(yaw, pitch);
};
heldZone.onlostpointercapture = () => {
  drag = null;
};
heldZone.onkeydown = (e) => {
  if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
    e.preventDefault();
    yaw += Math.PI;
    studio?.rotateHeld(yaw, pitch);
  }
};

$("closeTape").onclick = () => closeInspection(true);
dialog.addEventListener("cancel", (e) => {
  e.preventDefault();
  closeInspection(true);
});

$("playTape").onclick = () => {
  if (!inspectedItem || busy) return;
  const target = inspectedItem;
  busy = true;
  closeInspection(false);
  vhsBurst(160);

  if (studio) {
    studio.play(target, lang, () => {
      busy = false;
      location.hash = "case/" + target.slug;
      if (location.hash === "#case/" + target.slug) route(true);
    });
  } else {
    busy = false;
    location.hash = "case/" + target.slug;
  }
};

// === ROUTING ===
let navLeaveTimer = null;

function renderNav() {
  const nav = $("channels");
  nav.replaceChildren();
  for (const ch of CHANNELS) {
    if (ch.hidden) continue;
    const a = el("a");
    a.href = "#" + ch.key;
    if (section === ch.key && !currentCase) a.className = "active";
    a.append(el("span", ch.code, "ch-num"), el("span", tr(ch.ru, ch.en)));
    a.onclick = (e) => {
      e.preventDefault();
      clearTimeout(navLeaveTimer);
      openChannel(ch.key);
    };
    a.onpointerenter = () => {
      clearTimeout(navLeaveTimer);
      if (!busy && !currentCase) previewChannel(ch.key);
    };
    nav.append(a);
  }
  nav.onpointerleave = () => {
    clearTimeout(navLeaveTimer);
    navLeaveTimer = setTimeout(() => {
      if (!busy && !currentCase && section === "home") studio?.preview(null);
    }, 130);
  };
}

function route(fromTransition = false) {
  paging = false;
  busy = false;
  if (dialog.open) closeInspection(false);

  const raw = location.hash.slice(1).replace(/^\//, "") || "home";
  const foundCase = activeProjects.find(
    (p) =>
      raw === "case/" + p.slug ||
      raw === p.slug ||
      raw === "work/" + p.slug ||
      raw === "lab/" + p.slug
  );

  const priorSection = section;
  currentCase = foundCase || null;

  if (foundCase) {
    section = "work";
    lastShelf = "work";
    caseFrameIndex = 0;
  } else {
    const map = { about: "info", works: "work", lab: "work", connect: "contact", "about-us": "us", love: "us" };
    const normalized = map[raw] || raw;
    section = ["home", "info", "work", "contact", "us"].includes(normalized)
      ? normalized
      : "home";
    if (section === "work") lastShelf = "work";
    if (priorSection !== section) {
      batch = 0;
      profilePage = 0;
    }
  }

  document.documentElement.lang = lang;
  document.title = tr("Максим Кузилов — VHS Видеотека", "Maxim Kuzilov — VHS Videotheque");
  $("language").textContent = tr("EN", "RU");
  $("language").setAttribute("aria-label", tr("Сменить язык", "Switch language"));
  $("batchPrev").setAttribute("aria-label", tr("Предыдущие кассеты", "Previous cassettes"));
  $("batchNext").setAttribute("aria-label", tr("Следующие кассеты", "Next cassettes"));
  $("closeTape").setAttribute("aria-label", tr("Закрыть", "Close"));

  const isTable = !currentCase && section === "work";
  const isWatch = Boolean(currentCase) || section === "info" || section === "contact" || section === "us";

  document.body.classList.toggle("table-mode", isTable);
  document.body.classList.toggle("webgl-watch", isWatch);

  $("tableOverlay").hidden = !isTable;
  $("crtViewport").hidden = !isWatch;

  renderNav();

  if (isWatch) {
    if (!fromTransition) studio?.move("zoom");
    triggerStaticClear();
    if (currentCase) renderCaseInCrt();
    else if (section === "info") renderAboutInCrt();
    else if (section === "us") renderUsInCrt();
    else renderContactInCrt();
  } else if (isTable) {
    studio?.preview(null);
    if (!fromTransition) studio?.move("table");
    loadShelf(!fromTransition);
  } else {
    studio?.shelf([], lang, () => {}, false);
    studio?.preview(null);
    if (priorSection !== "home") studio?.move("home");
  }
}

$("language").onclick = () => {
  lang = tr("en", "ru");
  try {
    localStorage.setItem("mk-vhs-language", lang);
  } catch {}
  vhsBurst(95);
  route(true);
};

document.addEventListener("keydown", (e) => {
  if (dialog.open) return;
  const tag = e.target && e.target.tagName;
  if (tag === "INPUT" || tag === "TEXTAREA") {
    if (e.key === "Escape") tvPowerAction();
    return;
  }
  if ($("crtViewport").hidden === false) {
    if (e.key === "Escape") tvPowerAction();
    if (e.key === "ArrowLeft") tvPrevAction();
    if (e.key === "ArrowRight") tvNextAction();
  } else if (section === "work") {
    if (e.key === "ArrowLeft") switchBatch(-1);
    if (e.key === "ArrowRight") switchBatch(1);
  }
});

window.addEventListener("hashchange", () => route(false));
route(false);

// Lightweight live full-screen analog VHS grain & horizontal tracking streak overlay (~18fps)
(function startVhsTapeOverlay() {
  const canvas = $("vhsTapeFx");
  if (!canvas || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const ctx = canvas.getContext("2d");
  const w = canvas.width;
  const h = canvas.height;
  let last = 0;

  function drawFx(now) {
    requestAnimationFrame(drawFx);
    if (document.hidden || now - last < 85) return; // ~12fps -> minimal GPU load
    last = now;
    ctx.clearRect(0, 0, w, h);

    for (let i = 0; i < 36; i++) {
      const x = Math.random() * w;
      const y = Math.random() * h;
      const a = 0.08 + Math.random() * 0.2;
      ctx.fillStyle = `rgba(242, 232, 205, ${a})`;
      ctx.fillRect(x, y, 1 + Math.random() * 3, 1);
    }

    if (Math.random() < 0.35) {
      const y = Math.random() * h;
      const len = 30 + Math.random() * 170;
      const x = Math.random() * (w - len);
      ctx.fillStyle = "rgba(255, 110, 75, 0.2)";
      ctx.fillRect(x - 2, y, len, 1);
      ctx.fillStyle = "rgba(245, 240, 220, 0.3)";
      ctx.fillRect(x, y, len, 1);
      ctx.fillStyle = "rgba(80, 230, 255, 0.2)";
      ctx.fillRect(x + 2, y, len, 1);
    }

    for (let s = 0; s < 10; s++) {
      const x = Math.random() * w;
      ctx.fillStyle = `rgba(235, 225, 200, ${0.12 + Math.random() * 0.2})`;
      ctx.fillRect(x, h - 3 + Math.random() * 3, 8 + Math.random() * 32, 1);
    }
  }

  requestAnimationFrame(drawFx);
})();
