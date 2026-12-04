/* Crisis Room — mise en scène du jeu (aucun appel réseau, tout le contenu est dans data.js). */
(() => {
  const { SCENARIOS, EVENTS, ENDINGS, LEXIQUE, METIERS } = window.CRISIS;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = Ynov.esc, toast = Ynov.toast;

  // ------------------------------------------------------------ utilitaires
  const NB = " ";
  const fr = (s) => String(s ?? "").replace(/ ([?!:;%»])/g, NB + "$1").replace(/« /g, "«" + NB);
  const t = (s) => esc(fr(s));
  const fill = (s, sc) => String(s).replaceAll("{brand}", sc.brand).replaceAll("{tag}", sc.tag);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const SPEED = new URLSearchParams(location.search).has("fast") ? 0.05 : 1;
  let skipping = false;
  const wait = (ms) => new Promise((r) => setTimeout(r, skipping ? 0 : ms * SPEED));
  const show = (el, on = true) => { el.hidden = !on; };

  const QUALITY = {
    best: { label: "Excellent réflexe", cls: "is-best", d: [7, -8] },
    ok: { label: "Correct", cls: "is-ok", d: [2, -3] },
    bad: { label: "Mauvaise idée", cls: "is-bad", d: [-6, 6] },
    worst: { label: "Catastrophe", cls: "is-worst", d: [-10, 11] },
  };
  const RANK = { best: 3, ok: 2, bad: 1, worst: 0 };
  const PLATFORM = { tiktok: "TikTok", insta: "Instagram", x: "X", interne: "Messagerie interne", presse: "Presse" };
  const TONE = { pos: ["Fin positive", "is-pos"], mid: ["Fin mitigée", "is-mid"], neg: ["Fin négative", "is-neg"] };
  const HINTS = {
    legende: "Faites un sans-faute, du début à la fin.", remontada: "Commettez une erreur… puis rattrapez-la.",
    maitrise: "Gérez bien la crise, sans forcément être parfait.", fragile: "Restez au milieu du gué.",
    facade: "Changez la forme, jamais le fond.", oubli: "Laissez les autres parler à votre place.",
    streisand: "Faites disparaître ce qui dérange.", tribunal: "Montrez les dents, et ne reculez pas.",
    boycott: "Enchaînez les mauvaises décisions.",
  };
  const MAX_EVENTS = 3;

  // qui pose la question ? (selon le sujet)
  function speakerFor(step) {
    if (step.kind === "event") return "hugo";
    if (step.kind === "twist") return "malik";
    const q = step.q.toLowerCase();
    if (/indicateur|mesurer|évaluer/.test(q)) return "malik";
    if (/fuite|poursuites|justice|faux témoignage|diffam/.test(q)) return "ines";
    if (/influenceur|dermatologue|spécialiste|ton |communiquer|campagne|répon/.test(q)) return "hugo";
    return "claire";
  }

  // ------------------------------------------------------------ collection
  const STORE = "crisisroom.endings.v1";
  let found = (() => { try { return new Set(JSON.parse(localStorage.getItem(STORE) || "[]")); } catch { return new Set(); } })();
  const saveEnds = () => { try { localStorage.setItem(STORE, JSON.stringify([...found])); } catch {} };
  const totalEnds = SCENARIOS.length * ENDINGS.length;
  const updateBadge = () => ($("#endBadge").textContent = `${found.size}/${totalEnds}`);

  // ------------------------------------------------------------ monde 3D
  let W = null;
  const has3D = !!(window.World && window.Stage3D && Stage3D.supported());
  const noop = () => Promise.resolve(null);
  const world = new Proxy({}, { get: (_, k) => (W && W[k]) || noop });
  const CAST = window.World ? World.CAST : {};
  // décale le cadrage 3D pour que la scène reste visible à côté d'un panneau latéral (side: 1 = panneau à gauche, -1 = à droite)
  function frameAround(el, side) {
    if (!el || innerWidth < 720) return world.inset(0);
    world.inset(side * (el.getBoundingClientRect().width + 24) / 2);
  }

  // ------------------------------------------------------------ état
  let S = null;
  let token = 0; // invalide les séquences asynchrones en cours quand on change d'écran

  // ------------------------------------------------------------ HUD
  function updateGauges() {
    if (!S) return;
    $("#gConf").textContent = S.conf; $("#gBuzz").textContent = S.buzz;
    $("#gConfBar").style.width = S.conf + "%"; $("#gBuzzBar").style.width = S.buzz + "%";
    $("#hudGauges").classList.toggle("is-alarm", S.buzz >= 75);
    world.setMood(S.conf, S.buzz);
  }
  const initials = (h) => h.replace(/^@/, "").split(/[._\s]/).filter(Boolean).slice(0, 2).map((w) => w[0]).join("").toUpperCase();
  const hue = (s) => [...s].reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 360, 7);
  function postHTML([plat, who, text, stat], cls = "") {
    const sc = S.sc;
    who = fill(who, sc); text = fill(text, sc);
    const av = plat === "interne" ? "var(--teal)" : plat === "presse" ? "var(--orange)" : `hsl(${hue(who)} 55% 46%)`;
    return `<article class="post is-${plat} ${cls}"><span class="post-av" style="background:${av}">${plat === "presse" ? "INFO" : esc(initials(who) || "?")}</span>
      <div><div class="post-head"><strong>${esc(who)}</strong><span>${PLATFORM[plat]}</span></div>
      <p>${esc(fr(text)).replace(/(#[\wÀ-ÿ]+)/g, '<span class="hash">$1</span>')}</p>${stat ? `<small>${t(stat)}</small>` : ""}</div></article>`;
  }
  function addPost(p) {
    S.feed.push(p);
    world.addPost([p[0], fill(p[1], S.sc), fill(p[2], S.sc), p[3]]);
    $("#feedCount").textContent = S.feed.length;
    $("#drawerList").insertAdjacentHTML("afterbegin", postHTML(p));
    const box = $("#notifs");
    box.insertAdjacentHTML("afterbegin", postHTML(p, "notif"));
    const el = box.firstElementChild;
    const max = innerWidth < 720 ? 1 : 3;
    while (box.children.length > max) box.lastElementChild.remove();
    setTimeout(() => { el.classList.add("is-out"); setTimeout(() => el.remove(), 400); }, 5200 * (SPEED < 1 ? 0.2 : 1));
  }

  // ------------------------------------------------------------ bulle de dialogue (suit le personnage)
  let speechTarget = null;
  function placeSpeech() {
    const el = $("#speech");
    if (el.hidden) return;
    const p = W && speechTarget && innerWidth >= 720 ? W.project(speechTarget) : null;
    if (!p || !p.visible) { el.classList.add("is-docked"); el.style.left = el.style.top = ""; return; }
    el.classList.remove("is-docked");
    const w = el.offsetWidth, h = el.offsetHeight;
    const x = clamp(p.x - w / 2, 16, innerWidth - w - 16);
    const y = clamp(p.y - h - 18, 86, innerHeight - h - 16);
    el.style.left = x + "px"; el.style.top = y + "px";
    el.style.setProperty("--tail", clamp(p.x - x, 30, w - 30) + "px");
  }
  function speech(who, html, cls = "") {
    speechTarget = who;
    const el = $("#speech");
    const c = CAST[who];
    el.className = "speech " + cls;
    el.innerHTML = `<div class="speech-who">${who === "vous" ? "Vous" : `${esc(c?.name || "")} <span>${esc(c?.role || "")}</span>`}</div>${html}`;
    show(el);
    placeSpeech();
  }
  const hideSpeech = () => { show($("#speech"), false); speechTarget = null; };

  // ------------------------------------------------------------ accueil
  function renderCases() {
    $("#cases").innerHTML = SCENARIOS.map((sc, i) => {
      const n = ENDINGS.filter((e) => found.has(`${sc.id}:${e.id}`)).length;
      return `<button class="case" type="button" data-start="${sc.id}" style="--c:${sc.color}">
        <span class="case-bg case-bg--${sc.id}" aria-hidden="true"><img src="assets/brands/${sc.id}-light.png" alt="" /></span>
        <span class="case-n">0${i + 1}</span>
        <span class="case-body"><span class="case-brand">${t(sc.brand)} · <em>${esc(sc.tag)}</em></span>
        <strong>${t(sc.title)}</strong><span class="case-pitch">${t(sc.pitch)}</span></span>
        <span class="case-meta">${n}/${ENDINGS.length} fins</span></button>`;
    }).join("");
    $$("#cases .case").forEach((b) => {
      b.addEventListener("mouseenter", () => world.hover(b.dataset.start));
      b.addEventListener("focus", () => world.hover(b.dataset.start));
      b.addEventListener("mouseleave", () => world.hover(null));
    });
  }
  function goHome() {
    token++; skipping = false; S = null;
    ["#dossier", "#speech", "#choices", "#debrief", "#result", "#caption", "#skipBtn", "#hudStatus", "#hudGauges", "#feedBtn", "#drawer"].forEach((s) => show($(s), false));
    $("#notifs").innerHTML = "";
    document.body.classList.remove("is-cinema", "is-playing");
    renderCases();
    show($("#home"));
    world.setScenario(null);
    frameHome();
    world.speak(null);
    world.shot("lobby", { dur: 2 });
  }

  function frameHome() {
    if (innerWidth <= 980) return world.inset(0);
    world.inset(-($(".home-pick").getBoundingClientRect().width + 24) / 2 + 60);
  }
  addEventListener("resize", () => { if (!S) frameHome(); });

  // ------------------------------------------------------------ partie
  function newGame(id) {
    const sc = SCENARIOS.find((s) => s.id === id);
    const steps = sc.questions.map((q) => ({ kind: "q", ...q }));
    steps.splice(5, 0, { kind: "twist", time: "Jour 3 · 8 h 00", q: "Comment répondez-vous à cette nouvelle révélation ?", a: sc.twistAnswers });
    S = { sc, steps, idx: 0, conf: 55, buzz: 15, best: 0, flags: {}, repaired: {}, events: 0, history: [], feed: [], picked: null, mainTotal: steps.length };
  }

  function caption(html) {
    const el = $("#caption");
    el.innerHTML = html; show(el);
    el.classList.remove("is-in"); void el.offsetWidth; el.classList.add("is-in");
  }

  async function start(id) {
    const my = ++token;
    newGame(id);
    const sc = S.sc;
    ["#home", "#result", "#dossier", "#debrief", "#choices", "#speech", "#drawer"].forEach((s) => show($(s), false));
    $("#drawerList").innerHTML = ""; $("#feedCount").textContent = "0"; $("#notifs").innerHTML = "";
    $("#hudBrand").innerHTML = `<img class="chip-logo" src="assets/brands/${sc.id}-light.png" alt="" />${esc(sc.brand)}`; $("#hudBrand").style.setProperty("--c", sc.color);
    $("#hudTime").textContent = "Jour 1";
    show($("#hudStatus")); show($("#hudGauges")); show($("#feedBtn"));
    document.body.classList.add("is-cinema", "is-playing");
    world.inset(0);
    world.setScenario(sc.id, sc.brand, sc.tag);
    updateGauges();
    skipping = false;
    show($("#skipBtn"));

    // --- intro cinématique
    world.playVideo({ handle: sc.video.handle, caption: fr(sc.video.caption), views: sc.video.views });
    world.shot("wall", { dur: 2.8 });
    caption(`<span class="cap-k">${t(sc.kicker)} · Scénario fictif</span><span class="cap-title">${t(sc.title)}</span>`);
    await wait(5000); if (my !== token) return;
    // durée d'affichage selon la longueur du texte (~14 caractères/s, min 4,5 s)
    const readMs = (txt) => Math.max(4500, 1800 + String(txt).length * 70);
    const shots = ["wall", "wall", "tv", "window", "tag", "window"];
    for (let i = 0; i < sc.timeline.length; i++) {
      const [h, e] = sc.timeline[i];
      $("#hudTime").textContent = fr(h === "J+1" ? "Jour 2" : "Jour 1 · " + h);
      caption(`<span class="cap-time">${t(h)}</span><span class="cap-text">${t(e)}</span>`);
      if (i === 2) world.stopVideo();
      if (sc.feed[i]) addPost(sc.feed[i]);
      S.buzz = Math.round(15 + (55 * (i + 1)) / sc.timeline.length);
      S.conf = Math.round(55 - (15 * (i + 1)) / sc.timeline.length);
      updateGauges();
      world.shot(shots[i] || "wide", { dur: 2.4 });
      await wait(readMs(fr(e))); if (my !== token) return;
    }
    sc.feed.forEach((p) => { if (!S.feed.includes(p)) addPost(p); });
    world.stopVideo();
    skipping = false;
    show($("#skipBtn"), false);
    show($("#caption"), false);
    document.body.classList.remove("is-cinema");
    S.buzz = 70; S.conf = 40; updateGauges();
    world.shot("wide", { dur: 2 });
    await wait(600); if (my !== token) return;
    openDossier();
  }

  function openDossier() {
    const sc = S.sc;
    const d = $("#dossier");
    d.innerHTML = `<h2>${t(sc.title)}</h2>
      <p class="dossier-type">${t(sc.crisis)}</p>
      ${sc.context.map((p) => `<p>${t(p)}</p>`).join("")}
      <blockquote>« ${t(sc.viral)} »</blockquote>
      <div class="mission"><span class="eyebrow">Votre mission</span><p>Vous êtes l’agence mandatée en urgence par ${t(sc.brand)}. ${t(sc.mission)}</p></div>
      <p class="keys">Choisissez avec <kbd>A</kbd>–<kbd>D</kbd>, validez avec <kbd>Entrée</kbd>.</p>
      <button class="cta" type="button" id="goPlay">Prendre la crise en main <span aria-hidden="true">→</span></button>`;
    show(d); d.scrollTop = 0;
    frameAround(d, 1);
    $("#goPlay").addEventListener("click", () => { show(d, false); world.inset(0); runStep(); });
  }

  // ------------------------------------------------------------ étapes
  const mainIndex = () => S.steps.slice(0, S.idx + 1).filter((s) => s.kind !== "event").length;

  async function runStep() {
    const my = token;
    const step = S.steps[S.idx], sc = S.sc;
    S.picked = null;
    show($("#debrief"), false);
    const who = speakerFor(step);
    step.who = who;
    $("#hudTime").textContent = fr(step.time);
    const n = mainIndex();

    if (step.kind !== "q" && !step.announced) {
      const ev = step.kind === "twist" ? sc.twist : step.ev;
      step.announced = true;
      addPost(ev.post);
      S.buzz = clamp(S.buzz + 6, 0, 100); updateGauges();
      world.react("bad");
      world.shot("window", { dur: 1.2 });
      caption(`<span class="cap-alert">Rebondissement</span><span class="cap-text">${t(fill(ev.title, sc))}</span>`);
      await wait(1900); if (my !== token) return;
      show($("#caption"), false);
    }
    world.speak(who);
    await world.shot("speaker", { who, dur: 1.3 });
    if (my !== token) return;

    const meta = `<span class="speech-meta">${step.kind === "event" ? "Rebondissement" : `Décision ${n}/${S.mainTotal}`} · ${t(step.time)}</span>`;
    if (step.kind === "q") speech(who, `${meta}<p class="speech-q">${t(step.q)}</p>`);
    else {
      const ev = step.kind === "twist" ? sc.twist : step.ev;
      speech(who, `${meta}<p class="speech-ev"><strong>${t(fill(ev.title, sc))}.</strong> ${t(fill(ev.text, sc))}</p><p class="speech-q">${t(fill(step.q, sc))}</p>`, "is-alert");
    }
    const L = "ABCD";
    const ch = $("#choices");
    ch.innerHTML = step.a.map((a, i) => `<button class="choice" type="button" data-i="${i}" style="--d:${i * 70}ms"><kbd>${L[i]}</kbd><span>${t(fill(a.t, sc))}</span></button>`).join("");
    ch.className = "choices" + (step.a.length === 3 ? " is-three" : "");
    show(ch);
    $$(".choice", ch).forEach((b) => b.addEventListener("click", () => pick(+b.dataset.i)));
  }

  async function pick(i) {
    if (!S || S.picked !== null) return;
    const my = token;
    const step = S.steps[S.idx], sc = S.sc, a = step.a[i];
    S.picked = i;
    $$("#choices .choice").forEach((b, j) => { b.disabled = true; b.classList.toggle("is-picked", j === i); b.classList.toggle("is-dim", j !== i); });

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
    const bestRank = Math.max(...step.a.map((x) => RANK[x.q]));
    const qLabel = step.kind === "q" ? step.q : (step.kind === "twist" ? sc.twist.title : step.ev.title) + " : " + step.q;
    S.history.push({ kind: step.kind, q: fill(qLabel, sc), a, best: step.a.filter((x) => RANK[x.q] === bestRank) });
    let triggered = null;
    if (a.f && EVENTS[a.f] && !S.flags["ev_" + a.f] && S.events < MAX_EVENTS) {
      S.flags["ev_" + a.f] = 1; S.events++;
      const ev = EVENTS[a.f];
      S.steps.splice(S.idx + 1, 0, { kind: "event", ev, time: ev.time, q: ev.question, a: ev.answers });
      triggered = ev;
    }

    // mise en scène : vous répondez, la salle réagit
    await wait(350); if (my !== token) return;
    show($("#choices"), false);
    world.speak(null);
    speech("vous", `<p class="speech-q">« ${t(fill(a.t, sc))} »</p>`, "is-you");
    await wait(1500); if (my !== token) return;
    hideSpeech();
    world.react(a.q, step.who);
    addPost(a.r);
    updateGauges();
    const shot = a.r[0] === "presse" ? "tv" : a.q === "best" ? "table" : a.q === "ok" ? "wall" : S.buzz > b0 ? "window" : "wall";
    world.shot(shot, { dur: 1.3 });
    await wait(1700); if (my !== token) return;

    const dConf = S.conf - c0, dBuzz = S.buzz - b0;
    const delta = (v, inv) => `<b class="${v === 0 ? "" : (v > 0) !== !!inv ? "up" : "down"}">${v > 0 ? "+" : v < 0 ? "−" : "±"}${Math.abs(v)}</b>`;
    const isLast = S.idx === S.steps.length - 1;
    const bestTxt = step.a.filter((x) => RANK[x.q] === bestRank)[0];
    const box = $("#debrief");
    box.className = "debrief " + Q.cls;
    box.innerHTML = `<div class="debrief-head"><span class="verdict">${Q.label}</span>
        <span class="deltas">Confiance ${delta(dConf)} <i></i> Bad buzz ${delta(dBuzz, true)}</span></div>
      <p>${t(fill(a.why, sc))}</p>
      ${RANK[a.q] < bestRank ? `<p class="better"><span>Meilleure option</span> ${t(fill(bestTxt.t, sc))}</p>` : ""}
      ${triggered ? `<p class="warn">⚡ Votre choix va avoir des conséquences…</p>` : ""}
      <button class="cta" type="button" id="nextBtn">${isLast ? "Découvrir ma fin" : triggered ? "Voir la suite" : "Continuer"} <span aria-hidden="true">→</span></button>`;
    show(box);
    $("#nextBtn").addEventListener("click", next);
  }

  function next() {
    if (!S || S.picked === null || $("#debrief").hidden) return;
    show($("#debrief"), false);
    if (S.idx < S.steps.length - 1) { S.idx++; runStep(); }
    else finish();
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

  async function finish() {
    const my = token, sc = S.sc;
    S.endingId = chooseEnding();
    const key = `${sc.id}:${S.endingId}`;
    S.isNew = !found.has(key);
    found.add(key); saveEnds(); updateBadge(); renderEnds(); renderCases();
    const E = ENDINGS.find((e) => e.id === S.endingId);
    const [headline] = sc.endings[E.id];
    world.speak(null);
    document.body.classList.add("is-cinema");
    $("#hudTime").textContent = "30 jours plus tard";
    caption(`<span class="cap-k">30 jours plus tard…</span>`);
    if (E.tone === "pos") S.buzz = Math.min(S.buzz, 12); else if (E.tone === "neg") S.buzz = Math.max(S.buzz, 88);
    updateGauges();
    world.ending(E.tone);
    await world.shot("street", { dur: 2.4 }); if (my !== token) return;
    await wait(2200); if (my !== token) return;
    addPost(["presse", "Le Fil Conso", headline]);
    world.dropPaper(fr(headline), E.tone, sc.brand);
    caption(`<span class="cap-k">À la une</span>`);
    await world.shot("paper", { dur: 1.6 }); if (my !== token) return;
    await wait(2300); if (my !== token) return;
    show($("#caption"), false);
    document.body.classList.remove("is-cinema");
    world.shot(E.tone === "neg" ? "window" : "wide", { dur: 2.4 });
    renderResult(E);
  }

  function renderResult(E) {
    const sc = S.sc;
    const [headline, detail] = sc.endings[E.id];
    const [toneLabel, toneCls] = TONE[E.tone];
    const scFound = ENDINGS.filter((e) => found.has(`${sc.id}:${e.id}`)).length;
    const nEvents = S.steps.filter((s) => s.kind === "event").length;
    const r = $("#result");
    r.className = "result " + toneCls;
    r.innerHTML = `<div class="result-tags"><span class="tone">${toneLabel}</span>${S.isNew ? '<span class="new">Nouvelle fin débloquée</span>' : '<span class="old">Fin déjà découverte</span>'}</div>
      <h2>${t(E.title)}</h2>
      <p class="result-head">« ${t(headline)} »</p>
      <p>${t(fill(E.story.replace("{detail}", detail), sc))}</p>
      <div class="lesson"><span class="eyebrow">À retenir</span><p>${t(E.lesson)}</p></div>
      <div class="result-stats">
        <div><b>${S.conf}${NB}%</b><span>confiance finale</span></div>
        <div><b>${S.best}/${S.mainTotal}</b><span>excellents réflexes</span></div>
        <div><b>${nEvents}</b><span>rebondissement${nEvents > 1 ? "s" : ""}</span></div>
      </div>
      <div class="slots" aria-label="Fins de ce scénario : ${scFound} sur ${ENDINGS.length}">${ENDINGS.map((e) => {
        const on = found.has(`${sc.id}:${e.id}`);
        return `<span class="slot ${on ? "is-on " + TONE[e.tone][1] : ""} ${e.id === E.id ? "is-current" : ""}" title="${on ? esc(fr(e.title)) : "Fin à découvrir"}"></span>`;
      }).join("")}<em>${scFound}/${ENDINGS.length} fins</em></div>
      <div class="result-actions">
        <button class="cta" type="button" id="replay">Rejouer pour une autre fin <span aria-hidden="true">↻</span></button>
        <button class="ghost" type="button" id="recapBtn">Mon parcours</button>
        <button class="ghost" type="button" id="otherBtn">Autre crise</button>
      </div>`;
    show(r); r.scrollTop = 0;
    frameAround(r, -1);
    $("#replay").addEventListener("click", () => start(sc.id));
    $("#recapBtn").addEventListener("click", () => { renderRecap(); openSheet("sheet-recap"); });
    $("#otherBtn").addEventListener("click", goHome);
    if (S.isNew) toast("Nouvelle fin débloquée : " + fr(E.title));
  }

  function renderRecap() {
    const sc = S.sc;
    let n = 0;
    $("#recapList").innerHTML = S.history.map((h) => {
      const Q = QUALITY[h.a.q];
      const good = h.best.includes(h.a);
      const num = h.kind === "event" ? "⚡" : ++n;
      return `<li class="${h.kind === "event" ? "is-event" : ""}"><span class="num">${num}</span><div>
        <p class="q">${t(h.q)}</p><p class="a"><span class="tag ${Q.cls}">${Q.label}</span>${t(fill(h.a.t, sc))}</p>
        ${good ? "" : `<p class="b"><strong>Meilleure option :</strong> ${t(fill(h.best[0].t, sc))}</p>`}</div></li>`;
    }).join("");
  }

  // ------------------------------------------------------------ feuilles
  function openSheet(id) { show($("#" + id)); $("#" + id + " .sheet-panel").scrollTop = 0; }
  function renderEnds() {
    $("#endsList").innerHTML = SCENARIOS.map((sc) => {
      const n = ENDINGS.filter((e) => found.has(`${sc.id}:${e.id}`)).length;
      return `<section class="ends" style="--c:${sc.color}">
        <div class="ends-head"><div><span class="eyebrow">${t(sc.kicker)}</span><h3>${t(sc.title)}</h3></div>
          <div class="ends-meta"><span class="bar"><i style="width:${(n / ENDINGS.length) * 100}%"></i></span>${n}/${ENDINGS.length}
          <button class="mini" type="button" data-start="${sc.id}">${n ? "Rejouer" : "Jouer"}</button></div></div>
        <div class="ends-grid">${ENDINGS.map((e) => {
          const on = found.has(`${sc.id}:${e.id}`);
          const [label, cls] = TONE[e.tone];
          return on ? `<div class="end ${cls}"><span class="tone">${label}</span><h4>${t(e.title)}</h4><p>${t(sc.endings[e.id][0])}</p></div>`
            : `<div class="end is-locked"><span class="lock">?</span><h4>Fin à découvrir</h4><p><strong>Indice :</strong> ${t(HINTS[e.id])}</p></div>`;
        }).join("")}</div></section>`;
    }).join("");
  }
  function renderLexique() {
    $("#lexGrid").innerHTML = LEXIQUE.map(([k, v]) => `<div class="lex"><h4>${t(k)}</h4><p>${t(v)}</p></div>`).join("");
    $("#jobGrid").innerHTML = METIERS.map(([k, v]) => `<div class="lex is-job"><h4>${t(k)}</h4><p>${t(v)}</p></div>`).join("");
  }

  // ------------------------------------------------------------ événements
  document.addEventListener("click", (e) => {
    const s = e.target.closest("[data-start]");
    if (s) { $$(".sheet").forEach((x) => show(x, false)); start(s.dataset.start); return; }
    const o = e.target.closest("[data-open]");
    if (o) { openSheet("sheet-" + o.dataset.open); return; }
    const c = e.target.closest("[data-close]");
    if (c) { show($("#" + c.dataset.close), false); return; }
    if (e.target.classList.contains("sheet")) show(e.target, false);
  });
  $("#homeBtn").addEventListener("click", goHome);
  $("#feedBtn").addEventListener("click", () => show($("#drawer"), $("#drawer").hidden));
  $("#skipBtn").addEventListener("click", () => { skipping = true; });
  $("#resetEnds").addEventListener("click", (e) => Ynov.armed(e.currentTarget, "Confirmer l’effacement", () => {
    found = new Set(); saveEnds(); updateBadge(); renderEnds(); renderCases(); toast("Collection effacée.");
  }));
  document.addEventListener("keydown", (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.key === "Escape") { $$(".sheet, #drawer").forEach((x) => show(x, false)); return; }
    if ($$(".sheet").some((x) => !x.hidden) || !S) return;
    const i = "abcd".indexOf(e.key.toLowerCase());
    if (!$("#choices").hidden && S.picked === null && i >= 0 && i < S.steps[S.idx].a.length) { e.preventDefault(); pick(i); return; }
    if (e.key === "Enter") {
      if (document.activeElement?.tagName === "BUTTON") return;
      if (!$("#debrief").hidden) { e.preventDefault(); next(); }
      else if (!$("#dossier").hidden) { e.preventDefault(); $("#goPlay").click(); }
    }
  });

  // ------------------------------------------------------------ démarrage
  Ynov.makeGrain();
  renderCases(); renderEnds(); renderLexique(); updateBadge();
  const fontsReady = document.fonts
    ? Promise.all([document.fonts.load('800 40px "Bricolage Grotesque"'), document.fonts.load('600 20px "Montserrat"')]).catch(() => {})
    : Promise.resolve();
  fontsReady.then(() => {
    if (has3D) {
      W = World.create($("#world"));
      W.onPick((id) => { if (!S) start(id); });
      W.onHover((id) => $$("#cases .case").forEach((b) => b.classList.toggle("is-hover", b.dataset.start === id)));
      W.onFrame(placeSpeech);
      frameHome();
    } else {
      show($("#nogl"));
      document.body.classList.add("no-3d");
    }
  });
})();
