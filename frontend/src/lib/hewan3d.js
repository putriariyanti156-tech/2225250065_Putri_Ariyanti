/**
 * Model 3D hewan laut (skin pemain) dari bentuk dasar three.js, menghadap sumbu +X.
 * Warna diambil dari token CSS (--hewan-*) agar konsisten dengan versi 2D.
 * Setiap model menyimpan bagian yang bisa digerakkan di userData.gerak.
 */
import * as THREE from 'three';

/** Membaca warna token CSS; cadangan dipakai bila token tidak ada. */
export function warna(token, cadangan = '#ffffff') {
  if (typeof document === 'undefined') return new THREE.Color(cadangan);
  const v = getComputedStyle(document.documentElement).getPropertyValue(token).trim();
  return new THREE.Color(v || cadangan);
}

const bahan = (token, opsi = {}) => new THREE.MeshStandardMaterial({ color: warna(token), roughness: 0.45, metalness: 0.05, ...opsi });

function bola(r, mat, sx = 1, sy = 1, sz = 1) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(r, 24, 16), mat);
  m.scale.set(sx, sy, sz);
  m.castShadow = true;
  return m;
}

/** Sepasang mata menghadap +X. */
function mata(g, x, y, z, r = 0.12) {
  const putih = bahan('--hewan-putih', { roughness: 0.2 });
  const hitam = bahan('--hewan-garis', { roughness: 0.1 });
  for (const s of [-1, 1]) {
    const m = bola(r, putih);
    m.position.set(x, y, z * s);
    const p = bola(r * 0.55, hitam);
    p.position.set(x + r * 0.6, y, z * s);
    const k = bola(r * 0.18, putih);
    k.position.set(x + r * 0.95, y + r * 0.3, z * s + 0.02);
    g.add(m, p, k);
  }
}

