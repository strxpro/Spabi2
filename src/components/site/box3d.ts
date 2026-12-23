import {
  BoxGeometry, BufferAttribute, BufferGeometry, CanvasTexture, Color, DirectionalLight, DoubleSide, Group, HemisphereLight, Mesh,
  MeshBasicMaterial, MeshStandardMaterial, PCFSoftShadowMap, PerspectiveCamera, PlaneGeometry, Scene, ShadowMaterial, Sprite, SpriteMaterial,
  SRGBColorSpace, TextureLoader, Vector3, WebGLRenderer, type Material, type Texture,
} from "three";

/**
 * PUDEŁKO NA PIZZĘ jako koperta (Three.js, ładowane dopiero, gdy ktoś zbliża się do kontaktu).
 * Każde wypełnione pole dokłada dwa kawałki pizzy, wiadomość pisze się po wewnętrznej stronie wieka,
 * przy wysyłaniu wieko się zamyka, a po wysłaniu pudełko podskakuje. Palcem można je obracać.
 */

export type BoxMode = "open" | "sending" | "sent" | "error";
export type BoxState = { slices: number; mode: BoxMode; name: string; line: string; body: string; hint: string };
export type Box = { set: (s: BoxState) => void; dispose: () => void };

const S = 4; // bok pudełka
const H = 0.52; // wysokość
const OPEN = 1.96; // kąt wieka w radianach
const N = 8;

const kraft = (size: number, base: string, seed = 7) => {
  const c = document.createElement("canvas");
  c.width = c.height = size;
  const g = c.getContext("2d")!;
  g.fillStyle = base;
  g.fillRect(0, 0, size, size);
  let r = seed;
  const rnd = () => ((r = (r * 16807) % 2147483647) / 2147483647);
  // włókna papieru
  for (let i = 0; i < size * 3; i++) {
    g.strokeStyle = rnd() > 0.5 ? "rgba(255,238,205,.10)" : "rgba(96,58,24,.10)";
    g.lineWidth = 0.6 + rnd();
    const x = rnd() * size, y = rnd() * size, a = rnd() * 6.28, l = 4 + rnd() * 14;
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l);
    g.stroke();
  }
  return { c, g };
};
const tex = (c: HTMLCanvasElement, an = 4) => {
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  t.anisotropy = an;
  return t;
};
const load = (src: string) =>
  new Promise<HTMLImageElement | null>((ok) => {
    const im = new Image();
    if (/^https?:/.test(src)) im.crossOrigin = "anonymous";
    im.onload = () => ok(im);
    im.onerror = () => ok(null);
    im.src = src;
  });

