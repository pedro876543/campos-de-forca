import { THREE } from '../core/util.js';
import { toon, glow } from '../core/fx.js';
import { toonK, GFX_RIGS } from '../render/graficos.js'; // Atualização 5
// Atualização 5: geometrias compartilhadas entre personagens
const G_CACHE = new Map();
function gCached(k, f) { let g = G_CACHE.get(k); if (!g) { g = f(); g.userData.shared = true; G_CACHE.set(k, g); } return g; }

const G = {
  cap: (r, l) => gCached('c' + r + ',' + l, () => new THREE.CapsuleGeometry(r, l, 6, 12)),
  sph: (r, w = 20, h = 14) => gCached('s' + r + ',' + w + ',' + h, () => new THREE.SphereGeometry(r, w, h)),
  box: (x, y, z) => gCached('b' + x + ',' + y + ',' + z, () => new THREE.BoxGeometry(x, y, z)),
};

function mesh(geo, mat, x = 0, y = 0, z = 0, parent) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = false;
  parent?.add(m);
  return m;
}

// Personagem estilizado com cabeça grande e membros arredondados.
export function buildCharacter(v) {
  const root = new THREE.Group();
  const body = new THREE.Group(); root.add(body);
  const s = v.altura ?? 1;
  body.scale.setScalar(s);
  const skin = toonK('pele', v.pele), top = toonK('tecido', v.blusa), pants = toonK('tecido', v.calca), shoe = toonK('borracha', v.tenis), hair = toonK('cabelo', v.cabelo);

  const hips = new THREE.Group(); hips.position.y = 0.86; body.add(hips);
  const mkLeg = (x) => {
    const g = new THREE.Group(); g.position.set(x, 0, 0); hips.add(g);
    mesh(G.cap(0.105, 0.5), pants, 0, -0.38, 0, g);
    mesh(G.box(0.2, 0.12, 0.32), shoe, 0, -0.8, 0.05, g);
    return g;
  };
  const legL = mkLeg(0.13), legR = mkLeg(-0.13);

  const torso = new THREE.Group(); torso.position.y = 0.86; body.add(torso);
  const chest = mesh(G.cap(0.25, 0.32), top, 0, 0.3, 0, torso); chest.scale.set(1.05, 1, 0.72);
  if (v.avental) { const a = mesh(G.box(0.4, 0.5, 0.05), toon(v.avental), 0, 0.2, 0.19, torso); a.castShadow = false; }
  if (v.destaque) {
    const stripe = mesh(G.box(0.06, 0.42, 0.04), glow(v.destaque, 1.4), 0.1, 0.33, 0.185, torso); stripe.castShadow = false;
    const stripe2 = mesh(G.box(0.06, 0.42, 0.04), glow(v.destaque, 1.4), -0.1, 0.33, 0.185, torso); stripe2.castShadow = false;
  }
  const mkArm = (x) => {
    const g = new THREE.Group(); g.position.set(x, 0.55, 0); torso.add(g);
    mesh(G.cap(0.075, 0.42), top, 0, -0.26, 0, g);
    mesh(G.sph(0.075, 10, 8), skin, 0, -0.55, 0, g);
    return g;
  };
  const armL = mkArm(0.33), armR = mkArm(-0.33);

  const head = new THREE.Group(); head.position.y = 0.86 + 0.84; body.add(head);
  mesh(G.cap(0.05, 0.08), skin, 0, -0.12, 0, head);
  const skull = mesh(G.sph(0.25, 24, 18), skin, 0, 0.06, 0, head); skull.scale.set(1, 1.05, 0.95);
  const eyeMat = toon('#1a1222');
  const white = new THREE.MeshBasicMaterial({ color: 0xffffff });
  [0.085, -0.085].forEach(x => {
    const e = mesh(G.sph(0.042, 12, 10), eyeMat, x, 0.06, 0.215, head); e.scale.set(0.85, 1.25, 0.5); e.castShadow = false;
    const gl = mesh(G.sph(0.013, 6, 6), white, x + 0.012, 0.085, 0.235, head); gl.castShadow = false;
  });
  const brow = toon(v.cabelo);
  [0.085, -0.085].forEach(x => { const b = mesh(G.box(0.08, 0.016, 0.02), brow, x, 0.15, 0.225, head); b.castShadow = false; });
  const mouth = mesh(G.box(0.06, 0.012, 0.02), toon('#7a3b3b'), 0, -0.06, 0.225, head); mouth.castShadow = false;

  switch (v.estiloCabelo) {
    case 'curto': {
      const c = mesh(new THREE.SphereGeometry(0.27, 22, 16, 0, Math.PI * 2, 0, Math.PI * 0.42), hair, 0, 0.08, -0.03, head); c.scale.set(1.02, 1, 1.02);
      const nape = mesh(G.sph(0.27, 20, 14), hair, 0, 0.02, -0.07, head); nape.scale.set(1.04, 0.82, 0.85);
      const fringe = mesh(G.box(0.42, 0.1, 0.12), hair, 0.03, 0.24, 0.17, head); fringe.rotation.z = -0.18;
      const side = mesh(G.box(0.1, 0.24, 0.2), hair, 0.22, 0.04, 0.02, head); side.rotation.z = 0.08;
      mesh(G.box(0.1, 0.22, 0.2), hair, -0.22, 0.04, 0.02, head);
      break;
    }
    case 'coque':
      mesh(new THREE.SphereGeometry(0.265, 22, 16, 0, Math.PI * 2, 0, Math.PI * 0.42), hair, 0, 0.08, -0.02, head);
      mesh(G.sph(0.12), hair, 0, 0.3, -0.18, head);
      break;
    case 'cacheado':
      for (let i = 0; i < 14; i++) {
        const a = (i / 14) * Math.PI * 2, r = 0.2;
        mesh(G.sph(0.1, 10, 8), hair, Math.cos(a) * r, 0.24 + Math.sin(i * 2.3) * 0.03, Math.sin(a) * r - 0.03, head);
      }
      mesh(G.sph(0.17), hair, 0, 0.3, -0.03, head);
      break;
    case 'tranca':
      mesh(new THREE.SphereGeometry(0.265, 22, 16, 0, Math.PI * 2, 0, Math.PI * 0.42), hair, 0, 0.08, -0.02, head);
      [0.18, -0.18].forEach(x => { const t = mesh(G.cap(0.06, 0.3), hair, x, -0.12, -0.12, head); t.rotation.x = 0.2; });
      break;
    case 'longo': {
      mesh(new THREE.SphereGeometry(0.27, 22, 16, 0, Math.PI * 2, 0, Math.PI * 0.42), hair, 0, 0.08, -0.02, head);
      const back = mesh(G.box(0.48, 0.55, 0.14), hair, 0, -0.12, -0.17, head); back.castShadow = true;
      break;
    }
    // Atualização 7: penteados da personalização da Violeta
    case 'rabo': {
      mesh(new THREE.SphereGeometry(0.27, 22, 16, 0, Math.PI * 2, 0, Math.PI * 0.42), hair, 0, 0.08, -0.02, head);
      mesh(G.sph(0.08), hair, 0, 0.2, -0.24, head);
      const tail = mesh(G.cap(0.07, 0.28), hair, 0, 0.02, -0.3, head); tail.rotation.x = 0.35;
      const fr = mesh(G.box(0.4, 0.08, 0.1), hair, 0, 0.25, 0.17, head); fr.rotation.z = 0.1;
      break;
    }
    case 'lateral': {
      const c = mesh(new THREE.SphereGeometry(0.27, 22, 16, 0, Math.PI * 2, 0, Math.PI * 0.45), hair, 0, 0.08, -0.02, head); c.scale.set(1.03, 1, 1.03);
      const sw = mesh(G.box(0.46, 0.12, 0.14), hair, 0.05, 0.22, 0.16, head); sw.rotation.z = -0.35;
      const lock = mesh(G.box(0.12, 0.42, 0.16), hair, 0.22, -0.06, 0.04, head); lock.rotation.z = 0.05;
      mesh(G.box(0.06, 0.16, 0.18), hair, -0.23, 0.06, 0.0, head);
      break;
    }
    case 'careca':
    default:
      [0.22, -0.22].forEach(x => mesh(G.box(0.06, 0.12, 0.2), hair, x, 0.02, -0.02, head));
      break;
  }
  if (v.capuz) {
    const hood = mesh(new THREE.TorusGeometry(0.2, 0.08, 8, 16, Math.PI * 1.2), top, 0, 0.68, -0.15, torso);
    hood.rotation.set(0.5, 0, Math.PI * -0.1 + Math.PI * 1.1);
  }
  if (v.oculos) {
    const fr = toon('#222');
    [0.09, -0.09].forEach(x => { const r = mesh(new THREE.TorusGeometry(0.06, 0.012, 6, 14), fr, x, 0.06, 0.235, head); r.castShadow = false; });
    mesh(G.box(0.06, 0.012, 0.012), fr, 0, 0.07, 0.24, head);
  }

  // Atualização 7: roupas e acessórios rígidos, presos às partes animadas (não deformam o modelo)
  if (v.jaqueta) {
    const jm = toon(v.jaqueta);
    const jk = mesh(G.cap(0.262, 0.3), jm, 0, 0.3, -0.01, torso); jk.scale.set(1.08, 1.02, 0.66);
    const col = mesh(new THREE.TorusGeometry(0.16, 0.05, 6, 14, Math.PI), jm, 0, 0.62, 0.02, torso); col.rotation.set(-1.2, 0, 0);
    [armL, armR].forEach(a => mesh(G.cap(0.082, 0.2), jm, 0, -0.16, 0, a));
  }
  if (v.colete) {
    const cm = toon(v.colete);
    const vest = mesh(G.box(0.44, 0.38, 0.32), cm, 0, 0.34, 0, torso); vest.castShadow = true;
    mesh(G.box(0.46, 0.06, 0.34), toon('#1a1a22'), 0, 0.06, 0, torso);
    [0.1, -0.1].forEach(x => mesh(G.box(0.1, 0.1, 0.05), toon('#2b2f3d'), x, 0.3, 0.18, torso));
    if (v.destaqueColete) [0.18, -0.18].forEach(x => { const l = mesh(G.box(0.03, 0.3, 0.02), glow(v.destaqueColete, 1.5), x, 0.36, 0.165, torso); l.castShadow = false; });
  }
  if (v.joelheiras) [legL, legR].forEach(l => mesh(G.box(0.15, 0.12, 0.08), toon(v.joelheiras), 0, -0.42, 0.09, l));
  if (v.luvas) [armL, armR].forEach(a => mesh(G.sph(0.085, 10, 8), toon(v.luvas), 0, -0.55, 0, a));
  if (v.bone) {
    const bm = toon(v.bone);
    mesh(new THREE.SphereGeometry(0.275, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.4), bm, 0, 0.1, -0.02, head);
    const aba = mesh(G.box(0.3, 0.025, 0.2), bm, 0, 0.19, 0.24, head); aba.rotation.x = -0.12;
  }
  if (v.fones) {
    const fm = toon(v.fones);
    const arc = mesh(new THREE.TorusGeometry(0.28, 0.022, 6, 18, Math.PI), fm, 0, 0.08, -0.01, head); arc.castShadow = false;
    [0.27, -0.27].forEach(x => { const e = mesh(G.sph(0.075, 10, 8), fm, x, 0.04, 0, head); e.scale.set(0.6, 1, 1); });
  }
  if (v.mascara) { const mk = mesh(G.box(0.46, 0.08, 0.06), toon(v.mascara), 0, 0.07, 0.21, head); mk.castShadow = false; }
  if (v.cachecol) {
    const sc = toon(v.cachecol);
    const r = mesh(new THREE.TorusGeometry(0.15, 0.06, 8, 16), sc, 0, 0.6, 0, torso); r.rotation.x = Math.PI / 2;
    const tail = mesh(G.box(0.08, 0.25, 0.04), sc, 0.08, 0.42, 0.17, torso); tail.rotation.z = 0.1;
  }
  if (v.mochila) {
    const mm = toon(v.mochila);
    mesh(G.box(0.34, 0.38, 0.16), mm, 0, 0.32, -0.25, torso);
    mesh(G.box(0.26, 0.14, 0.05), toon('#2a2433'), 0, 0.22, -0.34, torso);
  }
  if (v.brinco) [0.245, -0.245].forEach(x => { const b = mesh(G.sph(0.022, 8, 6), glow(v.brinco, 1.6), x, -0.06, 0.02, head); b.castShadow = false; });

  // Sombra de contato (barata e bonita no estilo cartoon)
  const blob = new THREE.Mesh(new THREE.CircleGeometry(0.42, 20), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.28, depthWrite: false }));
  blob.rotation.x = -Math.PI / 2; blob.position.y = 0.03; root.add(blob);

  const meshes = []; body.traverse(o => { if (o.isMesh) meshes.push(o); });
  const rig = { root, body, legL, legR, armL, armR, torso, head, meshes, blob, phase: Math.random() * 6, cast: 0, s };
  GFX_RIGS.add(rig);
  return rig;
}