const BUAT = {
  gurita(g) {
    const badan = bahan('--hewan-gurita');
    const kaki = bahan('--hewan-gurita-gelap');
    g.add(bola(0.55, badan, 1, 1.15, 1));
    mata(g, 0.4, 0.1, 0.22);
    const tentakel = [];
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const t = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.04, 0.8, 8), kaki);
      t.position.set(Math.cos(a) * 0.32, -0.75, Math.sin(a) * 0.32);
      t.rotation.z = Math.cos(a) * 0.35;
      t.rotation.x = -Math.sin(a) * 0.35;
      t.castShadow = true;
      g.add(t);
      tentakel.push({ mesh: t, dasar: t.rotation.z, fase: i });
    }
    g.userData.gerak = (w) => tentakel.forEach((t) => (t.mesh.rotation.z = t.dasar + Math.sin(w * 4 + t.fase) * 0.2));
  },
  penyu(g) {
    const kulit = bahan('--hewan-penyu');
    const tempurung = bahan('--hewan-penyu-tempurung', { roughness: 0.6 });
    g.add(bola(0.6, tempurung, 1.1, 0.45, 0.9));
    const kepala = bola(0.25, kulit);
    kepala.position.set(0.75, 0.05, 0);
    g.add(kepala);
    mata(g, 0.88, 0.14, 0.1, 0.07);
    const sirip = [];
    for (const [x, z] of [[0.35, 0.55], [0.35, -0.55], [-0.4, 0.45], [-0.4, -0.45]]) {
      const s = bola(0.22, kulit, 1.3, 0.25, 0.7);
      s.position.set(x, -0.08, z);
      g.add(s);
      sirip.push(s);
    }
    g.userData.gerak = (w) => sirip.forEach((s, i) => (s.rotation.x = Math.sin(w * 3 + i) * 0.35));
  },
  badut(g) {
    const oranye = bahan('--hewan-badut');
    const putih = bahan('--hewan-putih');
    g.add(bola(0.55, oranye, 1.2, 0.8, 0.5));
    for (const x of [0.25, -0.25]) {
      const c = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.06, 8, 24), putih);
      c.rotation.y = Math.PI / 2;
      c.scale.set(1, 1.05, 0.65);
      c.position.x = x;
      g.add(c);
    }
    const ekor = new THREE.Mesh(new THREE.ConeGeometry(0.3, 0.45, 12), oranye);
    ekor.rotation.z = -Math.PI / 2;
    ekor.position.x = -0.8;
    ekor.scale.set(1, 1, 0.35);
    g.add(ekor);
    mata(g, 0.5, 0.12, 0.16, 0.1);
    g.userData.gerak = (w) => (ekor.rotation.y = Math.sin(w * 6) * 0.4);
  },
  lumba(g) {
    const biru = bahan('--hewan-lumba', { roughness: 0.25 });
    const perut = bahan('--hewan-lumba-perut');
    const badan = new THREE.Mesh(new THREE.CapsuleGeometry(0.32, 1.0, 8, 16), biru);
    badan.rotation.z = Math.PI / 2;
    badan.castShadow = true;
    g.add(badan);
    const bawah = bola(0.3, perut, 1.6, 0.5, 0.85);
    bawah.position.y = -0.16;
    g.add(bawah);
    const moncong = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.35, 12), biru);
    moncong.rotation.z = -Math.PI / 2;
    moncong.position.x = 0.9;
    g.add(moncong);
    const punggung = new THREE.Mesh(new THREE.ConeGeometry(0.15, 0.35, 8), biru);
    punggung.position.set(-0.05, 0.4, 0);
    punggung.rotation.z = -0.4;
    punggung.scale.z = 0.3;
    g.add(punggung);
    const ekor = bola(0.25, biru, 0.5, 0.15, 1.4);
    ekor.position.x = -0.95;
    g.add(ekor);
    mata(g, 0.55, 0.12, 0.24, 0.07);
    g.userData.gerak = (w) => (ekor.rotation.z = Math.sin(w * 5) * 0.35);
  },
  kepiting(g) {
    const merah = bahan('--hewan-kepiting');
    g.add(bola(0.55, merah, 1, 0.5, 0.85));
    const capit = [];
    for (const z of [0.55, -0.55]) {
      const lengan = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.45, 8), merah);
      lengan.position.set(0.45, 0.15, z);
      lengan.rotation.z = -0.9;
      const c = bola(0.18, merah, 1.2, 0.8, 0.8);
      c.position.set(0.7, 0.35, z);
      g.add(lengan, c);
      capit.push(c);
    }
    for (let i = 0; i < 3; i++) {
      for (const z of [0.45, -0.45]) {
        const k = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.03, 0.5, 6), merah);
        k.position.set(-0.2 + i * 0.2, -0.25, z * 1.2);
        k.rotation.x = z > 0 ? -0.9 : 0.9;
        g.add(k);
      }
    }
    for (const z of [0.15, -0.15]) {
      const tangkai = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.3, 6), merah);
      tangkai.position.set(0.35, 0.38, z);
      g.add(tangkai);
    }
    mata(g, 0.4, 0.55, 0.15, 0.09);
    g.userData.gerak = (w) => capit.forEach((c, i) => (c.position.y = 0.35 + Math.sin(w * 4 + i * 2) * 0.08));
  },
  paus(g) {
    const biru = bahan('--hewan-paus', { roughness: 0.3 });
    const perut = bahan('--hewan-paus-perut');
    g.add(bola(0.6, biru, 1.5, 0.85, 0.85));
    const bawah = bola(0.55, perut, 1.4, 0.45, 0.75);
    bawah.position.y = -0.25;
    g.add(bawah);
    const ekor = bola(0.3, biru, 0.45, 0.15, 1.5);
    ekor.position.set(-1.0, 0.15, 0);
    ekor.rotation.z = 0.4;
    g.add(ekor);
    const semburan = bola(0.08, bahan('--laut-atas', { transparent: true, opacity: 0.8 }));
    semburan.position.set(0.2, 0.7, 0);
    g.add(semburan);
    mata(g, 0.7, 0.05, 0.36, 0.09);
    g.userData.gerak = (w) => {
      ekor.rotation.x = Math.sin(w * 3) * 0.3;
      semburan.position.y = 0.7 + ((w * 0.8) % 1) * 0.5;
      semburan.scale.setScalar(1 - ((w * 0.8) % 1) * 0.6);
    };
  },
};

/**
 * @param {import('./skin.js').IdSkin} id
 * @returns {THREE.Group}
 */
export function buatHewan3D(id) {
  const g = new THREE.Group();
  (BUAT[id] || BUAT.gurita)(g);
  return g;
}

/** Membebaskan memori GPU sebuah objek beserta anaknya. */
export function bebaskan(obj) {
  obj.traverse((o) => {
    if (o.geometry) o.geometry.dispose();
    if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => m.dispose());
  });
}
