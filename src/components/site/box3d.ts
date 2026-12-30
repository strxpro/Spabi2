import {
  BoxGeometry, BufferAttribute, BufferGeometry, CanvasTexture, Color, CylinderGeometry, DirectionalLight, DoubleSide, Group, HemisphereLight, InstancedMesh, Matrix4, Mesh,
  MeshBasicMaterial, MeshStandardMaterial, PCFSoftShadowMap, PerspectiveCamera, PlaneGeometry, Quaternion, Raycaster, Scene, ShadowMaterial, Sprite, SpriteMaterial,
  SRGBColorSpace, TextureLoader, Vector2, Vector3, WebGLRenderer, type Material, type Texture,
} from "three";

/**
 * PUDEŁKO NA PIZZĘ jako koperta (Three.js, ładowane dopiero, gdy ktoś zbliża się do kontaktu).
 * Pizza jest cała od początku. Każde wypełnione pole dorzuca składnik (imię bazylię, wiadomość salami i wiórki sera
 * z każdą literą, numer oliwki, e-mail papryczki), a wiadomość pisze się po wewnętrznej stronie wieka.
 * Pudełko czeka zamknięte, a gdy wjedzie na ekran, wieko odskakuje, bucha para i pizza lekko podskakuje.
 * Dotknięcie wyciąga kawałek i ciągnie się za nim ser. Przy wysyłaniu wieko się zamyka, po wysłaniu pudełko podskakuje.
 */

export type BoxMode = "open" | "sending" | "sent" | "error";
export type BoxState = { mode: BoxMode; name: string; phone: boolean; email: boolean; body: string; hint: string; thanks: string };
export type Box = { set: (s: BoxState) => void; dispose: () => void };

const S = 4; // bok pudełka
const H = 0.52; // wysokość
const OPEN = 1.76; // kąt wieka w radianach
const N = 8;
const R = 1.8; // promień pizzy

