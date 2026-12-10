import * as THREE from 'three';

// the one light sprite both portals use: a soft dot drawn once into a canvas, because a
// sprite map is the whole difference between "light" and "square pixels"
let dot = null;
function dotTexture() {
  if (dot || typeof document === 'undefined') return dot;     // node: no canvas, plain dots
  const c = document.createElement('canvas');
  c.width = c.height = 32;
  const g = c.getContext('2d');
  const r = g.createRadialGradient(16, 16, 0, 16, 16, 16);
  r.addColorStop(0, 'rgba(255,255,255,1)');
  r.addColorStop(0.35, 'rgba(200,245,255,0.7)');
  r.addColorStop(1, 'rgba(160,225,255,0)');
  g.fillStyle = r;
  g.fillRect(0, 0, 32, 32);
  dot = new THREE.CanvasTexture(c);
  dot.colorSpace = THREE.SRGBColorSpace;
  return dot;
}

// a portal: three rings of light turning against each other, plus dots of light climbing
// out of it. flat = lying in the ground (the meadow's circle), otherwise it stands up
// (the island's doorway). tick() is called every frame; nothing here uses a shader.
export function portalGlow(color = 0x9fefff, { r = 2.2, n = 18, flat = true, h = 2.6 } = {}) {
  const group = new THREE.Group();
  const rings = [0.52, 0.76, 1].map((f, k) => {
    const m = new THREE.Mesh(new THREE.TorusGeometry(r * f, 0.045, 3, 28),
      new THREE.MeshBasicMaterial({ color, transparent: true,      // one colour: white rings clip to
        opacity: 0.1, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
    if (flat) { m.rotation.x = -Math.PI / 2; m.position.y = 0.03 * (k + 1); }
    group.add(m);
    return m;
  });

  // the surface of the portal: without it the rings float in nothing
  const plate = new THREE.Mesh(new THREE.CircleGeometry(r * 0.94, 26),
    new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0, depthWrite: false,
      side: THREE.DoubleSide, blending: THREE.AdditiveBlending }));
  if (flat) { plate.rotation.x = -Math.PI / 2; plate.position.y = 0.02; }
  group.add(plate);

  // standing portals glow against nothing. The meadow's plate lies on opaque ground, so
  // additive light over it reads as a pool; the island's hangs in front of trees and the
  // same light reads as a hole you can see the forest through. One flat disc of the
  // portal's own colour, darkened, gives the swirl a surface of its own — same object,
  // same effect, at any orientation.
  if (!flat) {
    const back = new THREE.Mesh(new THREE.CircleGeometry(r * 0.94, 26),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(0.16),
        side: THREE.DoubleSide }));
    back.position.z = -0.02;
    group.add(back);
  }

  const geo = new THREE.BufferGeometry();
  const pos = new Float32Array(n * 3), col = new Float32Array(n * 3), ph = [];
  for (let i = 0; i < n; i++) { ph.push(i / n); pos[i * 3 + 1] = -50; }
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const pts = new THREE.Points(geo, new THREE.PointsMaterial({ size: 0.32, map: dotTexture(),
    vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
  group.add(pts);

  const c = new THREE.Color(color);
  return {
    group,
    // open: fast, bright, dots climbing a spiral. shut: a slow glow so it reads as waiting.
    tick(t, open = true) {
      rings.forEach((m, k) => {
        m.rotation.z = t * (k % 2 ? -1 : 1) * (open ? 1 + k * 0.6 : 0.15);
        m.material.opacity += ((open ? 0.26 : 0.06) - m.material.opacity) * 0.05;
      });
      plate.material.opacity += ((open ? 0.17 : 0.03) - plate.material.opacity) * 0.05;
      for (let i = 0; i < n; i++) {
        const p = (t * 0.22 + ph[i]) % 1;                      // 0 at the rim, 1 at the top
        const a = p * Math.PI * 2 * 1.3 + ph[i] * 7;
        const rr = r * 0.62 * (1 - p * 0.55);
        pos[i * 3] = Math.cos(a) * rr;
        pos[i * 3 + 1] = p * h * (open ? 1 : 0.2);
        pos[i * 3 + 2] = Math.sin(a) * rr;
        const f = (1 - p) * (open ? 1 : 0.15);                 // additive: fading to black is fading out
        col[i * 3] = c.r * f; col[i * 3 + 1] = c.g * f; col[i * 3 + 2] = c.b * f;
      }
      geo.attributes.position.needsUpdate = true;
      geo.attributes.color.needsUpdate = true;
    },
  };
}