/** Kawałek pizzy z prawdziwą wypukłością: gruby brzeg i mozzarella odczytana z jasności zdjęcia. */
function slice(n: number, R: number, px: ImageData | null) {
  const RS = 26, TS = 11;
  const a0 = (n / N) * Math.PI * 2 + 0.012, da = (Math.PI * 2) / N - 0.024;
  const pos: number[] = [], uv: number[] = [], idx: number[] = [];
  const lum = (u: number, v: number) => {
    if (!px) return 0;
    const x = Math.min(px.width - 1, Math.max(0, Math.round(u * px.width))), y = Math.min(px.height - 1, Math.max(0, Math.round((1 - v) * px.height)));
    const k = (y * px.width + x) * 4;
    return Math.max(0, (Math.min(px.data[k], px.data[k + 1], px.data[k + 2]) / 255 - 0.45) * 1.7);
  };
  for (let i = 0; i <= RS; i++) {
    const r = (i / RS) * R;
    for (let j = 0; j <= TS; j++) {
      const a = a0 + (j / TS) * da;
      const x = Math.cos(a) * r, z = -Math.sin(a) * r;
      const u = 0.5 + (Math.cos(a) * r) / R / 2.06, v = 0.5 + (Math.sin(a) * r) / R / 2.06;
      const f = r / R;
      const crust = 0.17 * Math.exp(-(((f - 0.9) / 0.075) ** 2));
      const edge = f > 0.94 ? (1 - f) / 0.06 : 1;
      pos.push(x, (0.075 + crust + (f < 0.82 ? lum(u, v) * 0.075 : 0)) * edge, z);
      uv.push(u, v);
    }
  }
  const W = TS + 1;
  for (let i = 0; i < RS; i++) for (let j = 0; j < TS; j++) { const k = i * W + j; idx.push(k, k + W, k + 1, k + 1, k + W, k + W + 1); }
  // boki kawałka (przekrój ciasta)
  const skirt = (j: number, flip: boolean) => {
    const b = pos.length / 3;
    for (let i = 0; i <= RS; i++) {
      const k = (i * W + j) * 3;
      pos.push(pos[k], pos[k + 1], pos[k + 2], pos[k], 0, pos[k + 2]);
      uv.push(0.5, 0.985, 0.5, 0.985);
    }
    for (let i = 0; i < RS; i++) { const p = b + i * 2; if (flip) idx.push(p, p + 1, p + 2, p + 2, p + 1, p + 3); else idx.push(p, p + 2, p + 1, p + 2, p + 3, p + 1); }
  };
  skirt(0, false);
  skirt(TS, true);
  const g = new BufferGeometry();
  g.setAttribute("position", new BufferAttribute(new Float32Array(pos), 3));
  g.setAttribute("uv", new BufferAttribute(new Float32Array(uv), 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/** Sprężyna: naturalny ruch wieka, kawałków i podskoku. */
const spring = (x: number, k: number, c: number) => ({
  x, v: 0, to: x,
  step(dt: number) {
    this.v += (k * (this.to - this.x) - c * this.v) * dt;
    this.x += this.v * dt;
    return this.x;
  },
  snap() { this.x = this.to; this.v = 0; },
});

export async function mountBox(canvas: HTMLCanvasElement, o: { hand: HTMLElement; logo: string; pizza: string; bits: string[]; reduce: boolean; ink: string; red: string; font: string }): Promise<Box> {
  const gl = new WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: "low-power" });
  gl.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
  gl.shadowMap.enabled = true;
  gl.shadowMap.type = PCFSoftShadowMap;
  const [logo, pizza] = await Promise.all([load(o.logo), load(o.pizza)]);
  await document.fonts?.load(`700 40px ${o.font}`).catch(() => null);

  const scene = new Scene();
  const cam = new PerspectiveCamera(30, 1, 0.1, 60);
  scene.add(new HemisphereLight(0xfff4e6, 0xb98a66, 1.75));
  const sun = new DirectionalLight(0xfff1dc, 2.5);
  sun.position.set(-4.5, 8, 5.5);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, { left: -5, right: 5, top: 5, bottom: -5, near: 1, far: 22 });
  sun.shadow.radius = 5;
  sun.shadow.bias = -0.0006;
  sun.shadow.normalBias = 0.03;
  scene.add(sun);

  const trash: { dispose: () => void }[] = [];
  const keep = <T extends { dispose: () => void }>(x: T) => { trash.push(x); return x; };
  const mesh = (g: BufferGeometry, m: Material | Material[], cast = true) => {
    const x = new Mesh(keep(g), m);
    x.castShadow = cast;
    x.receiveShadow = true;
    return x;
  };

  const outer = kraft(512, "#c8965c");
  const card = keep(new MeshStandardMaterial({ map: keep(tex(outer.c)), roughness: 0.92 }));
  const inner = keep(new MeshStandardMaterial({ map: keep(tex(kraft(512, "#dcb482", 11).c)), roughness: 0.95 }));
  const root = new Group();
  scene.add(root);

  // cień na stole
  const floor = mesh(new PlaneGeometry(16, 16), keep(new ShadowMaterial({ opacity: 0.26, color: new Color("#4a1a08") })), false);
  floor.rotation.x = -Math.PI / 2;
  scene.add(floor);

  // dno i ścianki
  const T = 0.05;
  const bottom = mesh(new BoxGeometry(S, T, S), [card, card, inner, card, card, card]);
  bottom.position.y = T / 2;
  root.add(bottom);
  const wall = (w: number, d: number, x: number, z: number, faces: Material[]) => {
    const m = mesh(new BoxGeometry(w, H, d), faces);
    m.position.set(x, H / 2, z);
    root.add(m);
  };
  wall(T, S, -S / 2, 0, [inner, card, card, card, card, card]);
  wall(T, S, S / 2, 0, [card, inner, card, card, card, card]);
  wall(S, T, 0, -S / 2, [card, card, card, card, inner, card]);
  wall(S, T, 0, S / 2, [card, card, card, card, card, inner]);

  // papier pod pizzą
  const paper = kraft(512, "#fbf1e2", 3);
  paper.g.fillStyle = "rgba(213,18,30,.10)";
  for (let i = 0; i < 8; i++) { paper.g.fillRect(i * 64, 0, 32, 512); paper.g.fillRect(0, i * 64, 512, 32); }
  const sheet = mesh(new PlaneGeometry(S * 0.95, S * 0.95), keep(new MeshStandardMaterial({ map: keep(tex(paper.c)), roughness: 0.8 })), false);
  sheet.rotation.x = -Math.PI / 2;
  sheet.position.y = T + 0.006;
  root.add(sheet);

  // pizza w ośmiu kawałkach
  let px: ImageData | null = null;
  let pizzaMap: Texture | null = null;
  if (pizza) {
    const c = document.createElement("canvas");
    c.width = c.height = 512;
    const g = c.getContext("2d")!;
    g.fillStyle = "#b9742f";
    g.fillRect(0, 0, 512, 512);
    g.drawImage(pizza, -4, -4, 520, 520);
    try { px = g.getImageData(0, 0, 512, 512); } catch { px = null; }
    pizzaMap = keep(tex(c, 8));
  }
  const dough = keep(new MeshStandardMaterial({ map: pizzaMap, color: pizzaMap ? 0xffffff : 0xd9973f, roughness: 0.62, side: DoubleSide }));
  const slices = Array.from({ length: N }, (_, n) => {
    const m = mesh(slice(n, 1.8, px), dough);
    const y = spring(0, 95, 11);
    y.x = y.to = 5;
    m.visible = false;
    root.add(m);
    return { m, y, on: false, wait: 0 };
  });
  /** Kolejność dokładania: naprzemiennie, żeby pizza rosła z obu stron. */
  const ORDER = [6, 7, 5, 4, 0, 3, 1, 2];

  // wieko na zawiasie z tyłu
  const lid = new Group();
  lid.position.set(0, H + 0.01, -S / 2);
  root.add(lid);
  const L = S + 0.12;
  const print = kraft(1024, "#c8965c", 5);
  if (logo) {
    const w = 800, h = (w * logo.height) / logo.width;
    print.g.drawImage(logo, 112, 512 - h / 2, w, h);
  } else {
    print.g.fillStyle = o.red;
    print.g.font = `900 150px ${o.font}`;
    print.g.textAlign = "center";
    print.g.fillText("Spabi Next", 512, 560, 860);
  }
  const top = mesh(new BoxGeometry(L, T, L), [card, card, keep(new MeshStandardMaterial({ map: keep(tex(print.c, 8)), roughness: 0.85 })), inner, card, card]);
  top.position.set(0, T / 2, L / 2);
  lid.add(top);
  const flap = (w: number, d: number, x: number, z: number, faces: Material[]) => {
    const m = mesh(new BoxGeometry(w, H * 0.82, d), faces);
    m.position.set(x, -H * 0.41 + T, z);
    lid.add(m);
  };
  flap(L, T, 0, L, [card, card, card, card, card, inner]);
  flap(T, L, -L / 2, L / 2, [inner, card, card, card, card, card]);
  flap(T, L, L / 2, L / 2, [card, inner, card, card, card, card]);
  const note = kraft(1024, "#e3bd8c", 9);
  const blank = note.g.getImageData(0, 0, 1024, 1024);
  const noteMap = keep(tex(note.c, 8));
  const letter = mesh(new PlaneGeometry(S * 0.98, S * 0.98), keep(new MeshStandardMaterial({ map: noteMap, roughness: 0.95 })), false);
  letter.rotation.x = Math.PI / 2;
  letter.position.set(0, -0.004, L / 2);
  lid.add(letter);

  // para znad pizzy
  const puff = document.createElement("canvas");
  puff.width = puff.height = 128;
  const pg = puff.getContext("2d")!;
  const rad = pg.createRadialGradient(64, 64, 4, 64, 64, 62);
  rad.addColorStop(0, "rgba(255,255,255,.75)");
  rad.addColorStop(1, "rgba(255,255,255,0)");
  pg.fillStyle = rad;
  pg.fillRect(0, 0, 128, 128);
  const puffMap = keep(tex(puff));
  const steam = Array.from({ length: 6 }, (_, i) => {
    const s = new Sprite(keep(new SpriteMaterial({ map: puffMap, transparent: true, depthWrite: false, opacity: 0 })));
    root.add(s);
    return { s, p: i / 6, x: Math.sin(i * 2.4) * 0.8, z: Math.cos(i * 1.7) * 0.6 };
  });

  // składniki, które wyskakują po wysłaniu
  const loader = new TextureLoader();
  const maps = o.bits.map((b) => { const t = keep(loader.load(b)); t.colorSpace = SRGBColorSpace; return t; });
  const flat = keep(new PlaneGeometry(0.62, 0.62));
  const bits = Array.from({ length: 22 }, (_, i) => {
    const m = new Mesh(flat, keep(new MeshBasicMaterial({ map: maps[i % maps.length], transparent: true, side: DoubleSide, alphaTest: 0.35 })));
    m.visible = false;
    scene.add(m);
    return { m, v: new Vector3(), w: new Vector3() };
  });

  const hinge = spring(OPEN, 70, 11);
  const hop = spring(0, 130, 9);
  const turn = spring(0, 26, 6.5);
  const drag = spring(0, 60, 13);
  const view = spring(0, 24, 9.5); // 0 = otwarte, 1 = patrzymy na logo z góry
  let st: BoxState = { slices: 0, mode: "open", name: "", line: "", body: "", hint: "" };
  let shake = 0;

  const wrap = (s: string, w: number) => {
    const out: string[] = [];
    for (const par of s.split("\n")) {
      let l = "";
      for (const word of par.split(/\s+/)) {
        const t = l ? `${l} ${word}` : word;
        if (note.g.measureText(t).width > w && l) { out.push(l); l = word; } else l = t;
      }
      out.push(l);
    }
    return out;
  };
  const write = () => {
    const g = note.g;
    g.putImageData(blank, 0, 0);
    g.textBaseline = "top";
    let y = 120;
    g.fillStyle = o.red;
    if (st.name) {
      g.font = `800 104px ${o.font}`;
      g.fillText(st.name, 96, y, 832);
      y += 126;
    }
    g.fillStyle = o.ink;
    if (st.line) {
      g.font = `700 84px ${o.font}`;
      for (const row of st.line.split("\n")) {
        g.fillText(row, 96, y, 832);
        y += 100;
      }
      y += 16;
    }
    const text = st.body || (st.name || st.line ? "" : st.hint);
    if (!st.body) g.globalAlpha = 0.5;
    // długa wiadomość sama się zmniejsza, żeby zmieścić się na wieku
    let size = 84, rows: string[] = [];
    for (; size >= 30; size -= 6) {
      g.font = `640 ${size}px ${o.font}`;
      rows = wrap(text, 832);
      if (y + rows.length * size * 1.16 < 930) break;
    }
    const fit = Math.max(1, Math.floor((930 - y) / (size * 1.16)));
    rows.slice(0, fit).forEach((r, i) => g.fillText(i === fit - 1 && rows.length > fit ? `${r}…` : r, 96, y + i * size * 1.16, 832));
    g.globalAlpha = 1;
    noteMap.needsUpdate = true;
  };

  const place = () => {
    lid.rotation.x = -hinge.x;
    root.position.y = Math.max(0, hop.x);
    root.rotation.z = shake ? Math.sin(shake * 34) * 0.07 * shake : 0;
    const e = view.x;
    cam.position.set(0, 5.9 + e * 2.5, 10.1 - e * 2.1);
    cam.lookAt(0, 1.72 - e * 1.32, -0.55 + e * 0.5);
    for (const s of slices) {
      s.m.visible = s.y.x < 4.8;
      s.m.position.y = T + 0.02 + Math.max(0, s.y.x);
      s.m.rotation.z = Math.max(0, s.y.x) * 0.18;
    }
  };
  const draw = () => { place(); gl.render(scene, cam); };

  let raf = 0, seen = false, last = 0, time = 0, tick = 0;
  let from: number | null = null, base = 0;
  const frame = (now: number) => {
    raf = 0;
    const dt = Math.min(0.034, (now - last) / 1000 || 0.016);
    last = now;
    time += dt;
    // dwa kroki na klatkę: sprężyny nie wariują przy 30 klatkach
    for (let k = 0; k < 2; k++) {
      const d = dt / 2;
      hinge.step(d); hop.step(d); turn.step(d); drag.step(d); view.step(d);
      for (const s of slices) if (s.wait > 0) s.wait -= d; else s.y.step(d);
    }
    if (hinge.x < 0) { hinge.x = 0; hinge.v *= -0.28; } // wieko odbija się od pudełka
    if (hop.x < 0 && hop.v < 0) { hop.x = 0; hop.v *= -0.35; }
    for (const s of slices) if (s.y.x < 0) { s.y.x = 0; s.y.v *= -0.25; }
    shake = Math.max(0, shake - dt * 1.5);
    root.rotation.y = -0.3 * (1 - view.x) + Math.sin(time * 0.55) * 0.16 + turn.x + drag.x;
    const hot = hinge.x > 1 && slices.some((s) => s.on);
    for (const p of steam) {
      p.p = (p.p + dt * 0.2) % 1;
      p.s.position.set(p.x + Math.sin(time + p.x * 5) * 0.18, 0.5 + p.p * 2.3, p.z - p.p * 0.3);
      p.s.scale.setScalar(0.7 + p.p * 1.5);
      p.s.material.opacity = hot ? Math.sin(p.p * Math.PI) * 0.34 : p.s.material.opacity * 0.9;
    }
    for (const b of bits) {
      if (!b.m.visible) continue;
      b.v.y -= 11 * dt;
      b.m.position.addScaledVector(b.v, dt);
      b.m.rotation.x += b.w.x * dt; b.m.rotation.y += b.w.y * dt; b.m.rotation.z += b.w.z * dt;
      if (b.m.position.y < -2.5) b.m.visible = false;
    }
    // gdy nic się nie dzieje, pudełko tylko lekko się kołysze: wtedy starcza co druga klatka (bateria)
    const busy = from !== null || bits.some((b) => b.m.visible) || shake > 0 || [hinge, hop, turn, drag, view, ...slices.map((s) => s.y)].some((s) => Math.abs(s.v) > 0.02 || Math.abs(s.to - s.x) > 0.01);
    if (busy || (tick ^= 1)) draw();
    if (seen) raf = requestAnimationFrame(frame);
  };
  const wake = () => { if (!raf && seen && !o.reduce) { last = performance.now(); raf = requestAnimationFrame(frame); } };
  const still = () => { for (const s of [hinge, hop, turn, drag, view, ...slices.map((x) => x.y)]) s.snap(); root.rotation.y = -0.3 * (1 - view.x) + drag.x; draw(); };

  const size = () => {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    gl.setSize(w, h, false);
    cam.aspect = w / h;
    // na wąskim kadrze oddalamy się, żeby rogi pudełka nie wychodziły poza płótno
    // (33° dla samej ramki, a płótno jest od niej o 30% większe)
    const base = 33 * (cam.aspect < 1.12 ? 1.12 / cam.aspect : 1);
    cam.fov = (Math.atan(Math.tan((base * Math.PI) / 360) * 1.3) * 360) / Math.PI;
    cam.updateProjectionMatrix();
    draw();
  };
  const ro = new ResizeObserver(size);
  ro.observe(canvas);
  const io = new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen) wake(); else { cancelAnimationFrame(raf); raf = 0; } }, { rootMargin: "80px" });
  io.observe(canvas);

  // obracanie palcem
  const dn = (e: PointerEvent) => { from = e.clientX; base = drag.x; if (e.pointerType === "mouse") o.hand.setPointerCapture?.(e.pointerId); };
  const mv = (e: PointerEvent) => { if (from === null) return; drag.x = drag.to = Math.max(-1.5, Math.min(1.5, base + (e.clientX - from) * 0.009)); drag.v = 0; if (o.reduce) still(); };
  const out = () => { if (from === null) return; from = null; drag.to = 0; if (o.reduce) still(); };
  o.hand.addEventListener("pointerdown", dn);
  o.hand.addEventListener("pointermove", mv);
  o.hand.addEventListener("pointerup", out);
  o.hand.addEventListener("pointercancel", out);

  size();

  return {
    set(n) {
      const was = st;
      st = n;
      if (was.name !== n.name || was.line !== n.line || was.body !== n.body || was.hint !== n.hint) write();
      let k = 0;
      ORDER.forEach((id, i) => {
        const s = slices[id], on = i < n.slices;
        if (on === s.on) return;
        s.on = on;
        s.y.to = on ? 0 : 5;
        if (on) { s.y.x = 2.6; s.y.v = 0; s.wait = k++ * 0.12; }
      });
      if (was.mode !== n.mode) {
        const shut = n.mode === "sending" || n.mode === "sent";
        hinge.to = shut ? 0 : OPEN;
        view.to = shut ? 1 : 0;
        if (n.mode === "sent") {
          hop.v = 12;
          turn.x -= Math.PI * 2; // pełny obrót w powietrzu
          for (const b of o.reduce ? [] : bits) {
            const a = Math.random() * 6.28, f = 1.2 + Math.random() * 2.2;
            b.m.position.set(Math.cos(a) * 1.4, H, Math.sin(a) * 1.4);
            b.v.set(Math.cos(a) * f, 5.5 + Math.random() * 4, Math.sin(a) * f);
            b.w.set(Math.random() * 8 - 4, Math.random() * 8 - 4, Math.random() * 8 - 4);
            b.m.visible = true;
          }
        }
        if (n.mode === "error") shake = 1;
      }
      if (o.reduce) still(); else wake();
    },
    dispose() {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      o.hand.removeEventListener("pointerdown", dn);
      o.hand.removeEventListener("pointermove", mv);
      o.hand.removeEventListener("pointerup", out);
      o.hand.removeEventListener("pointercancel", out);
      for (const x of trash) x.dispose();
      gl.dispose();
    },
  };
}