// Animação procedural: andar, correr, pular, conjurar.
export function animateCharacter(rig, dt, { speed = 0, grounded = true, crouch = false, cast = 0, scared = false, t = 0 }) {
  const moving = speed > 0.2;
  rig.phase += dt * (moving ? 3 + speed * 1.35 : 1.6);
  const p = rig.phase;
  const amp = moving ? Math.min(0.9, 0.25 + speed * 0.09) : 0;
  if (!grounded) {
    rig.legL.rotation.x = -0.6; rig.legR.rotation.x = 0.35;
    rig.armL.rotation.x = -0.4; rig.armR.rotation.x = 0.5;
    rig.armL.rotation.z = 0.5; rig.armR.rotation.z = -0.5;
  } else {
    rig.legL.rotation.x = Math.sin(p) * amp; rig.legR.rotation.x = -Math.sin(p) * amp;
    rig.armL.rotation.x = -Math.sin(p) * amp * 0.8; rig.armR.rotation.x = Math.sin(p) * amp * 0.8;
    rig.armL.rotation.z = 0.08; rig.armR.rotation.z = -0.08;
  }
  const bob = moving && grounded ? Math.abs(Math.sin(p)) * 0.06 : Math.sin(p) * 0.012;
  rig.body.position.y = bob - (crouch ? 0.25 : 0);
  rig.torso.rotation.x = moving ? Math.min(0.25, speed * 0.03) : 0;
  if (scared) { rig.body.position.y = -0.3; rig.armL.rotation.x = rig.armR.rotation.x = -2.4; rig.armL.rotation.z = 0.4; rig.armR.rotation.z = -0.4; rig.head.rotation.x = 0.3; }
  else rig.head.rotation.x = 0;
  if (cast > 0) { rig.armR.rotation.x = -1.5; rig.armL.rotation.x = -1.3; rig.armR.rotation.z = 0.2; rig.armL.rotation.z = -0.2; }
}

