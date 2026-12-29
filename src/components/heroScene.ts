import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

/* Computador 3D do hero. O modelo vem do Blender (tools/computador), o vídeo é a
   textura da tela e a rolagem move a câmera: começa de lado, com o computador
   inteiro na mesa, e termina de frente, com a tela grande. O enquadramento é
   calculado para caber na área livre de cada tela, então o mesmo código serve
   para monitor, tablet e celular. */

const PANEL_W = 1.64, PANEL_H = 0.972, PANEL_Y = 0.771;   // medidas do modelo
const TOTAL_H = 1.257;                                    // da mesa ao topo
const FOV = 24;

export interface Frame { cx: number; cy: number; w: number; h: number }  // área em px

export interface HeroSceneOptions {
  canvas: HTMLCanvasElement;
  video: HTMLVideoElement;
  poster: string;
  reduced: boolean;
  onReady: () => void;
  onFail: () => void;
}

export interface HeroScene {
  resize: (width: number, height: number) => void;
  /** desenha no ponto p (0 a 1) da rolagem e devolve os cantos da tela em px */
  render: (p: number, start: Frame, end: Frame, dt: number) => [number, number][] | null;
  point: (x: number, y: number) => void;
  dispose: () => void;
}

const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const mix = THREE.MathUtils.lerp;

