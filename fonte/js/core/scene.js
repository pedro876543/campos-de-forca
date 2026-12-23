import { THREE, lerp } from './util.js';
import { gfxWantsNativeAA } from '../render/graficos.js'; // Atualização 5

// Iluminação por período. Interpolada suavemente quando muda.
export const TIME_PRESETS = {
  dia: { top: '#3f7fd6', mid: '#8fbdf0', bottom: '#f3e3c8', sun: '#fff1d6', sunI: 2.6, sunDir: [-0.5, 0.85, -0.35],
    hemiSky: '#cfe3ff', hemiGround: '#6a5a48', hemiI: 1.25, fog: '#c9d8ee', fogNear: 70, fogFar: 280, janelas: 0.15, postes: 0, estrelas: 0, exp: 1.0 },
  entardecer: { top: '#2a1d5e', mid: '#c0608a', bottom: '#ffb07a', sun: '#ffb38a', sunI: 2.0, sunDir: [-0.7, 0.35, -0.4],
    hemiSky: '#a99cff', hemiGround: '#5a3a3a', hemiI: 1.0, fog: '#7a5a86', fogNear: 50, fogFar: 230, janelas: 0.6, postes: 0.5, estrelas: 0.15, exp: 1.05 },
  apagao: { top: '#04040f', mid: '#12102a', bottom: '#2a1f4a', sun: '#7f8fff', sunI: 0.75, sunDir: [0.4, 0.8, 0.3],
    hemiSky: '#4c4c9a', hemiGround: '#140f20', hemiI: 0.62, fog: '#0f0d22', fogNear: 30, fogFar: 170, janelas: 0, postes: 0, estrelas: 1, exp: 1.2 },
  noite: { top: '#080a26', mid: '#1c1a4a', bottom: '#4a3478', sun: '#9aa8ff', sunI: 0.85, sunDir: [0.4, 0.8, 0.3],
    hemiSky: '#5a5aa8', hemiGround: '#1a1428', hemiI: 0.7, fog: '#1a1636', fogNear: 40, fogFar: 200, janelas: 1, postes: 1, estrelas: 0.8, exp: 1.15 },
};

export class Stage {
  constructor(canvas) {
    const r = this.renderer = new THREE.WebGLRenderer({ canvas, antialias: gfxWantsNativeAA(), powerPreference: 'high-performance' });
    r.setPixelRatio(Math.min(devicePixelRatio || 1, 1.75));
    r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap;
    r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.1;
    r.outputColorSpace = THREE.SRGBColorSpace;

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(60, 1, 0.1, 600);
    this.scene.fog = new THREE.Fog(0x7a5a86, 50, 230);

    this.hemi = new THREE.HemisphereLight(0xa99cff, 0x5a3a3a, 1); this.scene.add(this.hemi);
    const sun = this.sun = new THREE.DirectionalLight(0xffb38a, 2);
    sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
    const sc = sun.shadow.camera; sc.left = -45; sc.right = 45; sc.top = 45; sc.bottom = -45; sc.near = 1; sc.far = 200;
    sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.03;
    this.scene.add(sun); this.scene.add(sun.target);

    // Céu em degradê com estrelas
    this.skyU = { top: { value: new THREE.Color() }, mid: { value: new THREE.Color() }, bottom: { value: new THREE.Color() }, stars: { value: 0 }, time: { value: 0 } };
    const sky = new THREE.Mesh(new THREE.SphereGeometry(400, 32, 16), new THREE.ShaderMaterial({
      uniforms: this.skyU, side: THREE.BackSide, depthWrite: false, fog: false,
      vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
      fragmentShader: `uniform vec3 top; uniform vec3 mid; uniform vec3 bottom; uniform float stars; uniform float time; varying vec3 vP;
        float h(vec3 p){ return fract(sin(dot(p, vec3(12.9898,78.233,37.719))) * 43758.5453); }
        void main(){ float y = vP.y;
          vec3 c = y > 0.12 ? mix(mid, top, smoothstep(0.12, 0.7, y)) : mix(bottom, mid, smoothstep(-0.1, 0.12, y));
          vec3 cell = floor(vP * 260.0); float s = step(0.9965, h(cell)) * smoothstep(0.05, 0.4, y);
          s *= 0.6 + 0.4 * sin(time * 2.0 + h(cell + 1.0) * 40.0);
          gl_FragColor = vec4(c + vec3(s * stars), 1.0); }`,
    }));
    sky.renderOrder = -1; this.sky = sky; this.scene.add(sky);

    // Lua
    const moon = this.moon = new THREE.Mesh(new THREE.CircleGeometry(9, 32), new THREE.MeshBasicMaterial({ color: 0xf2ecff, fog: false, transparent: true }));
    moon.position.set(120, 150, 200); moon.lookAt(0, 0, 0); this.scene.add(moon);

    this.current = { ...TIME_PRESETS.entardecer };
    this.target = TIME_PRESETS.entardecer;
    this.cb = { janelas: () => {}, postes: () => {} };
    this.apply(1);
    this.resize();
    addEventListener('resize', () => this.resize());
  }

  setTime(name, instant = false) { this.target = TIME_PRESETS[name] || TIME_PRESETS.noite; this.timeName = name; if (instant) this.apply(1); }

  apply(k) {
    const c = this.current, t = this.target;
    for (const key of ['sunI', 'hemiI', 'fogNear', 'fogFar', 'janelas', 'postes', 'estrelas', 'exp']) c[key] = lerp(c[key], t[key], k);
    const col = (a, b) => new THREE.Color(a).lerp(new THREE.Color(b), k);
    for (const key of ['top', 'mid', 'bottom', 'sun', 'hemiSky', 'hemiGround', 'fog']) c[key] = '#' + col(c[key], t[key]).getHexString();
    c.sunDir = c.sunDir.map((v, i) => lerp(v, t.sunDir[i], k));
    this.skyU.top.value.set(c.top); this.skyU.mid.value.set(c.mid); this.skyU.bottom.value.set(c.bottom); this.skyU.stars.value = c.estrelas;
    this.sun.color.set(c.sun); this.sun.intensity = c.sunI;
    this.hemi.color.set(c.hemiSky); this.hemi.groundColor.set(c.hemiGround); this.hemi.intensity = c.hemiI;
    this.scene.fog.color.set(c.fog); this.scene.fog.near = c.fogNear; this.scene.fog.far = c.fogFar;
    this.renderer.toneMappingExposure = c.exp;
    this.moon.material.opacity = Math.min(1, c.estrelas + 0.2);
    this.cb.janelas(c.janelas); this.cb.postes(c.postes);
  }

  update(dt, focus, time) {
    this.apply(Math.min(1, dt * 1.6));
    this.skyU.time.value = time;
    const d = this.current.sunDir;
    this.sun.position.set(focus.x + d[0] * 80, focus.y + d[1] * 80, focus.z + d[2] * 80);
    this.sun.target.position.copy(focus);
    this.sky.position.copy(this.camera.position);
  }

  resize() {
    const w = innerWidth, h = innerHeight;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h; this.camera.fov = (this.baseFov ?? 60) + (w < h ? 12 : 0); this.camera.updateProjectionMatrix();
  }
  render() { this.renderer.render(this.scene, this.camera); }
}
