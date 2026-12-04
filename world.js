/* Crisis Room — le monde 3D (salle de crise de nuit, rue, écrans vivants, caméra cinématique).
   S'appuie sur les briques de scene3d.js (Stage3D.kit).
   World.create(canvas) → API décrite en bas de fichier. */
window.World = (() => {
  if (!window.Stage3D || !Stage3D.kit) return null;
  const { T, COL, SKINS, HAIRS, REDUCE, rand, lerp, clamp, toon, glass, mesh, textSprite, bubbleTexture, person, PROPS, pedestal } = Stage3D.kit;
  const PI = Math.PI;
  const FONT = '"Bricolage Grotesque", "Montserrat", sans-serif';
  const BODY = '"Montserrat", sans-serif';
  const ease = (k) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);

  const CAST = {
    claire: { name: "Claire", role: "Direction générale", shirt: 0x3d68d1, skin: SKINS[0], hair: HAIRS[1], hairStyle: 1, pos: [-2.55, -0.25] },
    malik: { name: "Malik", role: "Veille & data", shirt: 0xf2b84b, skin: SKINS[3], hair: HAIRS[2], hairStyle: 2, pos: [-2.25, 1.45] },
    ines: { name: "Inès", role: "Juridique", shirt: 0x7a5cd6, skin: SKINS[2], hair: HAIRS[0], hairStyle: 1, pos: [2.55, -0.25] },
    hugo: { name: "Hugo", role: "Community manager", shirt: 0xe07a2e, skin: SKINS[4], hair: HAIRS[3], hairStyle: 0, pos: [2.25, 1.45] },
  };
  const BRAND_COL = { sephora: "#b04fe0", mcdo: "#e07a2e", starbucks: "#3f9b55" };

  // ------------------------------------------------------------ écrans (textures dessinées)
  function makeScreen(w, h, pxW) {
    const c = document.createElement("canvas");
    c.width = pxW; c.height = Math.round(pxW * (h / w));
    const ctx = c.getContext("2d");
    const tex = new T.CanvasTexture(c);
    tex.encoding = T.sRGBEncoding;
    tex.anisotropy = 4;
    const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map: tex }));
    return { mesh: m, ctx, c, tex, W: c.width, H: c.height };
  }
  function rr(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.roundRect ? ctx.roundRect(x, y, w, h, r) : ctx.rect(x, y, w, h); }
  function wrap(ctx, text, x, y, maxW, lh, maxLines = 99) {
    const words = String(text).split(/\s+/); let line = "", n = 0;
    for (let i = 0; i < words.length; i++) {
      const test = line ? line + " " + words[i] : words[i];
      if (ctx.measureText(test).width > maxW && line) {
        if (n === maxLines - 1) { ctx.fillText(line + " …", x, y + n * lh); return n + 1; }
        ctx.fillText(line, x, y + n * lh); n++; line = words[i];
      } else line = test;
    }
    if (line) { ctx.fillText(line, x, y + n * lh); n++; }
    return n;
  }
  const fmt = (n) => Math.round(n).toLocaleString("fr-FR");
  const hue = (s) => [...s].reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 360, 7);

  // ------------------------------------------------------------ pancartes
  const signCache = {};
  function signTexture(text, mood) {
    const key = text + "|" + mood;
    if (signCache[key]) return signCache[key];
    const c = document.createElement("canvas"); c.width = 320; c.height = 200;
    const x = c.getContext("2d");
    x.fillStyle = mood === "pos" ? "#e5f8f5" : "#fffaf0"; x.fillRect(0, 0, 320, 200);
    x.strokeStyle = mood === "pos" ? "#1f9e91" : "#d4553f"; x.lineWidth = 10; x.strokeRect(5, 5, 310, 190);
    x.fillStyle = mood === "pos" ? "#187b73" : "#c0392b";
    x.textAlign = "center"; x.textBaseline = "middle";
    let size = 64; x.font = `800 ${size}px ${FONT}`;
    while (x.measureText(text).width > 280 && size > 22) { size -= 4; x.font = `800 ${size}px ${FONT}`; }
    x.fillText(text, 160, 104);
    const tex = new T.CanvasTexture(c); tex.encoding = T.sRGBEncoding;
    return (signCache[key] = tex);
  }

  function create(canvas) {
    const renderer = new T.WebGLRenderer({ canvas, antialias: true });
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.75));
    renderer.outputEncoding = T.sRGBEncoding;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = T.PCFSoftShadowMap;

    const scene = new T.Scene();
    scene.background = new T.Color(0x141c2b);
    scene.fog = new T.Fog(0x141c2b, 18, 34);
    const camera = new T.PerspectiveCamera(40, 2, 0.1, 80);

    // ------------------------------------------------ lumières
    scene.add(new T.HemisphereLight(0xfff1de, 0x26323d, 0.55));
    const key = new T.DirectionalLight(0xffe9cf, 0.75);
    key.position.set(5, 9, 7);
    key.castShadow = true;
    key.shadow.mapSize.set(2048, 2048);
    Object.assign(key.shadow.camera, { left: -9, right: 9, top: 8, bottom: -8, near: 1, far: 30 });
    key.shadow.bias = -0.0006;
    scene.add(key);
    const lamp = new T.PointLight(0xffd29a, 0.9, 9, 1.6);
    lamp.position.set(0, 3.3, 0.2);
    scene.add(lamp);
    const fill = new T.DirectionalLight(0x8fb8ff, 0.25);
    fill.position.set(-6, 4, -6);
    scene.add(fill);

    const world = new T.Group();
    scene.add(world);

    // ------------------------------------------------ salle
    const WALL = 0x2f4249, WALL2 = 0x293a40, FLOOR = 0xcdb393;
    const floor = mesh(new T.BoxGeometry(14.4, 0.2, 9.4), toon(FLOOR), { cast: false, receive: true });
    floor.position.set(0, -0.1, -0.1);
    world.add(floor);
    for (let i = -6; i <= 6; i++) { // lattes
      const l = mesh(new T.BoxGeometry(0.02, 0.005, 9.4), new T.MeshBasicMaterial({ color: 0xb89c7c }), { cast: false });
      l.position.set(i * 1.1, 0.002, -0.1); world.add(l);
    }
    const rug = mesh(new T.CylinderGeometry(1, 1, 0.02, 64), toon(0x1f5f5a), { cast: false, receive: true });
    rug.scale.set(3.4, 1, 2.3); rug.position.set(0, 0.01, 0.35);
    world.add(rug);
    // mur du fond avec baie vitrée (x 1.6 → 6.4, y 0.8 → 3.5)
    const wallMat = toon(WALL);
    const wz = -4.7;
    const wallPiece = (x0, x1, y0, y1) => {
      const m = mesh(new T.BoxGeometry(x1 - x0, y1 - y0, 0.22), wallMat, { cast: false, receive: true });
      m.position.set((x0 + x1) / 2, (y0 + y1) / 2, wz); world.add(m);
    };
    wallPiece(-7.2, 1.6, 0, 4.3); wallPiece(6.4, 7.2, 0, 4.3); wallPiece(1.6, 6.4, 0, 0.8); wallPiece(1.6, 6.4, 3.5, 4.3);
    const frameMat = toon(0x1a2328);
    [[4, 0.8, 4.9, 0.08], [4, 3.5, 4.9, 0.08], [1.6, 2.15, 0.08, 2.8], [6.4, 2.15, 0.08, 2.8], [4, 2.15, 0.06, 2.7]].forEach(([x, y, w, h]) => {
      const f = mesh(new T.BoxGeometry(w, h, 0.28), frameMat, { cast: false }); f.position.set(x, y, wz); world.add(f);
    });
    const pane = new T.Mesh(new T.PlaneGeometry(4.8, 2.7), glass(0x9fc3ff, 0.08));
    pane.position.set(4, 2.15, wz + 0.05); world.add(pane);
    const sill = mesh(new T.BoxGeometry(5, 0.08, 0.5), toon(0x1a2328), { cast: false }); sill.position.set(4, 0.8, wz + 0.2); world.add(sill);
    // mur de gauche
    const lw = mesh(new T.BoxGeometry(0.22, 4.3, 9.4), toon(WALL2), { cast: false, receive: true });
    lw.position.set(-7.2, 2.15, -0.1); world.add(lw);
    const plinth = mesh(new T.BoxGeometry(14.4, 0.14, 0.05), toon(0x1a2328), { cast: false }); plinth.position.set(0, 0.07, wz + 0.13); world.add(plinth);
    // plante
    const pot = mesh(new T.CylinderGeometry(0.28, 0.22, 0.5, 20), toon(0xe9e2d6)); pot.position.set(-6.4, 0.25, -3.9); world.add(pot);
    for (let i = 0; i < 7; i++) {
      const leaf = mesh(new T.SphereGeometry(0.26, 12, 8), toon(i % 2 ? 0x3f9b55 : 0x2f7d45));
      leaf.scale.set(0.55, 1.4, 0.55); leaf.position.set(-6.4 + rand(-0.25, 0.25), 0.85 + rand(0, 0.5), -3.9 + rand(-0.25, 0.25));
      leaf.rotation.z = rand(-0.5, 0.5); world.add(leaf);
    }
    // tableau blanc de stratégie sur le mur de gauche
    const board = mesh(new T.BoxGeometry(0.06, 1.3, 2.2), toon(0xf4f1ea), { cast: false }); board.position.set(-7.05, 1.9, 2.0); world.add(board);
    const postCols = [0xf6c443, 0xef8fd0, 0x2bdc9e, 0x8fb8ff];
    for (let i = 0; i < 9; i++) {
      const p = mesh(new T.BoxGeometry(0.02, 0.22, 0.22), toon(postCols[i % 4]), { cast: false });
      p.position.set(-7.0, 1.55 + (i % 3) * 0.33, 1.2 + Math.floor(i / 3) * 0.55 + rand(-0.05, 0.05)); p.rotation.x = rand(-0.15, 0.15); world.add(p);
    }

    // ------------------------------------------------ table de crise
    const table = new T.Group();
    const top = mesh(new T.CylinderGeometry(1, 1, 0.1, 64), toon(0x3a2c25), { receive: true });
    top.scale.set(1.85, 1, 1.05); top.position.y = 0.88; table.add(top);
    const edge = mesh(new T.TorusGeometry(1, 0.03, 8, 64), toon(0x1f9e91), { cast: false });
    edge.scale.set(1.85, 1.05, 1); edge.rotation.x = PI / 2; edge.position.y = 0.93; table.add(edge);
    const foot = mesh(new T.CylinderGeometry(0.22, 0.4, 0.85, 20), toon(0x26201c)); foot.position.y = 0.42; table.add(foot);
    table.position.set(0, 0, 0.35);
    world.add(table);
    // ordinateurs portables
    [[-1.1, -0.35, 0.7], [1.1, -0.35, -0.7], [-1.0, 0.55, 1.9], [1.0, 0.55, -1.9]].forEach(([x, z, ry]) => {
      const lap = new T.Group();
      const base = mesh(new T.BoxGeometry(0.42, 0.025, 0.3), toon(0xc9ced3)); base.position.y = 0.95;
      const lid = mesh(new T.BoxGeometry(0.42, 0.28, 0.02), toon(0xc9ced3)); lid.position.set(0, 1.09, -0.15); lid.rotation.x = -0.25;
      const scr = new T.Mesh(new T.PlaneGeometry(0.38, 0.24), new T.MeshBasicMaterial({ color: 0x2bdc9e }));
      scr.position.set(0, 1.09, -0.137); scr.rotation.x = -0.25;
      lap.add(base, lid, scr); lap.position.set(x, 0, z + 0.35); lap.rotation.y = ry; lap.userData.screen = scr;
      world.add(lap);
    });
    // mugs et papiers
    [[-0.5, 0.75], [0.6, 0.85], [0.2, -0.2]].forEach(([x, z], i) => {
      const mug = mesh(new T.CylinderGeometry(0.06, 0.055, 0.12, 14), toon([0xffffff, 0xf6c443, 0x1f9e91][i])); mug.position.set(x, 0.99, z + 0.35); world.add(mug);
    });
    // suspension
    const cord = mesh(new T.CylinderGeometry(0.01, 0.01, 1.2, 6), toon(0x111111), { cast: false }); cord.position.set(0, 4.1, 0.35); world.add(cord);
    const shade = mesh(new T.ConeGeometry(0.45, 0.4, 32, 1, true), toon(0x1d1d1d, { side: T.DoubleSide }), { cast: false }); shade.position.set(0, 3.35, 0.35); world.add(shade);
    const bulb = new T.Mesh(new T.SphereGeometry(0.12, 16, 12), new T.MeshBasicMaterial({ color: 0xfff1c9 })); bulb.position.set(0, 3.2, 0.35); world.add(bulb);

    // ------------------------------------------------ écrans
    const wall = makeScreen(4.4, 2.48, 1280); // mur d'écrans (vidéo virale / fil en direct)
    wall.mesh.position.set(-3.6, 2.35, wz + 0.17); world.add(wall.mesh);
    const wallFrame = mesh(new T.BoxGeometry(4.6, 2.68, 0.08), toon(0x101418), { cast: false }); wallFrame.position.set(-3.6, 2.35, wz + 0.1); world.add(wallFrame);
    const tag = makeScreen(2.0, 1.0, 640); // compteur du hashtag
    tag.mesh.position.set(-0.15, 2.85, wz + 0.17); world.add(tag.mesh);
    const tagFrame = mesh(new T.BoxGeometry(2.12, 1.12, 0.08), toon(0x101418), { cast: false }); tagFrame.position.set(-0.15, 2.85, wz + 0.1); world.add(tagFrame);
    const tv = makeScreen(2.6, 1.46, 820); // télé « flash info » (mur de gauche)
    tv.mesh.position.set(-7.03, 2.3, -1.6); tv.mesh.rotation.y = PI / 2; world.add(tv.mesh);
    const tvFrame = mesh(new T.BoxGeometry(0.08, 1.58, 2.72), toon(0x101418), { cast: false }); tvFrame.position.set(-7.1, 2.3, -1.6); world.add(tvFrame);
    // gyrophare d'alerte
    const beacon = new T.Group();
    const bBase = mesh(new T.CylinderGeometry(0.14, 0.16, 0.08, 16), toon(0x1d1d1d), { cast: false });
    const bDome = new T.Mesh(new T.SphereGeometry(0.13, 16, 10, 0, PI * 2, 0, PI / 2), new T.MeshBasicMaterial({ color: 0x5a1a12 }));
    bDome.position.y = 0.04; beacon.add(bBase, bDome);
    beacon.position.set(-0.15, 3.48, wz + 0.25); world.add(beacon);
    const alarmLight = new T.PointLight(0xff3b2f, 0, 9, 1.8);
    alarmLight.position.set(-0.15, 3.3, wz + 0.8); world.add(alarmLight);

    // ------------------------------------------------ enseignes des marques (logos extrudés, au-dessus de la baie vitrée)
    // Le relief est obtenu en empilant des tranches du PNG (alphaTest) : marche avec n'importe quel logo transparent.
    const SIGN_RATIO = { sephora: 436 / 378, mcdo: 398 / 348, starbucks: 580 / 142 };
    const signs = {};
    const texLoader = new T.TextureLoader();
    ["sephora", "mcdo", "starbucks"].forEach((id) => {
      const g = new T.Group();
      const tex = texLoader.load(`assets/brands/${id}-light.png`);
      tex.encoding = T.sRGBEncoding; tex.anisotropy = 4;
      const r = SIGN_RATIO[id];
      const h = Math.min(0.56, 2.6 / r), w = h * r; // taille du logo (m)
      // pas de panneau : lettres en relief directement sur le mur (version claire du logo pour le fond sombre)
      const geo = new T.PlaneGeometry(w, h);
      const DEPTH = 0.07, N = 9;
      const side = new T.MeshLambertMaterial({ map: tex, color: 0x6a6a6a, alphaTest: 0.5, side: T.DoubleSide });
      for (let i = 0; i < N; i++) {
        const sl = new T.Mesh(geo, side); sl.position.z = 0.032 + (i / N) * DEPTH; g.add(sl);
      }
      const face = new T.Mesh(geo, new T.MeshBasicMaterial({ map: tex, alphaTest: 0.5 }));
      face.position.z = 0.032 + DEPTH; g.add(face);
      g.position.set(4, 3.92, wz + 0.2);
      g.userData = { id, show: 0, x: 4, s: 1 };
      g.scale.setScalar(0.001); g.visible = false;
      world.add(g); signs[id] = g;
    });
    function layoutSigns(id) {
      const ids = id ? [id] : ["sephora", "mcdo", "starbucks"];
      Object.values(signs).forEach((g) => { g.userData.show = 0; });
      ids.forEach((k, i) => {
        const u = signs[k].userData;
        u.show = 1;
        if (id) { u.x = 4; u.s = 1; }
        else { u.x = [2.55, 3.85, 5.25][i]; u.s = k === "starbucks" ? 0.42 : 0.9; } // accueil : les trois côte à côte
      });
    }
    layoutSigns(null);

    // ------------------------------------------------ statue du logo (avant droit, bien dans le champ)
    // Logo de la marque extrudé en vraies couleurs : tranches empilées du PNG (faces avant/arrière nettes, flancs assombris).
    const statue = new T.Group();
    statue.position.set(5.0, 0, -1.4); statue.rotation.y = -0.4; // tournée vers la caméra
    const socle = mesh(new T.BoxGeometry(1.3, 0.55, 1.0), toon(0x1a2328)); socle.position.y = 0.275; statue.add(socle);
    const socleTop = mesh(new T.BoxGeometry(1.4, 0.06, 1.1), toon(0x10171b)); socleTop.position.y = 0.58; statue.add(socleTop);
    const bust = new T.Group(); bust.position.y = 0.61; statue.add(bust);
    world.add(statue);
    const statues = {};
    ["sephora", "mcdo", "starbucks"].forEach((id) => {
      const img = new Image();
      img.onload = () => {
        // Starbucks : on ne garde que l'emblème rond (partie gauche carrée), sinon la statue serait une longue barre
        const sw = id === "starbucks" ? img.height : img.width, sh = img.height;
        const c = document.createElement("canvas"); c.width = sw; c.height = sh;
        c.getContext("2d").drawImage(img, 0, 0, sw, sh, 0, 0, sw, sh);
        const tex = new T.CanvasTexture(c); tex.encoding = T.sRGBEncoding; tex.anisotropy = 8;
        const H = 1.9, W = Math.min(H * (sw / sh), 2.2), Hh = W / (sw / sh);
        const geo = new T.PlaneGeometry(W, Hh);
        const faceMat = new T.MeshBasicMaterial({ map: tex, alphaTest: 0.5, side: T.DoubleSide });
        const sideMat = new T.MeshLambertMaterial({ map: tex, color: 0x6e6e6e, alphaTest: 0.5, side: T.DoubleSide });
        const g = new T.Group();
        const DEPTH = 0.24, N = 24;
        for (let i = 0; i <= N; i++) {
          const sl = new T.Mesh(geo, i === 0 || i === N ? faceMat : sideMat);
          sl.position.z = -DEPTH / 2 + (i / N) * DEPTH; sl.castShadow = true; g.add(sl);
        }
        g.position.y = Hh / 2 + 0.02; g.scale.setScalar(0.001); g.visible = false;
        bust.add(g); statues[id] = g;
      };
      img.src = `assets/brands/${id}-light.png`;
    });
    const statueSpot = new T.SpotLight(0xffffff, 1.2, 8, 0.5, 0.6, 1.2);
    statueSpot.position.set(3.6, 4.0, 1.2); statueSpot.target = statue; world.add(statueSpot);
    let statueCycle = 0;

    // ------------------------------------------------ dehors : rue de nuit
    const outside = new T.Group(); world.add(outside);
    const asphalt = mesh(new T.PlaneGeometry(30, 16), toon(0x2a3038), { cast: false, receive: true });
    asphalt.rotation.x = -PI / 2; asphalt.position.set(3, -0.02, -13); outside.add(asphalt);
    const walk = mesh(new T.BoxGeometry(30, 0.08, 2.4), toon(0x4a525c), { cast: false, receive: true }); walk.position.set(3, 0.02, -6.0); outside.add(walk);
    const walk2 = mesh(new T.BoxGeometry(30, 0.08, 2.2), toon(0x4a525c), { cast: false, receive: true }); walk2.position.set(3, 0.02, -13.6); outside.add(walk2);
    for (let i = 0; i < 6; i++) { const s = mesh(new T.BoxGeometry(0.5, 0.01, 3.4), new T.MeshBasicMaterial({ color: 0xd9dde2 }), { cast: false }); s.position.set(1.2 + i * 0.9, 0.01, -9.8); outside.add(s); }
    // immeubles d'en face
    const winMatOn = new T.MeshBasicMaterial({ color: 0xffd48a }), winMatOff = new T.MeshBasicMaterial({ color: 0x24303f });
    [[-6, 7, 0x3a3f5c], [-1.5, 9, 0x2f3a52], [9.5, 8, 0x3b3550], [13.5, 10, 0x2e3a4f]].forEach(([x, h, c]) => {
      const b = mesh(new T.BoxGeometry(4.2, h, 3), toon(c), { cast: false }); b.position.set(x, h / 2, -16.4); outside.add(b);
      for (let r = 0; r < Math.floor(h / 1.4); r++) for (let k = 0; k < 3; k++) {
        const w = new T.Mesh(new T.PlaneGeometry(0.6, 0.7), Math.random() > 0.45 ? winMatOn : winMatOff);
        w.position.set(x - 1.2 + k * 1.2, 1.2 + r * 1.4, -14.88); outside.add(w);
      }
    });
    // boutique (en face de la baie)
    const shop = new T.Group();
    const shopBody = mesh(new T.BoxGeometry(5.6, 6.5, 3), toon(0x3d4560), { cast: false }); shopBody.position.set(0, 3.25, -1.5); shop.add(shopBody);
    const vitrine = new T.Mesh(new T.PlaneGeometry(4.2, 2.1), new T.MeshBasicMaterial({ color: 0xfff0d6 })); vitrine.position.set(0, 1.35, 0.01); shop.add(vitrine);
    const awningMat = toon(0xb04fe0);
    const awning = mesh(new T.BoxGeometry(5, 0.08, 1.1), awningMat, { cast: false }); awning.position.set(0, 2.75, 0.45); awning.rotation.x = 0.35; shop.add(awning);
    const signBoard = makeScreen(3.2, 0.6, 640); signBoard.mesh.position.set(0, 3.3, 0.02); shop.add(signBoard.mesh);
    const shutter = mesh(new T.BoxGeometry(4.4, 2.3, 0.08), toon(0x8b939c), { cast: false }); shutter.position.set(0, 3.6, 0.08); shop.add(shutter);
    for (let i = 0; i < 9; i++) { const l = mesh(new T.BoxGeometry(4.4, 0.02, 0.1), toon(0x6b737c), { cast: false }); l.position.set(0, -1.1 + i * 0.26, 0.02); shutter.add(l); }
    shop.position.set(4.2, 0, -14.9);
    outside.add(shop);
    // lampadaires
    [[0.6, -7.2], [7.4, -7.2]].forEach(([x, z]) => {
      const pole = mesh(new T.CylinderGeometry(0.05, 0.07, 3.6, 8), toon(0x1a1f24)); pole.position.set(x, 1.8, z); outside.add(pole);
      const head = new T.Mesh(new T.SphereGeometry(0.18, 12, 10), new T.MeshBasicMaterial({ color: 0xffe2a8 })); head.position.set(x, 3.65, z); outside.add(head);
      const pl = new T.PointLight(0xffc977, 0.9, 7, 1.5); pl.position.set(x, 3.4, z); outside.add(pl);
    });

    // ------------------------------------------------ personnages
    const people = {};
    Object.entries(CAST).forEach(([id, c]) => {
      const p = person({ shirt: c.shirt, skin: c.skin, hair: c.hair, hairStyle: c.hairStyle, phone: id === "hugo" || id === "malik" });
      p.position.set(c.pos[0], 0, c.pos[1] + 0.35);
      p.userData.home = p.position.clone();
      p.userData.baseRot = Math.atan2(-p.position.x, 0.35 - p.position.z);
      p.rotation.y = p.userData.baseRot;
      p.userData.id = id;
      const tagS = textSprite(`${c.name} · ${c.role}`, 0.17, { bg: "rgba(20,24,30,0.82)", fg: "#ffffff", size: 44, weight: 700 });
      tagS.position.y = 1.95; p.add(tagS); p.userData.nameTag = tagS;
      world.add(p); people[id] = p;
    });
    const vous = person({ shirt: 0x1d1d1d, skin: SKINS[1], hair: HAIRS[0], phone: false, tie: true });
    vous.position.set(0, 0, 2.55);
    vous.userData.baseRot = PI;
    vous.rotation.y = PI;
    vous.scale.setScalar(1.05);
    const vTag = textSprite("Vous", 0.2, { bg: "#2bdc9e", fg: "#1d1d1d", size: 48 });
    vTag.position.y = 1.98; vous.add(vTag);
    world.add(vous); people.vous = vous;

    // foule dans la rue
    const crowd = [];
    const NEG_SIGNS = ["HONTE", "#Boycott", "DES RÉPONSES !", "On n’oublie pas", "Transparence !", "!!!"];
    const POS_SIGNS = ["MERCI !", "♥", "Enfin !", "Bien joué", "On revient"];
    for (let i = 0; i < 24; i++) {
      const p = person({ shirt: [0x3d68d1, 0xe07a2e, 0xb04fe0, 0x2bdc9e, 0xf2b84b, 0xef6f8e, 0x5fa8d3, 0xd4553f][i % 8], skin: SKINS[(i * 3) % 5], hair: HAIRS[(i * 2) % 5], hairStyle: i % 3, phone: i % 3 === 0 });
      // pancarte
      const sign = new T.Group();
      const stick = mesh(new T.CylinderGeometry(0.02, 0.02, 0.9, 6), toon(0x8a6a48)); stick.position.y = 0.45;
      const boardM = new T.Mesh(new T.PlaneGeometry(0.72, 0.45), new T.MeshBasicMaterial({ side: T.DoubleSide }));
      boardM.position.y = 0.95;
      boardM.scale.x = -1; // la pancarte est retournée avec le bras : on remet le texte à l'endroit
      sign.add(stick, boardM);
      sign.position.set(0, -0.42, 0.08);
      sign.rotation.x = PI; // tenue à bout de bras (le bras est levé)
      if (i % 3 !== 0) p.userData.arms[1].add(sign);
      p.userData.sign = i % 3 !== 0 ? boardM : null;
      p.userData.signText = i;
      const sx = 1.6 + (i % 6) * 1.05 + rand(-0.2, 0.2), sz = -6.4 - Math.floor(i / 6) * 1.25 + rand(-0.2, 0.2);
      p.userData.slot = new T.Vector3(sx, 0, sz);
      p.userData.out = new T.Vector3(i % 2 ? 14 : -9, 0, sz);
      p.position.copy(p.userData.out);
      p.visible = false;
      p.userData.active = false;
      p.rotation.y = 0;
      p.userData.baseRot = 0;
      p.scale.setScalar(rand(0.92, 1.05));
      outside.add(p);
      crowd.push(p);
    }

    // ------------------------------------------------ podium d'accueil (3 objets)
    const lobby = new T.Group(); world.add(lobby);
    const holders = {};
    ["sephora", "mcdo", "starbucks"].forEach((id, i) => {
      const h = new T.Group();
      const ped = pedestal(0xf4efe6);
      const prop = PROPS[id]();
      prop.position.y = 0.28;
      h.add(ped, prop);
      h.position.set((i - 1) * 2.15, 0, 3.9);
      h.scale.setScalar(0.62);
      h.userData = { id, prop, ped, base: h.position.clone(), hover: 0, state: "lobby", tilt: 0 };
      h.traverse((o) => (o.userData.pid = o.userData.pid || id));
      lobby.add(h);
      holders[id] = h;
    });

    // ------------------------------------------------ journal
    const paper = makeScreen(0.7, 0.95, 700);
    paper.mesh.material.side = T.DoubleSide;
    paper.mesh.visible = false;
    world.add(paper.mesh);

    // ------------------------------------------------ particules
    const confetti = [], bubbles = [];
    const confGeo = new T.PlaneGeometry(0.06, 0.1);
    const confCols = [0x1f9e91, 0x2bdc9e, 0xb04fe0, 0xe07a2e, 0xf6c443, 0x3d68d1];
    function burst(n, center = new T.Vector3(0, 3.2, 0.4), spread = 2.4) {
      if (REDUCE) n = Math.min(n, 16);
      for (let i = 0; i < n; i++) {
        const m = new T.Mesh(confGeo, new T.MeshBasicMaterial({ color: confCols[i % 6], side: T.DoubleSide, transparent: true }));
        m.position.set(center.x + rand(-spread, spread), center.y + rand(0, 1.2), center.z + rand(-spread * 0.6, spread * 0.6));
        m.userData = { vy: rand(-0.7, -1.4), vx: rand(-0.3, 0.3), rx: rand(2, 6), ry: rand(2, 6), life: rand(3, 4.5) };
        world.add(m); confetti.push(m);
      }
    }
    function bubble(kind, who) {
      if (!who) return;
      const s = new T.Sprite(new T.SpriteMaterial({ map: bubbleTexture(kind), transparent: true, depthWrite: false }));
      const wp = new T.Vector3(); who.getWorldPosition(wp);
      s.position.set(wp.x + rand(-0.15, 0.15), 1.85 * who.scale.y, wp.z);
      s.scale.set(0.01, 0.01, 1);
      s.userData = { life: 0, max: rand(1.6, 2.3), size: rand(0.3, 0.4) };
      world.add(s); bubbles.push(s);
    }

    // ------------------------------------------------ état
    const st = {
      sc: null, conf: 50, buzz: 20, anger: 0.2, target: 0.2, crowdTarget: 0, crowdMood: "neg",
      ending: null, shake: 0, alarm: false, t: 0, bubbleClock: 1, confettiRain: false,
      inset: 0, insetTarget: 0,
      speaker: null, video: null, posts: [], headline: "", tag: "", tickerX: 0, paperDrop: null, shutter: 0,
      hovered: null, picking: true,
    };

    // ------------------------------------------------ dessin des écrans
    function drawTag() {
      const { ctx, W, H } = tag;
      ctx.fillStyle = "#0d1117"; ctx.fillRect(0, 0, W, H);
      if (!st.sc) {
        ctx.fillStyle = "#2bdc9e"; ctx.font = `800 64px ${FONT}`; ctx.textAlign = "center"; ctx.textBaseline = "middle";
        ctx.fillText("CRISIS ROOM", W / 2, H / 2 - 18);
        ctx.fillStyle = "#8b98a5"; ctx.font = `600 26px ${BODY}`; ctx.fillText("En attente d’une crise…", W / 2, H / 2 + 40);
        tag.tex.needsUpdate = true; return;
      }
      ctx.textAlign = "left"; ctx.textBaseline = "alphabetic";
      ctx.fillStyle = "#ff6b57"; ctx.font = `700 24px ${BODY}`; ctx.fillText("● TENDANCE N° 1", 34, 52);
      ctx.fillStyle = "#ffffff";
      let size = 62; ctx.font = `800 ${size}px ${FONT}`;
      while (ctx.measureText(st.tag).width > W - 68 && size > 28) { size -= 3; ctx.font = `800 ${size}px ${FONT}`; }
      ctx.fillText(st.tag, 34, 128);
      ctx.fillStyle = "#c9d3dc"; ctx.font = `600 26px ${BODY}`;
      ctx.fillText(`${fmt(Math.pow(st.buzz, 2.2) * 2.4 + 120)} publications`, 34, 176);
      const bx = 34, by = 214, bw = W - 68, bh = 50;
      ctx.fillStyle = "#26303a"; rr(ctx, bx, by, bw, bh, 25); ctx.fill();
      const pos = clamp(st.conf / (st.conf + st.buzz || 1), 0.04, 0.96);
      ctx.fillStyle = "#2bdc9e"; rr(ctx, bx, by, bw * pos, bh, 25); ctx.fill();
      ctx.fillStyle = "#ff5a45"; rr(ctx, bx + bw * pos, by, bw * (1 - pos), bh, 25); ctx.fill();
      ctx.fillStyle = "#0d1117"; ctx.font = `800 22px ${BODY}`;
      ctx.fillText("CONFIANCE", bx + 18, by + 33);
      ctx.textAlign = "right"; ctx.fillStyle = "#ffffff"; ctx.fillText("BAD BUZZ", bx + bw - 18, by + 33);
      tag.tex.needsUpdate = true;
    }

    function drawWall() {
      const { ctx, W, H } = wall;
      const col = st.sc ? BRAND_COL[st.sc] : "#1f9e91";
      ctx.fillStyle = "#0d1117"; ctx.fillRect(0, 0, W, H);
      if (st.video) {
        // vidéo virale façon TikTok
        const v = st.video, k = clamp((performance.now() - v.t0) / 6000, 0, 1), e = 1 - Math.pow(1 - k, 2.4);
        const pw = 380, ph = 676, px = 120, py = (H - ph) / 2;
        const g = ctx.createLinearGradient(0, py, 0, py + ph); g.addColorStop(0, col); g.addColorStop(1, "#1b1b1b");
        ctx.fillStyle = g; rr(ctx, px, py, pw, ph, 34); ctx.fill();
        ctx.save(); rr(ctx, px, py, pw, ph, 34); ctx.clip();
        ctx.font = `800 38px ${FONT}`; ctx.textAlign = "center";
        const lines = []; { const words = v.caption.split(" "); let l = ""; words.forEach((w) => { const t2 = l ? l + " " + w : w; if (ctx.measureText(t2).width > pw - 70 && l) { lines.push(l); l = w; } else l = t2; }); if (l) lines.push(l); }
        const ly = py + ph / 2 - (lines.length * 54) / 2;
        lines.forEach((l, i) => { const w = ctx.measureText(l).width; ctx.fillStyle = "#ffffff"; rr(ctx, px + pw / 2 - w / 2 - 12, ly + i * 54 - 38, w + 24, 50, 8); ctx.fill(); ctx.fillStyle = "#1d1d1d"; ctx.fillText(l, px + pw / 2, ly + i * 54); });
        ctx.textAlign = "left"; ctx.fillStyle = "#fff"; ctx.font = `800 26px ${BODY}`; ctx.fillText(v.handle, px + 26, py + ph - 70);
        ctx.font = `700 22px ${BODY}`; ctx.fillStyle = "#b7f5df"; ctx.fillText(st.tag, px + 26, py + ph - 38);
        ctx.fillStyle = "rgba(255,255,255,0.3)"; ctx.fillRect(px, py + ph - 6, pw, 6);
        ctx.fillStyle = "#fff"; ctx.fillRect(px, py + ph - 6, pw * ((performance.now() / 9000) % 1), 6);
        ctx.restore();
        // statistiques
        const sx = px + pw + 90;
        ctx.fillStyle = "#ff6b57"; ctx.font = `700 30px ${BODY}`; ctx.fillText("● VIRAL", sx, 170);
        ctx.fillStyle = "#fff"; ctx.font = `800 128px ${FONT}`; ctx.fillText(fmt(v.views * e), sx, 300);
        ctx.fillStyle = "#c9d3dc"; ctx.font = `600 34px ${BODY}`; ctx.fillText("vues", sx, 350);
        ctx.fillStyle = "#fff"; ctx.font = `800 60px ${FONT}`;
        ctx.fillText("♥ " + fmt(v.views * 0.11 * e), sx, 470);
        ctx.fillText("💬 " + fmt(v.views * 0.012 * e), sx, 560);
        ctx.fillStyle = "#8b98a5"; ctx.font = `600 28px ${BODY}`; ctx.fillText("Vidéo fictive · exercice pédagogique", sx, 650);
      } else {
        // fil en direct
        ctx.fillStyle = col; ctx.fillRect(0, 0, W, 96);
        ctx.fillStyle = "#fff"; ctx.font = `800 46px ${FONT}`; ctx.textAlign = "left"; ctx.fillText(st.sc ? "EN DIRECT · " + st.tag : "CRISIS ROOM", 44, 64);
        const posts = st.posts.slice(-3).reverse();
        if (!posts.length) { ctx.fillStyle = "#8b98a5"; ctx.font = `600 34px ${BODY}`; ctx.fillText(st.sc ? "Aucune publication pour l’instant." : "Choisissez une crise pour commencer.", 44, 200); }
        posts.forEach((p, i) => {
          const y = 130 + i * 196, h = 176;
          ctx.fillStyle = i === 0 ? "#1f2a35" : "#161e27"; rr(ctx, 36, y, W - 72, h, 22); ctx.fill();
          const plat = p[0], who = p[1];
          ctx.fillStyle = plat === "interne" ? "#1f9e91" : plat === "presse" ? "#e07a2e" : `hsl(${hue(who)} 55% 46%)`;
          rr(ctx, 64, y + 28, 70, 70, 18); ctx.fill();
          ctx.fillStyle = "#fff"; ctx.font = `800 28px ${FONT}`; ctx.textAlign = "center";
          ctx.fillText(plat === "presse" ? "INFO" : who.replace(/^@/, "").slice(0, 2).toUpperCase(), 99, y + 74);
          ctx.textAlign = "left"; ctx.font = `800 30px ${BODY}`; ctx.fillText(who, 160, y + 50);
          ctx.fillStyle = "#8b98a5"; ctx.font = `600 22px ${BODY}`;
          ctx.fillText({ tiktok: "TikTok", insta: "Instagram", x: "X", interne: "Messagerie interne", presse: "Presse" }[plat] || "", 160 + ctx.measureText(who).width * 1.25 + 20, y + 50);
          ctx.fillStyle = "#e8edf2"; ctx.font = `${plat === "presse" ? 800 : 500} 28px ${plat === "presse" ? FONT : BODY}`;
          wrap(ctx, p[2], 160, y + 92, W - 250, 36, 2);
        });
      }
      wall.tex.needsUpdate = true;
    }

    function drawTV() {
      const { ctx, W, H } = tv;
      const g = ctx.createLinearGradient(0, 0, W, H); g.addColorStop(0, "#1c2a44"); g.addColorStop(1, "#0f1726");
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = "#d4553f"; ctx.fillRect(0, 40, 300, 64);
      ctx.fillStyle = "#fff"; ctx.font = `800 38px ${FONT}`; ctx.textAlign = "left"; ctx.fillText("FLASH INFO", 26, 86);
      ctx.fillStyle = "#c9d3dc"; ctx.font = `700 24px ${BODY}`; ctx.fillText("LE FIL CONSO · EN DIRECT", 320, 82);
      ctx.fillStyle = "#fff"; ctx.font = `800 46px ${FONT}`;
      wrap(ctx, st.headline || "Aucune information pour le moment.", 26, 188, W - 52, 56, 4);
      ctx.fillStyle = "#f6c443"; ctx.fillRect(0, H - 64, W, 64);
      ctx.fillStyle = "#1d1d1d"; ctx.font = `800 30px ${BODY}`;
      const ticker = st.sc ? `${st.tag}  ·  ${st.posts.slice(-4).map((p) => p[2]).join("  ·  ")}  ·  ` : "Crisis Room · exercice de gestion de crise  ·  ";
      const tw = ctx.measureText(ticker).width || 1;
      const x0 = -(st.tickerX % tw);
      ctx.fillText(ticker, x0, H - 20); ctx.fillText(ticker, x0 + tw, H - 20);
      tv.tex.needsUpdate = true;
    }

    // logos des marques (assets/brands/<id>.png), chargés une fois
    const LOGOS = {};
    ["sephora", "mcdo", "starbucks"].forEach((id) => {
      const img = new Image();
      img.onload = () => { LOGOS[id] = img; if (st.sc === id) drawSign(st.brand); };
      img.src = `assets/brands/${id}-light.png`;
    });
    function drawSign(brand) {
      const { ctx, W, H } = signBoard;
      const logo = LOGOS[st.sc];
      if (logo) {
        ctx.fillStyle = "#1d1d1d"; ctx.fillRect(0, 0, W, H);
        const pad = H * 0.12, s = Math.min((W - pad * 2) / logo.width, (H - pad * 2) / logo.height);
        const w = logo.width * s, h = logo.height * s;
        ctx.drawImage(logo, (W - w) / 2, (H - h) / 2, w, h);
      } else {
        ctx.fillStyle = "#1d1d1d"; ctx.fillRect(0, 0, W, H);
        ctx.fillStyle = "#fff"; ctx.font = `800 64px ${FONT}`; ctx.textAlign = "center"; ctx.textBaseline = "middle";
        ctx.fillText((brand || "BOUTIQUE").toUpperCase(), W / 2, H / 2 + 4);
      }
      signBoard.tex.needsUpdate = true;
    }

    function drawPaper(headline, tone, brand) {
      const { ctx, W, H } = paper;
      ctx.fillStyle = "#f4efe4"; ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = "#1d1d1d"; ctx.textAlign = "center"; ctx.font = `800 70px ${FONT}`; ctx.fillText("LE FIL CONSO", W / 2, 90);
      ctx.fillRect(40, 112, W - 80, 4); ctx.fillRect(40, 150, W - 80, 2);
      ctx.font = `600 22px ${BODY}`; ctx.fillText("ÉDITION SPÉCIALE · 30 JOURS PLUS TARD", W / 2, 140);
      ctx.textAlign = "left"; ctx.font = `800 52px ${FONT}`;
      const n = wrap(ctx, headline, 44, 226, W - 88, 60, 5);
      const iy = 226 + n * 60;
      ctx.fillStyle = tone === "pos" ? "#1f9e91" : tone === "neg" ? "#d4553f" : "#e0a42e"; ctx.fillRect(44, iy, W - 88, 250);
      ctx.fillStyle = "rgba(255,255,255,0.9)"; ctx.font = `800 120px ${FONT}`; ctx.textAlign = "center";
      ctx.fillText(tone === "pos" ? "↗" : tone === "neg" ? "↘" : "→", W / 2, iy + 165);
      ctx.fillStyle = "#b9b2a5";
      for (let i = 0; i < 9; i++) { ctx.fillRect(44, iy + 290 + i * 30, (W - 100) / 2, 12); ctx.fillRect(W / 2 + 6, iy + 290 + i * 30, (W - 100) / 2, 12); }
      ctx.fillStyle = "#1d1d1d"; ctx.font = `700 22px ${BODY}`; ctx.textAlign = "left"; ctx.fillText(brand + " · scénario fictif", 44, H - 30);
      paper.tex.needsUpdate = true;
    }

    // ------------------------------------------------ caméra
    const cam = { pos: new T.Vector3(0, 6, 13), look: new T.Vector3(0, 1.2, 0.5), from: null, to: null, t0: 0, dur: 1, resolve: null };
    camera.position.copy(cam.pos);
    const headPos = (p) => { const v = new T.Vector3(); p.getWorldPosition(v); v.y += 1.45 * p.scale.y; return v; };
    function shotDef(name, opt = {}) {
      const narrow = camera.aspect < 1;
      const back = narrow ? 1.6 : 1;
      switch (name) {
        case "lobby": return { pos: new T.Vector3(0, 4.3 + (narrow ? 2 : 0), 10.8 * back), look: new T.Vector3(0, 1.0, 1.4) };
        case "wide": return { pos: new T.Vector3(1.2, 5.3 + (narrow ? 2 : 0), 10.2 * back), look: new T.Vector3(-0.4, 1.4, -1) };
        case "wall": return { pos: new T.Vector3(-3.6, 2.35, narrow ? 2.2 : 0.4), look: new T.Vector3(-3.6, 2.35, -4.6) };
        case "tag": return { pos: new T.Vector3(-0.1, 2.6, -1.3), look: new T.Vector3(-0.15, 2.8, -4.6) };
        case "tv": return { pos: new T.Vector3(-3.9, 2.25, -1.4), look: new T.Vector3(-7.1, 2.3, -1.6) };
        case "window": return { pos: new T.Vector3(3.6, 2.2, 0.6 + (narrow ? 1.5 : 0)), look: new T.Vector3(4.3, 1.4, -9) };
        case "street": return { pos: new T.Vector3(4.2, 1.9, -3.9), look: new T.Vector3(4.2, 1.9, -14) };
        case "table": return { pos: new T.Vector3(0.9, 3.3, -2.9 - (narrow ? 1.4 : 0)), look: new T.Vector3(0, 0.95, 0.9) };
        case "paper": return { pos: new T.Vector3(0.05, 2.05, 1.35 + (narrow ? 0.6 : 0)), look: new T.Vector3(0, 0.95, 0.5) };
        case "speaker": {
          const s = people[opt.who] || people.claire;
          const S = headPos(s), V = headPos(vous);
          const dir = S.clone().sub(V); dir.y = 0; dir.normalize();
          const side = new T.Vector3(dir.z, 0, -dir.x).multiplyScalar(S.x >= 0 ? -1 : 1);
          const pos = V.clone().addScaledVector(dir, -2.1 * back).addScaledVector(side, 1.1).add(new T.Vector3(0, 1.05, 0));
          return { pos, look: S.clone().add(new T.Vector3(0, -0.35, 0)).lerp(V, 0.18) };
        }
        default: return shotDef("wide");
      }
    }
    let currentShot = "lobby", currentOpt = {};
    function shot(name, opt = {}) {
      currentShot = name; currentOpt = opt;
      const d = shotDef(name, opt);
      const dur = opt.dur ?? 1.6;
      cam.from = { pos: cam.pos.clone(), look: cam.look.clone() };
      cam.to = d; cam.t0 = st.t; cam.dur = dur;
      return new Promise((res) => { if (cam.resolve) cam.resolve(); cam.resolve = res; });
    }

    // ------------------------------------------------ interactions (accueil)
    const ray = new T.Raycaster(), mouse = new T.Vector2();
    let onPick = null, onHover = null;
    function pickAt(ev) {
      const r = canvas.getBoundingClientRect();
      mouse.set(((ev.clientX - r.left) / r.width) * 2 - 1, -((ev.clientY - r.top) / r.height) * 2 + 1);
      ray.setFromCamera(mouse, camera);
      const hits = ray.intersectObjects(Object.values(holders).filter((h) => h.visible), true);
      return hits.length ? hits[0].object.userData.pid : null;
    }
    canvas.addEventListener("pointermove", (ev) => {
      if (!st.picking) return;
      const id = pickAt(ev);
      if (id !== st.hovered) { st.hovered = id; canvas.style.cursor = id ? "pointer" : ""; onHover?.(id); }
    });
    canvas.addEventListener("click", (ev) => { if (!st.picking) return; const id = pickAt(ev); if (id) onPick?.(id); });

    // ------------------------------------------------ actions publiques
    function setScenario(id, brand, tagText) {
      st.sc = id; st.brand = brand; st.tag = tagText || ""; st.posts = []; st.headline = ""; st.video = null; st.ending = null; st.confettiRain = false; st.shutter = 0;
      st.picking = !id;
      canvas.style.cursor = "";
      awningMat.color.set(id ? BRAND_COL[id] : "#3d4560");
      drawSign(brand);
      layoutSigns(id);
      paper.mesh.visible = false; st.paperDrop = null;
      Object.values(holders).forEach((h) => {
        h.userData.state = !id ? "lobby" : h.userData.id === id ? "table" : "gone";
        h.visible = true;
        h.userData.prop.rotation.z = 0;
      });
      Object.values(people).forEach((p) => { p.userData.cheer = 0; p.userData.slump = 0; });
      st.alarm = false;
      setMood(id ? 45 : 50, id ? 15 : 10);
      drawTag(); drawWall(); drawTV();
    }
    function setMood(conf, buzz) {
      st.conf = conf; st.buzz = buzz;
      st.target = clamp((buzz / 100) * 0.85 + (1 - conf / 100) * 0.35 - 0.15, 0, 1);
      if (!st.ending) {
        st.crowdTarget = st.sc ? Math.round(clamp((buzz - 18) / 82, 0, 1) * crowd.length) : 0;
        st.crowdMood = "neg";
      }
      st.alarm = !!st.sc && buzz >= 75 && !st.ending;
      drawTag();
    }
    function addPost(p) {
      st.posts.push(p);
      if (p[0] === "presse") st.headline = p[2];
      if (!st.video) drawWall();
    }
    function playVideo(v) { st.video = { ...v, t0: performance.now() }; }
    function stopVideo() { st.video = null; drawWall(); }
    function speak(who) {
      st.speaker = who;
      Object.values(people).forEach((p) => (p.userData.talk = 0));
      if (who && people[who]) people[who].userData.talk = 1;
    }
    function react(q, who) {
      const team = [people.claire, people.malik, people.ines, people.hugo];
      if (q === "best") {
        team.forEach((p, i) => { p.userData.hop = 1 + i * 0.08; p.userData.cheer = 1.6; });
        vous.userData.cheer = 1.8; vous.userData.hop = 1;
        burst(40);
        team.forEach((p, i) => setTimeout(() => bubble(i % 2 ? "♥" : "👍", p), i * 140));
      } else if (q === "ok") {
        vous.userData.hop = 0.6;
        setTimeout(() => bubble("?", people[who] || people.claire), 100);
      } else if (q === "bad") {
        vous.userData.slump = 1.6;
        team.forEach((p, i) => setTimeout(() => bubble(i % 2 ? "?" : "!", p), i * 150));
      } else {
        vous.userData.slump = 2.4;
        st.shake = REDUCE ? 0 : 0.55;
        team.forEach((p, i) => { p.userData.slump = 1.6; setTimeout(() => bubble("!", p), i * 110); });
      }
    }
    function dropPaper(headline, tone, brand) {
      drawPaper(headline, tone, brand);
      paper.mesh.visible = true;
      st.paperDrop = { t0: st.t };
      paper.mesh.position.set(0.1, 3.2, 0.5);
    }
    function ending(tone) {
      st.ending = tone;
      st.alarm = tone === "neg";
      if (tone === "pos") {
        st.crowdTarget = 14; st.crowdMood = "pos"; st.confettiRain = true;
        Object.values(people).forEach((p) => (p.userData.cheer = 99));
        burst(90);
      } else if (tone === "neg") {
        st.crowdTarget = crowd.length; st.crowdMood = "neg";
        st.shake = REDUCE ? 0 : 0.7;
      } else {
        st.crowdTarget = 6; st.crowdMood = "neg";
      }
      setTimeout(() => { if (st.ending === "neg") holders[st.sc] && (holders[st.sc].userData.fall = true); }, 600);
    }
    function project(name) {
      const p = people[name];
      if (!p) return null;
      const v = headPos(p); v.y += 0.55;
      v.project(camera);
      const r = canvas.getBoundingClientRect();
      return { x: (v.x * 0.5 + 0.5) * r.width + r.left, y: (-v.y * 0.5 + 0.5) * r.height + r.top, visible: v.z < 1 && Math.abs(v.x) < 1.1 && Math.abs(v.y) < 1.1 };
    }

    // ------------------------------------------------ animation
    function animatePerson(p, dt, t, mood, opts = {}) {
      const u = p.userData, k = REDUCE ? 0.25 : 1;
      u.mood = lerp(u.mood ?? 0.3, mood, 1 - Math.exp(-dt * 3));
      u.hop = Math.max(0, (u.hop || 0) - dt * 1.8);
      u.cheer = Math.max(0, (u.cheer || 0) - dt * 0.6);
      u.slump = Math.max(0, (u.slump || 0) - dt * 0.7);
      const m = u.mood, ph = u.phase + t * u.speed;
      const happy = clamp(u.cheer, 0, 1);
      const hopY = u.hop > 0 ? Math.abs(Math.sin(u.hop * PI * 1.5)) * 0.32 * Math.min(1, u.hop) : 0;
      const cheerJump = happy > 0.5 && opts.jumpy ? Math.max(0, Math.sin(ph * 5)) * 0.16 : 0;
      const angryJump = m > 0.62 && opts.protest ? Math.max(0, Math.sin(ph * 6)) * 0.1 : 0;
      const walkBob = u.walking ? Math.abs(Math.sin(t * 9 + u.phase)) * 0.06 : 0;
      p.position.y = (hopY + cheerJump + angryJump) * k + walkBob;
      u.body.rotation.z = Math.sin(ph * 1.3) * 0.04 * k;
      // regarde la personne qui parle / son interlocuteur
      let rot = u.baseRot;
      if (opts.face) { const d = opts.face.clone().sub(p.position); rot = Math.atan2(d.x, d.z); }
      if (u.walking) rot = u.walkRot;
      let dr = rot - p.rotation.y; dr = Math.atan2(Math.sin(dr), Math.cos(dr));
      p.rotation.y += dr * (1 - Math.exp(-dt * 6)) + Math.sin(ph * 0.7) * 0.002 * k;
      // tête
      const talk = u.talk ? Math.sin(t * 14) : 0;
      u.headPivot.rotation.y = (m > 0.72 && opts.protest ? Math.sin(ph * 9) * 0.16 : Math.sin(ph * 0.9) * 0.1) * k;
      u.headPivot.rotation.x = u.slump * 0.2 - happy * 0.12 + (u.talk ? Math.sin(t * 5) * 0.05 : 0);
      // bouche
      const frown = clamp((m - 0.55) * 2.2, 0, 1);
      if (u.talk) { u.mouth.rotation.z = PI; u.mouth.scale.set(1, 0.6 + Math.abs(talk) * 0.9, 1); u.mouth.position.y = 0.17; }
      else if (happy > 0.2 || m < 0.3) { u.mouth.rotation.z = PI; u.mouth.scale.set(1, 1, 1); u.mouth.position.y = 0.19; }
      else if (frown > 0.3 || u.slump > 0.3) { u.mouth.rotation.z = 0; u.mouth.scale.set(1, 0.9, 1); u.mouth.position.y = 0.13; }
      else { u.mouth.rotation.z = PI; u.mouth.scale.set(1, 0.25, 1); u.mouth.position.y = 0.17; }
      const browTilt = Math.max(frown, u.slump > 0.3 ? 0.5 : 0) * 0.45 - happy * 0.15;
      u.brows[0].rotation.z = -browTilt; u.brows[1].rotation.z = browTilt;
      // bras
      const [L, R] = u.arms;
      const to = (a, z, x, s = 0.18) => { a.rotation.z = lerp(a.rotation.z, z, s); a.rotation.x = lerp(a.rotation.x, x, s); };
      if (happy > 0.15) {
        const w = Math.sin(ph * 8) * 0.25 * k;
        to(L, -2.6 + w, 0, 0.2); to(R, 2.6 - w, 0, 0.2);
      } else if (opts.protest && u.sign) {
        const pump = m > 0.6 ? Math.sin(ph * 7) * 0.18 * k : 0;
        to(R, 2.7 + pump, 0); to(L, -0.2, 0);
      } else if (u.talk) {
        to(L, -0.3, -0.5 + Math.sin(t * 4) * 0.35 * k); to(R, 0.4 + Math.sin(t * 3) * 0.2 * k, -0.7);
      } else if (u.slump > 0.3) {
        to(L, -0.15, -1.9); to(R, 0.15, -1.9); // mains sur la tête
      } else if (m > 0.65 && opts.protest) {
        to(L, -2.5 + Math.sin(ph * 10) * 0.3 * k, 0, 0.25); to(R, 0.2, -1);
      } else {
        to(L, -0.18, 0); to(R, u.screen ? 0.2 : 0.18, u.screen ? -1 : 0);
      }
      if (u.screen) u.screen.material.color.setHex(m > 0.6 ? 0xd4553f : m > 0.4 ? 0xe0a42e : 0x2bdc9e);
    }

    const clock = new T.Clock();
    let raf = 0, alive = true, frameCb = null;
    let screenClock = 0;
    function frame() {
      if (!alive) return;
      raf = requestAnimationFrame(frame);
      if (document.hidden) { clock.getDelta(); return; }
      const dt = Math.min(clock.getDelta(), 0.05);
      st.t += dt;
      const t = st.t;
      st.anger = lerp(st.anger, st.target, 1 - Math.exp(-dt * 2));

      // équipe : regarde l'orateur
      const speakerPos = st.speaker && people[st.speaker] ? people[st.speaker].position : null;
      ["claire", "malik", "ines", "hugo"].forEach((id) => {
        const p = people[id];
        const face = st.speaker === id ? vous.position : speakerPos && st.speaker !== id ? speakerPos : null;
        animatePerson(p, dt, t, st.ending === "neg" ? 0.9 : st.anger * 0.7, { face, jumpy: st.ending === "pos" });
        p.userData.nameTag.material.opacity = currentShot === "speaker" || currentShot === "paper" || camera.position.distanceTo(p.position) < 3.2 ? 0 : st.sc ? 0.6 : 0.9;
      });
      vTag.visible = camera.position.distanceTo(vous.position) > 3.2;
      animatePerson(vous, dt, t, st.ending === "neg" ? 1 : st.anger * 0.5, { face: speakerPos, jumpy: st.ending === "pos" });

      // foule
      let active = 0;
      crowd.forEach((p, i) => {
        const u = p.userData;
        const want = i < st.crowdTarget;
        if (want !== u.active) {
          u.active = want; p.visible = true;
          if (u.sign) u.sign.material.map = signTexture(st.crowdMood === "pos" ? POS_SIGNS[i % POS_SIGNS.length] : i % 4 === 0 ? st.tag || "!!!" : NEG_SIGNS[i % NEG_SIGNS.length], st.crowdMood), u.sign.material.needsUpdate = true;
        }
        if (want && u.sign && u.moodKey !== st.crowdMood) {
          u.moodKey = st.crowdMood;
          u.sign.material.map = signTexture(st.crowdMood === "pos" ? POS_SIGNS[i % POS_SIGNS.length] : i % 4 === 0 ? st.tag || "!!!" : NEG_SIGNS[i % NEG_SIGNS.length], st.crowdMood);
          u.sign.material.needsUpdate = true;
        }
        const dest = want ? u.slot : u.out;
        const d = dest.clone().sub(p.position); d.y = 0;
        const dist = d.length();
        if (dist > 0.05 && p.visible) {
          u.walking = true; u.walkRot = Math.atan2(d.x, d.z);
          p.position.addScaledVector(d.normalize(), Math.min(dist, dt * 2.2));
        } else {
          u.walking = false;
          if (!want) p.visible = false;
        }
        if (p.visible) {
          active++;
          animatePerson(p, dt, t, st.crowdMood === "pos" ? 0 : clamp(st.anger + (i % 3 - 1) * 0.08, 0, 1), { protest: st.crowdMood === "neg", jumpy: st.crowdMood === "pos", face: u.walking ? null : new T.Vector3(p.position.x * 0.9 + 0.3, 0, 3) });
          if (st.crowdMood === "pos" && !u.walking) u.cheer = 1;
        }
      });

      // objets (accueil / table)
      Object.values(holders).forEach((h, i) => {
        const u = h.userData, prop = u.prop;
        const hover = u.id === st.hovered && u.state === "lobby";
        u.hover = lerp(u.hover, hover ? 1 : 0, 0.15);
        let tp, ts, ty = 0;
        if (u.state === "lobby") { tp = u.base; ts = 0.62 + u.hover * 0.08; }
        else if (u.state === "table") { tp = new T.Vector3(0, 0.93 - 0.28 * 0.42, 0.35); ts = 0.42; }
        else { tp = u.base.clone().setY(-2.2); ts = 0.62; }
        h.position.lerp(tp, 1 - Math.exp(-dt * (u.state === "table" ? 3 : 4)));
        const s = lerp(h.scale.x, ts, 0.1); h.scale.setScalar(s);
        u.ped.visible = u.state !== "table";
        if (u.state === "gone" && h.position.y < -2) h.visible = false;
        prop.rotation.y += dt * (REDUCE ? 0.1 : 0.4 + u.hover * 1.6);
        ty = u.state === "lobby" ? 0.28 + u.hover * 0.25 + Math.sin(t * 1.4 + i) * 0.04 : 0.28 + (st.ending === "pos" ? Math.abs(Math.sin(t * 3)) * 0.25 : 0);
        prop.position.y = ty;
        u.tilt = lerp(u.tilt, u.fall && st.ending === "neg" ? 1.45 : 0, 0.06);
        prop.rotation.z = u.tilt;
        if (!st.ending) u.fall = false;
      });

      // gyrophare
      const alarmOn = st.alarm;
      bDome.material.color.setHex(alarmOn && Math.sin(t * 10) > 0 ? 0xff3b2f : 0x5a1a12);
      // statue : marque du scénario, ou marque survolée / défilement à l'accueil
      statueCycle += dt;
      const ids3 = ["sephora", "mcdo", "starbucks"];
      const statueId = st.sc || st.hovered || ids3[Math.floor(statueCycle / 4) % 3];
      Object.entries(statues).forEach(([k, g]) => {
        const sNow = lerp(g.scale.x, k === statueId ? 1 : 0.001, 1 - Math.exp(-dt * 6));
        g.scale.setScalar(sNow); g.visible = sNow > 0.01;
      });
      bust.rotation.y = Math.sin(t * 0.5) * (REDUCE ? 0.1 : 0.35); // pivote doucement pour montrer le relief
      Object.values(signs).forEach((g, i) => {
        const u = g.userData, target = u.show ? u.s : 0.001;
        const sNow = lerp(g.scale.x, target, 1 - Math.exp(-dt * 5));
        g.scale.setScalar(sNow); g.visible = sNow > 0.01;
        g.position.x = lerp(g.position.x, u.x, 1 - Math.exp(-dt * 5));
        g.rotation.y = Math.sin(t * 0.6 + i) * 0.03 * (REDUCE ? 0 : 1); // léger balancement d'enseigne
      });
      alarmLight.intensity = lerp(alarmLight.intensity, alarmOn ? (0.6 + Math.sin(t * 10) * 0.6) : 0, 0.2);
      lamp.intensity = st.ending === "neg" ? 0.55 : 0.9;
      // rideau de la boutique
      st.shutter = lerp(st.shutter, st.ending === "neg" ? 1 : 0, 0.03);
      shutter.position.y = 3.6 - st.shutter * 2.25;

      // écrans
      screenClock -= dt;
      st.tickerX += dt * 90;
      if (screenClock <= 0) {
        screenClock = 1 / 20;
        if (st.video) drawWall();
        drawTV();
      }

      // journal
      if (st.paperDrop) {
        const k = clamp((t - st.paperDrop.t0) / 1.1, 0, 1), e = 1 - Math.pow(1 - k, 3);
        paper.mesh.position.set(0.1, lerp(3.2, 0.945, e) + Math.sin(k * PI) * 0.15, 0.5);
        paper.mesh.rotation.set(lerp(-0.4, -PI / 2, e), 0, lerp(1.6, -0.12, e));
      }

      // bulles automatiques
      st.bubbleClock -= dt;
      if (st.bubbleClock <= 0 && st.sc) {
        st.bubbleClock = rand(1.2, 2.2) * (REDUCE ? 2 : 1);
        const vis = crowd.filter((p) => p.visible && !p.userData.walking);
        const who = vis[Math.floor(Math.random() * vis.length)];
        if (who) bubble(st.crowdMood === "pos" ? "♥" : st.anger > 0.55 ? "!" : "?", who);
      }
      for (let i = bubbles.length - 1; i >= 0; i--) {
        const b = bubbles[i], u = b.userData;
        u.life += dt;
        const p = u.life / u.max, sc = u.size * (p < 0.15 ? p / 0.15 : 1);
        b.scale.set(sc, sc, 1); b.position.y += dt * 0.3;
        b.material.opacity = p > 0.75 ? 1 - (p - 0.75) / 0.25 : 1;
        if (p >= 1) { world.remove(b); b.material.dispose(); bubbles.splice(i, 1); }
      }
      if (st.confettiRain && Math.random() < (REDUCE ? 0.02 : 0.1)) burst(3);
      for (let i = confetti.length - 1; i >= 0; i--) {
        const c = confetti[i], u = c.userData;
        u.life -= dt;
        c.position.y += u.vy * dt; c.position.x += u.vx * dt;
        c.rotation.x += u.rx * dt; c.rotation.y += u.ry * dt;
        if (u.life < 0.6) c.material.opacity = Math.max(0, u.life / 0.6);
        if (u.life <= 0 || c.position.y < 0) { world.remove(c); c.material.dispose(); confetti.splice(i, 1); }
      }

      // caméra
      if (cam.to) {
        const k = clamp((t - cam.t0) / cam.dur, 0, 1), e = ease(k);
        cam.pos.lerpVectors(cam.from.pos, cam.to.pos, e);
        cam.look.lerpVectors(cam.from.look, cam.to.look, e);
        if (k >= 1) { cam.to = null; cam.resolve?.(); cam.resolve = null; }
      }
      st.shake = Math.max(0, st.shake - dt);
      const sway = REDUCE ? 0 : 1;
      camera.position.set(
        cam.pos.x + Math.sin(t * 0.31) * 0.06 * sway + (st.shake ? rand(-1, 1) * st.shake * 0.1 : 0),
        cam.pos.y + Math.sin(t * 0.43) * 0.04 * sway + (st.shake ? rand(-1, 1) * st.shake * 0.1 : 0),
        cam.pos.z
      );
      camera.lookAt(cam.look);
      if (Math.abs(st.inset - st.insetTarget) > 0.5) {
        st.inset = lerp(st.inset, st.insetTarget, 1 - Math.exp(-dt * 4));
        applyInset();
      } else if (st.inset !== st.insetTarget) { st.inset = st.insetTarget; applyInset(); }
      renderer.render(scene, camera);
      frameCb?.();
    }

    function applyInset() {
      const w = innerWidth, h = innerHeight;
      if (Math.abs(st.inset) < 0.5) camera.clearViewOffset();
      else camera.setViewOffset(w, h, -st.inset, 0, w, h);
      camera.updateProjectionMatrix();
    }
    function resize() {
      const w = innerWidth, h = innerHeight;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.fov = camera.aspect < 1 ? 55 : 40;
      applyInset();
      if (!cam.to) { const d = shotDef(currentShot, currentOpt); cam.pos.copy(d.pos); cam.look.copy(d.look); }
    }
    addEventListener("resize", resize);
    resize();
    setScenario(null);
    const d0 = shotDef("lobby"); cam.pos.copy(d0.pos).add(new T.Vector3(0, 3, 6)); cam.look.copy(d0.look);
    shot("lobby", { dur: 2.4 });
    frame();

    return {
      inset: (px) => { st.insetTarget = px; },
      setScenario, setMood, addPost, playVideo, stopVideo, speak, react, dropPaper, ending, shot, project,
      burst: (n) => burst(n),
      onPick: (cb) => (onPick = cb), onHover: (cb) => (onHover = cb), onFrame: (cb) => (frameCb = cb),
      hover: (id) => { st.hovered = id; },
      CAST,
    };
  }

  return { create, CAST };
})();
