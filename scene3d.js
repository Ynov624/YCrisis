/* Crisis Room — scènes 3D (three.js r149, build classique : fonctionne aussi en file://).
   Tout est modélisé en code : bonhommes « toon », objets des scénarios, confettis, bulles.
   Stage3D.create(canvas, { mode: "game" | "home", scenario }) →
     { setScenario(id), setMood(confiance, buzz), react(qualité), ending(ton), dispose() } */
window.Stage3D = (() => {
  if (!window.THREE) return null;
  const T = THREE;
  if (T.ColorManagement) T.ColorManagement.legacyMode = false; // couleurs hex lues en sRGB (sinon tout paraît délavé)
  const REDUCE = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const PI = Math.PI;
  const rand = (a, b) => a + Math.random() * (b - a);
  const lerp = (a, b, t) => a + (b - a) * t;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  const COL = {
    ink: 0x1d1d1d, paper: 0xeef4f2, white: 0xffffff, teal: 0x1f9e91, mint: 0x2bdc9e,
    ko: 0xd4553f, mid: 0xe0a42e, blue: 0x3d68d1, orange: 0xe07a2e, purple: 0xb04fe0,
  };
  const SKINS = [0xf3cba8, 0xe0a982, 0xa8714d, 0x7a4b2e, 0xf6dcc6];
  const HAIRS = [0x2b1d14, 0x5a3a22, 0x1d1d1d, 0xc98e45, 0x8a3b22];
  const SHIRTS = [COL.teal, COL.blue, COL.orange, COL.purple, COL.mint, 0xf2b84b, 0xef6f8e, 0x5fa8d3];

  // ------------------------------------------------------------ matériaux
  let gradient;
  function gradientMap() {
    if (gradient) return gradient;
    gradient = new T.DataTexture(new Uint8Array([120, 200, 255]), 3, 1, T.RedFormat);
    gradient.minFilter = gradient.magFilter = T.NearestFilter;
    gradient.needsUpdate = true;
    return gradient;
  }
  const toon = (color, extra = {}) => new T.MeshToonMaterial({ color, gradientMap: gradientMap(), ...extra });
  const glass = (color, opacity = 0.35) => new T.MeshStandardMaterial({ color, transparent: true, opacity, roughness: 0.08, metalness: 0.1, depthWrite: false });
  function mesh(geo, mat, { cast = true, receive = false } = {}) {
    const m = new T.Mesh(geo, mat);
    m.castShadow = cast; m.receiveShadow = receive;
    return m;
  }

  // ------------------------------------------------------------ textures texte (étiquettes, hashtag, bulles)
  function textTexture(text, { bg = "#1d1d1d", fg = "#ffffff", size = 64, padX = 34, padY = 20, radius = 999, weight = 800 } = {}) {
    const c = document.createElement("canvas"), x = c.getContext("2d");
    const font = `${weight} ${size}px "Bricolage Grotesque", "Montserrat", sans-serif`;
    x.font = font;
    const w = Math.ceil(x.measureText(text).width + padX * 2), h = Math.ceil(size * 1.25 + padY * 2);
    c.width = w; c.height = h;
    x.font = font;
    const r = Math.min(radius, h / 2);
    x.fillStyle = bg;
    x.beginPath(); x.roundRect ? x.roundRect(0, 0, w, h, r) : x.rect(0, 0, w, h); x.fill();
    x.fillStyle = fg; x.textAlign = "center"; x.textBaseline = "middle";
    x.fillText(text, w / 2, h / 2 + size * 0.04);
    const tex = new T.CanvasTexture(c);
    tex.encoding = T.sRGBEncoding;
    tex.anisotropy = 4;
    return { tex, aspect: w / h };
  }
  function textSprite(text, height, opts) {
    const { tex, aspect } = textTexture(text, opts);
    const s = new T.Sprite(new T.SpriteMaterial({ map: tex, transparent: true, depthWrite: false }));
    s.scale.set(height * aspect, height, 1);
    s.userData.baseScale = s.scale.clone();
    return s;
  }
  const bubbleCache = {};
  function bubbleTexture(kind) {
    if (bubbleCache[kind]) return bubbleCache[kind];
    const c = document.createElement("canvas"); c.width = c.height = 128;
    const x = c.getContext("2d");
    const conf = { "!": ["#d4553f", "#fff"], "♥": ["#2bdc9e", "#1d1d1d"], "?": ["#e0a42e", "#1d1d1d"], "👍": ["#ffffff", "#1d1d1d"] }[kind];
    x.fillStyle = conf[0];
    x.beginPath(); x.arc(64, 58, 50, 0, PI * 2); x.fill();
    x.beginPath(); x.moveTo(44, 98); x.lineTo(36, 124); x.lineTo(70, 104); x.fill();
    x.fillStyle = conf[1]; x.textAlign = "center"; x.textBaseline = "middle";
    x.font = `800 ${kind === "👍" ? 52 : 66}px "Bricolage Grotesque", sans-serif`;
    x.fillText(kind, 64, 62);
    const tex = new T.CanvasTexture(c); tex.encoding = T.sRGBEncoding;
    return (bubbleCache[kind] = tex);
  }

  // ------------------------------------------------------------ bonhomme
  function person({ shirt, skin, hair, phone = true, tie = false, hairStyle = 0 }) {
    const g = new T.Group();
    const body = mesh(new T.CapsuleGeometry(0.3, 0.42, 8, 20), toon(shirt));
    body.position.y = 0.62;
    g.add(body);

    // pieds
    for (const sx of [-0.13, 0.13]) {
      const foot = mesh(new T.SphereGeometry(0.11, 14, 10), toon(COL.ink));
      foot.scale.set(1, 0.55, 1.35); foot.position.set(sx, 0.06, 0.05);
      g.add(foot);
    }
    if (tie) {
      const shirtV = mesh(new T.CylinderGeometry(0.09, 0.0, 0.32, 3), toon(COL.white), { cast: false });
      shirtV.rotation.x = PI; shirtV.position.set(0, 0.86, 0.255); shirtV.scale.z = 0.25;
      const t = mesh(new T.BoxGeometry(0.07, 0.3, 0.03), toon(COL.mint), { cast: false });
      t.position.set(0, 0.78, 0.3); t.rotation.x = -0.18;
      g.add(shirtV, t);
    }

    const headPivot = new T.Group();
    headPivot.position.y = 1.02;
    g.add(headPivot);
    const head = mesh(new T.SphereGeometry(0.3, 28, 20), toon(skin));
    head.position.y = 0.27;
    headPivot.add(head);
    // cheveux
    const hairMat = toon(hair);
    if (hairStyle === 0) {
      const h = mesh(new T.SphereGeometry(0.318, 28, 14, 0, PI * 2, 0, PI * 0.52), hairMat);
      h.position.y = 0.29; h.rotation.x = -0.35;
      headPivot.add(h);
    } else if (hairStyle === 1) {
      const h = mesh(new T.SphereGeometry(0.318, 28, 14, 0, PI * 2, 0, PI * 0.5), hairMat);
      h.position.y = 0.29; h.rotation.x = -0.25;
      const bun = mesh(new T.SphereGeometry(0.13, 16, 12), hairMat);
      bun.position.set(0, 0.6, -0.12);
      headPivot.add(h, bun);
    } else {
      const cap = mesh(new T.SphereGeometry(0.32, 28, 14, 0, PI * 2, 0, PI * 0.45), toon(shirt === COL.ink ? COL.teal : COL.ink));
      cap.position.y = 0.3;
      const visor = mesh(new T.CylinderGeometry(0.2, 0.2, 0.03, 20, 1, false, -PI / 2, PI), cap.material);
      visor.position.set(0, 0.42, 0.18); visor.rotation.x = 0.15;
      headPivot.add(cap, visor);
    }
    // yeux, sourcils, joues, bouche
    const eyeMat = toon(COL.ink);
    const eyes = [], brows = [];
    for (const sx of [-0.1, 0.1]) {
      const e = mesh(new T.SphereGeometry(0.038, 12, 10), eyeMat, { cast: false });
      e.position.set(sx, 0.3, 0.27); e.scale.set(1, 1.25, 0.6);
      const glint = mesh(new T.SphereGeometry(0.011, 6, 6), new T.MeshBasicMaterial({ color: 0xffffff }), { cast: false });
      glint.position.set(0.012, 0.016, 0.03); e.add(glint);
      const b = mesh(new T.BoxGeometry(0.1, 0.022, 0.02), eyeMat, { cast: false });
      b.position.set(sx, 0.4, 0.265);
      const cheek = mesh(new T.CircleGeometry(0.045, 16), new T.MeshBasicMaterial({ color: 0xff8f8f, transparent: true, opacity: 0.45 }), { cast: false });
      cheek.position.set(sx * 1.75, 0.22, 0.262); cheek.lookAt(cheek.position.clone().multiplyScalar(3));
      headPivot.add(e, b, cheek);
      eyes.push(e); brows.push(b);
    }
    const mouth = mesh(new T.TorusGeometry(0.065, 0.016, 8, 20, PI), eyeMat, { cast: false });
    mouth.position.set(0, 0.17, 0.285);
    headPivot.add(mouth);

    // bras (pivot à l'épaule)
    const arms = [];
    for (const side of [-1, 1]) {
      const pivot = new T.Group();
      pivot.position.set(side * 0.33, 0.86, 0);
      const arm = mesh(new T.CapsuleGeometry(0.075, 0.3, 6, 12), toon(shirt));
      arm.position.y = -0.2;
      const hand = mesh(new T.SphereGeometry(0.075, 12, 10), toon(skin));
      hand.position.y = -0.4;
      pivot.add(arm, hand);
      pivot.rotation.z = side * 0.18;
      g.add(pivot);
      arms.push(pivot);
    }
    let phoneMesh = null, screen = null;
    if (phone) {
      phoneMesh = new T.Group();
      const ph = mesh(new T.BoxGeometry(0.13, 0.22, 0.025), toon(COL.ink));
      screen = new T.Mesh(new T.PlaneGeometry(0.11, 0.19), new T.MeshBasicMaterial({ color: COL.mint }));
      screen.position.z = 0.014;
      phoneMesh.add(ph, screen);
      phoneMesh.position.set(0, -0.47, 0.06);
      phoneMesh.rotation.x = -0.9;
      arms[1].add(phoneMesh);
    }
    g.userData = {
      body, headPivot, mouth, eyes, brows, arms, screen,
      phase: rand(0, PI * 2), speed: rand(0.8, 1.2), hop: 0, mood: 0.3, cheer: 0, slump: 0,
    };
    return g;
  }

  // ------------------------------------------------------------ objets des scénarios
  function priceTag(text, color = "#1d1d1d") {
    return textSprite(text, 0.28, { bg: color, fg: "#fff", size: 60 });
  }

  function propSephora() {
    const g = new T.Group();
    const purple = 0xb04fe0, pink = 0xef8fd0;
    // flacon compte-gouttes
    const bottle = new T.Group();
    const glassBody = mesh(new T.CylinderGeometry(0.3, 0.3, 0.86, 40), glass(0xe8c8ff, 0.42));
    glassBody.position.y = 0.43;
    const liquid = mesh(new T.CylinderGeometry(0.26, 0.26, 0.6, 40), toon(purple));
    liquid.position.y = 0.33;
    const shoulder = mesh(new T.SphereGeometry(0.3, 40, 16, 0, PI * 2, 0, PI / 2), glass(0xe8c8ff, 0.42));
    shoulder.position.y = 0.86; shoulder.scale.y = 0.35;
    const neck = mesh(new T.CylinderGeometry(0.11, 0.11, 0.1, 24), toon(0xd9b4f0));
    neck.position.y = 0.97;
    const cap = mesh(new T.CylinderGeometry(0.15, 0.15, 0.2, 32), toon(COL.ink));
    cap.position.y = 1.1;
    const bulb = mesh(new T.CapsuleGeometry(0.09, 0.16, 8, 16), toon(COL.ink));
    bulb.position.y = 1.34;
    const label = mesh(new T.CylinderGeometry(0.305, 0.305, 0.3, 40, 1, true), new T.MeshToonMaterial({ gradientMap: gradientMap(), map: textTexture("SÉRUM ✦ SÉRUM ✦ SÉRUM ✦", { bg: "#ffffff", fg: "#1d1d1d", size: 46, radius: 0 }).tex }));
    label.position.y = 0.48;
    bottle.add(glassBody, liquid, shoulder, neck, cap, bulb, label);
    g.add(bottle);
    // pot de crème
    const jar = new T.Group();
    const jb = mesh(new T.CylinderGeometry(0.26, 0.24, 0.24, 36), toon(pink));
    jb.position.y = 0.12;
    const jl = mesh(new T.CylinderGeometry(0.27, 0.27, 0.1, 36), toon(COL.white));
    jl.position.y = 0.29;
    jar.add(jb, jl);
    jar.position.set(0.55, 0, 0.25);
    g.add(jar);
    // tube
    const tube = mesh(new T.CapsuleGeometry(0.09, 0.42, 8, 16), toon(0xf6d6ec));
    tube.rotation.z = PI / 2; tube.position.set(-0.5, 0.09, 0.3);
    const tcap = mesh(new T.CylinderGeometry(0.07, 0.07, 0.1, 16), toon(COL.ink));
    tcap.rotation.z = PI / 2; tcap.position.set(-0.8, 0.09, 0.3);
    g.add(tube, tcap);
    // goutte flottante
    const drop = new T.Group();
    const ds = mesh(new T.SphereGeometry(0.1, 20, 16), toon(purple));
    const dc = mesh(new T.ConeGeometry(0.087, 0.16, 20), toon(purple));
    dc.position.y = 0.11;
    drop.add(ds, dc);
    drop.position.set(0.15, 1.75, 0.1);
    drop.userData.float = true;
    g.add(drop);
    const tag = priceTag("12+ ?", "#b04fe0");
    tag.position.set(-0.55, 1.5, 0.2);
    tag.userData.float = true;
    g.add(tag);
    return g;
  }

  function propMcdo() {
    const g = new T.Group();
    const tray = mesh(new T.BoxGeometry(1.7, 0.06, 1.1), toon(0xfde5d2), { receive: true });
    tray.position.y = 0.03;
    g.add(tray);
    // burger
    const burger = new T.Group();
    const bunC = 0xe9a656;
    const b1 = mesh(new T.CylinderGeometry(0.36, 0.32, 0.13, 36), toon(bunC)); b1.position.y = 0.065;
    const patty = mesh(new T.CylinderGeometry(0.38, 0.38, 0.11, 36), toon(0x6b3b22)); patty.position.y = 0.18;
    const cheese = mesh(new T.BoxGeometry(0.6, 0.03, 0.6), toon(0xf6c443)); cheese.position.y = 0.25; cheese.rotation.y = PI / 4;
    const salad = mesh(new T.CylinderGeometry(0.41, 0.41, 0.04, 14), toon(0x7cc84f)); salad.position.y = 0.28;
    const tomato = mesh(new T.CylinderGeometry(0.33, 0.33, 0.05, 30), toon(0xe0503c)); tomato.position.y = 0.32;
    const top = mesh(new T.SphereGeometry(0.38, 36, 18, 0, PI * 2, 0, PI / 2), toon(bunC)); top.position.y = 0.34; top.scale.y = 0.72;
    burger.add(b1, patty, cheese, salad, tomato, top);
    const seedMat = toon(0xfff3d6);
    for (let i = 0; i < 14; i++) {
      const a = rand(0, PI * 2), r = rand(0.05, 0.27);
      const s = mesh(new T.SphereGeometry(0.022, 8, 6), seedMat, { cast: false });
      s.scale.set(1, 0.5, 1.8);
      const y = 0.34 + 0.72 * Math.sqrt(Math.max(0, 0.38 * 0.38 - r * r));
      s.position.set(Math.cos(a) * r, y + 0.005, Math.sin(a) * r);
      s.rotation.y = rand(0, PI);
      burger.add(s);
    }
    burger.position.set(-0.35, 0.06, 0.1);
    g.add(burger);
    // frites
    const fries = new T.Group();
    const box = mesh(new T.BoxGeometry(0.36, 0.42, 0.22), toon(COL.ko)); box.position.y = 0.21;
    const arc = mesh(new T.CircleGeometry(0.1, 20, 0, PI), toon(0xf6c443), { cast: false }); arc.position.set(0, 0.2, 0.111);
    fries.add(box, arc);
    const fryMat = toon(0xf7cf55);
    for (let i = 0; i < 13; i++) {
      const f = mesh(new T.BoxGeometry(0.045, rand(0.32, 0.44), 0.045), fryMat);
      f.position.set(rand(-0.13, 0.13), 0.48, rand(-0.06, 0.06));
      f.rotation.z = rand(-0.25, 0.25); f.rotation.x = rand(-0.15, 0.15);
      fries.add(f);
    }
    fries.position.set(0.42, 0.06, -0.2);
    g.add(fries);
    // gobelet
    const cup = new T.Group();
    const cb = mesh(new T.CylinderGeometry(0.17, 0.13, 0.5, 30), toon(COL.white)); cb.position.y = 0.25;
    const band = mesh(new T.CylinderGeometry(0.162, 0.148, 0.14, 30), toon(COL.orange)); band.position.y = 0.3;
    const lid = mesh(new T.CylinderGeometry(0.18, 0.18, 0.04, 30), toon(0xf2f2f2)); lid.position.y = 0.52;
    const straw = mesh(new T.CylinderGeometry(0.018, 0.018, 0.4, 10), toon(COL.ko)); straw.position.set(0.04, 0.68, 0); straw.rotation.z = -0.15;
    cup.add(cb, band, lid, straw);
    cup.position.set(0.5, 0.06, 0.3);
    g.add(cup);
    const tag = priceTag("12,90 €", "#e07a2e");
    tag.position.set(-0.35, 1.05, 0.2);
    tag.userData.float = true;
    g.add(tag);
    return g;
  }

  function propStarbucks() {
    const g = new T.Group();
    const cup = new T.Group();
    const shell = mesh(new T.CylinderGeometry(0.36, 0.27, 1.05, 40, 1, true), glass(0xffffff, 0.28));
    shell.position.y = 0.525;
    const bottom = mesh(new T.CylinderGeometry(0.265, 0.265, 0.02, 40), glass(0xffffff, 0.4));
    bottom.position.y = 0.01;
    const matcha = mesh(new T.CylinderGeometry(0.315, 0.275, 0.56, 40), toon(0x86bf4a));
    matcha.position.y = 0.3;
    const milk = mesh(new T.CylinderGeometry(0.335, 0.318, 0.26, 40), toon(0xdcefc8));
    milk.position.y = 0.71;
    const swirl = mesh(new T.TorusGeometry(0.2, 0.03, 8, 30), toon(0xa9d77a));
    swirl.rotation.x = PI / 2; swirl.position.y = 0.6;
    cup.add(matcha, milk, swirl);
    const iceMat = glass(0xeaf8ff, 0.55);
    for (let i = 0; i < 6; i++) {
      const ice = mesh(new T.BoxGeometry(0.16, 0.16, 0.16), iceMat, { cast: false });
      ice.position.set(rand(-0.15, 0.15), rand(0.62, 0.86), rand(-0.15, 0.15));
      ice.rotation.set(rand(0, PI), rand(0, PI), 0);
      cup.add(ice);
    }
    const dome = mesh(new T.SphereGeometry(0.37, 40, 14, 0, PI * 2, 0, PI / 2), glass(0xffffff, 0.25));
    dome.position.y = 1.05; dome.scale.y = 0.55;
    const rim = mesh(new T.TorusGeometry(0.365, 0.02, 8, 40), glass(0xffffff, 0.5));
    rim.rotation.x = PI / 2; rim.position.y = 1.05;
    const straw = mesh(new T.CylinderGeometry(0.03, 0.03, 1.2, 12), toon(0x3f9b55));
    straw.position.set(0.08, 1.05, 0); straw.rotation.z = -0.18;
    const sleeve = mesh(new T.CylinderGeometry(0.33, 0.3, 0.26, 40, 1, true), new T.MeshToonMaterial({ gradientMap: gradientMap(), map: textTexture("MATCHA · MATCHA · MATCHA ·", { bg: "#c9a978", fg: "#3b2a17", size: 44, radius: 0 }).tex, side: T.DoubleSide }));
    sleeve.position.y = 0.42;
    cup.add(shell, bottom, dome, rim, straw, sleeve);
    g.add(cup);
    // sucres
    const sugarMat = toon(COL.white);
    const spots = [[0.62, 0.075, 0.2], [0.78, 0.075, 0.32], [0.68, 0.225, 0.26], [0.55, 0.075, 0.42], [-0.6, 0.075, 0.3], [-0.72, 0.075, 0.12]];
    for (const [x, y, z] of spots) {
      const s = mesh(new T.BoxGeometry(0.15, 0.15, 0.15), sugarMat);
      s.position.set(x, y, z); s.rotation.y = rand(-0.4, 0.4);
      g.add(s);
    }
    // feuille de thé flottante
    const leaf = mesh(new T.SphereGeometry(0.12, 16, 10), toon(0x3f9b55));
    leaf.scale.set(0.5, 0.12, 1.2); leaf.position.set(-0.4, 1.5, 0.1); leaf.userData.float = true;
    g.add(leaf);
    const tag = priceTag("7 €", "#3f9b55");
    tag.position.set(0.55, 1.4, 0.2);
    tag.userData.float = true;
    g.add(tag);
    return g;
  }

  const PROPS = { sephora: propSephora, mcdo: propMcdo, starbucks: propStarbucks };
  const TAGS = { sephora: ["#SephoraKids", "#b04fe0"], mcdo: ["#McDoNousPrendPourDesCons", "#e07a2e"], starbucks: ["#MatchaGate", "#3f9b55"] };

  function pedestal(color = COL.white) {
    const g = new T.Group();
    const base = mesh(new T.CylinderGeometry(0.95, 1.02, 0.28, 48), toon(color), { receive: true });
    base.position.y = 0.14;
    const ring = mesh(new T.TorusGeometry(0.97, 0.03, 8, 60), toon(COL.mint), { cast: false });
    ring.rotation.x = PI / 2; ring.position.y = 0.28;
    g.add(base, ring);
    return g;
  }

  // ------------------------------------------------------------ scène
  function create(canvas, { mode = "game", scenario = "sephora" } = {}) {
    const renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
    renderer.outputEncoding = T.sRGBEncoding;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = T.PCFSoftShadowMap;

    const scene = new T.Scene();
    const camera = new T.PerspectiveCamera(mode === "home" ? 30 : 32, 2, 0.1, 100);
    const camBase = mode === "home" ? new T.Vector3(0, 4.2, 9.4) : new T.Vector3(0, 3.1, 8.2);
    const lookAt = new T.Vector3(0, mode === "home" ? 1.25 : 1.0, mode === "home" ? -0.6 : 0);
    camera.position.copy(camBase);

    scene.add(new T.HemisphereLight(0xffffff, 0xb9d6cd, 0.5));
    const sun = new T.DirectionalLight(0xfff6ea, 0.8);
    sun.position.set(3.5, 7, 5);
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    Object.assign(sun.shadow.camera, { left: -6, right: 6, top: 6, bottom: -6, near: 1, far: 20 });
    sun.shadow.radius = 4;
    sun.shadow.bias = -0.0008;
    scene.add(sun);
    const rim = new T.DirectionalLight(0xbff5e6, 0.35);
    rim.position.set(-4, 3, -4);
    scene.add(rim);

    // sol
    const floor = mesh(new T.CircleGeometry(mode === "home" ? 5.6 : 4.4, 64), toon(0xe2eeea), { cast: false, receive: true });
    floor.rotation.x = -PI / 2;
    scene.add(floor);
    const floorRing = mesh(new T.RingGeometry(mode === "home" ? 5.6 : 4.4, mode === "home" ? 5.72 : 4.5, 64), new T.MeshBasicMaterial({ color: 0xd3e4df }), { cast: false });
    floorRing.rotation.x = -PI / 2; floorRing.position.y = 0.001;
    scene.add(floorRing);

    const world = new T.Group();
    scene.add(world);

    // objets et socles
    const propHolders = [];
    let hashtag = null;
    function buildProps(id) {
      propHolders.forEach((p) => world.remove(p));
      propHolders.length = 0;
      if (hashtag) { world.remove(hashtag); hashtag = null; }
      const ids = mode === "home" ? ["sephora", "mcdo", "starbucks"] : [id];
      ids.forEach((pid, i) => {
        const holder = new T.Group();
        const ped = pedestal();
        const prop = PROPS[pid]();
        prop.position.y = 0.28;
        holder.add(ped, prop);
        holder.userData = { prop, tilt: 0, spin: i * 0.7 };
        if (mode === "home") { holder.position.set((i - 1) * 3.1, 0, i === 1 ? 0.9 : 0.5); holder.scale.setScalar(1.05); }
        else holder.position.set(0, 0, -0.35);
        world.add(holder);
        propHolders.push(holder);
      });
      if (mode !== "home") {
        const [txt, col] = TAGS[id];
        hashtag = textSprite(txt, 0.42, { bg: col, fg: "#fff", size: 64 });
        hashtag.position.set(0, 2.85, -0.3);
        world.add(hashtag);
      }
    }
    buildProps(scenario);

    // foule
    const crowd = [];
    const crowdSpots = mode === "home"
      ? [[-4.6, -0.4], [-3.7, -1.6], [-2.2, -2.3], [-0.9, -2.6], [0.6, -2.7], [2.0, -2.4], [3.5, -1.7], [4.5, -0.5], [-1.5, -1.3], [1.5, -1.3]]
      : [[-2.55, 0.4], [-2.0, 1.5], [-1.05, 2.2], [2.1, 1.5], [2.65, 0.3], [-2.4, -1.0], [2.35, -1.1]];
    crowdSpots.forEach(([x, z], i) => {
      const p = person({
        shirt: SHIRTS[i % SHIRTS.length], skin: SKINS[(i * 3) % SKINS.length],
        hair: HAIRS[(i * 2) % HAIRS.length], hairStyle: i % 3,
      });
      p.position.set(x, 0, z);
      const faceProp = Math.atan2(-x, -z + (mode === "home" ? 0 : -0.35));
      p.rotation.y = lerp(faceProp, 0, mode === "home" ? 0.75 : 0.45);
      p.userData.baseRot = p.rotation.y;
      p.scale.setScalar(rand(0.92, 1.05));
      world.add(p);
      crowd.push(p);
    });

    // porte-parole (vous)
    let spokes = null;
    if (mode !== "home") {
      spokes = person({ shirt: COL.ink, skin: SKINS[1], hair: HAIRS[0], phone: false, tie: true, hairStyle: 0 });
      spokes.position.set(1.45, 0, 1.0);
      spokes.rotation.y = -0.35;
      spokes.userData.baseRot = spokes.rotation.y;
      spokes.scale.setScalar(1.08);
      const badge = textSprite("Vous", 0.22, { bg: "#1d1d1d", fg: "#2bdc9e", size: 52 });
      badge.position.set(0, 2.05, 0);
      spokes.add(badge);
      // pied de micro
      const stand = new T.Group();
      const sBase = mesh(new T.CylinderGeometry(0.16, 0.18, 0.04, 20), toon(COL.ink)); sBase.position.y = 0.02;
      const pole = mesh(new T.CylinderGeometry(0.018, 0.018, 1.1, 8), toon(COL.ink)); pole.position.y = 0.57;
      const micH = mesh(new T.CapsuleGeometry(0.045, 0.08, 6, 12), toon(0x3a3a3a)); micH.position.set(0, 1.16, 0.04); micH.rotation.x = 0.9;
      const micRing = mesh(new T.TorusGeometry(0.05, 0.012, 6, 16), toon(COL.mint)); micRing.position.set(0, 1.13, 0.02); micRing.rotation.x = 0.9 + PI / 2;
      stand.add(sBase, pole, micH, micRing);
      stand.position.set(-0.05, 0, 0.42);
      spokes.add(stand);
      world.add(spokes);
    }

    // particules : confettis + bulles
    const confetti = [];
    const confGeo = new T.PlaneGeometry(0.07, 0.11);
    const confCols = [COL.teal, COL.mint, COL.purple, COL.orange, 0xf6c443, COL.blue];
    function burst(n = 70, spread = 3) {
      if (REDUCE) n = Math.min(n, 20);
      for (let i = 0; i < n; i++) {
        const m = new T.Mesh(confGeo, new T.MeshBasicMaterial({ color: confCols[i % confCols.length], side: T.DoubleSide, transparent: true }));
        m.position.set(rand(-spread, spread), rand(3.2, 4.6), rand(-1.5, 2));
        m.userData = { vy: rand(-0.6, -1.4), vx: rand(-0.3, 0.3), rx: rand(2, 6), ry: rand(2, 6), life: rand(3.5, 5) };
        world.add(m);
        confetti.push(m);
      }
    }
    const bubbles = [];
    function bubble(kind, who) {
      const s = new T.Sprite(new T.SpriteMaterial({ map: bubbleTexture(kind), transparent: true, depthWrite: false }));
      const p = who || crowd[Math.floor(Math.random() * crowd.length)];
      if (!p) return;
      const wp = new T.Vector3(); p.getWorldPosition(wp);
      s.position.set(wp.x + rand(-0.15, 0.15), 1.75 * p.scale.y + 0.1, wp.z);
      s.scale.set(0.01, 0.01, 1);
      s.userData = { life: 0, max: rand(1.6, 2.4), size: rand(0.34, 0.44) };
      world.add(s);
      bubbles.push(s);
    }

    // état d'humeur
    const st = { anger: 0.35, target: 0.35, ending: null, shake: 0, bubbleClock: 0, t: 0, confettiRain: false };

    function setMood(conf, buzz) {
      st.target = clamp((buzz / 100) * 0.8 + (1 - conf / 100) * 0.4 - 0.15, 0, 1);
    }
    function react(q) {
      if (q === "best") {
        crowd.forEach((p, i) => { p.userData.hop = 1 + i * 0.07; p.userData.cheer = 1.4; });
        if (spokes) { spokes.userData.cheer = 1.6; spokes.userData.hop = 1; }
        burst(60);
        for (let i = 0; i < 4; i++) setTimeout(() => bubble(Math.random() > 0.4 ? "♥" : "👍"), i * 160);
      } else if (q === "ok") {
        if (spokes) spokes.userData.hop = 0.6;
        for (let i = 0; i < 2; i++) setTimeout(() => bubble("?"), i * 200);
      } else if (q === "bad") {
        if (spokes) spokes.userData.slump = 1.5;
        crowd.forEach((p) => (p.userData.hop = 0.6));
        for (let i = 0; i < 4; i++) setTimeout(() => bubble("!"), i * 150);
      } else {
        if (spokes) spokes.userData.slump = 2.2;
        st.shake = REDUCE ? 0 : 0.6;
        crowd.forEach((p, i) => (p.userData.hop = 1.2 + i * 0.05));
        for (let i = 0; i < 8; i++) setTimeout(() => bubble("!"), i * 110);
        if (hashtag) hashtag.userData.pulse = 1;
      }
    }
    function ending(tone) {
      st.ending = tone;
      if (tone === "pos") { st.target = 0; burst(120, 3.6); st.confettiRain = true; }
      else if (tone === "neg") { st.target = 1; st.shake = REDUCE ? 0 : 0.8; if (hashtag) hashtag.userData.pulse = 1; }
      else st.target = 0.5;
    }
    function setScenario(id) {
      st.ending = null; st.confettiRain = false;
      propHolders.forEach((h) => (h.userData.tilt = 0));
      buildProps(id);
    }

    // ------------------------------------------------------------ animation
    const tmpMouth = { smile: PI, frown: 0 };
    function animatePerson(p, dt, t, mood, isSpokes) {
      const u = p.userData;
      const k = REDUCE ? 0.25 : 1;
      u.mood = lerp(u.mood, mood, 1 - Math.exp(-dt * 3));
      u.hop = Math.max(0, u.hop - dt * 1.8);
      u.cheer = Math.max(0, u.cheer - dt * 0.6);
      u.slump = Math.max(0, u.slump - dt * 0.7);
      const m = u.mood, ph = u.phase + t * u.speed;
      const happy = st.ending === "pos" ? 1 : clamp(u.cheer, 0, 1);
      // saut
      const hopY = u.hop > 0 ? Math.abs(Math.sin(u.hop * PI * 1.5)) * 0.35 * Math.min(1, u.hop) : 0;
      const angryJump = m > 0.6 && !isSpokes ? Math.max(0, Math.sin(ph * 6)) * 0.12 * (m - 0.6) * 2.5 : 0;
      const happyJump = st.ending === "pos" ? Math.max(0, Math.sin(ph * 5)) * 0.18 : 0;
      p.position.y = (hopY + angryJump + happyJump) * k;
      // balancement
      u.body.rotation.z = Math.sin(ph * 1.3) * 0.04 * k;
      p.rotation.y = u.baseRot + Math.sin(ph * 0.7) * 0.06 * k;
      // tête
      u.headPivot.rotation.y = (m > 0.7 && !isSpokes ? Math.sin(ph * 9) * 0.18 : Math.sin(ph * 0.9) * 0.12) * k;
      u.headPivot.rotation.x = (isSpokes ? u.slump * 0.18 : 0) - happy * 0.12 + (m < 0.4 && !happy ? 0.12 : 0);
      // bouche : sourire → neutre → grimace
      const smile = clamp(1 - m * 1.6, 0, 1), frown = clamp((m - 0.55) * 2.2, 0, 1);
      if (happy > 0.2 || smile > 0.5) { u.mouth.rotation.z = tmpMouth.smile; u.mouth.scale.set(1, 1, 1); u.mouth.position.y = 0.19; }
      else if (frown > 0.3) { u.mouth.rotation.z = tmpMouth.frown; u.mouth.scale.set(1, 0.9, 1); u.mouth.position.y = 0.13; }
      else { u.mouth.rotation.z = PI; u.mouth.scale.set(1, 0.25, 1); u.mouth.position.y = 0.17; }
      // sourcils
      const browTilt = frown * 0.45 - happy * 0.15;
      u.brows[0].rotation.z = -browTilt; u.brows[1].rotation.z = browTilt;
      u.brows.forEach((b) => (b.position.y = 0.4 + happy * 0.03 - frown * 0.02));
      // bras
      const [L, R] = u.arms;
      if (happy > 0.15) {
        const wave = Math.sin(ph * 8) * 0.25 * k;
        L.rotation.z = lerp(L.rotation.z, -2.6 + wave, 0.2);
        R.rotation.z = lerp(R.rotation.z, 2.6 - wave, 0.2);
        L.rotation.x = R.rotation.x = 0;
      } else if (isSpokes) {
        const s = clamp(u.slump, 0, 1);
        L.rotation.z = lerp(L.rotation.z, -0.18 + s * 0.05, 0.15);
        R.rotation.z = lerp(R.rotation.z, 0.18, 0.15);
        L.rotation.x = lerp(L.rotation.x, -0.6 - s * 1.6, 0.15); // main sur la tête quand ça va mal
        R.rotation.x = lerp(R.rotation.x, -0.5, 0.15);
      } else if (m > 0.62) {
        // poing levé qui s'agite
        L.rotation.z = lerp(L.rotation.z, -2.5 + Math.sin(ph * 10) * 0.35 * k, 0.25);
        L.rotation.x = 0;
        R.rotation.z = lerp(R.rotation.z, 0.2, 0.2);
        R.rotation.x = lerp(R.rotation.x, -1.0, 0.2);
      } else {
        L.rotation.z = lerp(L.rotation.z, -0.18, 0.15);
        L.rotation.x = lerp(L.rotation.x, 0, 0.15);
        R.rotation.z = lerp(R.rotation.z, 0.2, 0.15);
        R.rotation.x = lerp(R.rotation.x, -1.0, 0.15); // regarde son téléphone
      }
      if (u.screen) u.screen.material.color.setHex(m > 0.6 ? COL.ko : m > 0.4 ? COL.mid : COL.mint);
    }

    const clock = new T.Clock();
    let raf = 0, visible = true, alive = true;
    function frame() {
      if (!alive) return;
      raf = requestAnimationFrame(frame);
      if (document.hidden) return;
      const vr = canvas.getBoundingClientRect();
      visible = vr.width > 0 && vr.bottom > 0 && vr.top < innerHeight;
      if (!visible) { clock.getDelta(); return; }
      const dt = Math.min(clock.getDelta(), 0.05);
      st.t += dt;
      const t = st.t;
      st.anger = lerp(st.anger, st.target, 1 - Math.exp(-dt * 2));

      crowd.forEach((p, i) => animatePerson(p, dt, t, clamp(st.anger + (i % 3 - 1) * 0.08, 0, 1), false));
      if (spokes) animatePerson(spokes, dt, t, st.ending === "neg" ? 1 : st.anger * 0.6, true);

      propHolders.forEach((h, i) => {
        const u = h.userData;
        const prop = u.prop;
        prop.rotation.y += dt * (REDUCE ? 0.08 : 0.35) * (mode === "home" ? 1 : 0.8);
        prop.children.forEach((c) => { if (c.userData.float) c.position.y += Math.sin(t * 2 + i) * 0.0015 * (REDUCE ? 0 : 1); });
        const wantTilt = st.ending === "neg" ? 0.22 : 0;
        u.tilt = lerp(u.tilt, wantTilt, 0.03);
        prop.rotation.z = u.tilt;
        prop.position.y = 0.28 + (st.ending === "pos" ? Math.sin(t * 3) * 0.08 + 0.12 : Math.sin(t * 1.4 + i) * 0.03);
      });

      if (hashtag) {
        const u = hashtag.userData;
        u.pulse = Math.max(0, (u.pulse || 0) - dt * 1.5);
        const s = (0.75 + st.anger * 0.45 + u.pulse * 0.35) * (st.ending === "pos" ? 0.6 : 1);
        hashtag.scale.set(u.baseScale.x * s, u.baseScale.y * s, 1);
        hashtag.material.opacity = st.ending === "pos" ? 0.35 : clamp(0.45 + st.anger, 0, 1);
        hashtag.position.y = 2.85 + Math.sin(t * 1.6) * 0.06;
      }

      // bulles automatiques selon l'humeur
      st.bubbleClock -= dt;
      if (st.bubbleClock <= 0 && crowd.length) {
        st.bubbleClock = rand(0.9, 1.8) * (REDUCE ? 2.5 : 1);
        if (st.ending === "pos" || st.anger < 0.25) bubble(Math.random() > 0.5 ? "♥" : "👍");
        else if (st.anger > 0.6) bubble("!");
        else if (Math.random() > 0.55) bubble("?");
      }
      for (let i = bubbles.length - 1; i >= 0; i--) {
        const b = bubbles[i], u = b.userData;
        u.life += dt;
        const p = u.life / u.max;
        const sc = u.size * (p < 0.15 ? p / 0.15 : 1) * (1 + Math.sin(p * PI) * 0.08);
        b.scale.set(sc, sc, 1);
        b.position.y += dt * 0.35;
        b.material.opacity = p > 0.75 ? 1 - (p - 0.75) / 0.25 : 1;
        if (p >= 1) { world.remove(b); b.material.dispose(); bubbles.splice(i, 1); }
      }
      if (st.confettiRain && Math.random() < (REDUCE ? 0.02 : 0.12)) burst(3, 3.4);
      for (let i = confetti.length - 1; i >= 0; i--) {
        const c = confetti[i], u = c.userData;
        u.life -= dt;
        c.position.y += u.vy * dt; c.position.x += u.vx * dt + Math.sin(t * 3 + i) * 0.004;
        c.rotation.x += u.rx * dt; c.rotation.y += u.ry * dt;
        if (u.life < 0.6) c.material.opacity = Math.max(0, u.life / 0.6);
        if (u.life <= 0 || c.position.y < 0) { world.remove(c); c.material.dispose(); confetti.splice(i, 1); }
      }

      // caméra : légère orbite + secousse
      st.shake = Math.max(0, st.shake - dt);
      const orbit = REDUCE ? 0 : Math.sin(t * 0.18) * (mode === "home" ? 0.5 : 0.35);
      camera.position.set(camBase.x + orbit * 3, camBase.y + Math.sin(t * 0.25) * 0.08, camBase.z);
      if (st.shake > 0) camera.position.add(new T.Vector3(rand(-1, 1), rand(-1, 1), 0).multiplyScalar(st.shake * 0.12));
      camera.lookAt(lookAt);
      renderer.render(scene, camera);
    }

    function resize() {
      const r = canvas.parentElement.getBoundingClientRect();
      const w = Math.max(1, r.width), h = Math.max(1, r.height);
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      // distance minimale pour que toute la largeur de la scène tienne dans le cadre
      const baseZ = mode === "home" ? 9.4 : 8.2, baseY = mode === "home" ? 4.2 : 3.1;
      const halfW = mode === "home" ? 5.4 : 3.5;
      const fit = halfW / (Math.tan((camera.fov * PI) / 360) * camera.aspect) + 2;
      camBase.z = Math.max(baseZ, fit);
      camBase.y = lookAt.y + (baseY - lookAt.y) * (camBase.z / baseZ) * 0.85;
      camera.updateProjectionMatrix();
    }
    const ro = new ResizeObserver(resize);
    ro.observe(canvas.parentElement);
    resize();
    frame();

    function dispose() {
      alive = false;
      cancelAnimationFrame(raf);
      ro.disconnect();
      scene.traverse((o) => {
        if (o.geometry) o.geometry.dispose();
        if (o.material) [].concat(o.material).forEach((m) => { m.map?.dispose(); m.dispose(); });
      });
      renderer.dispose();
      renderer.forceContextLoss?.();
    }

    return { setMood, react, ending, setScenario, dispose };
  }

  // WebGL disponible ?
  function supported() {
    try { const c = document.createElement("canvas"); return !!(c.getContext("webgl2") || c.getContext("webgl")); } catch { return false; }
  }

  // briques réutilisées par world.js
  const kit = { T, COL, SKINS, HAIRS, SHIRTS, REDUCE, rand, lerp, clamp, toon, glass, mesh, textTexture, textSprite, bubbleTexture, person, PROPS, pedestal };
  return { create, supported, kit };
})();