let fibre: HTMLCanvasElement | null = null;
/** Papier: włókna rysujemy raz (512 px), potem ta sama próbka leży na różnych kolorach. Liczy się milisekundy, nie sekundy. */
const kraft = (size: number, base: string) => {
  if (!fibre) {
    fibre = document.createElement("canvas");
    fibre.width = fibre.height = 512;
    const g = fibre.getContext("2d")!;
    let r = 7;
    const rnd = () => ((r = (r * 16807) % 2147483647) / 2147483647);
    for (const c of ["rgba(255,238,205,.13)", "rgba(96,58,24,.12)"]) {
      g.strokeStyle = c;
      g.beginPath();
      for (let i = 0; i < 700; i++) {
        const x = rnd() * 512, y = rnd() * 512, a = rnd() * 6.28, l = 4 + rnd() * 14;
        g.moveTo(x, y);
        g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l);
      }
      g.stroke();
    }
  }
  const c = document.createElement("canvas");
  c.width = c.height = size;
  const g = c.getContext("2d")!;
  g.fillStyle = base;
  g.fillRect(0, 0, size, size);
  for (let x = 0; x < size; x += 512) for (let y = 0; y < size; y += 512) g.drawImage(fibre, x, y);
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
function slice(n: number, px: ImageData | null) {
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

/** Oddaje głos przeglądarce: budowa sceny idzie w krótkich krokach, więc przewijanie nie staje. */
const breathe = () => new Promise<void>((ok) => {
  const s = (globalThis as { scheduler?: { yield?: () => Promise<void> } }).scheduler;
  if (s?.yield) void s.yield().then(ok);
  else setTimeout(ok, 0);
});
/** Kiedy strona ostatnio się przewijała: w ruchu pudełko odpuszcza, bo i tak nikt nie widzi szczegółów. */
let moved = 0;
/** Czeka na chwilę spokoju, ale nie dłużej niż `max`. */
const calm = async (max: number) => {
  const t0 = performance.now();
  while (performance.now() - moved < 160 && performance.now() - t0 < max) await new Promise((r) => setTimeout(r, 60));
};

export async function mountBox(canvas: HTMLCanvasElement, o: { hand: HTMLElement; logo: string; pizza: string; bits: string[]; tops: Record<"name" | "phone" | "email" | "body", string>; reduce: boolean; ink: string; red: string; font: string }): Promise<Box> {
  const onMove = () => { moved = performance.now(); };
  window.addEventListener("scroll", onMove, { passive: true });
  await calm(4000);
  const gl = new WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: "low-power" });
  gl.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
  gl.shadowMap.enabled = true;
  gl.shadowMap.type = PCFSoftShadowMap;
  const [logo, pizza] = await Promise.all([load(o.logo), load(o.pizza)]);
  await document.fonts?.load(`700 40px ${o.font}`).catch(() => null);
  await breathe();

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
  const inner = keep(new MeshStandardMaterial({ map: keep(tex(kraft(512, "#dcb482").c)), roughness: 0.95 }));
  const root = new Group();
  scene.add(root);
  await breathe();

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
  const paper = kraft(512, "#fbf1e2");
  paper.g.fillStyle = "rgba(213,18,30,.10)";
  for (let i = 0; i < 8; i++) { paper.g.fillRect(i * 64, 0, 32, 512); paper.g.fillRect(0, i * 64, 512, 32); }
  const sheet = mesh(new PlaneGeometry(S * 0.95, S * 0.95), keep(new MeshStandardMaterial({ map: keep(tex(paper.c)), roughness: 0.8 })), false);
  sheet.rotation.x = -Math.PI / 2;
  sheet.position.y = T + 0.006;
  root.add(sheet);

  await breathe();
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
  const UP = new Vector3(0, 1, 0);
  const cuts: BufferGeometry[] = [];
  for (let n = 0; n < N; n++) { await breathe(); cuts.push(slice(n, px)); }
  const slices = Array.from({ length: N }, (_, n) => {
    const m = mesh(cuts[n], dough);
    const y = spring(0, 210, 13);
    root.add(m);
    const a = ((n + 0.5) / N) * Math.PI * 2;
    const dir = new Vector3(Math.cos(a), 0, -Math.sin(a));
    return { m, y, wait: 0, a, dir, axis: new Vector3().crossVectors(dir, UP), pull: spring(0, 62, 11) };
  });

  // ser, który ciągnie się między wyjętym kawałkiem a resztą pizzy
  const thread = keep(new CylinderGeometry(1, 1, 1, 7, 12, true));
  const tp = thread.getAttribute("position");
  for (let i = 0; i < tp.count; i++) {
    const k = 0.36 + 0.64 * Math.pow(Math.abs(tp.getY(i) * 2), 2.2); // najcieńszy w środku
    tp.setXYZ(i, tp.getX(i) * k, tp.getY(i), tp.getZ(i) * k);
  }
  thread.computeVertexNormals();
  const cheese = keep(new MeshStandardMaterial({ color: 0xffe7ae, roughness: 0.42, emissive: 0x6b4a12, emissiveIntensity: 0.18 }));
  const threads = Array.from({ length: 13 }, (_, i) => {
    const m = new Mesh(thread, cheese);
    m.castShadow = true;
    m.visible = false;
    root.add(m);
    const h = (k: number) => ((i * 0.618 + k * 0.417) * 5.77) % 1;
    return { m, side: i % 2 ? 1 : -1, r: 0.12 + h(1) * 1.2, slip: (h(2) - 0.5) * 0.5, max: 0.75 + h(3) * 1.5, fat: 0.09 + ((i * 0.61) % 1) * 0.07, cut: 0 };
  });

  // wieko na zawiasie z tyłu
  const lid = new Group();
  lid.position.set(0, H + 0.01, -S / 2);
  root.add(lid);
  const L = S + 0.12;
  await breathe();
  const print = kraft(1024, "#c8965c");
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
  await breathe();
  const note = kraft(1024, "#e3bd8c");
  await breathe();
  const blank = note.g.getImageData(0, 0, 1024, 1024);
  const noteMap = keep(tex(note.c, 8));
  const letter = mesh(new PlaneGeometry(S * 0.98, S * 0.98), keep(new MeshStandardMaterial({ map: noteMap, roughness: 0.95 })), false);
  letter.rotation.x = Math.PI / 2;
  letter.position.set(0, -0.004, L / 2);
  lid.add(letter);

  // pieczęć „Grazie!": po wysłaniu ląduje na wieku i zamyka sprawę
  const seal = document.createElement("canvas");
  seal.width = seal.height = 512;
  const sealMap = keep(tex(seal, 8));
  const stamp = (name: string, word: string) => {
    const g = seal.getContext("2d")!;
    g.clearRect(0, 0, 512, 512);
    g.fillStyle = o.red;
    g.beginPath();
    for (let i = 0; i <= 180; i++) {
      const a = (i / 180) * Math.PI * 2, q = 236 + Math.cos(a * 18) * 11;
      g.lineTo(256 + Math.cos(a) * q, 256 + Math.sin(a) * q);
    }
    g.fill();
    g.strokeStyle = "rgba(255,255,255,.75)";
    g.lineWidth = 5;
    g.beginPath();
    g.arc(256, 256, 200, 0, 7);
    g.stroke();
    g.fillStyle = "#fff";
    g.textAlign = "center";
    g.textBaseline = "middle";
    const fit = (t: string, px: number, max: number) => {
      do { g.font = `850 ${px}px ${o.font}`; px -= 4; } while (g.measureText(t).width > max && px > 24);
      return px;
    };
    fit(word, 100, 340);
    g.fillText(word, 256, name ? 228 : 260);
    if (name) {
      fit(name, 62, 310);
      g.fillText(name, 256, 318);
    }
    sealMap.needsUpdate = true;
  };
  const sticker = mesh(new PlaneGeometry(1.75, 1.75), keep(new MeshStandardMaterial({ map: sealMap, transparent: true, roughness: 0.55, polygonOffset: true, polygonOffsetFactor: -2 })), false);
  sticker.position.set(1.02, T + 0.012, L - 1);
  sticker.rotation.set(-Math.PI / 2, 0, 0.24);
  sticker.visible = false;
  lid.add(sticker);
  const press = spring(3, 190, 15);

  await breathe();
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

  // dodatki: leżą na konkretnym kawałku, więc jadą razem z nim
  const leaf = keep(new PlaneGeometry(1, 1, 7, 7));
  leaf.rotateX(-Math.PI / 2);
  const lp = leaf.getAttribute("position");
  for (let i = 0; i < lp.count; i++) lp.setY(i, 0.1 * (1 - (2 * lp.getX(i)) ** 2) * (1 - (2 * lp.getZ(i)) ** 2));
  leaf.computeVertexNormals();
  const topping = (src: string, key: "name" | "phone" | "email" | "body", g: number, count: number, size: number) => {
    const map = keep(loader.load(src));
    map.colorSpace = SRGBColorSpace;
    map.anisotropy = 4;
    const mat = keep(new MeshStandardMaterial({ map, alphaTest: 0.5, roughness: 0.5, side: DoubleSide }));
    return Array.from({ length: count }, (_, i) => {
      const h = (k: number) => ((i * 0.618 + g * 0.271 + k * 0.417) * 7.13) % 1;
      const s = slices[(i * 3 + g * 2) % N];
      const a = s.a + (h(1) - 0.5) * 0.34, rr = 0.52 + h(2) * 0.78;
      const m = new Mesh(leaf, mat);
      m.castShadow = m.receiveShadow = true;
      m.scale.setScalar(size * (0.88 + h(3) * 0.24));
      m.rotation.y = h(4) * 6.28;
      m.visible = false;
      s.m.add(m);
      return { m, key, x: Math.cos(a) * rr, z: -Math.sin(a) * rr, h: 0.13 + g * 0.02, y: spring(4, 120, 12), wait: 0, on: false, spin: h(5) * 5 - 2.5, turn: m.rotation.y };
    });
  };
  const tops = [...topping(o.tops.body, "body", 0, 7, 0.66), ...topping(o.tops.name, "name", 1, 6, 0.62), ...topping(o.tops.phone, "phone", 2, 8, 0.34), ...topping(o.tops.email, "email", 3, 4, 0.66)];

  // wiórki sera: jedna litera wiadomości = jeden wiórek z góry
  const FL = 110;
  const grana = new InstancedMesh(keep(new BoxGeometry(0.1, 0.014, 0.055)), keep(new MeshStandardMaterial({ color: 0xfff0c9, roughness: 0.6 })), FL);
  grana.castShadow = true;
  grana.frustumCulled = false;
  grana.visible = false;
  root.add(grana);
  trash.push(grana);
  const flakes = Array.from({ length: FL }, (_, i) => {
    const h = (k: number) => ((i * 0.7548 + k * 0.5698) * 5.31) % 1;
    const s = slices[Math.floor(h(1) * N)];
    const a = s.a + (h(2) - 0.5) * 0.62, rr = 0.2 + Math.sqrt(h(3)) * 1.25;
    const at = new Matrix4().compose(new Vector3(Math.cos(a) * rr, 0.17 + h(6) * 0.05, -Math.sin(a) * rr), new Quaternion().setFromAxisAngle(new Vector3(h(4) - 0.5, 1.4, h(5) - 0.5).normalize(), h(4) * 6.28), new Vector3(1, 1, 1).multiplyScalar(0.7 + h(5) * 0.7));
    return { s, at, y: 3, v: 0, on: false };
  });
  const gone = new Matrix4().makeScale(0, 0, 0);

  const hinge = spring(0, 105, 12.5);
  const read = spring(0, 16, 8); // lekkie wychylenie kamery do wieka, gdy ktoś pisze
  const hop = spring(0, 130, 9);
  const turn = spring(0, 26, 6.5);
  const drag = spring(0, 60, 13);
  const view = spring(1, 46, 13); // 0 = otwarte, 1 = patrzymy na logo z góry
  let st: BoxState = { mode: "open", name: "", phone: false, email: false, body: "", hint: "", thanks: "" };
  let shake = 0, landed = false, lively = 0, wrote = -9, next = 0, idle = 0;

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
    const text = st.body || (st.name ? "" : st.hint);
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

  const M = new Matrix4(), P = new Vector3(), Q = new Vector3(), V = new Vector3();
  let held = 5;

  const place = () => {
    lid.rotation.x = -hinge.x;
    sticker.visible = st.mode === "sent" && press.x < 2.9;
    sticker.scale.setScalar(Math.max(0.01, press.x));
    sticker.position.y = T + 0.012 + Math.max(0, press.x - 1) * 0.9;
    root.position.y = Math.max(0, hop.x);
    root.rotation.z = shake ? Math.sin(shake * 34) * 0.07 * shake : 0;
    // kamera: z góry na całą pizzę i wieko, a po wysłaniu na logo
    const e = Math.max(0, Math.min(1.05, view.x)), t = read.x;
    const el = 0.8 + e * 0.12 - t * 0.05, D = 13.4 - e * 0.7 - t * 0.35;
    const ly = 1.84 - e * 1.5 + t * 0.06, lz = -0.3 + e * 0.3;
    cam.position.set(0, ly + Math.sin(el) * D, lz + Math.cos(el) * D);
    cam.lookAt(0, ly, lz);
    for (const s of slices) {
      const y = Math.max(0, s.y.x), p = s.pull.x;
      s.m.position.copy(s.dir).multiplyScalar(0.74 * p * p); // najpierw w górę, potem w bok: brzeg nie przechodzi przez ściankę
      s.m.position.y = T + 0.02 + y + Math.max(0, 1.08 * p);
      // kawałek przechyla się wierzchem do patrzącego
      s.m.quaternion.setFromAxisAngle(s.axis, -0.4 * s.dir.z * p * p + y * 0.16);
      s.m.updateMatrix();
    }
    for (const q of tops) {
      q.m.visible = q.on || q.y.x < 3.6;
      q.m.position.set(q.x, q.h + Math.max(0, q.y.x), q.z);
      q.m.rotation.y = q.turn + Math.max(0, q.y.x) * q.spin;
    }
    if (grana.visible) {
      flakes.forEach((f, i) => {
        if (f.on) M.multiplyMatrices(f.s.m.matrix, f.at).setPosition(P.setFromMatrixPosition(M).add(Q.set(0, f.y, 0)));
        grana.setMatrixAt(i, f.on ? M : gone);
      });
      grana.instanceMatrix.needsUpdate = true;
    }
    // ser: od brzegu sąsiada do brzegu wyjętego kawałka
    const s = slices[held];
    for (const c of threads) {
      const p = s.pull.x;
      if (p < 0.03) { c.cut = 0; c.m.visible = false; continue; }
      const half = Math.PI / N;
      const a1 = s.a + c.side * (half + 0.05), a2 = s.a + c.side * (half - 0.07);
      P.set(Math.cos(a1) * c.r, T + 0.15, -Math.sin(a1) * c.r);
      const r2 = Math.max(0.08, c.r + c.slip);
      Q.set(Math.cos(a2) * r2, 0.1, -Math.sin(a2) * r2).applyMatrix4(s.m.matrix);
      V.subVectors(Q, P);
      const len = V.length();
      if (len > c.max && !c.cut) c.cut = 0.001;
      c.m.visible = c.cut < 1;
      const w = c.fat * Math.min(1.15, Math.sqrt(0.42 / Math.max(0.1, len))) * (1 - c.cut) * Math.min(1, Math.max(0, (p - 0.03) / 0.2)); // gdy kawałek wraca, ser wtapia się z powrotem
      // zerwany ser wraca do kawałka
      c.m.position.copy(P).lerp(Q, 0.5 + c.cut * 0.5);
      c.m.quaternion.setFromUnitVectors(UP, V.normalize());
      c.m.scale.set(w, len * (1 - c.cut), w);
    }
  };
  const draw = () => { place(); gl.render(scene, cam); };

  /** Wyciąga kawałek (ten dotknięty albo kolejny z przodu) i po chwili odkłada go na miejsce. */
  let back = 0;
  const FRONT = [5, 6, 4, 7];
  const lift = (n = FRONT[next++ % FRONT.length]) => {
    if (o.reduce || slices[held].pull.x > 0.06) return;
    held = n;
    for (const c of threads) c.cut = 0;
    slices[n].pull.to = 1;
    back = time + 1.7;
    lively = time + 4;
    idle = time + 10;
  };
  /** Otwarcie: wieko, para i pizza, która podskakuje od podmuchu. Całość trwa niecałą sekundę. */
  let burst = 0;
  const land = () => {
    if (landed) return;
    landed = true;
    if (st.mode === "sending" || st.mode === "sent") return;
    hinge.to = OPEN;
    view.to = 0;
    lively = time + 3;
    idle = time + 1.15;
    if (o.reduce) return still();
    hinge.v = 5;
    hop.v = 2.6;
    burst = 1;
    slices.forEach((s, i) => { s.wait = 0.16 + (i % 4) * 0.035; s.y.v = 5.2 + (i % 3) * 0.9; });
  };
  /** Poza ekranem, gdy nikt nic nie pisał, pudełko cicho się zamyka i przy powrocie otwiera się od nowa. */
  const shutQuietly = () => {
    if (!landed || o.reduce || st.mode !== "open" || st.name || st.body || st.phone || st.email) return;
    landed = false;
    back = 0;
    for (const x of [hinge, hop]) { x.x = x.to = 0; x.v = 0; }
    view.x = view.to = 1;
    view.v = 0;
    for (const s of slices) { s.pull.x = s.pull.to = s.pull.v = 0; s.y.x = s.y.v = 0; }
  };

  let raf = 0, seen = false, last = 0, time = 0, tick = 0;
  let from: number | null = null, base = 0;
  /** Słabszy telefon: po pół sekundy zbyt wolnych klatek rysujemy mniej punktów i prostszy cień, zamiast zwalniać. */
  let slow = 0, level = 0;
  const tune = (gap: number) => {
    if (level > 1 || gap > 0.4) return;
    slow = Math.max(0, slow + (gap > 0.026 ? 1 : -0.6));
    if (slow < 14) return;
    slow = 0;
    level++;
    gl.setPixelRatio(level === 1 ? Math.min(1.35, window.devicePixelRatio || 1) : 1);
    sun.shadow.mapSize.set(512, 512);
    sun.shadow.map?.dispose();
    sun.shadow.map = null;
    size();
  };
  const frame = (now: number) => {
    raf = 0;
    // prawdziwy czas, także gdy telefon rysuje 15 klatek na sekundę: ruch ma stałe tempo, tylko mniej klatek
    const gap = (now - last) / 1000 || 0.016;
    const dt = Math.min(0.12, gap);
    last = now;
    time += dt;
    tune(gap);
    const sub = Math.ceil(dt / 0.009);
    for (let k = 0; k < sub; k++) {
      const d = dt / sub;
      hinge.step(d); hop.step(d); turn.step(d); drag.step(d); view.step(d); read.step(d);
      if (st.mode === "sent") press.step(d);
      for (const s of slices) { s.pull.step(d); if (s.wait > 0) s.wait -= d; else s.y.step(d); }
      for (const q of tops) if (q.wait > 0) q.wait -= d; else q.y.step(d);
    }
    if (hinge.x < 0) { hinge.x = 0; hinge.v *= -0.28; } // wieko odbija się od pudełka
    if (hop.x < 0 && hop.v < 0) { hop.x = 0; hop.v *= -0.35; }
    for (const s of [...slices, ...tops]) if (s.y.x < 0) { s.y.x = 0; s.y.v *= -0.25; }
    for (const c of threads) if (c.cut) c.cut = Math.min(1, c.cut + dt * 4.5);
    for (const f of flakes) if (f.on && f.y > 0) { f.v -= 15 * dt; f.y = Math.max(0, f.y + f.v * dt); }
    read.to = st.mode === "open" && time - wrote < 1.4 ? 1 : 0;
    // co jakiś czas kawałek sam się podnosi: od razu widać, że pizzę można dotknąć
    if (landed && st.mode === "open" && from === null && time > idle && time - wrote > 4) lift();
    if (time > back) slices[held].pull.to = 0;
    shake = Math.max(0, shake - dt * 1.5);
    root.rotation.y = -0.16 * (1 - view.x) + Math.sin(time * 0.55) * 0.13 + turn.x + drag.x;
    const hot = hinge.x > 0.5 && landed;
    burst = Math.max(0, burst - dt * 0.7);
    for (const p of steam) {
      p.p = (p.p + dt * (0.2 + burst * 0.75)) % 1;
      p.s.position.set(p.x + Math.sin(time + p.x * 5) * 0.18, 0.5 + p.p * 2.3, p.z - p.p * 0.3);
      p.s.scale.setScalar((0.7 + p.p * 1.5) * (1 + burst * 0.7));
      p.s.material.opacity = hot ? Math.sin(p.p * Math.PI) * (0.32 + burst * 0.45) : p.s.material.opacity * 0.9;
    }
    for (const b of bits) {
      if (!b.m.visible) continue;
      b.v.y -= 11 * dt;
      b.m.position.addScaledVector(b.v, dt);
      b.m.rotation.x += b.w.x * dt; b.m.rotation.y += b.w.y * dt; b.m.rotation.z += b.w.z * dt;
      if (b.m.position.y < -2.5) b.m.visible = false;
    }
    // gdy nic się nie dzieje, pudełko tylko lekko się kołysze: wtedy starcza co druga klatka (bateria)
    const busy = from !== null || time < lively || shake > 0 || bits.some((b) => b.m.visible);
    // strona w ruchu: rysujemy co trzecią klatkę, a cień liczymy tylko wtedy, gdy coś naprawdę się rusza
    const glide = from === null && now - moved < 140;
    tick = (tick + 1) % 6;
    gl.shadowMap.needsUpdate = busy && !glide ? true : tick === 0;
    if (glide ? tick % 3 === 0 : busy || tick % 2 === 0) draw();
    if (seen) raf = requestAnimationFrame(frame);
  };
  const wake = () => { if (!raf && seen && !o.reduce) { last = performance.now(); raf = requestAnimationFrame(frame); } };
  const still = () => { gl.shadowMap.needsUpdate = true; for (const s of [hinge, hop, turn, drag, view, ...slices.map((x) => x.y), ...tops.map((x) => x.y)]) s.snap(); for (const f of flakes) f.y = 0; root.rotation.y = -0.16 * (1 - view.x) + drag.x; draw(); };

  const size = () => {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    gl.setSize(w, h, false);
    cam.aspect = w / h;
    // kadr mieści całe pudełko z otwartym wiekiem i w pionie, i w poziomie
    const need = Math.max(3.36, 2.5 / cam.aspect) * 1.3; // płótno jest o 30% większe od ramki
    cam.fov = (Math.atan(need / 13.4) * 360) / Math.PI;
    cam.updateProjectionMatrix();
    draw();
  };
  const ro = new ResizeObserver(size);
  ro.observe(canvas);
  const io = new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (e.intersectionRatio > 0.3) land(); if (!seen) shutQuietly(); if (seen) wake(); else { cancelAnimationFrame(raf); raf = 0; } }, { threshold: [0, 0.31] });
  io.observe(canvas);

  // obracanie palcem
  const ray = new Raycaster();
  let when = 0, far = 0;
  const dn = (e: PointerEvent) => { from = e.clientX; base = drag.x; when = e.timeStamp; far = 0; if (e.pointerType === "mouse") o.hand.setPointerCapture?.(e.pointerId); };
  const mv = (e: PointerEvent) => { if (from === null) return; far = Math.max(far, Math.abs(e.clientX - from)); drag.x = drag.to = Math.max(-1.5, Math.min(1.5, base + (e.clientX - from) * 0.009)); drag.v = 0; if (o.reduce) still(); };
  const out = (e: PointerEvent) => {
    if (from === null) return;
    from = null;
    drag.to = 0;
    lively = time + 3;
    if (o.reduce) return still();
    if (e.type !== "pointerup" || far > 8 || e.timeStamp - when > 400 || st.mode !== "open" || !landed) return;
    const b = canvas.getBoundingClientRect();
    ray.setFromCamera(new Vector2(((e.clientX - b.left) / b.width) * 2 - 1, 1 - ((e.clientY - b.top) / b.height) * 2), cam);
    const hit = ray.intersectObjects(slices.map((s) => s.m), true)[0]?.object;
    const n = slices.findIndex((s) => s.m === hit || s.m === hit?.parent);
    lift(n < 0 ? undefined : n);
  };
  o.hand.addEventListener("pointerdown", dn);
  o.hand.addEventListener("pointermove", mv);
  o.hand.addEventListener("pointerup", out);
  o.hand.addEventListener("pointercancel", out);

  // programy cieni i tekstury przygotowane zawczasu, po kawałku: pierwsza klatka już nie przycina
  place();
  await gl.compileAsync(scene, cam).catch(() => null);
  for (const t of trash) if ((t as Texture).isTexture && (t as Texture).image) { await breathe(); gl.initTexture(t as Texture); }
  await calm(900);
  gl.shadowMap.needsUpdate = true;
  size();
  gl.shadowMap.autoUpdate = false;

  return {
    set(n) {
      const was = st;
      st = n;
      if (was.name !== n.name || was.body !== n.body || was.hint !== n.hint) write();
      if (was.name !== n.name || was.body !== n.body) wrote = time;
      lively = time + 3;
      const want = { name: Boolean(n.name), phone: n.phone, email: n.email, body: Boolean(n.body) };
      let k = 0;
      for (const q of tops) {
        if (want[q.key] === q.on) continue;
        q.on = want[q.key];
        q.y.to = q.on ? 0 : 4;
        q.wait = k++ * 0.07;
        if (q.on) { q.y.x = 3.2; q.y.v = 0; }
      }
      grana.visible = n.body.length > 0;
      const letters = Math.min(FL, Math.round(n.body.length * 1.1));
      flakes.forEach((f, i) => { const on = i < letters; if (on !== f.on) { f.on = on; f.y = 2.6 + (i % 5) * 0.16; f.v = 0; } });
      if (was.mode !== n.mode) {
        const shut = n.mode === "sending" || n.mode === "sent";
        if (shut) back = 0;
        hinge.to = shut || !landed ? 0 : OPEN;
        view.to = shut || !landed ? 1 : 0;
        if (n.mode === "sent") {
          stamp(n.name, n.thanks);
          press.x = 3;
          press.v = 0;
          press.to = 3;
          setTimeout(() => { press.to = 1; lively = time + 3; if (o.reduce) { press.snap(); still(); } }, o.reduce ? 0 : 950);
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
      window.removeEventListener("scroll", onMove);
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
