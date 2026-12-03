/* Crisis Room — logique du jeu (aucun appel réseau, tout est prédéfini dans data.js). */
(() => {
  const { SCENARIOS, EVENTS, ENDINGS, LEXIQUE, METIERS } = window.CRISIS;
  const { $, $$, esc, toast } = Ynov;

  // ------------------------------------------------------------ utilitaires
  const NB = " "; // espace fine insécable
  const fr = (s) => String(s ?? "").replace(/ ([?!:;%»])/g, NB + "$1").replace(/« /g, "«" + NB);
  const t = (s) => esc(fr(s)); // texte typographié + échappé
  const fill = (s, sc) => String(s).replaceAll("{brand}", sc.brand).replaceAll("{tag}", sc.tag);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const fmt = (n) => Math.round(n).toLocaleString("fr-FR");
  const REDUCE = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const wait = (ms) => new Promise((r) => setTimeout(r, REDUCE ? Math.min(ms, 60) : ms));

  const QUALITY = {
    best: { label: "Excellent réflexe", pill: "is-ok", d: [7, -8] },
    ok: { label: "Correct", pill: "is-mid", d: [2, -3] },
    bad: { label: "Mauvaise idée", pill: "is-ko", d: [-6, 6] },
    worst: { label: "Catastrophe", pill: "is-ko", d: [-10, 11] },
  };
  const RANK = { best: 3, ok: 2, bad: 1, worst: 0 };
  const PLATFORM = { tiktok: "TikTok", insta: "Instagram", x: "X", interne: "Messagerie interne", presse: "Presse" };
  const TONE = { pos: ["Fin positive", "is-ok"], mid: ["Fin mitigée", "is-mid"], neg: ["Fin négative", "is-ko"] };
  const HINTS = {
    legende: "Faites un sans-faute, du début à la fin.",
    remontada: "Commettez une erreur… puis rattrapez-la.",
    maitrise: "Gérez bien la crise, sans forcément être parfait.",
    fragile: "Restez au milieu du gué.",
    facade: "Changez la forme, jamais le fond.",
    oubli: "Laissez les autres parler à votre place.",
    streisand: "Faites disparaître ce qui dérange.",
    tribunal: "Montrez les dents, et ne reculez pas.",
    boycott: "Enchaînez les mauvaises décisions.",
  };
  const MAX_EVENTS = 3;

  // ------------------------------------------------------------ collection (localStorage)
  const STORE = "crisisroom.endings.v1";
  const loadEnds = () => { try { return new Set(JSON.parse(localStorage.getItem(STORE) || "[]")); } catch { return new Set(); } };
  let found = loadEnds();
  const saveEnds = () => { try { localStorage.setItem(STORE, JSON.stringify([...found])); } catch {} };
  const totalEnds = SCENARIOS.length * ENDINGS.length;
  let tabsApi = null;
  const updateBadge = () => { $("#endBadge").textContent = found.size ? `${found.size}/${totalEnds}` : ""; requestAnimationFrame(() => tabsApi?.move()); };

  // ------------------------------------------------------------ 3D
  const has3D = !!(window.Stage3D && Stage3D.supported());
  let homeStage = null, gameStage = null;

  // ------------------------------------------------------------ icônes
  const ICON = {
    heart: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10Z"/></svg>',
    arrow: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14m0 0-6-6m6 6-6 6"/></svg>',
    replay: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12a8 8 0 1 0 2.3-5.6M4 4v4h4"/></svg>',
    bolt: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M13 2 4 14h7l-1 8 9-12h-7l1-8Z"/></svg>',
    play: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg>',
  };

  // ------------------------------------------------------------ accueil
  function renderHome() {
    $("#scGrid").innerHTML = SCENARIOS.map((sc) => {
      const n = ENDINGS.filter((e) => found.has(`${sc.id}:${e.id}`)).length;
      return `<button class="sc-tile" type="button" data-start="${sc.id}" style="--sc:${sc.color};--sc-soft:${sc.soft}">
        <span class="sc-band" aria-hidden="true"></span>
        <span class="kicker">${t(sc.kicker)}</span>
        <h3>${t(sc.title)}</h3>
        <span class="sc-brand">${t(sc.brand)} · <span class="sc-tag">${esc(sc.tag)}</span></span>
        <p>${t(sc.pitch)}</p>
        <span class="tile-meta"><span class="pill">${t(sc.crisis)}</span><span class="pill ${n ? "is-brand" : ""}">${n}/${ENDINGS.length} fins</span></span>
        <span class="sc-go">Gérer la crise ${ICON.arrow}</span>
      </button>`;
    }).join("");
  }

  // ------------------------------------------------------------ partie
  let S = null; // état de la partie en cours
  let gameShownFor; // partie actuellement affichée dans l'onglet « Cellule de crise »

  function newGame(id) {
    const sc = SCENARIOS.find((s) => s.id === id);
    const steps = sc.questions.map((q) => ({ kind: "q", ...q }));
    steps.splice(5, 0, { kind: "twist", time: "Jour 3 · 8 h 00", q: "Comment répondez-vous à cette nouvelle révélation ?", a: sc.twistAnswers });
    S = {
      sc, steps, idx: 0, conf: 40, buzz: 22, best: 0, flags: {}, repaired: {}, events: 0,
      history: [], feed: [], picked: null, phase: "briefing", mainTotal: steps.length,
    };
  }

  function startScenario(id) {
    newGame(id);
    gameShownFor = S;
    renderGame();
    if (location.hash !== "#jeu") location.hash = "jeu";
    window.scrollTo({ top: 0, behavior: REDUCE ? "auto" : "smooth" });
  }

  // squelette du jeu (panneau téléphone + scène 3D + panneau principal)
  function mountGame() {
    const sc = S.sc;
    const root = $("#game");
    root.style.setProperty("--sc", sc.color);
    root.style.setProperty("--sc-soft", sc.soft);
    root.innerHTML = `<div class="split game">
      <aside><div class="side-inner phone">
        <div class="phone-top">
          <div class="phone-notch" aria-hidden="true"></div>
          <div class="phone-head"><span class="kicker">En direct</span><strong class="phone-tag">${esc(sc.tag)}</strong>
            <span class="phone-count"><span id="tagCount">0</span> publications</span></div>
          <div class="gauges">
            <div class="gauge"><div class="gauge-head"><span>Confiance du public</span><strong id="gConf">0</strong></div><div class="meter"><i id="mConf"></i></div></div>
            <div class="gauge is-buzz"><div class="gauge-head"><span>Intensité du bad buzz</span><strong id="gBuzz">0</strong></div><div class="meter"><i id="mBuzz"></i></div></div>
          </div>
        </div>
        <div class="feed" id="feed" aria-live="polite" aria-label="Fil des réseaux sociaux"></div>
      </div></aside>
      <div class="game-main">
        <div class="stage card stage-box" id="stageBox">
          ${has3D ? '<canvas id="gameCanvas" aria-hidden="true"></canvas>' : ""}
          <div class="stage-top"><span class="pill stage-pill">${t(sc.brand)}</span><span class="pill stage-fict">Scénario fictif</span></div>
          <div class="stage-time" id="stageTime">Jour 1</div>
          <div class="stage-progress" aria-hidden="true"><i id="stageBar"></i></div>
        </div>
        <div id="panel"></div>
      </div>
    </div>`;
    if (has3D) {
      gameStage?.dispose();
      gameStage = Stage3D.create($("#gameCanvas"), { mode: "game", scenario: sc.id });
    }
  }

  function renderGame() {
    if (!S) {
      $("#game").innerHTML = `<div class="wrap"><div class="card empty-game">
        <div class="kicker">Cellule de crise</div><h1>Aucune crise en cours… pour l’instant.</h1>
        <p>Choisissez un scénario pour entrer dans la cellule de crise.</p>
        <a class="btn-primary" href="#accueil">Voir les scénarios ${ICON.arrow}</a></div></div>`;
      return;
    }
    mountGame();
    S.feed.slice().reverse().forEach((p) => addPost(p, false));
    updateGauges(false);
    if (S.phase === "briefing") renderBriefing();
    else if (S.phase === "play") renderStep();
    else renderEnding();
  }

  // ------------------------------------------------------------ fil social
  const initials = (h) => h.replace(/^@/, "").split(/[._\s]/).filter(Boolean).slice(0, 2).map((w) => w[0]).join("").toUpperCase();
  const hue = (s) => [...s].reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 360, 7);
  function postHTML([plat, who, text, stat], fresh) {
    const sc = S.sc;
    who = fill(who, sc); text = fill(text, sc);
    const av = plat === "interne" ? "background:var(--teal)" : plat === "presse" ? "background:var(--orange)" : `background:hsl(${hue(who)} 55% 46%)`;
    const html = esc(fr(text)).replace(/(#[\wÀ-ÿ]+)/g, '<span class="hash">$1</span>');
    return `<article class="post is-${plat}${fresh ? " is-new" : ""}">
      <span class="post-av" style="${av}">${esc(plat === "presse" ? "📰" : initials(who) || "?")}</span>
      <div class="post-body">
        <div class="post-head"><strong>${esc(who)}</strong><span class="post-plat">${PLATFORM[plat]}</span></div>
        <p>${html}</p>
        ${stat ? `<div class="post-meta">${ICON.heart}${t(stat)}</div>` : plat === "interne" || plat === "presse" ? "" : `<div class="post-meta">${ICON.heart}${fmt(200 + Math.random() * 9000)}</div>`}
      </div></article>`;
  }
  function addPost(p, record = true) {
    if (record) S.feed.push(p);
    const feed = $("#feed");
    if (!feed) return;
    feed.insertAdjacentHTML("afterbegin", postHTML(p, record));
    if (record) feed.scrollTo({ top: 0, behavior: REDUCE ? "auto" : "smooth" });
    while (feed.children.length > 40) feed.lastElementChild.remove();
  }

  // ------------------------------------------------------------ jauges
  function updateGauges(animate = true) {
    const set = (id, v) => {
      const el = $(id);
      if (!el) return;
      const from = +el.dataset.v || 0;
      el.dataset.v = v;
      if (!animate || REDUCE) { el.textContent = v; return; }
      const t0 = performance.now();
      const step = (now) => { const k = Math.min(1, (now - t0) / 700); el.textContent = Math.round(from + (v - from) * (1 - Math.pow(1 - k, 3))); if (k < 1) requestAnimationFrame(step); };
      requestAnimationFrame(step);
    };
    set("#gConf", S.conf); set("#gBuzz", S.buzz);
    if ($("#mConf")) $("#mConf").style.width = S.conf + "%";
    if ($("#mBuzz")) $("#mBuzz").style.width = S.buzz + "%";
    if ($("#tagCount")) $("#tagCount").textContent = fmt(Math.pow(S.buzz, 2.2) * 2.4 + 120);
    gameStage?.setMood(S.conf, S.buzz);
  }

  // ------------------------------------------------------------ briefing
  async function renderBriefing() {
    const sc = S.sc, run = S;
    $("#stageTime").textContent = "Jour 1 · le bad buzz démarre";
    $("#stageBar").style.width = "0%";
    $("#panel").innerHTML = `<article class="card briefing rise">
      <div class="briefing-head">
        <div class="kicker">${t(sc.kicker)} · ${t(sc.crisis)}</div>
        <h1>${t(sc.title)}</h1>
      </div>
      <div class="briefing-grid">
        <div class="vvideo" aria-label="Vidéo virale fictive">
          <div class="vvideo-scene" aria-hidden="true"><p class="vv-text"><span>${t(sc.viral)}</span></p></div>
          <div class="vvideo-side" aria-hidden="true"><span>${ICON.heart}<b id="vvLikes">0</b></span><span>💬<b id="vvComs">0</b></span><span>↗<b>Partager</b></span></div>
          <div class="vvideo-cap"><strong>${esc(sc.video.handle)}</strong><p>${t(sc.video.caption)}</p><span class="hash">${esc(sc.tag)}</span></div>
          <div class="vvideo-views"><span class="rec" aria-hidden="true"></span><b id="vvViews">0</b> vues</div>
          <div class="vvideo-bar" aria-hidden="true"><i></i></div>
        </div>
        <div class="briefing-text">
          ${sc.context.map((p) => `<p>${t(p)}</p>`).join("")}
          <blockquote class="viral"><span class="kicker">La phrase qui devient virale</span>« ${t(sc.viral)} »</blockquote>
        </div>
      </div>
      <h2 class="section-title">La chronologie</h2>
      <ol class="timeline" id="timeline">${sc.timeline.map(([h, e]) => `<li><span class="tl-h">${t(h)}</span><span>${t(e)}</span></li>`).join("")}</ol>
      <div class="inset mission"><span class="kicker">Votre mission</span><p>Vous êtes l’agence de communication mandatée en urgence par ${t(sc.brand)}. ${t(sc.mission)}</p></div>
      <div class="briefing-foot">
        <p class="hint">Répondez avec les touches <kbd>A</kbd> à <kbd>D</kbd>, puis <kbd>Entrée</kbd>.</p>
        <button class="btn-primary" type="button" id="goPlay">${ICON.bolt}Entrer dans la cellule de crise</button>
      </div>
      <p class="disclaimer">Scénario fictif : faits, comptes et publications inventés pour l’exercice.</p>
    </article>`;
    $("#goPlay").addEventListener("click", beginPlay);

    // la vidéo « s'emballe » : compteurs, chronologie et fil qui se remplit
    const views = $("#vvViews"), likes = $("#vvLikes"), coms = $("#vvComs");
    const t0 = performance.now(), dur = REDUCE ? 10 : 5200;
    const tick = (now) => {
      if (S !== run || !views.isConnected) return;
      const k = Math.min(1, (now - t0) / dur), e = 1 - Math.pow(1 - k, 2.4);
      views.textContent = fmt(sc.video.views * e);
      likes.textContent = fmt(sc.video.views * 0.11 * e);
      coms.textContent = fmt(sc.video.views * 0.012 * e);
      if (k < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
    const items = $$("#timeline li");
    for (let i = 0; i < items.length; i++) {
      await wait(i ? 750 : 400);
      if (S !== run || S.phase !== "briefing") return;
      items[i].classList.add("is-on");
      if (sc.feed[i] && !S.feed.includes(sc.feed[i])) addPost(sc.feed[i]);
      S.buzz = Math.round(22 + (48 * (i + 1)) / items.length);
      S.conf = Math.round(60 - (20 * (i + 1)) / items.length);
      updateGauges();
    }
  }

  function beginPlay() {
    S.sc.feed.forEach((p) => { if (!S.feed.includes(p)) addPost(p); });
    S.buzz = 70; S.conf = 40;
    updateGauges();
    S.phase = "play";
    renderStep();
    scrollToPanel();
  }

  function scrollToPanel() {
    const p = $("#stageBox");
    if (p && p.getBoundingClientRect().top < 60) p.scrollIntoView({ behavior: REDUCE ? "auto" : "smooth", block: "start" });
  }

  // ------------------------------------------------------------ étapes
  function mainIndex() { return S.steps.slice(0, S.idx + 1).filter((s) => s.kind !== "event").length; }

  function renderStep() {
    const step = S.steps[S.idx], sc = S.sc;
    S.picked = null;
    const n = mainIndex();
    $("#stageTime").textContent = fr(step.time);
    $("#stageBar").style.width = ((n - (step.kind === "event" ? 0 : 1)) / S.mainTotal) * 100 + "%";

    let head = "", intro = "";
    if (step.kind === "q") {
      head = `<span class="question-num">${n}</span><div><div class="kicker">Décision ${n} sur ${S.mainTotal} · ${t(step.time)}</div><h2 class="question-title">${t(step.q)}</h2></div>`;
    } else {
      const isTwist = step.kind === "twist";
      const ev = isTwist ? sc.twist : step.ev;
      head = `<span class="question-num is-alert">${ICON.bolt}</span><div><div class="kicker alert">${isTwist ? `Décision ${n} sur ${S.mainTotal} · ` : ""}Rebondissement · ${t(step.time)}</div><h2 class="question-title">${t(fill(ev.title, sc))}</h2></div>`;
      intro = `<p class="event-text">${t(fill(ev.text, sc))}</p><p class="event-q">${t(fill(step.q, sc))}</p>`;
    }
    const letters = "ABCD";
    $("#panel").innerHTML = `<article class="question is-active ${step.kind !== "q" ? "is-event" : ""} rise" id="qCard">
      <div class="question-head">${head}</div>
      ${intro}
      <div class="answers" role="radiogroup">${step.a.map((a, i) => `<button class="answer" role="radio" aria-checked="false" data-i="${i}"><span class="answer-letter">${letters[i]}</span><span>${t(fill(a.t, sc))}</span></button>`).join("")}</div>
      <div id="verdict"></div>
    </article>`;
    $$("#qCard .answer").forEach((b) => b.addEventListener("click", () => pick(+b.dataset.i)));

    // l'événement s'annonce dans le fil
    if (step.kind !== "q" && !step.announced) {
      step.announced = true;
      const ev = step.kind === "twist" ? sc.twist : step.ev;
      setTimeout(() => { addPost(ev.post); S.buzz = clamp(S.buzz + 6, 0, 100); updateGauges(); gameStage?.react("bad"); }, REDUCE ? 0 : 350);
    }
  }

  function pick(i) {
    if (S.picked !== null) return;
    const step = S.steps[S.idx], sc = S.sc, a = step.a[i];
    S.picked = i;
    const card = $("#qCard");
    card.classList.add("is-answered");
    card.classList.remove("is-active");
    const bestRank = Math.max(...step.a.map((x) => RANK[x.q]));
    $$("#qCard .answer").forEach((b, j) => {
      b.setAttribute("aria-checked", j === i);
      b.disabled = true;
      if (j === i) b.classList.add("just-picked");
      if (RANK[step.a[j].q] === bestRank && j !== i) b.classList.add("is-reco");
    });

    // effets
    const Q = QUALITY[a.q];
    let [dc, db] = Q.d;
    if (a.repair) { dc = 5; db = -6; }
    const c0 = S.conf, b0 = S.buzz;
    S.conf = clamp(S.conf + dc, 0, 100);
    S.buzz = clamp(S.buzz + db, 0, 100);
    if (step.kind !== "event" && a.q === "best") S.best++;
    if (a.f) S.flags[a.f] = (S.flags[a.f] || 0) + 1;
    if (a.repair) S.repaired[a.repair] = true;
    S.history.push({ kind: step.kind, q: fill(step.kind === "q" ? step.q : step.kind === "twist" ? sc.twist.title + " : " + step.q : step.ev.title + " : " + step.q, sc), a, best: step.a.filter((x) => RANK[x.q] === bestRank) });

    // rebondissement déclenché ?
    let triggered = null;
    if (a.f && EVENTS[a.f] && !S.flags["ev_" + a.f] && S.events < MAX_EVENTS) {
      S.flags["ev_" + a.f] = 1;
      S.events++;
      const ev = EVENTS[a.f];
      S.steps.splice(S.idx + 1, 0, { kind: "event", ev, time: ev.time, q: ev.question, a: ev.answers });
      triggered = ev;
    }

    const dConf = S.conf - c0, dBuzz = S.buzz - b0;
    const delta = (v, inv) => `<span class="delta ${v === 0 ? "flat" : (v > 0) !== !!inv ? "up" : "down"}">${v > 0 ? "▲ +" : v < 0 ? "▼ −" : "= "}${Math.abs(v)}</span>`;
    const isLast = S.idx === S.steps.length - 1;
    $("#verdict").innerHTML = `<div class="verdict is-${a.q} rise">
      <div class="verdict-head"><span class="pill ${Q.pill}">${Q.label}</span>
        <span class="verdict-deltas">Confiance ${delta(dConf)} · Bad buzz ${delta(dBuzz, true)}</span></div>
      <p>${t(fill(a.why, sc))}</p>
      ${triggered ? `<p class="verdict-warn">${ICON.bolt}Votre choix va avoir des conséquences…</p>` : ""}
      <div class="verdict-foot"><button class="btn-primary" type="button" id="nextBtn">${isLast ? "Découvrir ma fin" : triggered ? "Voir la suite" : "Décision suivante"}${ICON.arrow}</button></div>
    </div>`;
    $("#nextBtn").addEventListener("click", next);
    setTimeout(() => $("#nextBtn")?.focus({ preventScroll: true }), 50);
    $("#verdict").scrollIntoView({ behavior: REDUCE ? "auto" : "smooth", block: "nearest" });

    addPost(a.r);
    updateGauges();
    gameStage?.react(a.q);
  }

  function next() {
    if (S.idx < S.steps.length - 1) {
      S.idx++;
      renderStep();
      scrollToPanel();
    } else {
      S.phase = "end";
      renderEnding();
      scrollToPanel();
    }
  }

  // ------------------------------------------------------------ fin
  function chooseEnding() {
    const f = (k) => S.flags[k] || 0;
    const open = (k) => f(k) > 0 && !S.repaired[k];
    if (S.best >= 10 && !["censure", "agressif", "facade", "silence", "obstine"].some((k) => f(k))) return "legende";
    if (f("obstine") || (f("agressif") >= 2 && !S.repaired.agressif)) return "tribunal";
    if (open("censure")) return "streisand";
    if (f("silence") >= 2 && !S.repaired.silence) return "oubli";
    if (f("facade") >= 2 && !S.repaired.facade) return "facade";
    if (S.conf < 30) return "boycott";
    if (Object.keys(S.repaired).length && S.conf >= 55) return "remontada";
    if (S.conf >= 70) return "maitrise";
    return "fragile";
  }

  function renderEnding() {
    const sc = S.sc;
    if (!S.endingId) {
      S.endingId = chooseEnding();
      const key = `${sc.id}:${S.endingId}`;
      S.isNew = !found.has(key);
      found.add(key); saveEnds(); updateBadge(); renderHome(); renderEnds();
    }
    const E = ENDINGS.find((e) => e.id === S.endingId);
    const [headline, detail] = sc.endings[E.id];
    const [toneLabel, tonePill] = TONE[E.tone];
    const scFound = ENDINGS.filter((e) => found.has(`${sc.id}:${e.id}`)).length;
    const nEvents = S.steps.filter((s) => s.kind === "event").length;
    $("#stageTime").textContent = "30 jours plus tard";
    $("#stageBar").style.width = "100%";
    gameStage?.ending(E.tone);
    if (E.tone === "pos") { S.buzz = Math.min(S.buzz, 15); } else if (E.tone === "neg") { S.buzz = Math.max(S.buzz, 85); }
    updateGauges();
    if (!S.endPosted) {
      S.endPosted = true;
      addPost(["presse", "Le Fil Conso", headline]);
    }

    $("#panel").innerHTML = `<article class="card ending is-${E.tone} rise">
      <div class="ending-grid">
        <div>
          <div class="ending-pills"><span class="pill ${tonePill}">${toneLabel}</span>${S.isNew ? '<span class="pill is-brand new-badge">Nouvelle fin débloquée</span>' : '<span class="pill">Fin déjà découverte</span>'}</div>
          <div class="kicker">${t(sc.brand)} · 30 jours plus tard</div>
          <h1>${t(E.title)}</h1>
          <div class="press"><span class="press-src">Le Fil Conso · À la une</span><strong>${t(headline)}</strong></div>
          <p class="ending-story">${t(fill(E.story.replace("{detail}", detail), sc))}</p>
        </div>
        <div class="ending-score">${Ynov.ring(S.conf, "confiance du public")}</div>
      </div>
      <div class="inset lesson"><span class="kicker">À retenir</span><p>${t(E.lesson)}</p></div>
      <div class="stats ending-stats">
        <div class="stat"><strong>${S.best}/${S.mainTotal}</strong><span>Excellents réflexes</span></div>
        <div class="stat"><strong>${S.buzz}</strong><span>Intensité finale du bad buzz</span></div>
        <div class="stat"><strong>${nEvents}</strong><span>Rebondissement${nEvents > 1 ? "s" : ""} provoqué${nEvents > 1 ? "s" : ""}</span></div>
        <div class="stat"><strong>${scFound}/${ENDINGS.length}</strong><span>Fins découvertes ici</span></div>
      </div>
      <div class="end-slots" aria-label="Fins de ce scénario">${ENDINGS.map((e) => {
        const on = found.has(`${sc.id}:${e.id}`);
        return `<span class="slot ${on ? "is-on is-" + e.tone : ""} ${e.id === E.id ? "is-current" : ""}" title="${on ? esc(fr(e.title)) : "Fin à découvrir"}">${on ? esc(fr(e.title)) : "?"}</span>`;
      }).join("")}</div>
      <div class="ending-actions">
        <button class="btn-primary" type="button" id="replay">${ICON.replay}Rejouer pour une autre fin</button>
        <a class="btn-soft" href="#accueil">Choisir une autre crise</a>
        <a class="btn-link" href="#fins">Voir toutes les fins</a>
      </div>
    </article>
    <h2 class="section-title">Votre parcours, décision par décision</h2>
    <ol class="recap">${S.history.map((h, i) => {
      const Q = QUALITY[h.a.q];
      const good = h.best.includes(h.a);
      return `<li class="recap-item ${h.kind !== "q" ? "is-event" : ""}">
        <span class="recap-num">${h.kind === "q" ? i + 1 - S.history.slice(0, i).filter((x) => x.kind === "event").length : ICON.bolt}</span>
        <div><p class="recap-q">${t(h.q)}</p>
          <p class="recap-a"><span class="pill ${Q.pill}">${Q.label}</span> ${t(fill(h.a.t, sc))}</p>
          ${good ? "" : `<p class="recap-best"><strong>Meilleure option :</strong> ${t(fill(h.best[0].t, sc))}</p>`}
        </div></li>`;
    }).join("")}</ol>`;
    $("#replay").addEventListener("click", () => startScenario(sc.id));
    if (S.isNew && E.tone === "pos") toast("Nouvelle fin débloquée : " + fr(E.title));
  }

  // ------------------------------------------------------------ collection
  function renderEnds() {
    $("#endsList").innerHTML = SCENARIOS.map((sc) => {
      const n = ENDINGS.filter((e) => found.has(`${sc.id}:${e.id}`)).length;
      return `<section class="ends-block" style="--sc:${sc.color};--sc-soft:${sc.soft}">
        <div class="ends-head"><div><div class="kicker">${t(sc.kicker)}</div><h2>${t(sc.title)}</h2></div>
          <div class="ends-meta"><div class="meter"><i style="width:${(n / ENDINGS.length) * 100}%"></i></div><span>${n}/${ENDINGS.length}</span>
          <button class="btn-small" type="button" data-start="${sc.id}">${n ? "Rejouer" : "Jouer"}</button></div></div>
        <div class="ends-grid">${ENDINGS.map((e) => {
          const on = found.has(`${sc.id}:${e.id}`);
          const [label, pill] = TONE[e.tone];
          return on
            ? `<div class="end-card is-${e.tone}"><span class="pill ${pill}">${label}</span><h3>${t(e.title)}</h3><p>${t(sc.endings[e.id][0])}</p></div>`
            : `<div class="end-card is-locked"><span class="lock" aria-hidden="true">?</span><h3>Fin à découvrir</h3><p><strong>Indice :</strong> ${t(HINTS[e.id])}</p></div>`;
        }).join("")}</div></section>`;
    }).join("");
  }

  // ------------------------------------------------------------ lexique
  function renderLexique() {
    $("#lexGrid").innerHTML = LEXIQUE.map(([k, v]) => `<div class="lex"><h3>${t(k)}</h3><p>${t(v)}</p></div>`).join("");
    $("#jobGrid").innerHTML = METIERS.map(([k, v]) => `<div class="lex is-job"><h3>${t(k)}</h3><p>${t(v)}</p></div>`).join("");
  }

  // ------------------------------------------------------------ événements globaux
  document.addEventListener("click", (e) => {
    const b = e.target.closest("[data-start]");
    if (b) startScenario(b.dataset.start);
  });
  $("#resetEnds").addEventListener("click", (e) => Ynov.armed(e.currentTarget, "Confirmer l’effacement", () => {
    found = new Set(); saveEnds(); updateBadge(); renderEnds(); renderHome(); toast("Collection effacée.");
  }));
  document.addEventListener("keydown", (e) => {
    if (!S || S.phase !== "play" || location.hash !== "#jeu" || e.metaKey || e.ctrlKey || e.altKey) return;
    if (/^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName)) return;
    const i = "abcd".indexOf(e.key.toLowerCase());
    if (i >= 0 && S.picked === null && i < S.steps[S.idx].a.length) { e.preventDefault(); pick(i); }
    else if (e.key === "Enter" && S.picked !== null && document.activeElement?.id !== "nextBtn") { e.preventDefault(); next(); }
  });

  // ------------------------------------------------------------ démarrage
  renderHome(); renderEnds(); renderLexique(); updateBadge();
  tabsApi = Ynov.init({
    onChange(view) {
      if (view === "jeu" && gameShownFor !== S) { gameShownFor = S; renderGame(); }
    },
  });
  $("#toScenarios").addEventListener("click", () => $("#scenarios").scrollIntoView({ behavior: REDUCE ? "auto" : "smooth" }));
  (document.fonts?.ready || Promise.resolve()).then(() => {
    if (has3D) homeStage = Stage3D.create($("#homeCanvas"), { mode: "home" });
    else $$(".stage-box").forEach((b) => b.classList.add("no-3d"));
  });
})();