export function buildDrone() {
  const g = new THREE.Group();
  const shell = toonK('armadura', '#1d2230'), dark = toonK('armadura', '#0e1018');
  const core = mesh(G.sph(0.45, 20, 14), shell, 0, 0, 0, g); core.scale.set(1, 0.65, 1);
  const ringMat = glow('#4ff7e6', 1.2);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.58, 0.04, 8, 32), ringMat); ring.rotation.x = Math.PI / 2; g.add(ring);
  const eyeMat = glow('#ff3d6e', 1.6);
  const eye = mesh(G.sph(0.13, 14, 10), eyeMat, 0, -0.02, 0.38, g); eye.castShadow = false;
  const rotors = [];
  for (let i = 0; i < 4; i++) {
    const a = i / 4 * Math.PI * 2 + Math.PI / 4;
    const arm = mesh(G.box(0.7, 0.05, 0.08), dark, Math.cos(a) * 0.5, 0.12, Math.sin(a) * 0.5, g); arm.rotation.y = -a;
    const rot = mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.02, 14), new THREE.MeshBasicMaterial({ color: 0x8ab4c9, transparent: true, opacity: 0.35 }), Math.cos(a) * 0.82, 0.18, Math.sin(a) * 0.82, g);
    rotors.push(rot);
  }
  const light = mesh(G.sph(0.05, 8, 6), glow('#4ff7e6', 2), 0, 0.32, 0, g);
  return { root: g, eye, eyeMat, ring, rotors, light, meshes: [core] };
}

