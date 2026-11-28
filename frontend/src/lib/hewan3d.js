/**
 * Model 3D hewan laut (skin pemain) dari bentuk dasar three.js, menghadap sumbu +X.
 * Warna diambil dari token CSS (--hewan-*) agar konsisten dengan versi 2D.
 * Bagian yang bergerak dipasang pada "sendi" (THREE.Group) agar berputar dari pangkalnya.
 * userData.gerak(waktu, laju): laju 0 = berenang santai, 1 = sedang melaju.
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

function tabung(r1, r2, panjang, mat, segmen = 8) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r1, r2, panjang, segmen), mat);
  m.castShadow = true;
  return m;
}

/** Titik putar (sendi) di dalam induk. */
function sendi(induk, x = 0, y = 0, z = 0) {
  const p = new THREE.Group();
  p.position.set(x, y, z);
  induk.add(p);
  return p;
}

/** Mata yang sedang dibuat; dikumpulkan agar bisa berkedip. */
let kumpulanMata = [];

/** Satu mata dengan pupil menghadap `arah`. */
function satuMata(r, arah = [1, 0, 0]) {
  const putih = bahan('--hewan-putih', { roughness: 0.2 });
  const hitam = bahan('--hewan-garis', { roughness: 0.1 });
  const [ax, ay, az] = arah;
  const m = new THREE.Group();
  m.add(bola(r, putih));
  const p = bola(r * 0.55, hitam);
  p.position.set(ax * r * 0.6, ay * r * 0.6, az * r * 0.6);
  const k = bola(r * 0.18, putih);
  k.position.set(ax * r * 1.05, r * 0.28, az * r * 1.05);
  m.add(p, k);
  kumpulanMata.push(m);
  return m;
}

/** Sepasang mata menghadap +X. */
function mata(g, x, y, z, r = 0.12) {
  for (const s of [-1, 1]) {
    const m = satuMata(r);
    m.position.set(x, y, z * s);
    g.add(m);
  }
}

/** Senyum (busur) di wajah yang menghadap +X. */
function senyum(g, x, y, r = 0.1) {
  const m = new THREE.Mesh(new THREE.TorusGeometry(r, r * 0.16, 6, 14, Math.PI), bahan('--hewan-garis'));
  m.rotation.set(0, Math.PI / 2, Math.PI);
  m.position.set(x, y, 0);
  g.add(m);
}

/** Sepasang pipi merona di samping wajah. */
function pipi(g, x, y, z, r = 0.07) {
  const mat = bahan('--pipi', { roughness: 0.6 });
  for (const s of [-1, 1]) {
    const p = bola(r, mat, 0.4, 0.7, 1);
    p.position.set(x, y, z * s);
    g.add(p);
  }
}

/** Tentakel dua ruas (pangkal & siku) yang menggantung ke bawah. */
function tentakelDuaRuas(induk, x, y, z, panjang, tebal, mat) {
  const pangkal = sendi(induk, x, y, z);
  const s1 = tabung(tebal, tebal * 0.7, panjang * 0.55, mat);
  s1.position.y = -panjang * 0.275;
  pangkal.add(s1);
  const siku = sendi(pangkal, 0, -panjang * 0.55, 0);
  const s2 = tabung(tebal * 0.7, tebal * 0.3, panjang * 0.45, mat);
  s2.position.y = -panjang * 0.225;
  const ujung = bola(tebal * 0.35, mat);
  ujung.position.y = -panjang * 0.45;
  siku.add(s2, ujung);
  return { pangkal, siku };
}

