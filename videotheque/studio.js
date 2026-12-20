/* Optimized 3D Soviet VHS Studio — Rubin Ts-381D, Studio Room, Detailed Cassettes & Remote */
function createStudio(host, command) {
  const T = { ...Core, ...GL };
  const renderer = new T.WebGLRenderer({
    antialias: true,
    alpha: false,
    powerPreference: "default",
  });
  renderer.setClearColor(0x1e1a16, 1);
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.24;
  host.append(renderer.domElement);

  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(32, 1, 0.1, 60);
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");

  const group = (parent) => {
    const g = new T.Group();
    parent.add(g);
    return g;
  };
  const mat = (color, roughness = 0.65, metalness = 0.08) =>
    new T.MeshStandardMaterial({
      color,
      roughness,
      metalness,
      side: T.DoubleSide,
    });

  const black = mat(0x141615, 0.72, 0.1);
  const rubber = mat(0x1f2120, 0.94, 0.02);
  const darkMetal = mat(0x282b2c, 0.42, 0.48);
  const brushedSilver = mat(0xb8bcb4, 0.26, 0.82);
  const warmGold = mat(0xc8a974, 0.32, 0.68);
  const reelIvory = mat(0xe3decb, 0.42, 0.08);

  function painted(w, h, draw) {
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    draw(c.getContext("2d"), w, h);
    const t = new T.CanvasTexture(c);
    t.colorSpace = T.SRGBColorSpace;
    t.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy());
    return t;
  }

  function paintedFont(w, h, draw) {
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    const ctx = c.getContext("2d");
    draw(ctx, w, h);
    const t = new T.CanvasTexture(c);
    t.colorSpace = T.SRGBColorSpace;
    t.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy());
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => {
        ctx.clearRect(0, 0, w, h);
        draw(ctx, w, h);
        t.needsUpdate = true;
        needsRender = true;
      });
    }
    return t;
  }

  const tapeGrooveTex = painted(256, 256, (c) => {
    c.fillStyle = "#18120c";
    c.fillRect(0, 0, 256, 256);
    for (let r = 36; r < 126; r += 3) {
      c.strokeStyle = r % 6 === 0 ? "rgba(78, 58, 38, 0.6)" : "rgba(18, 12, 8, 0.85)";
      c.lineWidth = 1.4;
      c.beginPath();
      c.arc(128, 128, r, 0, Math.PI * 2);
      c.stroke();
    }
  });
  const tapeBrown = new T.MeshStandardMaterial({
    map: tapeGrooveTex,
    color: 0x423121,
    roughness: 0.36,
    metalness: 0.24,
  });
  const acrylicGlass = new T.MeshStandardMaterial({
    color: 0x0d1211,
    roughness: 0.08,
    metalness: 0.2,
    transparent: true,
    opacity: 0.14,
  });

  function mesh(parent, geometry, material, x = 0, y = 0, z = 0) {
    const m = new T.Mesh(geometry, material);
    m.position.set(x, y, z);
    parent.add(m);
    return m;
  }

  // Optimized low-poly beveled panel (bevelSegments: 1, curveSegments: 3 -> 65% less GPU load!)
  function panel(parent, w, h, d, r, material, x, y, z) {
    const shape = new T.Shape();
    const a = w / 2;
    const b = h / 2;
    r = Math.min(r, a, b);
    shape.moveTo(-a + r, -b);
    shape.lineTo(a - r, -b);
    shape.quadraticCurveTo(a, -b, a, -b + r);
    shape.lineTo(a, b - r);
    shape.quadraticCurveTo(a, b, a - r, b);
    shape.lineTo(-a + r, b);
    shape.quadraticCurveTo(-a, b, -a, b - r);
    shape.lineTo(-a, -b + r);
    shape.quadraticCurveTo(-a, -b, -a + r, -b);
    const bevel = Math.min(0.026, d * 0.16, r * 0.35);
    return mesh(
      parent,
      new T.ExtrudeGeometry(shape, {
        depth: d,
        bevelEnabled: true,
        bevelSegments: 1,
        steps: 1,
        bevelSize: bevel,
        bevelThickness: bevel,
        curveSegments: 3,
      }),
      material,
      x,
      y,
      z
    );
  }

  function print(parent, text, w, h, x, y, z, color = "#efe8d6", font = null) {
    const ch = 128;
    const cw = Math.max(128, Math.min(2048, Math.round(ch * (w / h))));
    const basePx = Math.round(ch * 0.62);
    const drawText = (c) => {
      c.clearRect(0, 0, cw, ch);
      c.fillStyle = color;
      c.textAlign = "center";
      c.textBaseline = "middle";
      let px = basePx;
      const family = font || "'VCR OSD Mono RUS', monospace";
      c.font = `400 ${px}px ${family}`;
      const measured = c.measureText(text).width;
      if (measured > cw - 20) {
        px = Math.max(16, Math.floor((px * (cw - 20)) / measured));
        c.font = `400 ${px}px ${family}`;
      }
      c.fillText(text, cw / 2, ch / 2 + 2);
    };
    const tex = painted(cw, ch, drawText);
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => {
        drawText(tex.image.getContext("2d"));
        tex.needsUpdate = true;
        needsRender = true;
      });
    }
    return mesh(
      parent,
      new T.PlaneGeometry(w, h),
      new T.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false }),
      x,
      y,
      z
    );
  }

  // === BRIGHT, WARM RETRO STUDIO LIGHTING ===
  scene.add(new T.HemisphereLight(0xfff0d8, 0x453b31, 1.95));

  const keyLight = new T.DirectionalLight(0xffe1bc, 2.8);
  keyLight.position.set(-4.5, 8.6, 6.2);
  scene.add(keyLight);

  const rimLight = new T.DirectionalLight(0xa8cde0, 1.55);
  rimLight.position.set(6.8, 5.8, -3.5);
  scene.add(rimLight);

  const frontFill = new T.DirectionalLight(0xfff0dc, 1.15);
  frontFill.position.set(0.8, 3.6, 8.2);
  scene.add(frontFill);

  // Warm desk lamp light pool on front-left side of desk
  const lampLight = new T.PointLight(0xffb86b, 3.4, 14);
  lampLight.position.set(-3.45, 2.9, 2.15);
  scene.add(lampLight);

  // Subtle CRT phosphor spill light (only active when TV is powered ON)
  const crtGlow = new T.PointLight(0x6fd0aa, 0.05, 9.5);
  crtGlow.position.set(-0.7, 2.3, 2.2);
  scene.add(crtGlow);

  scene.fog = new T.FogExp2(0x1f1b17, 0.022);

  // === STUDIO ROOM ENVIRONMENT AROUND THE DESK ===
  // 1. Warm walnut studio desk
  const tabletop = painted(512, 512, (c, w, h) => {
    c.fillStyle = "#6c5743";
    c.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 2) {
      const alpha = 0.06 + 0.05 * Math.sin(y * 0.14);
      c.strokeStyle = `rgba(34, 22, 12, ${alpha})`;
      c.lineWidth = 1.5;
      c.beginPath();
      for (let x = 0; x <= w; x += 24) c.lineTo(x, y + Math.sin(x * 0.016 + y * 0.04) * 2.2);
      c.stroke();
    }
  });
  tabletop.wrapS = tabletop.wrapT = T.RepeatWrapping;
  tabletop.repeat.set(5, 5);
  const tableMat = mat(0x7c6650, 0.78, 0.05);
  tableMat.map = tabletop;
  const table = mesh(scene, new T.PlaneGeometry(36, 26), tableMat, 0, 0, 1.5);
  table.rotation.x = -Math.PI / 2;

  // Front beveled edge of the wooden desk
  mesh(scene, new T.BoxGeometry(36, 0.28, 0.3), mat(0x4b3828, 0.75, 0.06), 0, -0.14, 14.5);

  // 2. Vintage Soviet Studio Back Wall (warm textured wallpaper + wooden paneling + wall lamp glow)
  const wallTex = painted(512, 512, (c, w, h) => {
    const grad = c.createRadialGradient(w * 0.36, h * 0.45, 30, w * 0.5, h * 0.5, 420);
    grad.addColorStop(0, "#5c4d3e");
    grad.addColorStop(0.55, "#3b3229");
    grad.addColorStop(1, "#221d18");
    c.fillStyle = grad;
    c.fillRect(0, 0, w, h);
    // Subtle retro vertical wallpaper stripes
    c.fillStyle = "rgba(255, 232, 195, 0.032)";
    for (let x = 0; x < w; x += 24) c.fillRect(x, 0, 4, h);
  });
  const backWall = mesh(scene, new T.PlaneGeometry(36, 16), mat(0xffffff, 0.92, 0.02), 0, 6.2, -4.6);
  backWall.material.map = wallTex;

  // Wooden wainscoting / shelf rail along back wall
  mesh(scene, new T.BoxGeometry(36, 0.22, 0.35), mat(0x4c3523, 0.65, 0.06), 0, 0.11, -4.45);
  mesh(scene, new T.BoxGeometry(11.5, 0.16, 0.85), mat(0x523925, 0.62, 0.06), 4.2, 4.4, -4.15);

  // Decorative retro VHS box stack standing on the wall shelf (low-poly props)
  const spineColors = [0x8c2e24, 0x2a5448, 0xb88b3a, 0x324566, 0x6e364c, 0x454a42];
  spineColors.forEach((col, i) => {
    mesh(scene, new T.BoxGeometry(0.24, 1.38, 0.72), mat(col, 0.62, 0.06), 1.6 + i * 0.27, 5.18, -4.15);
  });
  // Small framed retro blueprint/poster on back wall right
  mesh(scene, new T.BoxGeometry(2.3, 1.7, 0.08), mat(0x232625, 0.5, 0.1), 5.6, 5.6, -4.5);
  mesh(scene, new T.PlaneGeometry(2.08, 1.48), mat(0xd8ccb2, 0.85, 0.02), 5.6, 5.6, -4.45);

  // 3. Vintage Brass & Green/Charcoal Desk Lamp on front-left side of desk (in front of TV, casting warm light!)
  const lampGroup = group(scene);
  lampGroup.position.set(-4.35, 0, 1.55);
  lampGroup.rotation.y = -0.35;
  mesh(lampGroup, new T.CylinderGeometry(0.55, 0.65, 0.14, 18), darkMetal, 0, 0.07, 0);
  const stem = mesh(lampGroup, new T.CylinderGeometry(0.055, 0.065, 2.75, 10), warmGold, -0.1, 1.42, 0);
  stem.rotation.z = -0.14;
  const arm = mesh(lampGroup, new T.CylinderGeometry(0.045, 0.045, 1.45, 10), warmGold, 0.45, 2.95, 0.15);
  arm.rotation.z = -0.95;
  const shade = mesh(lampGroup, new T.CylinderGeometry(0.24, 0.62, 0.56, 16, 1, true), mat(0x1f3d32, 0.4, 0.25), 0.98, 3.1, 0.25);
  shade.rotation.z = 0.45;
  mesh(lampGroup, new T.SphereGeometry(0.16, 10, 8), new T.MeshBasicMaterial({ color: 0xffe4aa }), 0.92, 2.94, 0.25);

  // 4. Stacked detailed hardcover books on left-back corner of desk (middle book = hidden CH-04 Easter egg!)
  let secretBookGroup = null;
  let secretBookBasePos = null;
  const secretBookTargets = [];
  let hoveredSecretBook = false;
  let secretBookPull = 0;

  function makeBookCoverTex(baseHex, accentHex, titleText, subtitleText, isSecret) {
    return painted(512, 320, (c, w, h) => {
      c.fillStyle = baseHex;
      c.fillRect(0, 0, w, h);

      // Linen / leather cloth grain
      for (let i = 0; i < 4200; i++) {
        const x = Math.random() * w;
        const y = Math.random() * h;
        c.fillStyle = i % 2 ? "rgba(255,245,225,0.045)" : "rgba(0,0,0,0.085)";
        c.fillRect(x, y, 2, 1);
      }
      for (let y = 0; y < h; y += 4) {
        c.fillStyle = "rgba(0,0,0,0.04)";
        c.fillRect(0, y, w, 1);
      }

      // Subtle worn edge vignette
      const vig = c.createRadialGradient(w * 0.5, h * 0.5, w * 0.18, w * 0.5, h * 0.5, w * 0.65);
      vig.addColorStop(0, "rgba(255,255,255,0.04)");
      vig.addColorStop(1, "rgba(0,0,0,0.34)");
      c.fillStyle = vig;
      c.fillRect(0, 0, w, h);

      // Embossed gold border frame on cover
      c.strokeStyle = accentHex;
      c.lineWidth = 4;
      c.strokeRect(22, 22, w - 44, h - 44);
      c.lineWidth = 1.5;
      c.strokeRect(32, 32, w - 64, h - 64);

      // Corner flourishes
      const corners = [[32, 32], [w - 32, 32], [32, h - 32], [w - 32, h - 32]];
      c.fillStyle = accentHex;
      corners.forEach(([cx, cy]) => {
        c.beginPath();
        c.arc(cx, cy, 4.5, 0, Math.PI * 2);
        c.fill();
      });

      // Cover typography
      c.fillStyle = accentHex;
      c.textAlign = "center";
      c.font = "700 28px Georgia, serif";
      c.fillText(titleText, w / 2, h * 0.48);
      c.font = "400 16px Georgia, serif";
      c.globalAlpha = 0.85;
      c.fillText(subtitleText, w / 2, h * 0.62);
      if (isSecret) {
        c.font = "700 24px Georgia, serif";
        c.fillText("♥", w / 2, h * 0.78);
      }
      c.globalAlpha = 1;
    });
  }

  function makeBookSpineTex(baseHex, accentHex, spineTitle, isSecret) {
    return painted(512, 128, (c, w, h) => {
      c.fillStyle = baseHex;
      c.fillRect(0, 0, w, h);

      // Leather texture + subtle top/bottom shading for rounded spine illusion
      const grad = c.createLinearGradient(0, 0, 0, h);
      grad.addColorStop(0, "rgba(0,0,0,0.34)");
      grad.addColorStop(0.22, "rgba(255,245,220,0.09)");
      grad.addColorStop(0.55, "rgba(255,255,255,0.03)");
      grad.addColorStop(1, "rgba(0,0,0,0.42)");
      c.fillStyle = grad;
      c.fillRect(0, 0, w, h);

      for (let i = 0; i < 1800; i++) {
        c.fillStyle = i % 2 ? "rgba(255,245,225,0.05)" : "rgba(0,0,0,0.09)";
        c.fillRect(Math.random() * w, Math.random() * h, 2, 1);
      }

      // Raised gold-foil decorative spine bands
      [34, 48, 76, w - 76, w - 48, w - 34].forEach((bx, idx) => {
        c.fillStyle = idx % 2 === 0 ? accentHex : "rgba(0,0,0,0.35)";
        c.fillRect(bx, 10, idx % 2 === 0 ? 4 : 2, h - 20);
      });

      // Spine embossed title
      c.fillStyle = accentHex;
      c.textAlign = "center";
      c.textBaseline = "middle";
      c.font = "700 26px Georgia, serif";
      c.fillText(spineTitle, w / 2, h / 2 + 2);

      if (isSecret) {
        c.font = "700 22px Georgia, serif";
        c.fillText("♥", 104, h / 2 + 2);
        c.fillText("♥", w - 104, h / 2 + 2);
      }
    });
  }

  const pageBlockTex = painted(256, 128, (c, w, h) => {
    c.fillStyle = "#e8dcc2";
    c.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 2) {
      const shade = 212 + Math.floor((Math.sin(y * 1.7) * 0.5 + 0.5) * 26);
      c.fillStyle = `rgb(${shade}, ${shade - 12}, ${shade - 34})`;
      c.fillRect(0, y, w, 1);
    }
    // Slight aged yellowing along edges
    const g = c.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, "rgba(90,62,28,0.28)");
    g.addColorStop(0.15, "rgba(0,0,0,0)");
    g.addColorStop(0.85, "rgba(0,0,0,0)");
    g.addColorStop(1, "rgba(90,62,28,0.32)");
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);
  });

  const bookDefs = [
    {
      w: 2.04, h: 0.31, d: 1.24,
      base: "#7a261e", accent: "#e2be76",
      coverTitle: "АТЛАС СЕВЕРА", coverSub: "ИЗДАНИЕ 1986",
      spineTitle: "АТЛАС СЕВЕРА",
      rotY: 0.24, x: -4.85, z: -0.75, secret: false,
    },
    {
      w: 1.96, h: 0.29, d: 1.18,
      base: "#21463a", accent: "#f0cc7c",
      coverTitle: "О НАС", coverSub: "XVII · VIII · MMXXIV",
      spineTitle: "ТОМ IV  ·  О НАС",
      rotY: 0.31, x: -4.83, z: -0.73, secret: true,
    },
    {
      w: 1.88, h: 0.27, d: 1.12,
      base: "#a67830", accent: "#f5e3b3",
      coverTitle: "VHS ARCHIVE", coverSub: "CATALOGUE 1998",
      spineTitle: "VHS ARCHIVE // 98",
      rotY: 0.38, x: -4.86, z: -0.76, secret: false,
    },
  ];

  let stackY = 0;
  bookDefs.forEach((bk) => {
    const grp = new T.Group();
    const cy = stackY + bk.h / 2;
    grp.position.set(bk.x, cy, bk.z);
    grp.rotation.y = bk.rotY;

    const coverTex = makeBookCoverTex(bk.base, bk.accent, bk.coverTitle, bk.coverSub, bk.secret);
    const spineTex = makeBookSpineTex(bk.base, bk.accent, bk.spineTitle, bk.secret);
    const boardMat = new T.MeshStandardMaterial({ map: coverTex, roughness: 0.72, metalness: 0.08 });
    const spineMat = new T.MeshStandardMaterial({
      map: spineTex,
      roughness: 0.64,
      metalness: 0.14,
      emissive: bk.secret ? new T.Color(0x2a1c08) : new T.Color(0x000000),
      emissiveIntensity: 0,
    });
    const edgeMat = new T.MeshStandardMaterial({ color: bk.base, roughness: 0.78, metalness: 0.05 });
    const pagesMat = new T.MeshStandardMaterial({ map: pageBlockTex, roughness: 0.9, metalness: 0.0 });

    const boardT = 0.032;
    // Top & bottom hardcover boards
    mesh(grp, new T.BoxGeometry(bk.w, boardT, bk.d), [edgeMat, edgeMat, boardMat, edgeMat, edgeMat, edgeMat], 0, bk.h / 2 - boardT / 2, 0);
    mesh(grp, new T.BoxGeometry(bk.w, boardT, bk.d), [edgeMat, edgeMat, edgeMat, boardMat, edgeMat, edgeMat], 0, -bk.h / 2 + boardT / 2, 0);

    // Front-facing rounded spine (+Z side facing camera)
    const spineMesh = mesh(grp, new T.BoxGeometry(bk.w, bk.h, 0.045), [edgeMat, edgeMat, edgeMat, edgeMat, spineMat, edgeMat], 0, 0, bk.d / 2 - 0.02);
    // Subtle raised gold spine ribs
    [-bk.w * 0.38, bk.w * 0.38].forEach((rx) => {
      mesh(grp, new T.BoxGeometry(0.028, bk.h - 0.03, 0.018), warmGold, rx, 0, bk.d / 2 + 0.004);
    });

    // Recessed cream paper page block inside the covers
    mesh(grp, new T.BoxGeometry(bk.w - 0.07, bk.h - boardT * 2 + 0.004, bk.d - 0.07), pagesMat, 0, 0, -0.02);

    // Subtle crimson silk bookmark ribbon peeking out of the secret book!
    if (bk.secret) {
      const ribbon = mesh(
        grp,
        new T.BoxGeometry(0.11, 0.014, 0.34),
        new T.MeshStandardMaterial({ color: 0xb82428, roughness: 0.55, metalness: 0.05 }),
        bk.w * 0.24,
        -0.02,
        bk.d / 2 + 0.08
      );
      ribbon.rotation.x = 0.22;
      ribbon.rotation.y = 0.12;

      secretBookGroup = grp;
      secretBookBasePos = grp.position.clone();
      grp.userData.spineMat = spineMat;
      grp.children.forEach((child) => {
        child.userData.secretBook = true;
        child.userData.action = "us";
        secretBookTargets.push(child);
      });
    }

    scene.add(grp);
    stackY += bk.h + 0.004;
  });

  const shadowTex = painted(128, 128, (c) => {
    const g = c.createRadialGradient(64, 64, 6, 64, 64, 64);
    g.addColorStop(0, "rgba(0,0,0,0.68)");
    g.addColorStop(0.58, "rgba(0,0,0,0.38)");
    g.addColorStop(1, "rgba(0,0,0,0)");
    c.fillStyle = g;
    c.fillRect(0, 0, 128, 128);
  });

  function makeShadow(parent, x, z, w, h, y = 0.008) {
    const m = mesh(
      parent,
      new T.PlaneGeometry(w, h),
      new T.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false }),
      x,
      y,
      z
    );
    m.rotation.x = -Math.PI / 2;
    return m;
  }

  // === CLASSIC SILVER 80s CRT TV (SIDE-PANEL LAYOUT MATCHING REFERENCE PHOTO!) ===
  const tv = group(scene);
  tv.position.set(-0.55, 0, -0.35);
  tv.rotation.y = -0.1;

  // Brushed metallic silver-grey front bezel & gunmetal cabinet (exact match to reference!)
  const silverFront = mat(0xb8bab7, 0.38, 0.42);
  const silverSide = mat(0x7c7f7d, 0.48, 0.36);
  const silverTrim = mat(0xd4d6d2, 0.28, 0.62);
  const bezelInner = mat(0x161818, 0.42, 0.16);
  const panelRecess = mat(0x141616, 0.38, 0.2);

  // Subtle low-profile VCR deck base under the silver TV (for realistic cassette insertion!)
  panel(tv, 4.95, 0.46, 2.35, 0.04, mat(0x222525, 0.48, 0.25), 0, 0.24, -1.18);
  const door = group(tv);
  door.position.set(-0.82, 0.38, 1.18);
  panel(tv, 2.12, 0.26, 0.04, 0.02, black, -0.82, 0.25, 1.15);
  panel(door, 2.04, 0.22, 0.03, 0.015, mat(0x1b1e1e, 0.4, 0.3), 0, -0.13, 0.005);
  print(door, "ЭЛЕКТРОНИКА  ВМ-12  ·  VHS", 1.68, 0.075, 0, -0.13, 0.048, "#e6dfc9");
  // RCA jacks cleanly on the right of the slim VCR base
  const rcaMeta = [
    { col: 0xe6be43, lbl: "VIDEO", x: 1.05 },
    { col: 0xf2ece0, lbl: "L-AUD", x: 1.33 },
    { col: 0xd64238, lbl: "R-AUD", x: 1.61 },
  ];
  rcaMeta.forEach(({ col, lbl, x }) => {
    mesh(tv, new T.TorusGeometry(0.052, 0.017, 8, 16), mat(col, 0.3, 0.42), x, 0.29, 1.19);
    mesh(tv, new T.CircleGeometry(0.034, 12), black, x, 0.29, 1.192);
    print(tv, lbl, 0.22, 0.045, x, 0.17, 1.19, "#c4beb0");
  });
  mesh(tv, new T.TorusGeometry(0.042, 0.014, 8, 14), brushedSilver, 1.9, 0.29, 1.19);
  mesh(tv, new T.CircleGeometry(0.026, 10), black, 1.9, 0.29, 1.192);
  print(tv, "PHONES", 0.24, 0.045, 1.9, 0.17, 1.19, "#c4beb0");

  // Main Silver CRT TV Body sitting directly atop the slim deck (y: 0.50 .. 4.18)
  // 1. Rear tapered cathode housing
  panel(tv, 2.8, 2.35, 0.72, 0.18, mat(0x525554, 0.6, 0.2), -0.35, 2.32, -2.18);
  // 2. Main gunmetal silver-grey side/top cabinet with rounded outer corners
  panel(tv, 5.18, 3.68, 2.02, 0.18, silverSide, 0, 2.34, -1.04);
  // 3. Sculpted light-silver front bezel face (exact reference silhouette!)
  panel(tv, 5.22, 3.72, 0.24, 0.16, silverFront, 0, 2.34, 0.92);
  // Crisp outer recessed silver rim groove (sits cleanly on silverFront face z=1.186)
  mesh(tv, new T.BoxGeometry(5.06, 0.022, 0.016), darkMetal, 0, 4.12, 1.19);
  mesh(tv, new T.BoxGeometry(5.06, 0.022, 0.016), darkMetal, 0, 0.56, 1.19);
  mesh(tv, new T.BoxGeometry(0.022, 3.58, 0.016), darkMetal, -2.52, 2.34, 1.19);
  mesh(tv, new T.BoxGeometry(0.022, 3.58, 0.016), darkMetal, 2.52, 2.34, 1.19);
  // Small silver feet under TV
  for (const fx of [-2.15, 2.15]) {
    mesh(tv, new T.BoxGeometry(0.32, 0.07, 0.32), silverSide, fx, 0.49, 0.85);
  }

  // 4. LARGE 4:3 CRT SCREEN ON THE LEFT (fills full vertical height of TV!)
  const tubeX = -0.82;
  const tubeY = 2.34;
  panel(tv, 3.36, 3.16, 0.08, 0.28, bezelInner, tubeX, tubeY, 1.11);
  panel(tv, 3.22, 3.02, 0.06, 0.24, black, tubeX, tubeY, 1.15);

  // 5. PRECISION-ALIGNED RIGHT-HAND CONTROL PANEL (front surface z = 1.186)
  // Crisp vertical divider grooves separating screen | trim strip | main control column
  mesh(tv, new T.BoxGeometry(0.02, 3.48, 0.016), darkMetal, 0.92, 2.34, 1.19);
  mesh(tv, new T.BoxGeometry(0.02, 3.48, 0.016), darkMetal, 1.38, 2.34, 1.19);

  // 5A. Left Trim-Knob Column (x = 1.15, crisp painted faceplate + 4 detailed knobs)
  const trimX = 1.15;
  const trimLabels = ["ЯРК", "КОНТ", "ЦВЕТ", "ЗВУК"];
  const trimYs = [3.84, 3.46, 3.08, 2.70];
  const trimStripTex = paintedFont(256, 1024, (c, w, h) => {
    c.fillStyle = "#9da09d";
    c.fillRect(0, 0, w, h);
    c.strokeStyle = "#3a3d3b";
    c.lineWidth = 6;
    c.strokeRect(4, 4, w - 8, h - 8);
    // Subtle brushed horizontal grain
    c.fillStyle = "rgba(255,255,255,0.06)";
    for (let y = 0; y < h; y += 6) c.fillRect(0, y, w, 2);
    // High-contrast crisp labels directly beneath each knob position
    c.fillStyle = "#181a19";
    c.font = "700 44px 'VCR OSD Mono RUS', monospace";
    c.textAlign = "center";
    c.textBaseline = "middle";
    const normYs = [0.21, 0.445, 0.68, 0.915];
    trimLabels.forEach((lbl, idx) => {
      c.fillText(lbl, w / 2, h * normYs[idx]);
    });
  });
  mesh(
    tv,
    new T.PlaneGeometry(0.36, 1.62),
    new T.MeshStandardMaterial({ map: trimStripTex, roughness: 0.45, metalness: 0.35 }),
    trimX,
    3.24,
    1.192
  );
  const trimAngles = [-0.5, 0.35, -0.15, 0.75];
  trimYs.forEach((ty, i) => {
    const well = mesh(tv, new T.CylinderGeometry(0.088, 0.094, 0.03, 18), darkMetal, trimX, ty, 1.202);
    well.rotation.x = Math.PI / 2;
    const body = mesh(tv, new T.CylinderGeometry(0.068, 0.074, 0.08, 18), mat(0x282b2a, 0.45, 0.45), trimX, ty, 1.235);
    body.rotation.x = Math.PI / 2;
    const cap = mesh(tv, new T.CylinderGeometry(0.055, 0.058, 0.025, 18), silverTrim, trimX, ty, 1.275);
    cap.rotation.x = Math.PI / 2;
    const tickPivot = group(tv);
    tickPivot.position.set(trimX, ty, 1.292);
    tickPivot.rotation.z = trimAngles[i];
    mesh(tickPivot, new T.BoxGeometry(0.014, 0.044, 0.008), mat(0x161818, 0.4, 0.2), 0, 0.018, 0);
  });

  // 5B. Main Right Column (uniform width colW = 1.04, center rightColX = 1.94 -> x: 1.42 .. 2.46)
  const rightColX = 1.94;
  const colW = 1.04;

  // Top Block: Gloss-black VHF/UHF Tuner Plate with precision printed dial scales & bold labels
  const tunerY = 3.32;
  const tunerH = 1.44;
  mesh(tv, new T.BoxGeometry(colW + 0.04, tunerH + 0.04, 0.018), silverTrim, rightColX, tunerY, 1.19);
  const tunerTex = paintedFont(512, 710, (c, w, h) => {
    const bg = c.createLinearGradient(0, 0, w, h);
    bg.addColorStop(0, "#191c1b");
    bg.addColorStop(0.5, "#0f1111");
    bg.addColorStop(1, "#181a19");
    c.fillStyle = bg;
    c.fillRect(0, 0, w, h);
    // Crisp brushed silver inner hairline border
    c.strokeStyle = "rgba(218, 222, 216, 0.55)";
    c.lineWidth = 4;
    c.strokeRect(12, 12, w - 24, h - 24);

    // Helper: draw precision radial channel scale around a dial center
    function drawDialScale(cx, cy, rTickIn, rTickOut, rNum, labels) {
      c.save();
      c.translate(cx, cy);
      // Subtle recessed circular well ring
      c.strokeStyle = "rgba(255,255,255,0.14)";
      c.lineWidth = 3;
      c.beginPath();
      c.arc(0, 0, rTickIn - 6, 0, Math.PI * 2);
      c.stroke();

      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2 - Math.PI / 2;
        const major = i % 2 === 0;
        c.strokeStyle = major ? "#eae4d2" : "rgba(234,228,210,0.45)";
        c.lineWidth = major ? 4 : 2;
        c.beginPath();
        c.moveTo(Math.cos(a) * rTickIn, Math.sin(a) * rTickIn);
        c.lineTo(Math.cos(a) * (major ? rTickOut : rTickOut - 5), Math.sin(a) * (major ? rTickOut : rTickOut - 5));
        c.stroke();
      }
      c.fillStyle = "#ece6d4";
      c.font = "700 26px 'VCR OSD Mono RUS', monospace";
      c.textAlign = "center";
      c.textBaseline = "middle";
      labels.forEach((lbl, idx) => {
        const a = (idx / labels.length) * Math.PI * 2 - Math.PI / 2;
        c.fillText(lbl, Math.cos(a) * rNum, Math.sin(a) * rNum);
      });
      c.restore();
    }

    // Upper VHF dial center maps to y = 3.64 (normY = (3.32 + 0.72 - 3.64) / 1.44 = 0.278)
    drawDialScale(w / 2, h * 0.278, 128, 146, 174, ["12", "2", "4", "6", "8", "10"]);
    // Lower UHF dial center maps to y = 2.98 (normY = (3.32 + 0.72 - 2.98) / 1.44 = 0.736)
    drawDialScale(w / 2, h * 0.736, 114, 130, 158, ["21", "30", "40", "50", "60", "69"]);

    // Bold, crisp VHF & UHF corner badges
    c.fillStyle = "#c8382c";
    c.fillRect(26, 26, 98, 40);
    c.fillStyle = "#ffffff";
    c.font = "700 28px 'VCR OSD Mono RUS', monospace";
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.fillText("VHF", 75, 47);

    c.fillStyle = "#2b302e";
    c.fillRect(26, h - 66, 98, 40);
    c.strokeStyle = "rgba(235,230,218,0.5)";
    c.lineWidth = 2;
    c.strokeRect(26, h - 66, 98, 40);
    c.fillStyle = "#f2ecdc";
    c.fillText("UHF", 75, h - 45);
  });
  mesh(
    tv,
    new T.PlaneGeometry(colW, tunerH),
    new T.MeshStandardMaterial({ map: tunerTex, roughness: 0.34, metalness: 0.22 }),
    rightColX,
    tunerY,
    1.202
  );

  // Sculpted 3D VHF & UHF Rotary Dials (sleek metallic grip ridge + crisp red index dot)
  function buildRotaryDial(cy, radius, angle) {
    const dialG = group(tv);
    dialG.position.set(rightColX, cy, 1.206);
    mesh(dialG, new T.TorusGeometry(radius, 0.017, 10, 28), silverTrim, 0, 0, 0.008);
    const drum = mesh(dialG, new T.CylinderGeometry(radius * 0.88, radius * 0.94, 0.085, 28), darkMetal, 0, 0, 0.042);
    drum.rotation.x = Math.PI / 2;
    const dish = mesh(dialG, new T.CylinderGeometry(radius * 0.64, radius * 0.68, 0.032, 24), silverTrim, 0, 0, 0.09);
    dish.rotation.x = Math.PI / 2;
    const grip = group(dialG);
    grip.position.set(0, 0, 0.114);
    grip.rotation.z = angle;
    mesh(grip, new T.BoxGeometry(0.044, radius * 1.18, 0.042), mat(0x2c302f, 0.36, 0.42), 0, 0, 0);
    mesh(grip, new T.BoxGeometry(0.022, radius * 1.12, 0.012), silverTrim, 0, 0, 0.022);
    mesh(grip, new T.BoxGeometry(0.026, 0.055, 0.016), mat(0xd8382c, 0.3, 0.2), 0, radius * 0.42, 0.024);
  }
  buildRotaryDial(3.64, 0.235, -0.52);
  buildRotaryDial(2.98, 0.21, 0.68);

  // 5C. Middle-Right Brand & Interactive Control Strip (exact width colW = 1.04 -> x: 1.42 .. 2.46)
  const ctrlY = 2.18;
  const ctrlH = 0.72;
  mesh(tv, new T.BoxGeometry(colW + 0.04, ctrlH + 0.04, 0.018), silverTrim, rightColX, ctrlY, 1.19);
  mesh(tv, new T.BoxGeometry(colW, ctrlH, 0.024), mat(0x1b1e1e, 0.42, 0.22), rightColX, ctrlY, 1.2);

  // Helper: crisp high-res button/badge face plate (fills button cleanly with large bold text)
  function makeFaceLabel(parent, w, h, x, y, z, drawFn) {
    const tex = paintedFont(256, Math.round(256 * (h / w)), drawFn);
    return mesh(
      parent,
      new T.PlaneGeometry(w, h),
      new T.MeshBasicMaterial({ map: tex, transparent: true }),
      x,
      y,
      z
    );
  }

  // Top Row (y = 2.38, inner X: 1.47 .. 2.41 — 100% inside plate with 0.05 margin!)
  // Left: Classic crimson Soviet enamel badge "ЮНОСТЬ 406" (x: 1.47 .. 2.03 -> center 1.75, w 0.56)
  mesh(tv, new T.BoxGeometry(0.56, 0.21, 0.026), mat(0xb82820, 0.32, 0.25), 1.75, 2.38, 1.22);
  makeFaceLabel(tv, 0.54, 0.19, 1.75, 2.38, 1.236, (c, w, h) => {
    c.fillStyle = "#b82820";
    c.fillRect(0, 0, w, h);
    c.strokeStyle = "rgba(255,255,255,0.6)";
    c.lineWidth = 4;
    c.strokeRect(4, 4, w - 8, h - 8);
    c.fillStyle = "#ffffff";
    c.font = "700 36px 'VCR OSD Mono RUS', monospace";
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.fillText("ЮНОСТЬ 406", w / 2, h / 2 + 2);
  });

  // Interactive 3D Right-Panel Buttons Registry (POWER, << REW, >> FF)
  const tvChinButtons = [];
  let hoveredChinAction = null;

  function registerChinBtn(meshes, action, glowMat) {
    meshes.forEach((m) => {
      m.userData.tvAction = action;
      m.userData.baseZ = m.position.z;
      m.userData.glowMat = glowMat;
      tvChinButtons.push(m);
    });
  }

  // Right of Top Row: Interactive Red POWER Button (x: 2.07 .. 2.41 -> center 2.24, w 0.34)
  const powerMat = new T.MeshStandardMaterial({
    color: 0xd6342a,
    emissive: 0x54100b,
    emissiveIntensity: 0.72,
    roughness: 0.3,
    metalness: 0.15,
  });
  const powerBtnBase = panel(tv, 0.34, 0.21, 0.056, 0.022, powerMat, 2.24, 2.38, 1.212);
  const powerBtnFace = makeFaceLabel(tv, 0.30, 0.17, 2.24, 2.38, 1.281, (c, w, h) => {
    c.clearRect(0, 0, w, h);
    c.fillStyle = "#ffffff";
    c.font = "700 66px 'VCR OSD Mono RUS', monospace";
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.fillText("PWR", w / 2, h / 2 + 3);
  });
  registerChinBtn([powerBtnBase, powerBtnFace], "tv-power", powerMat);

  // Bottom Row (y = 2.01, inner X: 1.47 .. 2.41 — exact same right edge 2.41!)
  // Left: Status LED inside chrome collar (x = 1.54)
  mesh(tv, new T.TorusGeometry(0.048, 0.011, 8, 18), silverTrim, 1.54, 2.01, 1.224);
  const powerLed = mesh(
    tv,
    new T.SphereGeometry(0.038, 12, 10),
    new T.MeshBasicMaterial({ color: 0xb52b21 }),
    1.54,
    2.01,
    1.226
  );

  // Two symmetrical tactile brushed-graphite buttons strictly inside the plate:
  // REW (x: 1.65 .. 2.01 -> center 1.83, w 0.36) & FF (x: 2.05 .. 2.41 -> center 2.23, w 0.36)
  const rewMat = new T.MeshStandardMaterial({
    color: 0x454a48,
    emissive: 0x261d12,
    emissiveIntensity: 0.38,
    roughness: 0.34,
    metalness: 0.32,
  });
  const ffMat = rewMat.clone();

  const rewBtn = panel(tv, 0.36, 0.28, 0.058, 0.024, rewMat, 1.83, 2.01, 1.212);
  const rewFace = makeFaceLabel(tv, 0.32, 0.24, 1.83, 2.01, 1.283, (c, w, h) => {
    c.clearRect(0, 0, w, h);
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.fillStyle = "#ffe099";
    c.font = "700 58px 'VCR OSD Mono RUS', monospace";
    c.fillText("◀◀", w / 2, h * 0.36);
    c.fillStyle = "#f2ecdc";
    c.font = "700 46px 'VCR OSD Mono RUS', monospace";
    c.fillText("REW", w / 2, h * 0.74);
  });
  registerChinBtn([rewBtn, rewFace], "tv-prev", rewMat);

  const ffBtn = panel(tv, 0.36, 0.28, 0.058, 0.024, ffMat, 2.23, 2.01, 1.212);
  const ffFace = makeFaceLabel(tv, 0.32, 0.24, 2.23, 2.01, 1.283, (c, w, h) => {
    c.clearRect(0, 0, w, h);
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.fillStyle = "#ffe099";
    c.font = "700 58px 'VCR OSD Mono RUS', monospace";
    c.fillText("▶▶", w / 2, h * 0.36);
    c.fillStyle = "#f2ecdc";
    c.font = "700 46px 'VCR OSD Mono RUS', monospace";
    c.fillText("FF", w / 2, h * 0.74);
  });
  registerChinBtn([ffBtn, ffFace], "tv-next", ffMat);

  // 5D. Bottom-Right Perforated Speaker Grille (exact uniform width colW = 1.04)
  const speakerY = 1.18;
  const speakerH = 1.12;
  const speakerTex = painted(256, 256, (c, w, h) => {
    c.fillStyle = "#161818";
    c.fillRect(0, 0, w, h);
    const cone = c.createRadialGradient(128, 128, 18, 128, 128, 102);
    cone.addColorStop(0, "#242726");
    cone.addColorStop(0.55, "#111313");
    cone.addColorStop(0.85, "#090a0a");
    cone.addColorStop(1, "#181a1a");
    c.fillStyle = cone;
    c.beginPath();
    c.arc(128, 128, 102, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = "rgba(185, 190, 184, 0.22)";
    for (let y = 4; y < h; y += 6) {
      for (let x = 4; x < w; x += 6) {
        c.fillRect(x, y, 2, 2);
      }
    }
  });
  const speakerMat = new T.MeshStandardMaterial({ map: speakerTex, roughness: 0.65, metalness: 0.35 });
  mesh(tv, new T.BoxGeometry(colW + 0.04, speakerH + 0.04, 0.018), silverTrim, rightColX, speakerY, 1.19);
  mesh(tv, new T.BoxGeometry(colW, speakerH, 0.02), black, rightColX, speakerY, 1.198);
  mesh(tv, new T.PlaneGeometry(colW - 0.04, speakerH - 0.04), speakerMat, rightColX, speakerY, 1.21);

  makeShadow(scene, -0.55, -0.35, 6.8, 4.7);

  // === LIVE CRT SCREEN CANVAS (ONLY UPLOADS TO GPU WHEN POWERED ON!) ===
  const screenCanvas = document.createElement("canvas");
  screenCanvas.width = 640;
  screenCanvas.height = 480;
  const sCtx = screenCanvas.getContext("2d");
  const liveScreenTex = new T.CanvasTexture(screenCanvas);
  liveScreenTex.colorSpace = T.SRGBColorSpace;
  liveScreenTex.anisotropy = 2;

  let screenState = {
    mode: "off",
    layout: "channel",
    heroName: "",
    year: "",
    title: "",
    subtitle: "",
    kicker: "PLAY > SP",
    img: null,
    imgType: "contain",
  };
  let staticLevel = 0.0;
  let targetStatic = 0.0;
  let lastScreenPaint = 0;
  let paintedOff = false;
  let needsRender = true;

  function renderCrtCanvas(now) {
    const w = screenCanvas.width;
    const h = screenCanvas.height;
    const t = now * 0.001;

    if (screenState.mode === "off") {
      if (paintedOff && staticLevel < 0.02) return;
      const offBg = sCtx.createRadialGradient(w * 0.44, h * 0.36, 16, w * 0.5, h * 0.5, w * 0.65);
      offBg.addColorStop(0, "#1c2221");
      offBg.addColorStop(0.55, "#0d100f");
      offBg.addColorStop(1, "#050707");
      sCtx.fillStyle = offBg;
      sCtx.fillRect(0, 0, w, h);

      const glare = sCtx.createLinearGradient(0, 0, w * 0.48, h * 0.62);
      glare.addColorStop(0, "rgba(255,255,255,0.11)");
      glare.addColorStop(0.5, "rgba(255,255,255,0)");
      sCtx.fillStyle = glare;
      sCtx.fillRect(0, 0, w, h);

      const vig = sCtx.createRadialGradient(w / 2, h / 2, w * 0.25, w / 2, h / 2, w * 0.62);
      vig.addColorStop(0, "rgba(0,0,0,0)");
      vig.addColorStop(1, "rgba(0,0,0,0.82)");
      sCtx.fillStyle = vig;
      sCtx.fillRect(0, 0, w, h);

      staticLevel = 0;
      paintedOff = true;
      liveScreenTex.needsUpdate = true;
      needsRender = true;
      return;
    }

    paintedOff = false;

    const bg = sCtx.createRadialGradient(w * 0.48, h * 0.44, 20, w * 0.5, h * 0.5, w * 0.65);
    bg.addColorStop(0, "#243b33");
    bg.addColorStop(0.68, "#10201c");
    bg.addColorStop(1, "#050b09");
    sCtx.fillStyle = bg;
    sCtx.fillRect(0, 0, w, h);

    if (screenState.mode === "preview") {
      const lay = screenState.layout || "channel";

      if (lay === "about") {
        sCtx.fillStyle = "rgba(239, 212, 160, 0.92)";
        sCtx.font = "400 16px 'VCR OSD Mono RUS', monospace";
        sCtx.textAlign = "left";
        sCtx.fillText("PLAY > CH-01 // " + screenState.title, 28, 36);
        sCtx.textAlign = "right";
        sCtx.fillText("01 / 05", w - 28, 36);

        sCtx.fillStyle = "#efe3c8";
        sCtx.fillRect(28, 52, w - 56, 36);
        sCtx.fillStyle = "#0b1411";
        sCtx.textAlign = "left";
        sCtx.font = "400 22px 'VCR OSD Mono RUS', monospace";
        sCtx.fillText(screenState.heroName || "MAXIM KUZILOV", 40, 77);

        const smpteCols = ["#d9d6cc", "#d9c24b", "#4bc8c8", "#4bc264", "#c452b4", "#cf463a", "#3b5fc4"];
        const sw = (w - 56) / 7;
        smpteCols.forEach((col, i) => {
          sCtx.fillStyle = col;
          sCtx.fillRect(28 + i * sw, 92, sw + 1, 5);
        });

        sCtx.strokeStyle = "rgba(239, 227, 200, 0.78)";
        sCtx.lineWidth = 2;
        sCtx.strokeRect(28, 112, 166, 184);
        if (screenState.img && screenState.img.complete && screenState.img.naturalWidth) {
          const img = screenState.img;
          const sz = Math.min(img.naturalWidth, img.naturalHeight);
          sCtx.drawImage(img, (img.naturalWidth - sz) / 2, (img.naturalHeight - sz) / 2, sz, sz, 35, 119, 152, 152);
        }
        sCtx.fillStyle = "#46e885";
        sCtx.font = "400 12px 'VCR OSD Mono RUS', monospace";
        sCtx.fillText("CAM-01 // COLOR", 36, 288);

        sCtx.strokeStyle = "rgba(239, 227, 200, 0.35)";
        sCtx.strokeRect(212, 112, w - 240, 128);
        const rows = [
          ["ROLE", "FULL-STACK"],
          ["EXP", "5+ YRS"],
          ["KWORK", "86+ / 4.7"],
          ["RATE", "93% / 31%"],
        ];
        sCtx.font = "400 16px 'VCR OSD Mono RUS', monospace";
        rows.forEach(([k, v], idx) => {
          const ry = 140 + idx * 28;
          sCtx.fillStyle = "#e8b064";
          sCtx.textAlign = "left";
          sCtx.fillText(k, 224, ry);
          sCtx.fillStyle = idx === 2 ? "#7be3d6" : "#f5e7cc";
          sCtx.textAlign = "right";
          sCtx.fillText(v, w - 40, ry);
        });

        sCtx.fillStyle = "#e8b064";
        sCtx.fillRect(212, 254, 4, 42);
        sCtx.fillStyle = "rgba(240, 232, 212, 0.9)";
        sCtx.textAlign = "left";
        sCtx.font = "400 15px 'VCR OSD Mono RUS', monospace";
        sCtx.fillText(screenState.subtitle, 226, 280, w - 260);
      } else if (lay === "contact") {
        sCtx.fillStyle = "rgba(239, 212, 160, 0.92)";
        sCtx.font = "400 16px 'VCR OSD Mono RUS', monospace";
        sCtx.textAlign = "left";
        sCtx.fillText("PLAY > CH-03 // " + screenState.title, 28, 36);
        sCtx.textAlign = "right";
        sCtx.fillText("ONLINE", w - 28, 36);

        sCtx.fillStyle = "#efe3c8";
        sCtx.fillRect(28, 52, w - 56, 36);
        sCtx.fillStyle = "#0b1411";
        sCtx.textAlign = "left";
        sCtx.font = "400 22px 'VCR OSD Mono RUS', monospace";
        sCtx.fillText(screenState.heroName || "DIRECT UPLINK", 40, 77);

        const smpteCols = ["#d9d6cc", "#d9c24b", "#4bc8c8", "#4bc264", "#c452b4", "#cf463a", "#3b5fc4"];
        const sw = (w - 56) / 7;
        smpteCols.forEach((col, i) => {
          sCtx.fillStyle = col;
          sCtx.fillRect(28 + i * sw, 92, sw + 1, 5);
        });

        const cards = [
          ["TELEGRAM", "@MKInteractive"],
          ["KWORK", "maximkuzilov"],
          ["FL.RU", "maksimkuzilov"],
          ["EMAIL", "maksimkuzilov@mail.ru"],
        ];
        cards.forEach(([lbl, val], i) => {
          const cx = 28 + (i % 2) * 296;
          const cy = 128 + Math.floor(i / 2) * 98;
          sCtx.fillStyle = "rgba(8, 16, 13, 0.82)";
          sCtx.fillRect(cx, cy, 284, 80);
          sCtx.strokeStyle = "rgba(239, 227, 200, 0.42)";
          sCtx.lineWidth = 2;
          sCtx.strokeRect(cx, cy, 284, 80);
          sCtx.fillStyle = "#7be3d6";
          sCtx.fillRect(cx, cy, 6, 80);

          sCtx.fillStyle = "#e8b064";
          sCtx.textAlign = "left";
          sCtx.font = "400 14px 'VCR OSD Mono RUS', monospace";
          sCtx.fillText(lbl, cx + 16, cy + 28);
          sCtx.fillStyle = "#f5e7cc";
          sCtx.font = "400 18px 'VCR OSD Mono RUS', monospace";
          sCtx.fillText(val, cx + 16, cy + 58, 256);
        });
      } else if (lay === "us") {
        sCtx.fillStyle = "rgba(239, 212, 160, 0.92)";
        sCtx.font = "400 16px 'VCR OSD Mono RUS', monospace";
        sCtx.textAlign = "left";
        sCtx.fillText("PLAY > CH-04 // " + screenState.title, 28, 36);
        sCtx.textAlign = "right";
        sCtx.fillText("LOCKED", w - 28, 36);

        sCtx.fillStyle = "#efe3c8";
        sCtx.fillRect(28, 52, w - 56, 36);
        sCtx.fillStyle = "#0b1411";
        sCtx.textAlign = "left";
        sCtx.font = "400 22px 'VCR OSD Mono RUS', monospace";
        sCtx.fillText(screenState.heroName || "PRIVATE TAPE", 40, 77);

        const smpteCols = ["#d9d6cc", "#d9c24b", "#4bc8c8", "#4bc264", "#c452b4", "#cf463a", "#3b5fc4"];
        const sw = (w - 56) / 7;
        smpteCols.forEach((col, i) => {
          sCtx.fillStyle = col;
          sCtx.fillRect(28 + i * sw, 92, sw + 1, 5);
        });

        sCtx.fillStyle = "rgba(8, 16, 13, 0.84)";
        sCtx.fillRect(28, 136, w - 56, 164);
        sCtx.strokeStyle = "rgba(239, 227, 200, 0.45)";
        sCtx.lineWidth = 2;
        sCtx.strokeRect(28, 136, w - 56, 164);

        sCtx.fillStyle = "#e8b064";
        sCtx.textAlign = "center";
        sCtx.font = "400 18px 'VCR OSD Mono RUS', monospace";
        sCtx.fillText(screenState.subtitle || "ACCESS CODE REQUIRED", w / 2, 194);

        sCtx.fillStyle = "#7be3d6";
        sCtx.font = "400 24px 'VCR OSD Mono RUS', monospace";
        sCtx.fillText("[ ** . ** . **** ]", w / 2, 248);
      } else if (lay === "case") {
        sCtx.fillStyle = "rgba(239, 212, 160, 0.92)";
        sCtx.font = "400 16px 'VCR OSD Mono RUS', monospace";
        sCtx.textAlign = "left";
        sCtx.fillText("PLAY > VHS // " + (screenState.year || "2026"), 28, 36);
        sCtx.textAlign = "right";
        sCtx.fillText("HI-FI SP", w - 28, 36);

        sCtx.fillStyle = "#f5e3be";
        sCtx.textAlign = "left";
        sCtx.font = "400 22px 'VCR OSD Mono RUS', monospace";
        sCtx.fillText(screenState.title, 28, 70, w - 56);

        sCtx.fillStyle = "rgba(4, 7, 6, 0.78)";
        sCtx.fillRect(28, 86, w - 56, 286);
        sCtx.strokeStyle = "rgba(239, 227, 200, 0.3)";
        sCtx.lineWidth = 2;
        sCtx.strokeRect(28, 86, w - 56, 286);

        if (screenState.img && screenState.img.complete && screenState.img.naturalWidth) {
          const img = screenState.img;
          const bw = w - 76;
          const bh = 266;
          const k = Math.min(bw / img.naturalWidth, bh / img.naturalHeight);
          const iw = img.naturalWidth * k;
          const ih = img.naturalHeight * k;
          sCtx.drawImage(img, 38 + (bw - iw) / 2, 96 + (bh - ih) / 2, iw, ih);
        }

        sCtx.fillStyle = "#e8b064";
        sCtx.textAlign = "left";
        sCtx.font = "400 16px 'VCR OSD Mono RUS', monospace";
        sCtx.fillText(screenState.subtitle, 28, 408, w - 56);
      } else {
        sCtx.fillStyle = "rgba(239, 212, 160, 0.9)";
        sCtx.font = "400 16px 'VCR OSD Mono RUS', monospace";
        sCtx.textAlign = "left";
        sCtx.fillText("AV-1 // TUNING", 30, 38);
        sCtx.textAlign = "right";
        sCtx.fillText("HI-FI", w - 30, 38);

        sCtx.strokeStyle = "rgba(239, 212, 160, 0.3)";
        sCtx.lineWidth = 2;
        sCtx.strokeRect(34, 60, w - 68, h - 120);

        sCtx.textAlign = "center";
        sCtx.fillStyle = "#f5e3be";
        sCtx.font = "400 36px 'VCR OSD Mono RUS', monospace";
        sCtx.fillText(screenState.title, w / 2, h * 0.46, w - 90);

        sCtx.fillStyle = "rgba(222, 204, 168, 0.88)";
        sCtx.font = "400 20px 'VCR OSD Mono RUS', monospace";
        sCtx.fillText(screenState.subtitle, w / 2, h * 0.58, w - 100);
      }
    }

    staticLevel += (targetStatic - staticLevel) * 0.1;

    // Scanlines
    sCtx.fillStyle = "rgba(4, 8, 6, 0.28)";
    for (let y = 0; y < h; y += 3) sCtx.fillRect(0, y, w, 1);

    if (staticLevel > 0.04) {
      const bandY = ((t * 90) % (h + 70)) - 35;
      const bandH = 12 + staticLevel * 32;
      const bandGrad = sCtx.createLinearGradient(0, bandY, 0, bandY + bandH);
      bandGrad.addColorStop(0, "rgba(255,255,255,0)");
      bandGrad.addColorStop(0.5, `rgba(225, 240, 225, ${staticLevel * 0.24})`);
      bandGrad.addColorStop(1, "rgba(255,255,255,0)");
      sCtx.fillStyle = bandGrad;
      sCtx.fillRect(0, bandY, w, bandH);

      const streakCount = Math.floor(staticLevel * 32);
      for (let i = 0; i < streakCount; i++) {
        const sy = Math.random() * h;
        const sx = Math.random() * w;
        const sw = 10 + Math.random() * 120 * staticLevel;
        const alpha = (0.08 + Math.random() * 0.34) * staticLevel;
        sCtx.fillStyle =
          i % 5 === 0
            ? `rgba(255, 130, 90, ${alpha})`
            : i % 5 === 1
              ? `rgba(105, 230, 205, ${alpha})`
              : `rgba(235, 230, 210, ${alpha})`;
        sCtx.fillRect(sx, sy, sw, 1 + (i % 2));
      }
    }

    const vig = sCtx.createRadialGradient(w / 2, h / 2, w * 0.24, w / 2, h / 2, w * 0.62);
    vig.addColorStop(0, "rgba(0,0,0,0)");
    vig.addColorStop(1, "rgba(2,4,3,0.72)");
    sCtx.fillStyle = vig;
    sCtx.fillRect(0, 0, w, h);

    liveScreenTex.needsUpdate = true;
    needsRender = true;
  }

  // Large curved 4:3 CRT glass tube filling the entire left side of the silver TV!
  const tube = new T.PlaneGeometry(3.14, 2.94, 24, 18);
  const pos = tube.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const u = x / 1.57;
    const v = y / 1.47;
    pos.setXYZ(i, x * (1 - 0.036 * v * v), y * (1 - 0.042 * u * u), 0.16 * (1 - u * u) * (1 - v * v));
  }
  tube.computeVertexNormals();
  const screenMat = new T.MeshBasicMaterial({ map: liveScreenTex });
  mesh(tv, tube, screenMat, tubeX, tubeY, 1.21);

  // === 3D REMOTE CONTROL ===
  const remote = group(scene);
  const remoteTargetPos = new T.Vector3(3.35, 0.04, 0.25);
  remote.position.set(4.8, 0.04, 1.8);
  remote.rotation.order = "YXZ";
  remote.rotation.set(-Math.PI / 2, -0.44, 0);

  const outlines = [
    [0.011, 0.36], [0.045, 0.83], [0.085, 0.91], [0.34, 0.97],
    [0.6, 0.87], [0.73, 0.79], [0.95, 0.76], [0.994, 0.4],
  ];
  const rw = 1.06;
  const rh = 3.35;
  const rShape = new T.Shape();
  const hull = [
    ...outlines.map(([y, w]) => [(-rw * w) / 2, rh * (0.5 - y)]),
    ...outlines.slice().reverse().map(([y, w]) => [(rw * w) / 2, rh * (0.5 - y)]),
  ];
  hull.forEach(([x, y], i) => (i ? rShape.lineTo(x, y) : rShape.moveTo(x, y)));
  rShape.closePath();

  const caseGeo = new T.ExtrudeGeometry(rShape, {
    depth: 0.13,
    bevelEnabled: true,
    bevelThickness: 0.04,
    bevelSize: 0.022,
    bevelSegments: 1,
  });
  mesh(remote, caseGeo, rubber);
  mesh(remote, caseGeo, black, 0, 0, 0.115);

  const faceGeo = new T.ShapeGeometry(rShape);
  const fuv = faceGeo.attributes.uv;
  const fverts = faceGeo.attributes.position;
  for (let i = 0; i < fuv.count; i++) {
    fuv.setXY(i, fverts.getX(i) / rw + 0.5, fverts.getY(i) / rh + 0.5);
  }
  const remoteFaceMat = new T.MeshStandardMaterial({
    color: 0xd8d4c8,
    roughness: 0.64,
    metalness: 0.08,
  });
  mesh(remote, faceGeo, remoteFaceMat, 0, 0, 0.294);
  new T.TextureLoader().load(remoteFinish, (tex) => {
    tex.colorSpace = T.SRGBColorSpace;
    tex.anisotropy = 2;
    remoteFaceMat.map = tex;
    remoteFaceMat.needsUpdate = true;
    needsRender = true;
  });

  const actions = [];
  function handsetKey(px, py, width, height, action) {
    const x = ((px - 274) / 351) * rw - rw / 2;
    const y = rh * (0.5 - (py - 55) / 1112);
    const cap = mesh(remote, new T.BoxGeometry((width / 351) * rw, (height / 1112) * rh, 0.022), darkMetal, x, y, 0.298);
    if (action) {
      cap.userData.action = action;
      actions.push(cap);
    }
  }
  handsetKey(350, 118, 36, 36, "home");
  handsetKey(449, 599, 56, 30, "work");
  [362, 420, 479, 538].forEach((x, i) => handsetKey(x, 734, 23, 23, ["info", "work", "contact", "us"][i]));
  const remoteShadow = makeShadow(scene, 3.35, 0.25, 2.3, 3.9);

  // === HIGH-DETAIL 3D VHS CASSETTE ===
  const CAT_LABELS = {
    "Web Development": { ru: "Веб-разработка", en: "Web Development" },
    "Десктоп программирование": { ru: "Системы и ПО", en: "Systems & Software" },
    "Чертежи и проектирование": { ru: "Сети и проектирование", en: "Networks & CAD" },
    "1C / Базы данных": { ru: "1C / Базы данных", en: "1C / Databases" },
    "Дизайн и визуальный контент": { ru: "Дизайн и визуал", en: "Design & Visual" },
  };
  const localizeCat = (cat, lang) => (CAT_LABELS[cat] ? CAT_LABELS[cat][lang] : cat);

  function createBackLabelTexture(item, lang = "ru") {
    const meta = item ? item[lang] : null;
    const title = meta ? meta.title : "MAXIM KUZILOV // VHS";
    const year = meta ? meta.year : "2026";
    const cat = meta ? localizeCat(meta.category, lang) : "ARCHIVE";
    const stack = meta ? meta.stack : "FULL-STACK / SYSTEMS";

    return painted(640, 380, (c, w, h) => {
      c.fillStyle = "#e6dcc2";
      c.fillRect(0, 0, w, h);
      c.fillStyle = "#161817";
      c.fillRect(20, 20, w - 40, 48);
      c.fillStyle = "#cf5c2e";
      c.fillRect(20, 68, w - 40, 7);

      c.fillStyle = "#f4ebd6";
      c.font = "400 20px 'VCR OSD Mono RUS', monospace";
      c.textAlign = "left";
      c.fillText("MK-VHS // TAPE", 34, 51);
      c.textAlign = "right";
      c.fillText(`${year} SP`, w - 34, 51);

      c.fillStyle = "#151716";
      c.textAlign = "left";
      c.font = "400 30px 'VCR OSD Mono RUS', monospace";
      const words = title.split(" ");
      let line = "";
      let y = 132;
      let lines = 0;
      for (const word of words) {
        const test = line ? line + " " + word : word;
        if (c.measureText(test).width > w - 72 && line) {
          c.fillText(line, 34, y, w - 72);
          y += 40;
          lines++;
          line = word;
          if (lines >= 2) break;
        } else line = test;
      }
      if (line && lines < 3) c.fillText(line, 34, y, w - 72);

      c.strokeStyle = "rgba(25,27,26,0.25)";
      c.lineWidth = 2;
      c.beginPath();
      c.moveTo(34, 266);
      c.lineTo(w - 34, 266);
      c.moveTo(34, 314);
      c.lineTo(w - 34, 314);
      c.stroke();

      c.fillStyle = "#484236";
      c.font = "400 20px 'VCR OSD Mono RUS', monospace";
      c.fillText(`CAT: ${cat.toUpperCase()}`, 34, 298, w - 68);
      c.fillText(`STACK: ${stack}`, 34, 344, w - 68);
    });
  }

  function createFrontArtworkTexture(img, item, lang = "ru") {
    const meta = item ? item[lang] : null;
    const title = meta ? meta.title : "MK ARCHIVE";
    const year = meta ? meta.year : "2026";
    return painted(602, 350, (c, w, h) => {
      c.fillStyle = "#161817";
      c.fillRect(0, 0, w, h);
      c.strokeStyle = "rgba(232, 216, 184, 0.4)";
      c.lineWidth = 4;
      c.strokeRect(4, 4, w - 8, h - 8);

      const pad = 10;
      const barH = 52;
      const fw = w - pad * 2;
      const fh = h - pad * 2 - barH;
      c.fillStyle = "#0b0d0c";
      c.fillRect(pad, pad, fw, fh);

      if (img) {
        const ratio = Math.max(fw / img.width, fh / img.height);
        const iw = img.width * ratio;
        const ih = img.height * ratio;
        c.save();
        c.beginPath();
        c.rect(pad, pad, fw, fh);
        c.clip();
        c.drawImage(img, pad + (fw - iw) / 2, pad, iw, ih);
        c.fillStyle = "rgba(210, 175, 115, 0.06)";
        c.fillRect(pad, pad, fw, fh);
        c.restore();
      } else {
        c.fillStyle = "#d9c9a3";
        c.font = "400 40px 'VCR OSD Mono RUS', monospace";
        c.textAlign = "center";
        c.fillText("MK // VHS", w / 2, pad + fh / 2 + 12);
      }

      const by = h - pad - barH;
      c.fillStyle = "#121413";
      c.fillRect(pad, by, fw, barH);
      c.fillStyle = "#d46234";
      c.fillRect(pad, by, 10, barH);
      c.fillStyle = "#f2e8cf";
      c.font = "400 22px 'VCR OSD Mono RUS', monospace";
      c.textAlign = "left";
      c.textBaseline = "middle";
      c.fillText(title, pad + 20, by + barH / 2 + 1, fw - 105);
      c.textAlign = "right";
      c.fillStyle = "#e3b452";
      c.fillText(year, w - pad - 10, by + barH / 2 + 1);
    });
  }

  const shellBodyMat = mat(0x171919, 0.44, 0.14);
  const rimMat = mat(0x0d0f0e, 0.36, 0.26);

  function buildDetailedCassette(item = null, lang = "ru") {
    const g = new T.Group();
    g.rotation.order = "YXZ";

    panel(g, 1.96, 1.12, 0.22, 0.042, shellBodyMat, 0, 0, -0.11);
    mesh(g, new T.BoxGeometry(1.98, 1.13, 0.012), black, 0, 0, 0);
    panel(g, 1.94, 0.135, 0.042, 0.014, mat(0x101211, 0.36, 0.2), 0, 0.485, 0.112);
    mesh(g, new T.BoxGeometry(1.9, 0.012, 0.05), brushedSilver, 0, 0.405, 0.125);

    const spoolRadii = [0.152, 0.128];
    const winW = 0.36;
    const winH = 0.46;
    const rimThick = 0.022;

    [-0.69, 0.69].forEach((x, idx) => {
      mesh(g, new T.PlaneGeometry(winW, winH), black, x, -0.02, 0.118);
      mesh(g, new T.BoxGeometry(winW + rimThick * 2, rimThick, 0.044), rimMat, x, -0.02 + winH / 2 + rimThick / 2, 0.132);
      mesh(g, new T.BoxGeometry(winW + rimThick * 2, rimThick, 0.044), rimMat, x, -0.02 - winH / 2 - rimThick / 2, 0.132);
      mesh(g, new T.BoxGeometry(rimThick, winH, 0.044), rimMat, x - winW / 2 - rimThick / 2, -0.02, 0.132);
      mesh(g, new T.BoxGeometry(rimThick, winH, 0.044), rimMat, x + winW / 2 + rimThick / 2, -0.02, 0.132);

      const tapeCyl = mesh(g, new T.CylinderGeometry(spoolRadii[idx], spoolRadii[idx], 0.028, 24), tapeBrown, x, -0.02, 0.132);
      tapeCyl.rotation.x = Math.PI / 2;
      const hubOuter = mesh(g, new T.CylinderGeometry(0.088, 0.092, 0.032, 20), reelIvory, x, -0.02, 0.135);
      hubOuter.rotation.x = Math.PI / 2;
      const hubInner = mesh(g, new T.CylinderGeometry(0.046, 0.046, 0.036, 16), darkMetal, x, -0.02, 0.136);
      hubInner.rotation.x = Math.PI / 2;

      for (let t = 0; t < 6; t++) {
        const ang = (t * Math.PI) / 3;
        const tooth = mesh(g, new T.BoxGeometry(0.016, 0.022, 0.036), reelIvory, x + 0.048 * Math.cos(ang), -0.02 + 0.048 * Math.sin(ang), 0.136);
        tooth.rotation.z = ang;
      }
      mesh(g, new T.PlaneGeometry(winW - 0.008, winH - 0.008), acrylicGlass, x, -0.02, 0.155);
    });

    panel(g, 0.89, 0.52, 0.01, 0.018, black, 0, -0.02, 0.118);
    const frontMat = new T.MeshStandardMaterial({ color: 0xffffff, roughness: 0.42, metalness: 0.04 });
    frontMat.map = createFrontArtworkTexture(null, item, lang);
    mesh(g, new T.PlaneGeometry(0.86, 0.5), frontMat, 0, -0.02, 0.138);
    print(g, "E-180   HI-FI   VIDEO CASSETTE", 1.16, 0.056, 0, -0.45, 0.138, "#a6a294");

    const backMat = new T.MeshStandardMaterial({ map: createBackLabelTexture(item, lang), roughness: 0.52, metalness: 0.02 });
    const backPlate = mesh(g, new T.PlaneGeometry(1.18, 0.82), backMat, 0, 0.02, -0.138);
    backPlate.rotation.y = Math.PI;

    for (const bx of [-0.74, 0.74]) {
      const ring = mesh(g, new T.TorusGeometry(0.11, 0.018, 8, 18), darkMetal, bx, -0.02, -0.135);
      ring.rotation.y = Math.PI;
      const hole = mesh(g, new T.CircleGeometry(0.095, 16), black, bx, -0.02, -0.137);
      hole.rotation.y = Math.PI;
    }

    for (const [sx, sy] of [[-0.87, -0.45], [0.87, -0.45], [-0.87, 0.36], [0.87, 0.36]]) {
      mesh(g, new T.CircleGeometry(0.019, 8), brushedSilver, sx, sy, 0.142);
      const bs = mesh(g, new T.CircleGeometry(0.022, 8), brushedSilver, sx, sy, -0.135);
      bs.rotation.y = Math.PI;
    }

    g.userData.frontMat = frontMat;
    g.userData.backMat = backMat;
    g.userData.disposeTextures = () => {
      frontMat.map?.dispose();
      frontMat.dispose();
      backMat.map?.dispose();
      backMat.dispose();
    };

    if (item && item.cover) {
      const img = new Image();
      img.onload = () => {
        const tex = createFrontArtworkTexture(img, item, lang);
        frontMat.map?.dispose();
        frontMat.map = tex;
        frontMat.needsUpdate = true;
        needsRender = true;
      };
      img.src = item.cover;
    }

    return g;
  }

  const heroTape = buildDetailedCassette(null, "ru");
  const heroRestPos = new T.Vector3(-1.35, 0.13, 2.75);
  heroTape.position.copy(heroRestPos);
  heroTape.rotation.set(-1.36, -0.22, -0.04);
  scene.add(heroTape);
  const heroShadow = makeShadow(scene, -1.35, 2.75, 2.7, 1.65);

  // === VOLUMETRIC PROJECTION BEAM ===
  const rays = new Float32Array(9);
  const beamGeo = new T.BufferGeometry();
  beamGeo.setAttribute("position", new T.BufferAttribute(rays, 3));
  const beam = new T.Mesh(
    beamGeo,
    new T.MeshBasicMaterial({ color: 0xffcb82, transparent: true, opacity: 0.065, depthWrite: false, side: T.DoubleSide })
  );
  beam.frustumCulled = false;
  scene.add(beam);

  function alignBeam() {
    const menuEl = document.getElementById("channels");
    const visibleMenu =
      menuEl && !small && !flight && !held3D && !document.body.classList.contains("webgl-watch") && !document.body.classList.contains("table-mode");
    beam.visible = Boolean(visibleMenu);
    if (!beam.visible) return;
    const menu = menuEl.getBoundingClientRect();
    const box = host.getBoundingClientRect();
    if (!menu.width || !box.width) return;
    const tip = remote.localToWorld(new T.Vector3(0, rh * 0.49, 0.2));
    const depth = tip.clone().project(camera).z;
    const ends = [menu.top + 10, menu.bottom - 10].map((py) =>
      new T.Vector3(((menu.left - box.left) / box.width) * 2 - 1, 1 - ((py - box.top) / box.height) * 2, depth).unproject(camera)
    );
    [tip, ...ends].forEach((v, i) => v.toArray(rays, i * 3));
    beamGeo.attributes.position.needsUpdate = true;
  }

  // === TABLETOP 5-CASSETTE SHOWCASE ===
  const shelf3D = group(scene);
  const shelfShadows = group(scene);
  const cassetteTargets = [];
  let hoveredCassette = null;
  let shelfDropAnim = null;
  let shelfSweepAnim = null;

  function getSlotTransform(i) {
    const isTopRow = i < 3;
    const col = isTopRow ? i - 1 : i - 3.5;
    const x = col * 2.12 - 0.12;
    const z = isTopRow ? 2.08 : 3.52;
    const yaw = col * -0.08 + (i % 2 ? 0.03 : -0.03);
    return { x, y: 0.18, z, pitch: -1.24, yaw };
  }

  function clearShelfMeshes() {
    shelfSweepAnim = null;
    shelfDropAnim = null;
    for (const g of shelf3D.children) g.userData.disposeTextures?.();
    shelf3D.clear();
    shelfShadows.clear();
    cassetteTargets.length = 0;
    hoveredCassette = null;
  }

  function populateShelf(items, lang, onPick, animateDrop = true) {
    clearShelfMeshes();
    shelf3D.visible = true;
    shelfShadows.visible = true;
    heroTape.visible = items.length === 0;
    heroShadow.visible = items.length === 0;

    items.forEach((item, i) => {
      const g = buildDetailedCassette(item, lang);
      const slot = getSlotTransform(i);
      g.userData.slot = slot;
      g.userData.item = item;
      g.userData.hoverLift = 0;
      g.scale.setScalar(0.92);
      g.position.set(slot.x, animateDrop && !reduced.matches ? slot.y + 4.2 : slot.y, slot.z);
      g.rotation.set(slot.pitch, slot.yaw, 0);

      const sh = makeShadow(shelfShadows, slot.x, slot.z + 0.08, 2.35, 1.45, 0.01);
      g.userData.shadow = sh;

      g.children.forEach((c) => {
        c.userData.pick = () => onPick(item, g);
        c.userData.cassetteRoot = g;
        cassetteTargets.push(c);
      });
      shelf3D.add(g);
    });

    if (items.length && animateDrop && !reduced.matches) {
      shelfDropAnim = { start: performance.now(), duration: 960 };
    }
    needsRender = true;
  }

  function sweepShelf(dir, nextItems, lang, onPick) {
    if (reduced.matches || !shelf3D.children.length) {
      populateShelf(nextItems, lang, onPick, true);
      return;
    }
    shelfDropAnim = null;
    const startPositions = shelf3D.children.map((g) => ({ g, x0: g.position.x, yaw0: g.rotation.y }));
    shelfSweepAnim = {
      start: performance.now(),
      duration: 460,
      dir,
      items: startPositions,
      done: () => populateShelf(nextItems, lang, onPick, true),
    };
    needsRender = true;
  }

  // === 3D CASSETTE INSPECTION ===
  let held3D = null;
  let heldFlyIn = null;
  let heldBasePos = new T.Vector3();
  let heldTargetYaw = 0;
  let heldTargetPitch = 0;
  let heldCurYaw = 0;
  let heldCurPitch = 0;

  function inspect(item, lang = "ru", sourceGroup = null) {
    if (held3D) {
      held3D.userData.disposeTextures?.();
      scene.remove(held3D);
      held3D = null;
      heldFlyIn = null;
    }

    shelf3D.visible = !item;
    shelfShadows.visible = !item;
    heroTape.visible = !item && !shelf3D.children.length;
    heroShadow.visible = !item && !shelf3D.children.length;
    needsRender = true;

    if (!item) return;

    held3D = buildDetailedCassette(item, lang);
    scene.add(held3D);

    const depth = 3.8;
    const visH = 2 * depth * Math.tan(T.MathUtils.degToRad(camera.fov / 2));
    const targetScale = Math.max(0.75, Math.min(1.24, Math.min(visH * 0.45, visH * camera.aspect * 0.28)));

    heldBasePos.set(0, 0.08, -depth);
    camera.localToWorld(heldBasePos);

    heldTargetYaw = heldTargetPitch = heldCurYaw = heldCurPitch = 0;
    const fromPos = sourceGroup ? sourceGroup.position.clone() : heldBasePos.clone().add(new T.Vector3(0, -1.8, 0.6));
    const fromScale = sourceGroup ? 0.92 : 0.45;

    if (reduced.matches) {
      held3D.position.copy(heldBasePos);
      held3D.scale.setScalar(targetScale);
      held3D.quaternion.copy(camera.quaternion);
    } else {
      held3D.position.copy(fromPos);
      held3D.scale.setScalar(fromScale);
      heldFlyIn = { start: performance.now(), duration: 740, fromPos, toPos: heldBasePos.clone(), fromScale, toScale: targetScale };
    }
  }

  function rotateHeld(yaw, pitch) {
    heldTargetYaw = yaw;
    heldTargetPitch = pitch;
    needsRender = true;
  }

  // === CAMERA STATE ===
  const origin = new T.Vector3();
  const homeAim = new T.Vector3(-0.05, 1.82, 0.25);
  const currentLookAt = homeAim.clone();
  const pointer = { x: 0, y: 0 };

  let cameraMove = null;
  let flight = null;
  let introAnim = null;
  let visible = true;
  let small = false;
  let currentMode = "home";

  const quintInOut = (t) => (t < 0.5 ? 16 * t * t * t * t * t : 1 - Math.pow(-2 * t + 2, 5) / 2);
  const cubicOut = (t) => 1 - Math.pow(1 - t, 3);

  function computeHomeOrigin() {
    origin.set(small ? 5.1 : 4.55, small ? 5.1 : 4.35, small ? 13.8 : 10.1);
    if (small) origin.z += Math.max(0, 1 / camera.aspect - 1) * 2.8;
  }

  function resize() {
    const w = host.clientWidth;
    const h = host.clientHeight;
    if (!w || !h) return;
    small = w < 680;
    // Cap pixelRatio to 1.25 for huge GPU savings without any visual loss under VHS scanlines
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.25));
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    computeHomeOrigin();
    if (currentMode === "home" && !cameraMove && !introAnim) {
      camera.position.copy(origin);
      currentLookAt.copy(homeAim);
      camera.lookAt(currentLookAt);
    }
    needsRender = true;
  }

  function playIntro() {
    computeHomeOrigin();
    if (reduced.matches) {
      remote.position.copy(remoteTargetPos);
      camera.position.copy(origin);
      currentLookAt.copy(homeAim);
      camera.lookAt(currentLookAt);
      return;
    }
    const startCam = origin.clone().add(new T.Vector3(0.45, 0.45, 1.85));
    camera.position.copy(startCam);
    currentLookAt.copy(homeAim);
    camera.lookAt(currentLookAt);

    introAnim = {
      start: performance.now(),
      duration: 1800,
      fromCam: startCam,
      toCam: origin.clone(),
      fromRemote: new T.Vector3(4.9, 0.04, 1.9),
      toRemote: remoteTargetPos.clone(),
    };
  }

  function move(mode, done = () => {}) {
    currentMode = mode;
    introAnim = null;
    remote.position.copy(remoteTargetPos);

    let toPos, toAim, dur;
    if (mode === "zoom") {
      const zDist = small ? 9.6 : 8.05;
      toPos = tv.localToWorld(new T.Vector3(0.05, 2.32, zDist));
      toAim = tv.localToWorld(new T.Vector3(0.05, 2.3, 1.15));
      dur = 1600;
      targetStatic = 0.05;
    } else if (mode === "table") {
      toPos = new T.Vector3(0.15, small ? 6.6 : 5.45, small ? 10.2 : 8.45);
      toAim = new T.Vector3(-0.1, 0.42, 2.35);
      dur = 1250;
      targetStatic = 0.0;
    } else {
      computeHomeOrigin();
      toPos = origin.clone();
      toAim = homeAim.clone();
      dur = 1300;
      targetStatic = 0.0;
    }

    if (reduced.matches) {
      camera.position.copy(toPos);
      currentLookAt.copy(toAim);
      camera.lookAt(currentLookAt);
      needsRender = true;
      done();
      return;
    }

    cameraMove = {
      start: performance.now(),
      duration: dur,
      fromPos: camera.position.clone(),
      toPos,
      fromAim: currentLookAt.clone(),
      toAim,
      done,
    };
    needsRender = true;
  }

  function play(item, lang, done) {
    cameraMove = null;
    introAnim = null;

    const flyStartPos = held3D ? held3D.position.clone() : heroTape.position.clone();
    const flyStartQuat = held3D ? held3D.quaternion.clone() : heroTape.quaternion.clone();
    const flyStartScale = held3D ? held3D.scale.x : 1;

    if (held3D) {
      held3D.userData.disposeTextures?.();
      scene.remove(held3D);
      held3D = null;
      heldFlyIn = null;
    }

    shelf3D.visible = false;
    shelfShadows.visible = false;
    heroTape.visible = false;
    heroShadow.visible = false;

    if (reduced.matches) {
      move("zoom", done);
      return;
    }

    const flyTape = buildDetailedCassette(item, lang);
    flyTape.position.copy(flyStartPos);
    flyTape.quaternion.copy(flyStartQuat);
    flyTape.scale.setScalar(flyStartScale);
    scene.add(flyTape);

    const mouth = tv.localToWorld(new T.Vector3(-0.82, 0.26, 2.05));
    const inserted = tv.localToWorld(new T.Vector3(-0.82, 0.26, 0.45));
    const slotQuat = new T.Quaternion().setFromEuler(new T.Euler(-Math.PI / 2, tv.rotation.y, 0, "YXZ"));

    const zDist = small ? 9.6 : 8.05;
    const zoomEnd = tv.localToWorld(new T.Vector3(0.05, 2.32, zDist));
    const zoomAim = tv.localToWorld(new T.Vector3(0.05, 2.3, 1.15));

    staticLevel = 0.72;
    targetStatic = 0.05;

    flight = {
      start: performance.now(),
      duration: 2050,
      flyTape,
      fromPos: flyStartPos,
      fromQuat: flyStartQuat,
      fromScale: flyStartScale,
      mouth,
      inserted,
      slotQuat,
      camStart: camera.position.clone(),
      aimStart: currentLookAt.clone(),
      camMid: new T.Vector3(0.35, 2.5, 7.6),
      aimMid: tv.localToWorld(new T.Vector3(-0.15, 1.5, 1.0)),
      zoomEnd,
      zoomAim,
      done,
    };
    needsRender = true;
  }

  function setPreview(title, subtitle = "", coverUrl = null, opts = {}) {
    if (!title) {
      screenState.mode = "off";
      screenState.img = null;
      targetStatic = 0.0;
      paintedOff = false;
      renderCrtCanvas(performance.now());
      return;
    }
    staticLevel = Math.max(staticLevel, 0.65);
    targetStatic = 0.28;
    screenState = {
      mode: "preview",
      layout: opts.layout || "channel",
      heroName: opts.heroName || "",
      year: opts.year || "",
      title,
      subtitle,
      kicker: "AV-1 // PREVIEW",
      img: null,
      imgType: "contain",
    };
    if (coverUrl) {
      const img = new Image();
      img.onload = () => {
        if (screenState.img === img) {
          renderCrtCanvas(performance.now());
        }
      };
      img.src = coverUrl;
      screenState.img = img;
    }
    // Paint IMMEDIATELY so hover preview never stays black!
    renderCrtCanvas(performance.now());
  }

  function setScreenContent({ title = "", kicker = "PLAY >", image = null, imgType = "contain" }) {
    staticLevel = Math.max(staticLevel, 0.45);
    targetStatic = 0.05;
    screenState = { mode: "content", layout: "channel", heroName: "", year: "", title, subtitle: "", kicker, img: null, imgType };
    if (image) {
      const img = new Image();
      img.onload = () => renderCrtCanvas(performance.now());
      img.src = image;
      screenState.img = img;
    }
    renderCrtCanvas(performance.now());
  }

  function pulseStatic(amount = 0.8) {
    staticLevel = Math.max(staticLevel, amount);
    needsRender = true;
  }

  // === SMART THROTTLED RENDER LOOP (SLASHES GPU USAGE FROM 100% TO ~10%!) ===
  let lastRenderTime = 0;

  function tick(now) {
    requestAnimationFrame(tick);
    if (!visible || document.hidden) return;

    const isAnimating = Boolean(
      introAnim || cameraMove || flight || shelfDropAnim || shelfSweepAnim || held3D || hoveredCassette || hoveredSecretBook || secretBookPull > 0.005
    );
    const minFrameMs = isAnimating ? 16 : 45; // 60fps during motion, ~22fps idle!
    if (!needsRender && !isAnimating && screenState.mode === "off" && now - lastRenderTime < 120) {
      return;
    }
    if (now - lastRenderTime < minFrameMs) return;
    lastRenderTime = now;

    if (screenState.mode !== "off" && now - lastScreenPaint > 66) {
      lastScreenPaint = now;
      renderCrtCanvas(now);
    }

    const isPoweredOn = screenState.mode !== "off";
    crtGlow.intensity = isPoweredOn ? 1.35 + staticLevel * 0.25 : 0.05;
    powerLed.material.color.setHex(isPoweredOn ? 0x42e883 : 0xb52b21);

    if (introAnim) {
      const t = Math.min(1, (now - introAnim.start) / introAnim.duration);
      const k = cubicOut(t);
      camera.position.lerpVectors(introAnim.fromCam, introAnim.toCam, k);
      camera.lookAt(currentLookAt);
      const rt = Math.max(0, Math.min(1, (t - 0.12) / 0.72));
      remote.position.lerpVectors(introAnim.fromRemote, introAnim.toRemote, cubicOut(rt));
      remoteShadow.position.set(remote.position.x, 0.008, remote.position.z);
      if (t >= 1) introAnim = null;
    }

    if (cameraMove) {
      const m = cameraMove;
      const t = Math.min(1, (now - m.start) / m.duration);
      const k = quintInOut(t);
      camera.position.lerpVectors(m.fromPos, m.toPos, k);
      currentLookAt.lerpVectors(m.fromAim, m.toAim, k);
      camera.lookAt(currentLookAt);
      if (t >= 1) {
        cameraMove = null;
        m.done();
      }
    }

    if (flight) {
      const f = flight;
      const t = Math.min(1, (now - f.start) / f.duration);
      if (t < 0.42) {
        const u = quintInOut(t / 0.42);
        f.flyTape.position.lerpVectors(f.fromPos, f.mouth, u);
        f.flyTape.quaternion.slerpQuaternions(f.fromQuat, f.slotQuat, u);
        f.flyTape.scale.setScalar(f.fromScale + (1 - f.fromScale) * u);
        camera.position.lerpVectors(f.camStart, f.camMid, u);
        currentLookAt.lerpVectors(f.aimStart, f.aimMid, u);
        camera.lookAt(currentLookAt);
        door.rotation.x = -Math.max(0, (u - 0.65) / 0.35) * 1.32;
      } else if (t < 0.64) {
        const u = quintInOut((t - 0.42) / 0.22);
        f.flyTape.position.lerpVectors(f.mouth, f.inserted, u);
        f.flyTape.quaternion.copy(f.slotQuat);
        door.rotation.x = -1.32;
        if (u > 0.85) f.flyTape.visible = false;
      } else {
        const u = quintInOut((t - 0.64) / 0.36);
        f.flyTape.visible = false;
        door.rotation.x = -1.32 * (1 - Math.min(1, u * 2.2));
        camera.position.lerpVectors(f.camMid, f.zoomEnd, u);
        currentLookAt.lerpVectors(f.aimMid, f.zoomAim, u);
        camera.lookAt(currentLookAt);
      }
      if (t >= 1) {
        f.flyTape.userData.disposeTextures?.();
        scene.remove(f.flyTape);
        const cb = f.done;
        flight = null;
        currentMode = "zoom";
        cb();
      }
    }

    if (currentMode === "home" && !cameraMove && !introAnim && !flight && !held3D && !reduced.matches) {
      const targetPos = origin.clone().add(new T.Vector3(pointer.x * 0.45, pointer.y * 0.16, 0));
      if (camera.position.distanceToSquared(targetPos) > 0.0002) {
        camera.position.lerp(targetPos, 0.08);
        camera.lookAt(currentLookAt);
      }
    }

    if (shelfSweepAnim) {
      const a = shelfSweepAnim;
      const t = Math.min(1, (now - a.start) / a.duration);
      const k = t * t * t;
      a.items.forEach(({ g, x0, yaw0 }) => {
        g.position.x = x0 - a.dir * k * 14.5;
        g.rotation.y = yaw0 - a.dir * k * 0.45;
        if (g.userData.shadow) {
          g.userData.shadow.position.x = g.position.x;
          g.userData.shadow.material.opacity = 1 - k;
        }
      });
      if (t >= 1) {
        const cb = a.done;
        shelfSweepAnim = null;
        cb();
      }
    }

    if (shelfDropAnim) {
      const a = shelfDropAnim;
      const t = Math.min(1, (now - a.start) / a.duration);
      shelf3D.children.forEach((g, i) => {
        const slot = g.userData.slot;
        const u = Math.max(0, Math.min(1, (t - i * 0.07) / 0.72));
        let dropOffset = 0;
        if (u < 0.62) dropOffset = 4.2 * (1 - (u / 0.62) ** 2);
        else if (u < 0.84) dropOffset = Math.sin(((u - 0.62) / 0.22) * Math.PI) * 0.42;
        else dropOffset = Math.sin(((u - 0.84) / 0.16) * Math.PI) * 0.12;
        g.position.y = slot.y + dropOffset;
        g.rotation.z = (1 - u) * (i % 2 ? 0.16 : -0.16);
      });
      if (t >= 1) {
        shelf3D.children.forEach((g) => {
          g.position.y = g.userData.slot.y;
          g.rotation.z = 0;
        });
        shelfDropAnim = null;
      }
    }

    if (!shelfDropAnim && !shelfSweepAnim && shelf3D.visible) {
      shelf3D.children.forEach((g) => {
        const targetLift = g === hoveredCassette ? 1 : 0;
        g.userData.hoverLift += (targetLift - g.userData.hoverLift) * 0.18;
        const slot = g.userData.slot;
        g.position.y = slot.y + g.userData.hoverLift * 0.22;
        g.rotation.x = slot.pitch + g.userData.hoverLift * 0.22;
      });
    }

    if (held3D) {
      if (heldFlyIn) {
        const f = heldFlyIn;
        const t = Math.min(1, (now - f.start) / f.duration);
        const k = cubicOut(t);
        held3D.position.lerpVectors(f.fromPos, f.toPos, k);
        held3D.scale.setScalar(f.fromScale + (f.toScale - f.fromScale) * k);
        if (t >= 1) heldFlyIn = null;
      }
      heldCurYaw += (heldTargetYaw - heldCurYaw) * 0.18;
      heldCurPitch += (heldTargetPitch - heldCurPitch) * 0.18;
      held3D.quaternion.copy(camera.quaternion);
      held3D.rotateY(heldCurYaw);
      held3D.rotateX(heldCurPitch);
    }

    if (secretBookGroup && secretBookBasePos) {
      const targetPull = hoveredSecretBook && currentMode === "home" ? 1 : 0;
      secretBookPull += (targetPull - secretBookPull) * 0.16;
      if (secretBookPull < 0.002 && targetPull === 0) secretBookPull = 0;
      const pullDirX = Math.sin(secretBookGroup.rotation.y);
      const pullDirZ = Math.cos(secretBookGroup.rotation.y);
      secretBookGroup.position.x = secretBookBasePos.x + pullDirX * secretBookPull * 0.34;
      secretBookGroup.position.z = secretBookBasePos.z + pullDirZ * secretBookPull * 0.34;
      if (secretBookGroup.userData.spineMat) {
        secretBookGroup.userData.spineMat.emissiveIntensity = secretBookPull * 0.65;
      }
    }

    camera.updateMatrixWorld();
    alignBeam();

    // Project exact 3D CRT glass tube opening (left side of silver TV) onto 2D viewport
    const crtEl = document.getElementById("crtViewport");
    if (crtEl && !crtEl.hidden) {
      const box = host.getBoundingClientRect();
      const tl = tv.localToWorld(new T.Vector3(tubeX - 1.54, tubeY + 1.44, 1.25)).project(camera);
      const br = tv.localToWorld(new T.Vector3(tubeX + 1.54, tubeY - 1.44, 1.25)).project(camera);
      const left = ((tl.x + 1) / 2) * box.width + box.left;
      const top = ((1 - tl.y) / 2) * box.height + box.top;
      const right = ((br.x + 1) / 2) * box.width + box.left;
      const bottom = ((1 - br.y) / 2) * box.height + box.top;
      crtEl.style.left = `${left}px`;
      crtEl.style.top = `${top}px`;
      crtEl.style.width = `${Math.max(200, right - left)}px`;
      crtEl.style.height = `${Math.max(140, bottom - top)}px`;
    }

    needsRender = false;
    renderer.render(scene, camera);
  }

  const ray = new T.Raycaster();
  let cassetteLeaveTimer = null;

  host.addEventListener("pointermove", (e) => {
    const b = host.getBoundingClientRect();
    const nx = ((e.clientX - b.left) / b.width) * 2 - 1;
    const ny = 1 - ((e.clientY - b.top) / b.height) * 2;
    pointer.x = nx;
    pointer.y = -ny;
    needsRender = true;

    if (currentMode === "zoom" && !cameraMove && !flight) {
      ray.setFromCamera(new T.Vector2(nx, ny), camera);
      const chinHit = ray.intersectObjects(tvChinButtons, false)[0];
      const act = chinHit?.object.userData.tvAction || null;
      host.style.cursor = act ? "pointer" : "default";
      if (act !== hoveredChinAction) {
        hoveredChinAction = act;
        // Visually highlight hovered 3D TV button!
        powerMat.emissiveIntensity = act === "tv-power" ? 1.45 : 0.65;
        rewMat.emissiveIntensity = act === "tv-prev" ? 1.35 : 0.35;
        ffMat.emissiveIntensity = act === "tv-next" ? 1.35 : 0.35;
      }
      return;
    }

    if (currentMode === "table" && !held3D && !shelfSweepAnim && shelf3D.visible) {
      ray.setFromCamera(new T.Vector2(nx, ny), camera);
      const hit = ray.intersectObjects(cassetteTargets, false)[0];
      const root = hit?.object.userData.cassetteRoot || null;
      if (root) {
        clearTimeout(cassetteLeaveTimer);
        if (root !== hoveredCassette) {
          hoveredCassette = root;
          host.style.cursor = "pointer";
          if (root.userData.item) {
            const it = root.userData.item;
            const lang = document.documentElement.lang === "en" ? "en" : "ru";
            setPreview(
              it[lang].title,
              `${localizeCat(it[lang].category, lang)} // ${it[lang].stack}`,
              it.cover,
              { layout: "case", year: it[lang].year }
            );
          }
        }
      } else if (hoveredCassette) {
        hoveredCassette = null;
        host.style.cursor = "default";
        clearTimeout(cassetteLeaveTimer);
        cassetteLeaveTimer = setTimeout(() => {
          if (!hoveredCassette && currentMode === "table") setPreview(null);
        }, 120);
      }
    } else if (hoveredCassette) {
      hoveredCassette = null;
      host.style.cursor = "default";
    }

    if (currentMode === "home" && !cameraMove && !flight && !held3D && secretBookTargets.length) {
      ray.setFromCamera(new T.Vector2(nx, ny), camera);
      const bookHit = ray.intersectObjects(secretBookTargets, false)[0];
      const isOverBook = Boolean(bookHit);
      if (isOverBook !== hoveredSecretBook) {
        hoveredSecretBook = isOverBook;
        host.style.cursor = isOverBook ? "pointer" : "default";
        if (isOverBook) {
          const lang = document.documentElement.lang === "en" ? "en" : "ru";
          setPreview(
            lang === "ru" ? "О НАС" : "ABOUT US",
            lang === "ru" ? "ТРЕБУЕТСЯ КОД ДОСТУПА" : "ACCESS CODE REQUIRED",
            null,
            { layout: "us", heroName: lang === "ru" ? "СЕКРЕТНАЯ КАССЕТА" : "PRIVATE TAPE" }
          );
        } else {
          setPreview(null);
        }
      }
    } else if (hoveredSecretBook) {
      hoveredSecretBook = false;
      host.style.cursor = "default";
    }
  });

  host.addEventListener("click", (e) => {
    if (held3D || flight || cameraMove) return;
    const r = host.getBoundingClientRect();
    ray.setFromCamera(
      new T.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2),
      camera
    );

    if (currentMode === "zoom") {
      const chinHit = ray.intersectObjects(tvChinButtons, false)[0];
      if (chinHit?.object.userData.tvAction) {
        const act = chinHit.object.userData.tvAction;
        tvChinButtons
          .filter((m) => m.userData.tvAction === act)
          .forEach((m) => {
            m.position.z = m.userData.baseZ - 0.032;
            setTimeout(() => {
              m.position.z = m.userData.baseZ;
              needsRender = true;
            }, 130);
          });
        command(act);
        return;
      }
    }

    const targets = [...(shelf3D.visible ? cassetteTargets : []), ...secretBookTargets, ...actions, ...remote.children];
    const hit = ray.intersectObjects(targets, false)[0];
    if (hit?.object.userData.pick) hit.object.userData.pick();
    else if (hit?.object.userData.action) command(hit.object.userData.action);
  });

  new ResizeObserver(resize).observe(host);
  resize();
  playIntro();
  renderCrtCanvas(performance.now());
  requestAnimationFrame(tick);

  return {
    play,
    move,
    shelf: populateShelf,
    sweepShelf,
    preview: setPreview,
    screen: setScreenContent,
    inspect,
    rotateHeld,
    pulseStatic,
    show(v) {
      visible = v;
      if (v) needsRender = true;
    },
  };
}