export function createHeroScene({ canvas, video, poster, reduced, onReady, onFail }: HeroSceneOptions): HeroScene {
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' });
  renderer.toneMapping = THREE.NoToneMapping;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 60);

  // estúdio escuro: faixas de luz fria que desenham as bordas do monitor
  const studio = new THREE.Scene();
  studio.background = new THREE.Color(0.012, 0.012, 0.014);
  const strip = (x: number, y: number, z: number, w: number, h: number, c: [number, number, number]) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(...c), side: THREE.DoubleSide }));
    m.position.set(x, y, z); m.lookAt(0, 0, 0); studio.add(m);
  };
  strip(-8, 2, 0.5, 4, 8, [15, 16, 17.5]); strip(8, 3, 1, 2, 7, [7, 7.4, 8.2]);
  strip(0, 8, -2, 12, 3, [11, 11.4, 12]); strip(5, 3, 8, 2.4, 4, [0.8, 0.83, 0.9]);
  const pmrem = new THREE.PMREMGenerator(renderer);
  const env = pmrem.fromScene(studio, 0.03).texture;
  studio.traverse(o => { const m = o as THREE.Mesh; if (m.isMesh) { m.geometry.dispose(); (m.material as THREE.Material).dispose(); } });
  scene.environment = env;
  const rim = new THREE.DirectionalLight('#dfe8f5', 5); rim.position.set(-4, 2.4, 1.2); scene.add(rim);

  // vídeo na tela, com a capa enquanto ele não toca
  const setup = <T extends THREE.Texture>(t: T) => { t.colorSpace = THREE.SRGBColorSpace; t.flipY = false; t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; return t; };
  const still = setup(new THREE.TextureLoader().load(poster));
  // atualizada também à mão em render(): requestVideoFrameCallback pode não
  // disparar com o <video> transparente
  const live = setup(new THREE.VideoTexture(video));
  let shown = -1;
  const screenMat = new THREE.MeshPhysicalMaterial({ color: '#000000', roughness: 0.32, specularIntensity: 0.5, emissive: '#ffffff', emissiveMap: still });

  // mesa: superfície escura que some no fundo em degradê
  const desk = new THREE.Mesh(
    new THREE.PlaneGeometry(40, 40).rotateX(-Math.PI / 2),
    new THREE.ShaderMaterial({
      transparent: true, depthWrite: false,
      uniforms: { uAz: { value: 0 } },
      vertexShader: 'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `varying vec3 vP; uniform float uAz;
        void main(){
          float depth = vP.x * sin(uAz) + vP.z * cos(uAz);   // reto para quem olha
          float back = smoothstep(-0.2, -2.3, depth);
          vec3 c = mix(vec3(0.043, 0.043, 0.047), vec3(0.20, 0.20, 0.21), back * back);
          float base = length((vP.xz - vec2(0.0, -0.03)) / vec2(0.46, 0.34));
          c *= mix(0.45, 1.0, smoothstep(0.6, 1.5, base));
          float a = 1.0 - smoothstep(-1.5, -2.7, depth);
          gl_FragColor = vec4(c * a, a);
        }`,
      premultipliedAlpha: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    }),
  );
  scene.add(desk);

  const head = new THREE.Group();
  scene.add(head);
  let screen: THREE.Mesh | null = null, disposed = false;

  new GLTFLoader().load('/computador/computador.glb', g => {
    if (disposed) return;
    [...g.scene.children].forEach(o => {
      if (o.name === 'Suporte') { scene.add(o); return; }
      const pivot = o.position.clone();
      o.position.set(0, 0, 0); head.position.copy(pivot);
      head.add(o);
      if (o.name === 'Tela') {
        screen = o as THREE.Mesh; screen.material = screenMat;
      }
    });
    scene.traverse(o => {
      const m = (o as THREE.Mesh).material as THREE.MeshStandardMaterial | undefined;
      if (m?.name === 'Ember') { m.emissive.set('#ff6436'); m.emissiveIntensity = 0.75; m.color.set('#000'); }
      if (m?.name === 'Led') { m.emissive.set('#dfe8ff'); m.emissiveIntensity = 1; }
    });
    onReady();
  }, undefined, () => { if (!disposed) onFail(); });

  let W = 1, H = 1;
  const mouse = new THREE.Vector2(), swing = new THREE.Vector2(), vel = new THREE.Vector2();
  const target = new THREE.Vector3(), v = new THREE.Vector3();
  const tan = Math.tan(THREE.MathUtils.degToRad(FOV / 2));
  // distância para um objeto w x h (unidades) caber na área f (px)
  const fit = (w: number, h: number, f: Frame) => Math.max((w * H) / f.w, (h * H) / f.h) / (2 * tan);

  return {
    resize(width, height) {
      W = width; H = height;
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, W > 1900 ? 1.5 : 2));
      renderer.setSize(W, H, false);
      camera.aspect = W / H;
    },
    point(x, y) { mouse.set(x, y); },
    render(p, start, end, dt) {
      if (!screen) return null;
      if (video.readyState >= 2 && video.currentTime !== shown) {
        if (shown < 0) {
          screenMat.emissiveMap = live; screenMat.needsUpdate = true;   // recompila com a conversão de cor do vídeo
        }
        shown = video.currentTime; live.needsUpdate = true;
      }
      const turn = ease(Math.min(p / 0.92, 1)), zoom = ease(p);
      // o painel acompanha o mouse girando na articulação, com inércia
      if (!reduced) {
        const h = Math.min(dt, 0.05);
        vel.x += ((mouse.x * 0.16 - swing.x) * 42 - vel.x * 8) * h; vel.y += ((mouse.y * 0.05 - swing.y) * 42 - vel.y * 8) * h;
        swing.addScaledVector(vel, h);
      }
      head.rotation.set(swing.y, swing.x, 0);

      const az = THREE.MathUtils.degToRad(mix(-34, 0, turn)), el = THREE.MathUtils.degToRad(mix(4.2, 5.2, turn));
      const d = Math.exp(mix(Math.log(fit(PANEL_W * 0.94, TOTAL_H * 1.02, start)), Math.log(fit(PANEL_W, PANEL_H, end) + 0.03), zoom));
      target.set(0, mix(TOTAL_H / 2, PANEL_Y, zoom), 0);
      camera.position.set(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el)).multiplyScalar(d).add(target);
      camera.lookAt(target);
      desk.material.uniforms.uAz.value = az;
      // leva o alvo para o centro da área livre sem distorcer a perspectiva
      camera.setViewOffset(W, H, W / 2 - mix(start.cx, end.cx, zoom), H / 2 - mix(start.cy, end.cy, zoom), W, H);
      renderer.render(scene, camera);

      const box = screen.geometry.boundingBox ?? (screen.geometry.computeBoundingBox(), screen.geometry.boundingBox!);
      return ([[box.min.x, box.max.y], [box.max.x, box.max.y], [box.max.x, box.min.y], [box.min.x, box.min.y]] as const).map(([x, y]) => {
        v.set(x, y, box.max.z).applyMatrix4(screen!.matrixWorld).project(camera);
        return [(v.x + 1) / 2 * W, (1 - v.y) / 2 * H] as [number, number];
      });
    },
    dispose() {
      disposed = true;
      scene.traverse(o => { const m = o as THREE.Mesh; if (m.isMesh) { m.geometry.dispose(); ([] as THREE.Material[]).concat(m.material).forEach(x => x.dispose()); } });
      [still, live, env].forEach(t => t.dispose()); pmrem.dispose(); renderer.dispose();
    },
  };
}