const BUAT = {
  gurita(g) {
    const badan = bahan('--hewan-gurita');
    const kaki = bahan('--hewan-gurita-gelap');
    const kepala = sendi(g, 0, 0.1, 0);
    kepala.add(bola(0.55, badan, 1, 1.15, 1));
    mata(kepala, 0.42, 0.05, 0.22);
    senyum(kepala, 0.53, -0.18, 0.09);
    pipi(kepala, 0.42, -0.12, 0.36);
    const tentakel = [];
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const t = tentakelDuaRuas(g, Math.cos(a) * 0.3, -0.3, Math.sin(a) * 0.3, 0.85, 0.1, kaki);
      tentakel.push({ ...t, dz: Math.cos(a) * 0.4, dx: -Math.sin(a) * 0.4, i });
    }
    g.userData.gerak = (w, laju) => {
      const denyut = Math.sin(w * 3);
      kepala.scale.set(1 - denyut * 0.04, 1 + denyut * 0.05, 1 - denyut * 0.04);
      tentakel.forEach((t) => {
        const f = w * (4 + laju * 3) + t.i * 0.8;
        const buka = 1 + denyut * 0.25;
        t.pangkal.rotation.z = t.dz * buka - laju * 0.6 + Math.sin(f) * 0.12;
        t.pangkal.rotation.x = t.dx * buka;
        t.siku.rotation.z = Math.sin(f - 1.2) * 0.45;
        t.siku.rotation.x = Math.cos(f - 1.2) * 0.25;
      });
    };
  },

  penyu(g) {
    const kulit = bahan('--hewan-penyu');
    const tempurung = bahan('--hewan-penyu-tempurung', { roughness: 0.6 });
    const corak = bahan('--hewan-penyu', { roughness: 0.7 });
    g.add(bola(0.6, tempurung, 1.1, 0.5, 0.9));
    const perut = bola(0.6, kulit, 1.05, 0.2, 0.85);
    perut.position.y = -0.1;
    g.add(perut);
    for (const [x, z] of [[0, 0], [0.3, 0.2], [0.3, -0.2], [-0.3, 0.2], [-0.3, -0.2]]) {
      const y = 0.3 * Math.sqrt(Math.max(0, 1 - (x / 0.66) ** 2 - (z / 0.54) ** 2));
      const b = bola(0.13, corak, 1, 0.3, 1);
      b.position.set(x, y, z);
      g.add(b);
    }
    const leher = sendi(g, 0.6, 0.02, 0);
    const kepala = bola(0.24, kulit, 1.15, 1, 1);
    kepala.position.x = 0.17;
    leher.add(kepala);
    mata(leher, 0.3, 0.1, 0.11, 0.075);
    senyum(leher, 0.43, -0.06, 0.06);
    const depan = [];
    const belakang = [];
    for (const s of [1, -1]) {
      const d = sendi(g, 0.32, -0.05, s * 0.45);
      const sd = bola(0.24, kulit, 1.1, 0.22, 0.6);
      sd.position.set(-0.05, 0, s * 0.22);
      sd.rotation.y = s * 0.4;
      d.add(sd);
      depan.push({ p: d, s });
      const b = sendi(g, -0.42, -0.08, s * 0.38);
      const sb = bola(0.15, kulit, 1, 0.25, 0.6);
      sb.position.set(-0.06, 0, s * 0.12);
      b.add(sb);
      belakang.push({ p: b, s });
    }
    g.userData.gerak = (w, laju) => {
      const k = 3 + laju * 3;
      depan.forEach(({ p, s }) => {
        p.rotation.x = s * Math.sin(w * k) * 0.55;
        p.rotation.y = s * Math.cos(w * k) * 0.35;
      });
      belakang.forEach(({ p, s }) => (p.rotation.x = s * Math.sin(w * k + Math.PI) * 0.3));
      leher.position.x = 0.6 + Math.sin(w * 1.5) * 0.04;
      leher.rotation.z = Math.sin(w * 1.5) * 0.12;
      g.rotation.x = Math.sin(w * k) * 0.05;
    };
  },

  badut(g) {
    const oranye = bahan('--hewan-badut');
    const putih = bahan('--hewan-putih');
    const tubuh = sendi(g);
    tubuh.add(bola(0.55, oranye, 1.2, 0.8, 0.5));
    for (const [x, r] of [[0.25, 0.42], [-0.25, 0.4], [-0.58, 0.2]]) {
      const c = new THREE.Mesh(new THREE.TorusGeometry(r, 0.06, 8, 24), putih);
      c.rotation.y = Math.PI / 2;
      c.scale.set(1, 1.05, 0.65);
      c.position.x = x;
      tubuh.add(c);
    }
    const punggung = bola(0.25, oranye, 1.2, 0.6, 0.15);
    punggung.position.set(0, 0.42, 0);
    tubuh.add(punggung);
    const ekor = sendi(tubuh, -0.62, 0, 0);
    const siripEkor = bola(0.28, oranye, 0.6, 1, 0.15);
    siripEkor.position.x = -0.18;
    ekor.add(siripEkor);
    const dada = [];
    for (const s of [1, -1]) {
      const p = sendi(tubuh, 0.2, -0.08, s * 0.27);
      const sp = bola(0.14, oranye, 1, 0.6, 0.2);
      sp.position.x = -0.1;
      p.add(sp);
      dada.push({ p, s });
    }
    mata(tubuh, 0.5, 0.12, 0.16, 0.1);
    senyum(tubuh, 0.64, -0.1, 0.07);
    g.userData.gerak = (w, laju) => {
      const k = 6 + laju * 6;
      tubuh.rotation.y = Math.sin(w * k) * 0.1;
      ekor.rotation.y = Math.sin(w * k + 1.2) * 0.6;
      dada.forEach(({ p, s }) => (p.rotation.y = s * (0.3 + Math.sin(w * 8 + s) * 0.4)));
    };
  },

  lumba(g) {
    const biru = bahan('--hewan-lumba', { roughness: 0.25 });
    const perut = bahan('--hewan-lumba-perut');
    const tubuh = sendi(g);
    const badan = new THREE.Mesh(new THREE.CapsuleGeometry(0.32, 1.0, 8, 16), biru);
    badan.rotation.z = Math.PI / 2;
    badan.castShadow = true;
    tubuh.add(badan);
    const bawah = bola(0.3, perut, 1.6, 0.5, 0.85);
    bawah.position.y = -0.16;
    tubuh.add(bawah);
    const moncong = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.35, 12), biru);
    moncong.rotation.z = -Math.PI / 2;
    moncong.position.x = 0.9;
    tubuh.add(moncong);
    const punggung = new THREE.Mesh(new THREE.ConeGeometry(0.15, 0.35, 8), biru);
    punggung.position.set(-0.05, 0.4, 0);
    punggung.rotation.z = -0.4;
    punggung.scale.z = 0.3;
    tubuh.add(punggung);
    const ekor = sendi(tubuh, -0.72, 0, 0);
    const batang = bola(0.16, biru, 1.4, 0.7, 0.7);
    batang.position.x = -0.12;
    const fluke = bola(0.25, biru, 0.5, 0.12, 1.5);
    fluke.position.x = -0.32;
    ekor.add(batang, fluke);
    const dada = [];
    for (const s of [1, -1]) {
      const p = sendi(tubuh, 0.35, -0.2, s * 0.25);
      const sp = bola(0.18, biru, 1, 0.2, 0.5);
      sp.position.set(-0.08, -0.04, s * 0.1);
      p.add(sp);
      dada.push({ p, s });
    }
    mata(tubuh, 0.55, 0.12, 0.24, 0.07);
    senyum(tubuh, 0.74, -0.06, 0.08);
    g.userData.gerak = (w, laju) => {
      const k = 5 + laju * 4;
      ekor.rotation.z = Math.sin(w * k) * 0.45;
      tubuh.rotation.z = Math.sin(w * k - 1.4) * 0.08;
      tubuh.rotation.x = laju * Math.sin(w * 2) * 0.4;
      dada.forEach(({ p, s }) => (p.rotation.x = s * Math.sin(w * k) * 0.3));
    };
  },

  kepiting(g) {
    const merah = bahan('--hewan-kepiting');
    const tubuh = sendi(g);
    tubuh.add(bola(0.55, merah, 1, 0.5, 0.85));
    senyum(tubuh, 0.53, -0.04, 0.1);
    const capit = [];
    for (const s of [1, -1]) {
      const bahu = sendi(tubuh, 0.35, 0.05, s * 0.4);
      bahu.rotation.y = -s * 0.4;
      const lengan = tabung(0.06, 0.06, 0.42, merah);
      lengan.rotation.z = -Math.PI / 2;
      lengan.position.x = 0.21;
      bahu.add(lengan);
      const tangan = sendi(bahu, 0.42, 0, 0);
      const bawah = bola(0.17, merah, 1.3, 0.55, 0.8);
      bawah.position.set(0.1, -0.05, 0);
      tangan.add(bawah);
      const rahang = sendi(tangan, 0, 0.03, 0);
      const atas = bola(0.15, merah, 1.3, 0.5, 0.75);
      atas.position.set(0.12, 0.05, 0);
      rahang.add(atas);
      capit.push({ bahu, rahang, s });
    }
    const kaki = [];
    for (let i = 0; i < 3; i++) {
      for (const s of [1, -1]) {
        const p = sendi(tubuh, -0.2 + i * 0.2, -0.1, s * 0.42);
        const k = tabung(0.045, 0.03, 0.45, merah, 6);
        k.rotation.x = Math.PI / 2;
        k.position.z = s * 0.22;
        p.add(k);
        p.rotation.x = s * 0.7;
        kaki.push({ p, i, s });
      }
    }
    const tangkai = [];
    for (const s of [1, -1]) {
      const p = sendi(tubuh, 0.3, 0.2, s * 0.15);
      const batang = tabung(0.03, 0.03, 0.25, merah, 6);
      batang.position.y = 0.125;
      const m = satuMata(0.09);
      m.position.y = 0.3;
      p.add(batang, m);
      tangkai.push({ p, s });
    }
    g.userData.gerak = (w, laju) => {
      const k = 8 + laju * 8;
      capit.forEach(({ bahu, rahang, s }) => {
        rahang.rotation.z = 0.15 + Math.max(0, Math.sin(w * 5 + s)) * 0.55;
        bahu.rotation.z = 0.5 + Math.sin(w * 2.5 + s) * 0.2;
      });
      kaki.forEach(({ p, i, s }) => (p.rotation.y = Math.sin(w * k + i * 2 + (s > 0 ? 0 : Math.PI)) * 0.35));
      tangkai.forEach(({ p, s }) => (p.rotation.z = Math.sin(w * 3 + s) * 0.2));
      tubuh.position.z = Math.sin(w * k * 0.5) * 0.04 * (1 + laju);
      tubuh.rotation.x = Math.sin(w * k * 0.5) * 0.06;
    };
  },

  anjingLaut(g) {
    const abu = bahan('--hewan-anjing-laut', { roughness: 0.35 });
    const perut = bahan('--hewan-anjing-laut-perut');
    const hitam = bahan('--hewan-garis', { roughness: 0.2 });
    const tubuh = sendi(g);
    const badan = new THREE.Mesh(new THREE.CapsuleGeometry(0.38, 0.9, 8, 16), abu);
    badan.rotation.z = Math.PI / 2;
    badan.castShadow = true;
    tubuh.add(badan);
    const bawah = bola(0.34, perut, 1.5, 0.5, 0.9);
    bawah.position.y = -0.2;
    tubuh.add(bawah);
    const leher = sendi(tubuh, 0.62, 0.12, 0);
    const kepala = bola(0.36, abu);
    kepala.position.set(0.16, 0.1, 0);
    const moncong = bola(0.16, perut, 1.2, 0.85, 1);
    moncong.position.set(0.46, 0.02, 0);
    const hidung = bola(0.06, hitam, 1.3, 0.9, 1);
    hidung.position.set(0.63, 0.08, 0);
    leher.add(kepala, moncong, hidung);
    // Kumis tumbuh dari sisi moncong ke kiri & kanan, sedikit ke belakang (tidak ke depan).
    const kumis = [];
    for (const s of [1, -1]) {
      for (const miring of [-0.25, 0, 0.2]) {
        const p = sendi(leher, 0.5, 0, s * 0.12);
        const helai = tabung(0.009, 0.005, 0.32, hitam, 4);
        helai.rotation.x = Math.PI / 2;
        helai.position.z = s * 0.16;
        p.add(helai);
        p.rotation.set(s * miring, -s * 0.35, 0);
        kumis.push({ p, s, dasar: -s * 0.35 });
      }
    }
    mata(leher, 0.36, 0.2, 0.17, 0.08);
    pipi(leher, 0.38, 0.0, 0.26, 0.06);
    const sirip = [];
    for (const s of [1, -1]) {
      const p = sendi(tubuh, 0.3, -0.25, s * 0.32);
      const sp = bola(0.2, abu, 1.4, 0.22, 0.6);
      sp.position.set(-0.1, -0.05, s * 0.12);
      p.add(sp);
      sirip.push({ p, s });
    }
    const ekor = sendi(tubuh, -0.75, -0.05, 0);
    for (const s of [1, -1]) {
      const e = bola(0.2, abu, 1.3, 0.15, 0.55);
      e.position.set(-0.2, 0, s * 0.13);
      e.rotation.y = s * 0.35;
      ekor.add(e);
    }
    g.userData.gerak = (w, laju) => {
      const k = 4 + laju * 4;
      tubuh.rotation.z = Math.sin(w * k) * 0.06;
      ekor.rotation.z = Math.sin(w * k + 1) * 0.35;
      ekor.rotation.y = Math.sin(w * k * 0.5) * 0.25;
      leher.rotation.z = Math.sin(w * 1.8) * 0.1;
      leher.rotation.y = Math.sin(w * 0.9) * 0.15;
      kumis.forEach(({ p, s, dasar }) => (p.rotation.y = dasar + Math.sin(w * 7 + s) * 0.06));
      sirip.forEach(({ p, s }) => {
        p.rotation.x = s * Math.sin(w * k) * 0.4;
        p.rotation.z = Math.cos(w * k) * 0.3;
      });
    };
  },

  cumi(g) {
    const ungu = bahan('--hewan-cumi', { roughness: 0.3 });
    const gelap = bahan('--hewan-cumi-gelap');
    // Cumi berdiri tegak seperti versi 2D: mantel runcing di atas, kepala di tengah, tentakel menggantung.
    const mantel = sendi(g, 0, 0.05, 0);
    const kerucut = new THREE.Mesh(new THREE.ConeGeometry(0.3, 0.8, 20), ungu);
    kerucut.position.y = 0.4;
    kerucut.castShadow = true;
    mantel.add(kerucut, bola(0.3, ungu, 1, 0.45, 1));
    for (const [h, a] of [[0.15, 0.3], [0.35, 1.1], [0.2, 2.2], [0.45, 3.4], [0.25, 4.4], [0.5, 5.4]]) {
      const r = 0.3 * (1 - h / 0.8);
      const b = bola(0.035, gelap);
      b.position.set(Math.cos(a) * r, h, Math.sin(a) * r);
      mantel.add(b);
    }
    const sirip = [];
    for (const s of [1, -1]) {
      const p = sendi(mantel, s * 0.06, 0.6, 0);
      const sp = bola(0.2, ungu, 1, 0.55, 0.12);
      sp.position.x = s * 0.17;
      p.add(sp);
      sirip.push({ p, s });
    }
    const kepala = bola(0.27, ungu, 1, 0.9, 1);
    kepala.position.y = -0.2;
    g.add(kepala);
    for (const s of [1, -1]) {
      const m = satuMata(0.11, [0, 0, s]);
      m.position.set(0.06, -0.15, s * 0.22);
      g.add(m);
    }
    senyum(g, 0.26, -0.27, 0.07);
    const tentakel = [];
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const panjang = i === 1 || i === 5 ? 0.8 : 0.55;
      const t = tentakelDuaRuas(g, Math.cos(a) * 0.14, -0.4, Math.sin(a) * 0.14, panjang, 0.05, gelap);
      tentakel.push({ ...t, dz: Math.cos(a) * 0.25, dx: -Math.sin(a) * 0.25, i });
    }
    g.userData.gerak = (w, laju) => {
      const f = w * (2.5 + laju * 2.5);
      const denyut = Math.sin(f);
      mantel.scale.set(1 - denyut * 0.07, 1 + denyut * 0.06, 1 - denyut * 0.07);
      g.position.y = Math.sin(f - 0.8) * 0.06;
      sirip.forEach(({ p, s }) => (p.rotation.y = s * Math.sin(w * 6) * 0.5));
      tentakel.forEach((t) => {
        const buka = 1 + denyut * 0.6;
        t.pangkal.rotation.z = t.dz * buka - laju * 0.5 + Math.sin(w * 4 + t.i) * 0.08;
        t.pangkal.rotation.x = t.dx * buka;
        t.siku.rotation.z = Math.sin(w * 4 + t.i - 1) * 0.35;
      });
    };
  },

  udang(g) {
    const pink = bahan('--hewan-udang', { roughness: 0.4 });
    const garis = bahan('--hewan-udang-garis');
    const tubuh = sendi(g);
    const kepala = bola(0.3, pink, 1.3, 0.9, 0.85);
    kepala.position.set(0.5, 0.05, 0);
    tubuh.add(kepala);
    const cula = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.3, 6), pink);
    cula.rotation.z = -Math.PI / 2 + 0.3;
    cula.position.set(0.88, 0.18, 0);
    tubuh.add(cula);
    // Ruas tubuh bersambung; tiap ruas menekuk sedikit ke bawah sehingga ekor melengkung.
    const ruas = [];
    let induk = sendi(tubuh, 0.2, 0, 0);
    for (let i = 0; i < 5; i++) {
      const r = 0.26 - i * 0.035;
      induk.add(bola(r, i % 2 ? garis : pink, 1, 0.95, 0.85));
      ruas.push(induk);
      const lanjut = sendi(induk, -r * 1.25, -r * 0.35, 0);
      lanjut.rotation.z = 0.22;
      induk = lanjut;
    }
    ruas.push(induk);
    for (const a of [-0.5, 0, 0.5]) {
      const lobus = bola(0.16, pink, 1.2, 0.6, 0.15);
      lobus.position.set(-0.13 * Math.cos(a), -0.13 * Math.sin(a), 0);
      lobus.rotation.z = a;
      induk.add(lobus);
    }
    const kaki = [];
    for (let i = 0; i < 5; i++) {
      const p = sendi(tubuh, 0.55 - i * 0.15, -0.18, 0);
      const k = tabung(0.02, 0.012, 0.22, pink, 4);
      k.position.y = -0.11;
      p.add(k);
      kaki.push(p);
    }
    const sungut = [];
    for (const s of [1, -1]) {
      const p = sendi(tubuh, 0.75, 0.2, s * 0.06);
      const k = tabung(0.012, 0.006, 1.0, pink, 4);
      k.position.y = 0.5;
      p.add(k);
      sungut.push({ p, s });
    }
    for (const s of [1, -1]) {
      const m = satuMata(0.075);
      m.position.set(0.72, 0.22, s * 0.13);
      tubuh.add(m);
    }
    g.userData.gerak = (w, laju) => {
      const k = 3 + laju * 5;
      ruas.forEach((p, i) => (p.rotation.z = (i ? 0.22 : 0) + Math.sin(w * k - i * 0.7) * 0.12 * (1 + laju)));
      kaki.forEach((p, i) => (p.rotation.z = Math.sin(w * 10 - i * 0.9) * 0.5));
      sungut.forEach(({ p, s }) => {
        p.rotation.z = -1.0 + Math.sin(w * 3 + s) * 0.15;
        p.rotation.x = s * (0.25 + Math.sin(w * 2.3 + s) * 0.1);
      });
      tubuh.rotation.z = Math.sin(w * k) * 0.05;
    };
  },

  paus(g) {
    const biru = bahan('--hewan-paus', { roughness: 0.3 });
    const perut = bahan('--hewan-paus-perut');
    const tubuh = sendi(g);
    tubuh.add(bola(0.6, biru, 1.5, 0.85, 0.85));
    const bawah = bola(0.55, perut, 1.4, 0.45, 0.75);
    bawah.position.y = -0.25;
    tubuh.add(bawah);
    const ekor = sendi(tubuh, -0.8, 0.05, 0);
    const batang = bola(0.22, biru, 1.4, 0.7, 0.7);
    batang.position.set(-0.15, 0.02, 0);
    const fluke = bola(0.3, biru, 0.45, 0.13, 1.5);
    fluke.position.set(-0.38, 0.08, 0);
    ekor.add(batang, fluke);
    const dada = [];
    for (const s of [1, -1]) {
      const p = sendi(tubuh, 0.25, -0.3, s * 0.42);
      const sp = bola(0.22, biru, 1.2, 0.15, 0.5);
      sp.position.set(-0.1, -0.05, s * 0.12);
      p.add(sp);
      dada.push({ p, s });
    }
    mata(tubuh, 0.7, 0.05, 0.36, 0.09);
    senyum(tubuh, 0.86, -0.12, 0.12);
    pipi(tubuh, 0.68, -0.1, 0.44, 0.07);
    const air = bahan('--laut-atas', { transparent: true, opacity: 0.8 });
    const semburan = Array.from({ length: 6 }, (_, i) => {
      const b = bola(0.07, air);
      tubuh.add(b);
      return { b, fase: i / 6, arah: i % 2 ? 1 : -1 };
    });
    g.userData.gerak = (w, laju) => {
      const k = 2.5 + laju * 3;
      ekor.rotation.z = Math.sin(w * k) * 0.35;
      tubuh.rotation.z = Math.sin(w * k - 1.5) * 0.05;
      dada.forEach(({ p, s }) => (p.rotation.x = s * Math.sin(w * k) * 0.3));
      semburan.forEach(({ b, fase, arah }) => {
        const t = (w * 0.8 + fase) % 1;
        b.position.set(0.2 + arah * t * 0.18, 0.55 + t * 0.6, arah * t * 0.08);
        b.scale.setScalar(1 - t * 0.7);
      });
    };
  },
};

/**
 * @param {import('./skin.js').IdSkin} id
 * @returns {THREE.Group}
 */
export function buatHewan3D(id) {
  const luar = new THREE.Group();
  const dalam = new THREE.Group();
  luar.add(dalam);
  kumpulanMata = [];
  (BUAT[id] || BUAT.gurita)(dalam);
  const mataHewan = kumpulanMata;
  kumpulanMata = [];
  const geser = Math.random() * 3;
  luar.userData.gerak = (w, laju = 0) => {
    dalam.userData.gerak?.(w, laju);
    // Berkedip singkat kira-kira tiap 3,5 detik.
    const t = (w + geser) % 3.5;
    const kedip = t < 0.14 ? Math.max(0.1, Math.abs(t - 0.07) / 0.07) : 1;
    mataHewan.forEach((m) => (m.scale.y = kedip));
  };
  return luar;
}

/** Membebaskan memori GPU sebuah objek beserta anaknya. */
export function bebaskan(obj) {
  obj.traverse((o) => {
    if (o.geometry) o.geometry.dispose();
    if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => m.dispose());
  });
}
