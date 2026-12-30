import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

/* Crachá 3D da seção Sobre. O modelo vem do Blender (tools/cracha) e a física é
   uma simulação de Verlet: o cordão são duas fitas presas acima da tela, e o
   cartão são quatro pontos ligados por distâncias fixas, então ele balança,
   gira e torce como um objeto de verdade. Dá para empurrar passando o mouse,
   puxar segurando e virar com um clique. No celular ele também sente a
   gravidade do aparelho: inclinar faz pender, sacudir joga o crachá. */

const W = 1.6, H = 2.2625;       // cartão, nas unidades do Blender
const SLOT_Y = H / 2 - 0.15;     // rasgo onde o clipe passa
const CLIP = 0.735;              // do rasgo até a presilha das fitas
const SEG = 14;                  // pontos por fita
const STRAP_W = 0.27;
const DT = 1 / 120;

type V3 = THREE.Vector3;
interface P { p: V3; o: V3; w: number }  // posição, posição anterior, massa inversa
interface Link { a: P; b: P; d: number; rope?: boolean }

export interface BadgeOptions {
  canvas: HTMLCanvasElement;
  section: HTMLElement;
  slot: HTMLElement;             // área do layout onde o crachá descansa
  reduced: boolean;
  onReady: () => void;
  onFail: () => void;            // mostra a imagem no lugar
}

export interface Badge {
  dispose: () => void;
  /* liga o sensor do celular; onSensor avisa que ele responde, onShake a primeira sacudida */
  listenMotion: (onSensor: () => void, onShake: () => void) => void;
  /* o toque caiu no crachá? Usado para pedir a permissão do sensor, sem virar o cartão */
  tapped: (e: MouseEvent) => boolean;
}