export function buildAgent() {
  const rig = buildCharacter({ pele: '#c39a7a', cabelo: '#111', estiloCabelo: 'careca', blusa: '#1b1e29', calca: '#14161f', tenis: '#0a0a0f', altura: 1.08 });
  const helmet = mesh(G.sph(0.29, 20, 14), toonK('armadura', '#252a38'), 0, 0.08, 0, rig.head); helmet.scale.set(1, 1.02, 1.02);
  const visorMat = glow('#4ff7e6', 1.3);
  const visor = mesh(G.box(0.42, 0.09, 0.1), visorMat, 0, 0.07, 0.24, rig.head); visor.castShadow = false;
  const vest = mesh(G.box(0.46, 0.18, 0.4), toonK('armadura', '#2c3140'), 0, 0.45, 0, rig.torso);
  const baton = mesh(G.cap(0.035, 0.5), toonK('armadura', '#333'), 0, -0.62, 0.15, rig.armR); baton.rotation.x = 1.2;
  const tip = mesh(G.sph(0.05, 8, 6), glow('#4ff7e6', 2), 0, -0.68, 0.42, rig.armR); tip.castShadow = false;
  rig.visorMat = visorMat;
  return rig;
}

export function buildCat() {
  const g = new THREE.Group();
  const fur = toon('#ff9a3c'), white = toon('#fff4e6');
  const body = mesh(G.cap(0.16, 0.36), fur, 0, 0.22, 0, g); body.rotation.x = Math.PI / 2;
  const head = mesh(G.sph(0.16), fur, 0, 0.36, 0.3, g);
  mesh(G.sph(0.09), white, 0, 0.31, 0.42, g);
  [0.08, -0.08].forEach(x => { const e = mesh(new THREE.ConeGeometry(0.06, 0.12, 4), fur, x, 0.52, 0.28, g); e.rotation.z = x > 0 ? -0.2 : 0.2; });
  [0.06, -0.06].forEach(x => mesh(G.sph(0.022, 8, 6), toon('#1a1a1a'), x, 0.39, 0.45, g));
  const tail = mesh(G.cap(0.04, 0.4), fur, 0, 0.4, -0.35, g); tail.rotation.x = -0.6;
  [[0.09, 0.18], [-0.09, 0.18], [0.09, -0.18], [-0.09, -0.18]].forEach(([x, z]) => mesh(G.cap(0.04, 0.12), fur, x, 0.07, z, g));
  return { root: g, tail, head };
}

