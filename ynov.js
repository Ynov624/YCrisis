/* Style YNOV — petites briques JS sans dépendance (issues de YProfil / YQCM).
   Usage : <script src="ynov.js"></script> puis Ynov.init() (grain + onglets + toast). */
window.Ynov = (() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];

  // Grain du fond : PNG bruité généré une fois (compatible export PDF / html2canvas)
  function makeGrain() {
    const size = 180, c = document.createElement("canvas");
    c.width = c.height = size;
    const ctx = c.getContext("2d"), img = ctx.createImageData(size, size);
    for (let i = 0; i < img.data.length; i += 4) {
      const light = Math.random() > 0.5, v = light ? 255 : 30;
      img.data[i] = img.data[i + 1] = img.data[i + 2] = v;
      img.data[i + 3] = Math.random() * (light ? 38 : 22);
    }
    ctx.putImageData(img, 0, 0);
    document.documentElement.style.setProperty("--grain", `url(${c.toDataURL("image/png")})`);
  }

  // Onglets pilule : .tabs > .tabs-indicator + .tab[data-view] ; vues : #view-<nom>
  // Routage par hash (#nom). onChange(view) est appelé à chaque changement.
  function tabs({ onChange } = {}) {
    const root = $(".tabs");
    if (!root) return;
    const list = $$(".tab", root), ind = $(".tabs-indicator", root);
    const move = () => {
      const a = list.find((t) => t.getAttribute("aria-selected") === "true");
      if (a && ind) { ind.style.width = a.offsetWidth + "px"; ind.style.transform = `translateX(${a.offsetLeft}px)`; }
    };
    const show = () => {
      const views = list.map((t) => t.dataset.view);
      const v = views.includes(location.hash.slice(1)) ? location.hash.slice(1) : views[0];
      list.forEach((t) => { const on = t.dataset.view === v; t.setAttribute("aria-selected", on); t.tabIndex = on ? 0 : -1; });
      views.forEach((n) => { const el = $("#view-" + n); if (el) el.hidden = n !== v; });
      move();
      onChange?.(v);
    };
    list.forEach((t) => t.addEventListener("click", () => (location.hash = t.dataset.view)));
    addEventListener("hashchange", show);
    addEventListener("resize", move);
    document.fonts?.ready.then(move);
    show();
    return { move };
  }

  // Toast : <div class="toast" id="toast" role="status" aria-live="polite"></div>
  let tt;
  function toast(msg, ms = 2800) {
    let t = $("#toast");
    if (!t) { t = document.createElement("div"); t.id = "toast"; t.className = "toast"; t.setAttribute("role", "status"); document.body.append(t); }
    t.textContent = msg;
    t.classList.add("is-on");
    clearTimeout(tt);
    tt = setTimeout(() => t.classList.remove("is-on"), ms);
  }

  // Confirmation sans boîte de dialogue : 1er clic arme le bouton, 2e clic (< 3 s) exécute
  function armed(btn, label, action) {
    if (btn.classList.contains("is-armed")) { clearTimeout(btn._t); action(); return; }
    const old = btn.textContent;
    btn.classList.add("is-armed");
    btn.textContent = label;
    btn._t = setTimeout(() => { btn.classList.remove("is-armed"); btn.textContent = old; }, 3000);
  }

  // Anneau de score animé. Nécessite une fois dans la page le dégradé #ynovGrad (voir starter.html).
  function ring(pct, label = "") {
    const C = 2 * Math.PI * 80;
    const html = `<div class="ring"><svg viewBox="0 0 190 190"><circle class="track" cx="95" cy="95" r="80"/>
      <circle class="bar" cx="95" cy="95" r="80" stroke-dasharray="${C}" stroke-dashoffset="${C}"/></svg>
      <div class="ring-label"><strong>${pct} %</strong><span>${label}</span></div></div>`;
    requestAnimationFrame(() => requestAnimationFrame(() => $$(".ring .bar").forEach((b) => (b.style.strokeDashoffset = C * (1 - pct / 100)))));
    return html;
  }

  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

  function init(opts) { makeGrain(); return tabs(opts); }

  return { init, makeGrain, tabs, toast, armed, ring, esc, $, $$ };
})();