export function createBadge({ canvas, section, slot, reduced, onReady, onFail }: BadgeOptions): Badge {
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' });
  renderer.toneMapping = THREE.NoToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.VSMShadowMap;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(22, 1, 0.5, 100);
  const pmrem = new THREE.PMREMGenerator(renderer);
  // estúdio escuro com três painéis de luz: o preto continua preto e o reflexo
  // só passa pelo cartão quando ele gira
  const studio = new THREE.Scene();
  studio.background = new THREE.Color(0.015, 0.015, 0.018);
  const panel = (x: number, y: number, z: number, w: number, h: number, power: number) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(power, power, power), side: THREE.DoubleSide }));
    m.position.set(x, y, z); m.lookAt(0, 0, 0); studio.add(m);
  };
  panel(-7, 3, 5, 2.4, 9, 7); panel(7.5, 1, 3, 1.6, 9, 5); panel(0, 9, 2, 9, 3, 5); panel(1, -8, 4, 8, 2, 1.2);
  const env = pmrem.fromScene(studio, 0.02).texture;
  studio.traverse(o => { const m = o as THREE.Mesh; if (m.isMesh) { m.geometry.dispose(); (m.material as THREE.Material).dispose(); } });
  scene.environment = env;

  const key = new THREE.DirectionalLight('#ffffff', 1.5);
  key.castShadow = true;
  key.shadow.mapSize.set(512, 512);
  key.shadow.radius = 14;
  key.shadow.blurSamples = 25;
  key.shadow.bias = -0.0006;
  scene.add(key, key.target);

  const wall = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), new THREE.ShadowMaterial({ color: '#2a1a14', opacity: 0.13 }));
  wall.position.z = -1;
  wall.receiveShadow = true;
  scene.add(wall);

  // ── pontos ──────────────────────────────────────────────────────────────
  const mk = (w: number): P => ({ p: new THREE.Vector3(), o: new THREE.Vector3(), w });
  const straps: P[][] = [0, 1].map(() => Array.from({ length: SEG }, (_, i) => mk(i === 0 ? 0 : 6)));
  const crimp = mk(3);
  straps.forEach(s => { s[SEG - 1] = crimp; });
  const corners = [mk(1), mk(1), mk(1), mk(1)];   // TL, TR, BL, BR
  const [TL, TR, BL, BR] = corners;
  const all = [...straps[0].slice(0, -1), ...straps[1].slice(0, -1), crimp, ...corners];
  const links: Link[] = [];
  let restX = 0, restY = 0, ropeLen = 3, topY = 0;

  // pesos bilineares de um ponto (u,v) do cartão nos quatro cantos
  const weights = (x: number, y: number) => {
    const u = x / W + 0.5, v = y / H + 0.5;
    return [(1 - u) * v, u * v, (1 - u) * (1 - v), u * (1 - v)];
  };
  const slotW = weights(0, SLOT_Y);
  const at = (ws: number[], out: V3) => {
    out.set(0, 0, 0);
    corners.forEach((c, i) => out.addScaledVector(c.p, ws[i]));
    return out;
  };

  const t1 = new THREE.Vector3(), t2 = new THREE.Vector3(), t3 = new THREE.Vector3();
  const solve = (l: Link) => {
    t1.subVectors(l.b.p, l.a.p);
    const d = t1.length() || 1e-6;
    if (l.rope && d <= l.d) return;              // fita só puxa, não empurra
    const w = l.a.w + l.b.w;
    if (!w) return;
    t1.multiplyScalar((d - l.d) / d / w);
    l.a.p.addScaledVector(t1, l.a.w);
    l.b.p.addScaledVector(t1, -l.b.w);
  };
  // move um ponto do cartão na direção de "delta" repartindo entre os cantos
  const pushAt = (ws: number[], delta: V3) => {
    const s = ws.reduce((n, w) => n + w * w, 0);
    corners.forEach((c, i) => c.p.addScaledVector(delta, ws[i] / s));
  };

  // ── layout: o canvas cobre a seção inteira ───────────────────────────────
  let px = 100, width = 1, height = 1;           // px = pixels por unidade
  const place = (drop: boolean) => {
    const y0 = drop ? topY + 1.3 : restY;
    const tilt = drop ? 0.3 : 0;
    const set = (q: P, x: number, y: number, z: number) => { q.p.set(x, y, z); q.o.copy(q.p); };
    set(TL, restX - W / 2 + tilt, y0 + H / 2, 0); set(TR, restX + W / 2 + tilt, y0 + H / 2, 0);
    set(BL, restX - W / 2 + tilt * 1.6, y0 - H / 2, 0); set(BR, restX + W / 2 + tilt * 1.6, y0 - H / 2, 0);
    set(crimp, restX + tilt, y0 + SLOT_Y + CLIP, 0);
    straps.forEach((s, k) => s.forEach((q, i) => {
      if (q === crimp) return;
      const t = i / (SEG - 1), ax = restX + (k ? 0.55 : -0.55);
      set(q, ax + (crimp.p.x - ax) * t, topY + (crimp.p.y - topY) * t, (k ? -0.06 : 0.02) * (1 - t));
    }));
  };
  const layout = () => {
    const r = section.getBoundingClientRect(), s = slot.getBoundingClientRect();
    width = r.width; height = r.height;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, width > 1600 ? 1.5 : 2));
    renderer.setSize(width, height, false);
    px = Math.min(s.height * 0.72 / H, s.width * 0.72 / W);
    camera.aspect = width / height;
    camera.position.set(0, 0, height / px / 2 / Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)));
    camera.updateProjectionMatrix();
    restX = (s.left - r.left + s.width / 2 - width / 2) / px;
    restY = (height / 2 - (s.top - r.top + s.height * 0.585)) / px;
    topY = height / 2 / px + 0.5;
    ropeLen = Math.hypot(topY - (restY + SLOT_Y + CLIP), 0.55);
    links.length = 0;
    straps.forEach(st => { for (let i = 1; i < SEG; i++) links.push({ a: st[i - 1], b: st[i], d: ropeLen / (SEG - 1), rope: true }); });
    const dg = Math.hypot(W, H);
    links.push({ a: TL, b: TR, d: W }, { a: BL, b: BR, d: W }, { a: TL, b: BL, d: H }, { a: TR, b: BR, d: H }, { a: TL, b: BR, d: dg }, { a: TR, b: BL, d: dg });
    key.position.set(restX - 1.6, restY + 3, 9);
    key.target.position.set(restX, restY, 0);
    const c = key.shadow.camera; c.left = c.bottom = -6; c.right = c.top = 6; c.near = 1; c.far = 20; c.updateProjectionMatrix();
  };

  // ── peças ───────────────────────────────────────────────────────────────
  const card = new THREE.Group(), clip = new THREE.Group();
  scene.add(card, clip);
  const tl = new THREE.TextureLoader();
  const tex = (u: string) => {
    const t = tl.load(u); t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = renderer.capabilities.getMaxAnisotropy(); return t;
  };
  const front = tex('/cracha/frente.webp'), back = tex('/cracha/verso.webp'), band = tex('/cracha/fita.webp');
  front.flipY = back.flipY = false;              // UV do glTF
  band.wrapS = THREE.RepeatWrapping;
  const print = (map: THREE.Texture) => new THREE.MeshPhysicalMaterial({
    // parte da cor vem da própria arte, para bater com o laranja do site
    map, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: 0.5,
    roughness: 0.55, specularIntensity: 0.35, clearcoat: 0.6, clearcoatRoughness: 0.14,
  });
  // verso da fita com a estampa invertida, para o texto não aparecer espelhado
  const bandBack = band.clone(); bandBack.wrapT = THREE.RepeatWrapping; bandBack.repeat.y = -1;
  const strapMats = [[band, THREE.BackSide], [bandBack, THREE.FrontSide]].map(([map, side]) => new THREE.MeshStandardMaterial({
    map: map as THREE.Texture, side: side as THREE.Side, roughness: 0.85, emissive: '#ffffff', emissiveMap: map as THREE.Texture, emissiveIntensity: 0.4,
  }));
  const strapGeo = straps.map(() => {
    const g = new THREE.BufferGeometry(), n = (SEG - 1) * 4 + 1;
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 6), 3));
    g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 4), 2));
    const idx: number[] = [];
    for (let i = 0; i < n - 1; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    g.setIndex(idx);
    strapMats.forEach(mt => { const m = new THREE.Mesh(g, mt); m.frustumCulled = false; m.castShadow = true; scene.add(m); });
    return g;
  });

  const X = new THREE.Vector3(), Y = new THREE.Vector3(), Z = new THREE.Vector3(), M = new THREE.Matrix4();
  const curves = straps.map(s => new THREE.CatmullRomCurve3(s.map(q => q.p), false, 'centripetal'));
  const twist = [0, 0];
  const sync = () => {
    // cartão
    X.subVectors(TR.p, TL.p).add(t1.subVectors(BR.p, BL.p)).normalize();
    Y.subVectors(TL.p, BL.p).add(t1.subVectors(TR.p, BR.p));
    Y.addScaledVector(X, -Y.dot(X)).normalize();
    Z.crossVectors(X, Y);
    M.makeBasis(X, Y, Z); card.quaternion.setFromRotationMatrix(M);
    card.position.copy(TL.p).add(TR.p).add(BL.p).add(BR.p).multiplyScalar(0.25);
    // clipe: aponta do rasgo para a presilha
    at(slotW, t2);
    Y.subVectors(crimp.p, t2).normalize();
    t3.copy(X).addScaledVector(Y, -X.dot(Y)).normalize();
    Z.crossVectors(t3, Y);
    M.makeBasis(t3, Y, Z); clip.quaternion.setFromRotationMatrix(M); clip.position.copy(t2);
    const cx = t3.clone(), n = Z.clone();
    // fitas
    curves.forEach((c, k) => {
      // torção total da fita, distribuída ao longo dela
      c.getTangent(1, t2);
      X.set(1, 0, 0).addScaledVector(t2, -t2.x).normalize();
      t3.copy(cx).addScaledVector(t2, -cx.dot(t2)).normalize();
      let tw = Math.atan2(t1.crossVectors(X, t3).dot(t2), X.dot(t3));
      tw += Math.round((twist[k] - tw) / (Math.PI * 2)) * Math.PI * 2;
      if (Math.abs(tw) > Math.PI * 1.5) tw -= Math.sign(tw) * Math.PI * 2;
      twist[k] = tw;
      const pos = strapGeo[k].attributes.position as THREE.BufferAttribute, uv = strapGeo[k].attributes.uv as THREE.BufferAttribute;
      const cnt = pos.count / 2;
      for (let i = 0; i < cnt; i++) {
        const t = i / (cnt - 1);
        c.getPoint(t, t1); c.getTangent(t, t2);
        X.set(1, 0, 0).addScaledVector(t2, -t2.x).normalize();
        X.applyAxisAngle(t2, tw * t * t * (3 - 2 * t)).multiplyScalar(STRAP_W / 2);
        t1.addScaledVector(n, (k ? -0.022 : 0.022) * t);
        pos.setXYZ(i * 2, t1.x - X.x, t1.y - X.y, t1.z - X.z);
        pos.setXYZ(i * 2 + 1, t1.x + X.x, t1.y + X.y, t1.z + X.z);
        const u = (t * ropeLen) / (STRAP_W * 12);
        uv.setXY(i * 2, u, 0); uv.setXY(i * 2 + 1, u, 1);
      }
      pos.needsUpdate = uv.needsUpdate = true;
      strapGeo[k].computeVertexNormals();
    });
  };

  // ── interação ───────────────────────────────────────────────────────────
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), plane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
  const local = new THREE.Vector3(), target = new THREE.Vector3(), prev = new THREE.Vector3(), cur = new THREE.Vector3();
  let grab: number[] | null = null, moved = 0, face = 1, last = 0, hover = false;
  const wind = new THREE.Vector2();
  let flippedAt = -1e4;
  const hit = (e: MouseEvent) => {
    const r = canvas.getBoundingClientRect();
    ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2);
    ray.setFromCamera(ndc, camera);
    // plano do próprio cartão
    t1.set(0, 0, 1).applyQuaternion(card.quaternion);
    plane.setFromNormalAndCoplanarPoint(t1, card.position);
    if (!ray.ray.intersectPlane(plane, t2)) return null;
    card.updateMatrixWorld();
    local.copy(t2); card.worldToLocal(local);
    return Math.abs(local.x) < W / 2 + 0.05 && Math.abs(local.y) < H / 2 + 0.05 ? t2 : null;
  };
  const onDrag = (e: PointerEvent, z: number) => {
    const r = canvas.getBoundingClientRect();
    ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2);
    ray.setFromCamera(ndc, camera);
    plane.set(t1.set(0, 0, 1), -z);
    ray.ray.intersectPlane(plane, cur);
    return cur;
  };
  const cursor = (c: string) => { section.style.cursor = c; };
  const down = (e: PointerEvent) => {
    if (e.button || !hit(e)) return;
    grab = weights(THREE.MathUtils.clamp(local.x, -W / 2, W / 2), THREE.MathUtils.clamp(local.y, -H / 2, H / 2));
    target.copy(onDrag(e, 0.35)); moved = 0; prev.copy(target);
    cursor('grabbing');
    if (e.pointerType !== 'touch') e.preventDefault();
    wake();
  };
  const move = (e: PointerEvent) => {
    if (grab) {
      target.copy(onDrag(e, 0.35));
      moved += target.distanceTo(prev); prev.copy(target);
      return;
    }
    if (e.pointerType === 'touch') return;
    const now = performance.now(), h = hit(e), p = onDrag(e, 0);
    if (h) {
      // passar o mouse empurra o cartão no ponto tocado
      const dt = Math.max(now - last, 8) / 1000;
      if (hover && now - last < 120) {
        const ws = weights(local.x, local.y);
        t3.subVectors(p, prev).multiplyScalar(1 / dt).clampLength(0, 14).multiplyScalar(DT * 0.09);
        t3.z = -Math.abs(t3.x) * 0.55;
        const s = ws.reduce((n, w) => n + w * w, 0);
        corners.forEach((c, i) => c.o.addScaledVector(t3, -ws[i] / s));
      }
      wake();
    }
    if (!!h !== hover) { hover = !!h; cursor(hover ? 'grab' : ''); }
    prev.copy(p); last = now;
    wind.set(ndc.x - (restX * px * 2) / width, ndc.y - (restY * px * 2) / height);
  };
  const up = () => {
    if (!grab) return;
    if (moved < 0.06) { face *= -1; flippedAt = performance.now(); }   // clique: mostra o outro lado
    grab = null; cursor(hover ? 'grab' : '');
  };
  // o arraste não pode selecionar texto nem abrir links que estejam atrás do crachá
  const block = (e: Event) => { if (grab) e.preventDefault(); };
  section.addEventListener('pointerdown', down);
  window.addEventListener('pointermove', move, { passive: true });
  window.addEventListener('pointerup', up);
  window.addEventListener('pointercancel', up);
  section.addEventListener('dragstart', block);
  section.addEventListener('selectstart', block);

  // ── movimento do celular ────────────────────────────────────────────────
  // O sensor mede a força que segura o aparelho; o contrário dela é o peso que o
  // crachá sente. A parte lenta é a inclinação, a parte rápida é a sacudida.
  const tiltNow = new THREE.Vector3(), jolt = new THREE.Vector3(), felt = new THREE.Vector3(), pull = new THREE.Vector3();
  let restZ = 0, sensing = false, shaken = false, sensorCb = () => {}, shakeCb = () => {};
  // o iPhone entrega os eixos com o sinal trocado em relação ao padrão
  const apple = /iP(hone|ad|od)/.test(navigator.userAgent) || (/Mac/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
  const onMotion = (e: DeviceMotionEvent) => {
    const g = e.accelerationIncludingGravity;
    if (!g || g.x === null || g.y === null || g.z === null) return;
    const s = apple ? 1 : -1;
    const ang = THREE.MathUtils.degToRad(screen.orientation?.angle ?? (window as { orientation?: number }).orientation ?? 0);
    const c = Math.cos(ang), n = Math.sin(ang);
    felt.set(g.x * c - g.y * n, g.x * n + g.y * c, g.z).multiplyScalar(s);
    if (!sensing) { sensing = true; tiltNow.copy(felt); restZ = felt.z; sensorCb(); }
    tiltNow.lerp(felt, 0.07);
    restZ += (felt.z - restZ) * 0.008;            // cada pessoa segura num ângulo: ele vira o normal
    jolt.subVectors(felt, tiltNow);
    if (jolt.length() < 0.7) jolt.set(0, 0, 0);   // tremor da mão
    else if (!shaken && visible && jolt.length() > 7) { shaken = true; shakeCb(); }
  };
  const feel = () => {
    pull.set(
      THREE.MathUtils.clamp(tiltNow.x * 0.6, -4, 4),
      0,
      THREE.MathUtils.clamp((tiltNow.z - restZ) * 0.8, -5, 5),
    ).addScaledVector(t1.copy(jolt).multiplyScalar(3.4).clampLength(0, 80), 1).multiplyScalar(DT * DT);
    for (const q of all) if (q.w) q.p.add(pull);
    // a sacudida nunca é reta: um lado do cartão recebe mais e ele torce
    const tw = THREE.MathUtils.clamp(jolt.x * 1.6, -24, 24) * DT * DT;
    TR.p.z += tw; BR.p.z += tw; TL.p.z -= tw; BL.p.z -= tw;
    jolt.multiplyScalar(0.97);                    // se o sensor parar, a força some
    if (grab) return;
    // as bordas da tela seguram o crachá, como se ele batesse nelas
    const mx = Math.max(0.25, width / 2 / px - W * 0.36);
    const cx = (TL.p.x + TR.p.x + BL.p.x + BR.p.x) / 4 - restX, cy = (TL.p.y + TR.p.y + BL.p.y + BR.p.y) / 4 - restY;
    const ex = cx - THREE.MathUtils.clamp(cx, -mx, mx), ey = Math.max(0, cy - 0.55);
    if (ex || ey) for (const q of corners) { q.p.x -= ex * 0.09; q.p.y -= ey * 0.09; }
  };

  // ── passo da simulação ──────────────────────────────────────────────────
  let time = 0, scrollV = 0, lastScroll = window.scrollY;
  const step = () => {
    time += DT;
    const drag = grab ? 0.985 : 0.9925;
    for (const q of all) {
      if (!q.w) continue;
      t1.subVectors(q.p, q.o).multiplyScalar(drag).clampLength(0, 0.12);
      q.o.copy(q.p);
      q.p.add(t1);
      q.p.y -= 13 * DT * DT;
      if (!reduced) q.p.x += Math.sin(time * 0.9 + q.p.y * 0.25) * 0.11 * DT * DT;   // brisa
    }
    if (sensing) feel();
    // rolar a página balança o crachá
    if (scrollV) for (const c of corners) { c.p.y += scrollV * 0.00001; c.p.z += Math.abs(scrollV) * 0.000006; }
    // o cordão resiste à torção: volta para a frente (ou para o verso, depois do clique)
    X.subVectors(TR.p, TL.p).normalize();
    const look = grab || reduced ? 0 : THREE.MathUtils.clamp(wind.x, -1, 1) * 0.35;
    let a = Math.atan2(-X.z, X.x) - (face > 0 ? 0 : Math.PI) - look;
    a = Math.atan2(Math.sin(a), Math.cos(a));
    const tq = a * 5.2 * DT * DT;
    Z.crossVectors(X, t1.set(0, 1, 0)).normalize();
    [TL, BL].forEach(c => c.p.addScaledVector(Z, -tq)); [TR, BR].forEach(c => c.p.addScaledVector(Z, tq));
    // atrito da torção
    t2.subVectors(TR.p, TR.o).sub(t3.subVectors(TL.p, TL.o));
    const spin = t2.dot(Z) * 0.012;
    [TL, BL].forEach(c => c.p.addScaledVector(Z, spin)); [TR, BR].forEach(c => c.p.addScaledVector(Z, -spin));

    for (let k = 0; k < 14; k++) {
      for (const l of links) solve(l);
      // clipe: distância fixa entre a presilha e o rasgo
      at(slotW, t2); t1.subVectors(t2, crimp.p);
      const d = t1.length() || 1e-6, s = slotW.reduce((n, w) => n + w * w, 0), w = crimp.w + s;
      t1.multiplyScalar((d - CLIP) / d / w);
      crimp.p.addScaledVector(t1, crimp.w);
      corners.forEach((c, i) => c.p.addScaledVector(t1, -slotW[i]));
      if (grab) { at(grab, t2); t3.subVectors(target, t2).multiplyScalar(0.10); pushAt(grab, t3); }
      for (const c of corners) if (c.p.z < -0.72) c.p.z = -0.72;   // parede
    }
  };

  // ── laço: só roda com a seção na tela ───────────────────────────────────
  let raf = 0, visible = false, ready = false, acc = 0, lastT = 0, disposed = false;
  const frame = (now: number) => {
    raf = 0;
    if (!visible || !ready || disposed) return;
    const dt = Math.min((now - (lastT || now)) / 1000, 0.05); lastT = now; acc += dt;
    const sy = window.scrollY; scrollV = THREE.MathUtils.clamp(sy - lastScroll, -80, 80); lastScroll = sy;
    if (reduced) scrollV = 0;
    while (acc >= DT) { step(); acc -= DT; }
    sync(); renderer.render(scene, camera);
    raf = requestAnimationFrame(frame);
  };
  function wake() { if (!raf && visible && ready) { lastT = 0; raf = requestAnimationFrame(frame); } }
  let entered = false;
  const io = new IntersectionObserver(([e]) => {
    visible = e.isIntersecting;
    if (visible) { lastScroll = window.scrollY; wake(); }
  });
  const enter = new IntersectionObserver(([e]) => {
    if (!e.isIntersecting || entered) return;
    entered = true; enter.disconnect();
    // já está pendurado desde o primeiro pixel; só ganha um balanço ao entrar
    if (ready && !reduced) for (const c of [BL, BR]) c.o.x += 0.02;
  }, { threshold: 0.2 });
  const ro = new ResizeObserver(() => {
    const ox = restX, oy = restY, op = px; layout();
    if (Math.abs(ox - restX) + Math.abs(oy - restY) + Math.abs(op - px) / 100 > 0.02) place(false);
    else { straps.forEach((s, k) => { s[0].p.set(restX + (k ? 0.55 : -0.55), topY, k ? -0.06 : 0.02); s[0].o.copy(s[0].p); }); }
    if (ready) { sync(); renderer.render(scene, camera); }
  });

  layout(); place(false);
  new GLTFLoader().load('/cracha/cracha.glb', g => {
    if (disposed) return;
    const mats: Record<string, THREE.Material> = { Frente: print(front), Verso: print(back) };
    [...g.scene.children].forEach(o => {
      o.traverse(m => {
        const mesh = m as THREE.Mesh;
        if (!mesh.isMesh) return;
        mesh.castShadow = true;
        const mm = mesh.material as THREE.MeshStandardMaterial;
        if (mats[mm.name]) mesh.material = mats[mm.name];
        else if (mm.name.startsWith('Metal')) mm.envMapIntensity = 1.4;
      });
      (o.name === 'Clipe' ? clip : card).add(o);
    });
    ready = true;
    // se a pessoa chegou antes do carregamento terminar, ele entra caindo do topo
    place(entered && !reduced);
    sync(); renderer.compile(scene, camera); renderer.render(scene, camera);
    onReady(); wake();
  }, undefined, () => { if (!disposed) onFail(); });
  io.observe(section); enter.observe(section); ro.observe(section);

  const listenMotion = (onSensor: () => void, onShake: () => void) => {
    if (reduced || disposed) return;
    sensorCb = onSensor; shakeCb = onShake;
    window.addEventListener('devicemotion', onMotion);
  };

  const tapped = (e: MouseEvent) => {
    const recent = performance.now() - flippedAt < 500;
    if (!recent && !hit(e)) return false;
    if (recent) { face *= -1; flippedAt = -1e4; }
    return true;
  };

  const dispose = () => {
    window.removeEventListener('devicemotion', onMotion);
    disposed = true; cancelAnimationFrame(raf); io.disconnect(); enter.disconnect(); ro.disconnect();
    section.removeEventListener('pointerdown', down);
    window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up); window.removeEventListener('pointercancel', up);
    section.removeEventListener('dragstart', block); section.removeEventListener('selectstart', block);
    scene.traverse(o => {
      const m = o as THREE.Mesh; if (!m.isMesh) return;
      m.geometry.dispose(); ([] as THREE.Material[]).concat(m.material).forEach(x => x.dispose());
    });
    [front, back, band, bandBack, env].forEach(t => t.dispose()); pmrem.dispose(); renderer.dispose();
  };
  return { dispose, listenMotion, tapped };
}