// ===================== Atualização 4: modelos dos novos inimigos e do chefe =====================
// Todos partem do mesmo personagem estilizado (buildCharacter/buildAgent) para manter a direção visual.
function visor(rig, color, w = 0.42) {
  const m = glow(color, 1.3);
  const v = mesh(G.box(w, 0.09, 0.1), m, 0, 0.07, 0.24, rig.head); v.castShadow = false;
  rig.visorMat = m; rig.visorBase = new THREE.Color(color);
  return v;
}
function helmet(rig, color) { const h = mesh(G.sph(0.29, 20, 14), toonK('armadura', color), 0, 0.08, 0, rig.head); h.scale.set(1, 1.02, 1.02); return h; }

export function buildEnemyModel(kind) {
  switch (kind) {
    case 'soldado': {
      const rig = buildCharacter({ pele: '#a8765a', cabelo: '#111', estiloCabelo: 'careca', blusa: '#2a1d26', calca: '#1a1418', tenis: '#0a0a0f', altura: 1.1 });
      helmet(rig, '#3a2630'); visor(rig, '#ff6b8b');
      mesh(G.box(0.5, 0.22, 0.42), toonK('armadura', '#4a2f3a'), 0, 0.42, 0, rig.torso);
      [0.28, -0.28].forEach(x => mesh(G.sph(0.12, 12, 8), toonK('armadura', '#4a2f3a'), x, 0.62, 0, rig.torso));
      // escudo de choque no braço esquerdo
      const shield = new THREE.Group(); shield.position.set(0.05, -0.42, 0.22); rig.armL.add(shield);
      mesh(G.box(0.08, 0.72, 0.5), toonK('armadura', '#2b2f3d'), 0, 0, 0, shield).rotation.y = Math.PI / 2;
      const sg = glow('#ff6b8b', 1.2);
      mesh(G.box(0.02, 0.6, 0.06), sg, 0, 0, 0.27, shield).rotation.y = 0;
      rig.shieldGlow = sg;
      const baton = mesh(G.cap(0.035, 0.55), toonK('armadura', '#333'), 0, -0.62, 0.15, rig.armR); baton.rotation.x = 1.2;
      const tipM = glow('#ff6b8b', 2); mesh(G.sph(0.06, 8, 6), tipM, 0, -0.7, 0.44, rig.armR).castShadow = false;
      rig.weaponMat = tipM; rig.weaponBase = new THREE.Color('#ff6b8b');
      return rig;
    }
    case 'atirador': {
      const rig = buildCharacter({ pele: '#c49276', cabelo: '#1a1a1a', estiloCabelo: 'careca', blusa: '#1e2230', calca: '#181a24', tenis: '#0a0a0f', altura: 1.02, capuz: true });
      helmet(rig, '#242838'); visor(rig, '#ff7ad9', 0.18).position.x = 0.08;
      const rifle = new THREE.Group(); rifle.position.set(0, -0.5, 0.1); rig.armR.add(rifle);
      mesh(G.box(0.07, 0.09, 0.95), toonK('armadura', '#2a2d38'), 0, 0, 0.32, rifle);
      mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.5, 8), toonK('armadura', '#15171e'), 0, 0.02, 0.98, rifle).rotation.x = Math.PI / 2;
      const scope = glow('#ff7ad9', 1.6); mesh(G.box(0.05, 0.05, 0.22), scope, 0, 0.09, 0.3, rifle).castShadow = false;
      const muzzle = new THREE.Object3D(); muzzle.position.set(0, 0.02, 1.25); rifle.add(muzzle);
      rig.weaponMat = scope; rig.weaponBase = new THREE.Color('#ff7ad9'); rig.muzzle = muzzle;
      // mochila com propulsor (salta para lugares altos)
      mesh(G.box(0.34, 0.4, 0.18), toonK('armadura', '#2a2d38'), 0, 0.32, -0.26, rig.torso);
      const jet = glow('#ff7ad9', 1.4); [0.1, -0.1].forEach(x => mesh(new THREE.CylinderGeometry(0.05, 0.07, 0.12, 8), jet, x, 0.08, -0.3, rig.torso).castShadow = false);
      rig.jetMat = jet;
      return rig;
    }
    case 'contencao': {
      const rig = buildCharacter({ pele: '#8d5c45', cabelo: '#111', estiloCabelo: 'careca', blusa: '#3a3520', calca: '#24221a', tenis: '#0a0a0f', altura: 1.06 });
      helmet(rig, '#4a4325'); visor(rig, '#ffd23f');
      // faixas de alerta e lançador de dispositivos
      const hz = toonK('armadura', '#ffd23f'); [0.18, 0.02].forEach(y => mesh(G.box(0.52, 0.05, 0.44), hz, 0, y + 0.3, 0, rig.torso));
      const pack = mesh(G.box(0.42, 0.46, 0.26), toonK('armadura', '#2f2c1e'), 0, 0.34, -0.28, rig.torso); pack.castShadow = true;
      const coreM = glow('#ffd23f', 1.6);
      [[0.12, 0.45], [-0.12, 0.45], [0, 0.25]].forEach(([x, y]) => mesh(G.sph(0.06, 10, 8), coreM, x, y, -0.42, rig.torso).castShadow = false);
      const launcher = mesh(new THREE.CylinderGeometry(0.08, 0.1, 0.45, 10), toonK('armadura', '#2f2c1e'), 0, -0.58, 0.12, rig.armR); launcher.rotation.x = 1.4;
      rig.weaponMat = coreM; rig.weaponBase = new THREE.Color('#ffd23f');
      return rig;
    }
    case 'cacador': {
      const rig = buildCharacter({ pele: '#b07c5e', cabelo: '#2a1a12', estiloCabelo: 'curto', blusa: '#26201c', calca: '#1b1714', tenis: '#0a0a0f', altura: 1.04, capuz: true });
      // óculos de rastreio com três lentes
      const gm = glow('#ff9a3c', 1.8);
      [0.09, -0.09].forEach(x => mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.08, 10), gm, x, 0.06, 0.24, rig.head).rotation.x = Math.PI / 2);
      mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.1, 10), gm, 0, 0.17, 0.23, rig.head).rotation.x = Math.PI / 2;
      rig.visorMat = gm; rig.visorBase = new THREE.Color('#ff9a3c');
      // capa rasgada e garras de energia
      const cape = mesh(G.box(0.5, 0.75, 0.04), toonK('armadura', '#1a1512'), 0, 0.15, -0.22, rig.torso); cape.rotation.x = 0.12;
      const clawM = glow('#ff9a3c', 1.8);
      [rig.armL, rig.armR].forEach(a => [-0.04, 0, 0.04].forEach(x => { const c = mesh(new THREE.ConeGeometry(0.02, 0.22, 5), clawM, x, -0.68, 0.06, a); c.rotation.x = Math.PI; c.castShadow = false; }));
      // antena do scanner nas costas
      mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.5, 6), toonK('armadura', '#333'), 0.15, 0.75, -0.2, rig.torso);
      const scan = glow('#ff9a3c', 2); mesh(G.sph(0.05, 8, 6), scan, 0.15, 1.02, -0.2, rig.torso).castShadow = false;
      rig.weaponMat = clawM; rig.weaponBase = new THREE.Color('#ff9a3c'); rig.scanMat = scan;
      return rig;
    }
    case 'pesado': {
      const rig = buildCharacter({ pele: '#7a5240', cabelo: '#111', estiloCabelo: 'careca', blusa: '#2c2622', calca: '#1f1b18', tenis: '#0a0a0f', altura: 1.45 });
      helmet(rig, '#3b332c'); visor(rig, '#ff8a4c', 0.3);
      const plate = toonK('armadura', '#4b4038');
      const chest = mesh(G.box(0.7, 0.5, 0.5), plate, 0, 0.36, 0.02, rig.torso); chest.castShadow = true;
      [0.36, -0.36].forEach(x => { const p = mesh(G.sph(0.2, 14, 10), plate, x, 0.6, 0, rig.torso); p.scale.set(1.2, 0.8, 1.1); });
      [rig.legL, rig.legR].forEach(l => mesh(G.box(0.24, 0.3, 0.26), plate, 0, -0.42, 0.03, l));
      // martelo de impacto
      const ham = new THREE.Group(); ham.position.set(0, -0.6, 0.1); rig.armR.add(ham);
      mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.8, 8), toonK('armadura', '#222'), 0, 0, 0.3, ham).rotation.x = Math.PI / 2;
      mesh(G.box(0.36, 0.28, 0.3), plate, 0, 0, 0.75, ham);
      const hg = glow('#ff8a4c', 1.6); mesh(G.box(0.38, 0.06, 0.32), hg, 0, 0, 0.75, ham).castShadow = false;
      // reator nas costas
      const rx = glow('#ff8a4c', 2); mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.5, 12), rx, 0, 0.42, -0.32, rig.torso).castShadow = false;
      rig.weaponMat = hg; rig.weaponBase = new THREE.Color('#ff8a4c'); rig.coreMat = rx;
      return rig;
    }
    case 'boss': return buildBoss();
    default: return buildAgent();
  }
}

// Chefe VX-9 "Ressonância": unidade experimental com anel detector de campos de força nas costas.
export function buildBoss() {
  const rig = buildCharacter({ pele: '#2b3142', cabelo: '#111', estiloCabelo: 'careca', blusa: '#1a1f2c', calca: '#141823', tenis: '#0a0d14', altura: 1.75 });
  const armor = toonK('armadura', '#2f3648'), dark = toonK('armadura', '#151a25');
  // cabeça: elmo liso com visor em V
  const hm = mesh(G.sph(0.3, 24, 16), armor, 0, 0.08, 0, rig.head); hm.scale.set(1, 1.08, 1.05);
  const coreMat = glow('#4ff7e6', 2);
  const v1 = mesh(G.box(0.22, 0.05, 0.08), coreMat, 0.08, 0.08, 0.26, rig.head); v1.rotation.z = -0.35; v1.castShadow = false;
  const v2 = mesh(G.box(0.22, 0.05, 0.08), coreMat, -0.08, 0.08, 0.26, rig.head); v2.rotation.z = 0.35; v2.castShadow = false;
  rig.visorMat = coreMat; rig.visorBase = new THREE.Color('#4ff7e6');
  // tronco blindado com núcleo
  mesh(G.box(0.66, 0.52, 0.46), armor, 0, 0.36, 0, rig.torso);
  const core = mesh(G.sph(0.11, 16, 12), coreMat, 0, 0.42, 0.24, rig.torso); core.castShadow = false;
  [0.38, -0.38].forEach(x => { const p = mesh(new THREE.ConeGeometry(0.2, 0.32, 6), armor, x, 0.66, 0, rig.torso); p.rotation.z = x > 0 ? -0.5 : 0.5; });
  // lâminas nos antebraços
  const bladeMat = glow('#4ff7e6', 1.5);
  [rig.armL, rig.armR].forEach(a => {
    mesh(G.box(0.16, 0.3, 0.16), dark, 0, -0.42, 0, a);
    const b = mesh(G.box(0.03, 0.7, 0.12), bladeMat, 0, -0.65, 0.1, a); b.rotation.x = 0.25; b.castShadow = false;
  });
  // anel detector nas costas
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.05, 8, 40), coreMat); ring.position.set(0, 0.55, -0.42); rig.torso.add(ring);
  const ring2 = new THREE.Mesh(new THREE.TorusGeometry(0.4, 0.025, 6, 32), bladeMat); ring2.position.set(0, 0.55, -0.44); rig.torso.add(ring2);
  [rig.legL, rig.legR].forEach(l => mesh(G.box(0.24, 0.34, 0.28), armor, 0, -0.4, 0.03, l));
  rig.weaponMat = bladeMat; rig.weaponBase = new THREE.Color('#4ff7e6');
  rig.coreMat = coreMat; rig.ring = ring; rig.ring2 = ring2; rig.coreMesh = core;
  return rig;
}
