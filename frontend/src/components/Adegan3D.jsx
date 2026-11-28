/**
 * Adegan 3D Balap Laut (three.js). Dimuat terpisah (lazy) hanya di halaman game,
 * jadi modul belajar tetap ringan. Bila WebGL tidak tersedia, onGagal() dipanggil
 * dan halaman memakai lintasan 2D.
 */
import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { bebaskan, buatHewan3D, warna } from '../lib/hewan3d.js';

const geraklah = () => !globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

/** Renderer + adegan dasar yang mengikuti lebar wadah. */
function siapkan(wadah, tinggi, onGagal, setelahUkur) {
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'low-power' });
  } catch {
    onGagal?.();
    return null;
  }
  renderer.setPixelRatio(Math.min(globalThis.devicePixelRatio || 1, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  wadah.appendChild(renderer.domElement);
  const scene = new THREE.Scene();
  // Laut dangkal yang cerah: gradasi toska terang (atas) ke toska (bawah).
  const kanvas = document.createElement('canvas');
  kanvas.width = 2;
  kanvas.height = 256;
  const k2d = kanvas.getContext('2d');
  const gradasi = k2d.createLinearGradient(0, 0, 0, 256);
  gradasi.addColorStop(0, `#${warna('--laut-cerah-atas', '#c9f6ff').getHexString()}`);
  gradasi.addColorStop(1, `#${warna('--laut-cerah', '#3fd0e6').getHexString()}`);
  k2d.fillStyle = gradasi;
  k2d.fillRect(0, 0, 2, 256);
  const latar = new THREE.CanvasTexture(kanvas);
  latar.colorSpace = THREE.SRGBColorSpace;
  scene.background = latar;
  scene.fog = new THREE.Fog(warna('--laut-cerah-kabut', '#8fe6f2'), 14, 38);
  scene.add(new THREE.HemisphereLight(warna('--laut-cerah-atas', '#c9f6ff'), warna('--game-pasir', '#fde68a'), 1.7));
  scene.add(new THREE.AmbientLight(0xffffff, 0.45));
  const matahari = new THREE.DirectionalLight(0xffffff, 2.1);
  matahari.position.set(3, 8, 6);
  matahari.castShadow = true;
  matahari.shadow.mapSize.set(1024, 1024);
  Object.assign(matahari.shadow.camera, { left: -8, right: 8, top: 6, bottom: -6 });
  scene.add(matahari);
  const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 50);
  const ukur = () => {
    const lebar = wadah.clientWidth || 320;
    renderer.setSize(lebar, tinggi);
    camera.aspect = lebar / tinggi;
    camera.updateProjectionMatrix();
    setelahUkur?.(camera);
  };
  ukur();
  const ro = new ResizeObserver(ukur);
  ro.observe(wadah);
  return { renderer, scene, camera, tutup: () => ro.disconnect() };
}

/** Jalankan putaran animasi; berhenti saat tab tersembunyi. */
function putar(langkah) {
  let id = 0;
  let mulai = performance.now();
  const lingkar = (t) => {
    id = requestAnimationFrame(lingkar);
    if (document.hidden) return;
    langkah((t - mulai) / 1000);
  };
  id = requestAnimationFrame(lingkar);
  return () => cancelAnimationFrame(id);
}

/** Dasar laut: pasir, terumbu karang, rumput laut, gelembung. */
function dasarLaut(scene) {
  const pasir = new THREE.Mesh(new THREE.PlaneGeometry(40, 20), new THREE.MeshStandardMaterial({ color: warna('--game-pasir', '#fde68a'), roughness: 1 }));
  pasir.rotation.x = -Math.PI / 2;
  pasir.position.y = -1.2;
  pasir.receiveShadow = true;
  scene.add(pasir);

  const karangWarna = ['--karang-1', '--karang-2', '--karang-3', '--karang-4', '--karang-5'].map((t) => new THREE.MeshStandardMaterial({ color: warna(t, '#fb7185'), roughness: 0.6 }));
  const geoCabang = new THREE.CylinderGeometry(0.06, 0.1, 1, 8);
  const geoUjung = new THREE.SphereGeometry(0.1, 10, 8);
  const geoBola = new THREE.SphereGeometry(0.3, 16, 12);
  const geoTabung = new THREE.CylinderGeometry(0.09, 0.07, 1, 10, 1, true);

  /** Empat jenis karang: bercabang, kipas, tabung, otak. */
  const BENTUK = [
    (g, mat, i) => {
      for (let c = 0; c < 5; c++) {
        const t = 0.6 + ((i + c) % 3) * 0.3;
        const cabang = new THREE.Mesh(geoCabang, mat);
        cabang.scale.y = t;
        cabang.position.set((c - 2) * 0.16, t / 2, ((c % 2) - 0.5) * 0.2);
        cabang.rotation.z = (c - 2) * 0.22;
        cabang.castShadow = true;
        const ujung = new THREE.Mesh(geoUjung, mat);
        ujung.position.set(cabang.position.x * 1.5, t, cabang.position.z);
        g.add(cabang, ujung);
      }
    },
    (g, mat) => {
      const kipas = new THREE.Mesh(geoBola, mat);
      kipas.scale.set(0.15, 2.4, 2.2);
      kipas.position.y = 0.6;
      kipas.castShadow = true;
      g.add(kipas);
    },
    (g, mat, i) => {
      for (let c = 0; c < 4; c++) {
        const tabung = new THREE.Mesh(geoTabung, mat);
        const t = 0.4 + ((i + c) % 3) * 0.2;
        tabung.scale.y = t;
        tabung.position.set(Math.cos(c * 1.7) * 0.15, t / 2, Math.sin(c * 1.7) * 0.15);
        g.add(tabung);
      }
    },
    (g, mat) => {
      const otak = new THREE.Mesh(geoBola, mat);
      otak.scale.set(1.2, 0.7, 1.2);
      otak.position.y = 0.1;
      otak.castShadow = true;
      g.add(otak);
    },
  ];
  const tanamKarang = (x, z, i, skala = 1) => {
    const g = new THREE.Group();
    BENTUK[i % BENTUK.length](g, karangWarna[i % karangWarna.length], i);
    g.scale.setScalar(skala);
    g.position.set(x, -1.2, z);
    g.rotation.y = i * 1.3;
    scene.add(g);
  };
  // Barisan belakang yang rapat, dua lapis.
  for (let i = 0; i < 16; i++) tanamKarang(-8 + i * 1.05, -3.4 - (i % 2) * 0.9, i, 0.9 + (i % 3) * 0.2);
  for (let i = 0; i < 10; i++) tanamKarang(-7.5 + i * 1.6, -5.6, i + 3, 1.3);
  // Sisi kiri-kanan dan depan (rendah agar tidak menutupi lintasan).
  for (const [x, z, i] of [[-6.8, 3.3, 1], [-5.8, 4.2, 2], [6.8, 3.3, 3], [5.9, 4.3, 4], [-7.2, 1, 0], [7.4, 1.2, 2], [-2.5, 4.3, 3], [0.5, 4.6, 1], [3, 4.4, 0]]) {
    tanamKarang(x, z, i, x > -6 && x < 5 ? 0.55 : 0.9);
  }
  // Bintang laut & kerang di pasir.
  const kuning = new THREE.MeshStandardMaterial({ color: warna('--bintang-laut', '#facc15'), roughness: 0.6 });
  for (const [x, z] of [[-4, 3.6], [2, 3.9], [5, -2.8], [-1.5, -2.9]]) {
    const b = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.05, 5), kuning);
    b.position.set(x, -1.17, z);
    scene.add(b);
  }

  const hijau = new THREE.MeshStandardMaterial({ color: warna('--rumput-laut', '#22c55e'), roughness: 0.8 });
  const rumput = [];
  for (let i = 0; i < 14; i++) {
    const g = new THREE.Group();
    let induk = g;
    for (let s = 0; s < 4; s++) {
      const ruas = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.4, 0.03), hijau);
      ruas.position.y = s === 0 ? 0.2 : 0.4;
      induk.add(ruas);
      induk = ruas;
    }
    g.position.set(-7 + i * 1.1 + (i % 2) * 0.3, -1.2, i % 2 ? -3 : 3.6);
    scene.add(g);
    rumput.push({ g, fase: i });
  }

  const putih = new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: 0.6, roughness: 0.05, metalness: 0.1 });
  const geoGelembung = new THREE.SphereGeometry(1, 10, 8);
  const gelembung = Array.from({ length: 60 }, (_, i) => {
    const b = new THREE.Mesh(geoGelembung, putih);
    b.scale.setScalar(0.04 + (i % 5) * 0.025);
    // Sebagian keluar dari karang belakang, sebagian tersebar.
    const x = i % 3 === 0 ? -8 + ((i * 1.05) % 16) : -8 + ((i * 1.37) % 16);
    const z = i % 3 === 0 ? -3.4 : -3 + ((i * 0.53) % 7);
    b.position.set(x, -1.1 + ((i * 0.29) % 5), z);
    scene.add(b);
    return { b, x, laju: 0.35 + (i % 5) * 0.12, fase: i };
  });

  return (w, dt) => {
    rumput.forEach(({ g, fase }) => {
      let r = g;
      while (r) {
        r.rotation.z = Math.sin(w * 1.5 + fase) * 0.12;
        r = r.children[0];
      }
    });
    gelembung.forEach((x) => {
      x.b.position.y += x.laju * dt;
      x.b.position.x = x.x + Math.sin(w * 2 + x.fase) * 0.08;
      if (x.b.position.y > 4) x.b.position.y = -1.1;
    });
  };
}

/**
 * Langit bawah laut bergaya kartun (rancangan sendiri): gradasi cerah, matahari di balik
 * permukaan air, permukaan bergelombang, kilau pastel melayang, dan sinar cahaya.
 */
function langitBawahLaut() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const g = c.getContext('2d');
  const hex = (t, d) => `#${warna(t, d).getHexString()}`;
  const gr = g.createLinearGradient(0, 0, 0, 256);
  gr.addColorStop(0, hex('--laut-cerah-atas', '#c9f6ff'));
  gr.addColorStop(0.55, hex('--laut-cerah-kabut', '#8fe6f2'));
  gr.addColorStop(1, hex('--laut-cerah', '#3fd0e6'));
  g.fillStyle = gr;
  g.fillRect(0, 0, 512, 256);
  // Matahari yang berpendar dari balik permukaan.
  const mt = g.createRadialGradient(380, 10, 4, 380, 10, 90);
  mt.addColorStop(0, 'rgba(255,255,230,0.95)');
  mt.addColorStop(1, 'rgba(255,255,230,0)');
  g.fillStyle = mt;
  g.fillRect(250, 0, 262, 120);
  // Kilau pastel: bintang berujung delapan yang lembut (bentuk rancangan sendiri).
  const pastel = ['rgba(255,214,231,0.55)', 'rgba(221,214,254,0.55)', 'rgba(254,240,138,0.5)', 'rgba(187,247,208,0.55)'];
  const kilau = (x, y, r, warnaK) => {
    g.fillStyle = warnaK;
    g.beginPath();
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      const rr = i % 2 ? r * 0.45 : r;
      g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
    }
    g.closePath();
    g.fill();
  };
  for (let i = 0; i < 14; i++) kilau(20 + ((i * 97) % 480), 30 + ((i * 53) % 150), 10 + (i % 4) * 6, pastel[i % pastel.length]);
  // Riak cahaya di permukaan air.
  g.strokeStyle = 'rgba(255,255,255,0.55)';
  g.lineWidth = 3;
  for (let baris = 0; baris < 3; baris++) {
    g.beginPath();
    for (let x = 0; x <= 512; x += 8) g.lineTo(x, 14 + baris * 16 + Math.sin(x / 22 + baris) * 4);
    g.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  return tex;
}

/** Kehidupan laut di latar: langit, permukaan air, sinar, gerombolan ikan, ubur-ubur. */
function kehidupanLaut(scene) {
  // Langit di belakang adegan (bidang lengkung besar).
  const texLangit = langitBawahLaut();
  const langit = new THREE.Mesh(new THREE.CylinderGeometry(24, 24, 18, 32, 1, true, Math.PI * 0.7, Math.PI * 0.6), new THREE.MeshBasicMaterial({ map: texLangit, side: THREE.BackSide, fog: false }));
  langit.position.set(0, 6, 8);
  scene.add(langit);

  // Permukaan air bergelombang di atas.
  const geoAtas = new THREE.PlaneGeometry(40, 30, 40, 20);
  const permukaan = new THREE.Mesh(geoAtas, new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: 0.35, side: THREE.DoubleSide, roughness: 0.1, emissive: 0xbff6ff, emissiveIntensity: 0.4, fog: false }));
  permukaan.rotation.x = Math.PI / 2;
  permukaan.position.y = 5.5;
  scene.add(permukaan);
  const posAtas = geoAtas.attributes.position;

  // Sinar cahaya menembus air.
  const matSinar = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.12, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
  const sinar = [-6, -3, 0.5, 3.5, 6.5].map((x, i) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 9), matSinar);
    m.position.set(x, 1.5, -2 - (i % 2) * 2);
    m.rotation.z = -0.35;
    scene.add(m);
    return m;
  });

  // Gerombolan ikan kecil di latar.
  const warnaIkan = ['--karang-1', '--bintang-laut', '--karang-3', '--hewan-badut'];
  const geoBadanIkan = new THREE.SphereGeometry(0.12, 10, 8);
  const geoEkorIkan = new THREE.ConeGeometry(0.08, 0.12, 6);
  const gerombolan = [0, 1, 2].map((k) => {
    const grup = new THREE.Group();
    const mat = new THREE.MeshStandardMaterial({ color: warna(warnaIkan[k], '#fb7185'), roughness: 0.4 });
    for (let i = 0; i < 7; i++) {
      const ikan = new THREE.Group();
      const b = new THREE.Mesh(geoBadanIkan, mat);
      b.scale.set(1.6, 1, 0.7);
      const e = new THREE.Mesh(geoEkorIkan, mat);
      e.rotation.z = Math.PI / 2;
      e.position.x = -0.22;
      ikan.add(b, e);
      ikan.position.set((i % 4) * 0.35, Math.floor(i / 4) * 0.3 + (i % 2) * 0.1, (i % 3) * 0.2);
      grup.add(ikan);
    }
    grup.position.set(-12 + k * 8, 1.4 + k * 0.7, -6 - k * 1.5);
    if (k === 1) grup.rotation.y = Math.PI;
    scene.add(grup);
    return { grup, laju: (k === 1 ? -1 : 1) * (0.9 + k * 0.3) };
  });

  // Ubur-ubur yang melayang.
  const uburUbur = ['--karang-3', '--karang-1', '--jalur-2'].map((t, i) => {
    const g = new THREE.Group();
    const mat = new THREE.MeshStandardMaterial({ color: warna(t, '#f0abfc'), transparent: true, opacity: 0.6, emissive: warna(t, '#f0abfc'), emissiveIntensity: 0.25 });
    const kubah = new THREE.Mesh(new THREE.SphereGeometry(0.35, 16, 12, 0, Math.PI * 2, 0, Math.PI / 2), mat);
    g.add(kubah);
    for (let k = 0; k < 5; k++) {
      const t2 = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.7, 4), mat);
      t2.position.set(Math.cos(k * 1.25) * 0.18, -0.35, Math.sin(k * 1.25) * 0.18);
      g.add(t2);
    }
    g.position.set(-5 + i * 5, 2 + i * 0.4, -5 - i);
    scene.add(g);
    return { g, dasar: g.position.y, fase: i * 2 };
  });

  return (w, dt) => {
    texLangit.offset.x = (w * 0.004) % 1;
    for (let i = 0; i < posAtas.count; i++) {
      const x = posAtas.getX(i);
      const y = posAtas.getY(i);
      posAtas.setZ(i, Math.sin(x * 0.6 + w * 1.2) * 0.15 + Math.cos(y * 0.5 + w) * 0.12);
    }
    posAtas.needsUpdate = true;
    sinar.forEach((m, i) => (m.material.opacity = 0.08 + Math.sin(w * 0.8 + i) * 0.05));
    gerombolan.forEach((x) => {
      x.grup.position.x += x.laju * dt;
      if (x.grup.position.x > 12) x.grup.position.x = -12;
      if (x.grup.position.x < -12) x.grup.position.x = 12;
      x.grup.children.forEach((ikan, i) => (ikan.position.y += Math.sin(w * 3 + i) * 0.002));
    });
    uburUbur.forEach((u) => {
      u.g.position.y = u.dasar + Math.sin(w * 0.8 + u.fase) * 0.3;
      u.g.scale.set(1 + Math.sin(w * 2 + u.fase) * 0.08, 1 - Math.sin(w * 2 + u.fase) * 0.08, 1 + Math.sin(w * 2 + u.fase) * 0.08);
    });
  };
}

/**
 * Lintasan balap 3D.
 * @param {{pembalap: {id:any, langkah:number, pemain?:boolean}[], finis:number, onGagal?:() => void}} props
 */
export function Balap3D({ pembalap, finis, onGagal }) {
  const wadah = useRef(null);
  const data = useRef(pembalap);
  data.current = pembalap;

  const kunci = pembalap.map((p) => p.id).join(',');
  useEffect(() => {
    // Kamera rendah agar laut lebih terlihat daripada pasir; dijauhkan otomatis di layar sempit.
    const kameraDasar = new THREE.Vector3();
    const pasKamera = (cam) => {
      const hf = 2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(cam.fov / 2)) * cam.aspect);
      const d = Math.max(7, 6.9 / Math.tan(hf / 2));
      kameraDasar.set(0, d * 0.3, d * 0.95);
      cam.position.copy(kameraDasar);
      cam.lookAt(0, 0.35, -1);
    };
    const s = siapkan(wadah.current, 290, onGagal, pasKamera);
    if (!s) return undefined;
    const { renderer, scene, camera } = s;

    const animasiLaut = dasarLaut(scene);
    const animasiHidup = kehidupanLaut(scene);
    const AWAL = -4.6;
    const AKHIR = 4.6;
    const zJalur = (i) => 2 - i * 2;
    const xLangkah = (l) => AWAL + (Math.min(l, finis) / finis) * (AKHIR - AWAL);
    const pastel = ['--jalur-1', '--jalur-2', '--jalur-3'];

    // Jalur pastel dengan tepi bercahaya + garis start.
    const tepi = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xffffff, emissiveIntensity: 0.6, transparent: true, opacity: 0.85 });
    pembalap.forEach((p, i) => {
      const jalur = new THREE.Mesh(
        new THREE.BoxGeometry(AKHIR - AWAL + 1.5, 0.04, 1.5),
        new THREE.MeshStandardMaterial({ color: warna(p.pemain ? '--primary' : pastel[i % 3], '#a7f3d0'), transparent: true, opacity: p.pemain ? 0.45 : 0.6, roughness: 0.3 }),
      );
      jalur.position.set((AWAL + AKHIR) / 2, -1.15, zJalur(i));
      jalur.receiveShadow = true;
      scene.add(jalur);
      for (const dz of [-0.78, 0.78]) {
        const garis = new THREE.Mesh(new THREE.BoxGeometry(AKHIR - AWAL + 1.5, 0.05, 0.05), tepi);
        garis.position.set((AWAL + AKHIR) / 2, -1.12, zJalur(i) + dz);
        scene.add(garis);
      }
    });
    const start = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.06, 6), tepi);
    start.position.set(AWAL - 0.6, -1.12, 0);
    scene.add(start);

    // Cincin cahaya di setiap langkah tiap jalur; berubah emas saat dilewati pemain.
    const geoCincin = new THREE.TorusGeometry(0.42, 0.035, 8, 28);
    const cincinLangkah = pembalap.map((p, i) =>
      Array.from({ length: finis - 1 }, (_, k) => {
        const m = new THREE.Mesh(geoCincin, new THREE.MeshStandardMaterial({ color: warna(pastel[i % 3], '#a7f3d0'), emissive: warna(pastel[i % 3], '#a7f3d0'), emissiveIntensity: 0.5, transparent: true, opacity: 0.75 }));
        m.rotation.y = Math.PI / 2;
        m.position.set(xLangkah(k + 1), -0.3, zJalur(i));
        scene.add(m);
        return m;
      }),
    );
    const emas = warna('--bintang-laut', '#facc15');

    // Garis finis kotak-kotak + bendera balap yang berkibar.
    const papan = document.createElement('canvas');
    papan.width = 64;
    papan.height = 64;
    const ctx = papan.getContext('2d');
    for (let x = 0; x < 8; x++) for (let y = 0; y < 8; y++) {
      ctx.fillStyle = (x + y) % 2 ? '#111111' : '#ffffff';
      ctx.fillRect(x * 8, y * 8, 8, 8);
    }
    const texKotak = new THREE.CanvasTexture(papan);
    texKotak.magFilter = THREE.NearestFilter;
    const texGaris = texKotak.clone();
    texGaris.wrapS = texGaris.wrapT = THREE.RepeatWrapping;
    texGaris.repeat.set(1, 6);
    texGaris.needsUpdate = true;
    const garisFinis = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.06, 6), new THREE.MeshStandardMaterial({ map: texGaris }));
    garisFinis.position.set(AKHIR + 0.7, -1.12, 0);
    scene.add(garisFinis);
    const matTiang = new THREE.MeshStandardMaterial({ color: 0xd1d5db, metalness: 0.6, roughness: 0.3 });
    const matKain = new THREE.MeshStandardMaterial({ map: texKotak, side: THREE.DoubleSide, roughness: 0.8 });
    // Dua bendera bersilang di sisi belakang garis finis (agar selalu terlihat di layar HP).
    const matPucuk = new THREE.MeshStandardMaterial({ color: warna('--bintang-laut', '#facc15'), metalness: 0.5, roughness: 0.3 });
    const bendera = [-1, 1].map((arah) => {
      const g = new THREE.Group();
      const tiang = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 4.2, 10), matTiang);
      tiang.position.y = 2.1;
      tiang.castShadow = true;
      const pucuk = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 8), matPucuk);
      pucuk.position.y = 4.25;
      const geoKain = new THREE.PlaneGeometry(1.9, 1.25, 16, 8);
      geoKain.translate(arah * 0.95, 0, 0); // pangkal kain menempel pada tiang, berkibar ke luar
      const kain = new THREE.Mesh(geoKain, matKain);
      kain.position.y = 3.55;
      kain.castShadow = true;
      g.add(tiang, pucuk, kain);
      g.position.set(AKHIR + 0.7, -1.2, -3.2);
      g.rotation.y = -0.25; // kain menghadap kamera
      g.rotation.z = -arah * 0.3; // dua tiang bersilang
      scene.add(g);
      return { posisi: geoKain.attributes.position, asal: Float32Array.from(geoKain.attributes.position.array), arah };
    });
    const kibarkan = (w) =>
      bendera.forEach(({ posisi, asal, arah }, b) => {
        for (let i = 0; i < posisi.count; i++) {
          const x = asal[i * 3] * arah; // jarak dari tiang (0 di tiang)
          const y = asal[i * 3 + 1];
          posisi.setZ(i, Math.sin(x * 4 - w * 6 + b) * 0.12 * x + Math.sin(y * 3 + w * 4) * 0.03 * x);
        }
        posisi.needsUpdate = true;
      });

    // Hewan + cincin penanda pemain + jejak gelembung.
    const hewan = pembalap.map((p, i) => {
      const g = buatHewan3D(p.id);
      g.scale.setScalar(1.1);
      g.position.set(AWAL, -0.35, zJalur(i));
      scene.add(g);
      if (p.pemain) {
        const cincin = new THREE.Mesh(new THREE.TorusGeometry(0.6, 0.05, 8, 32), new THREE.MeshStandardMaterial({ color: emas, emissive: emas, emissiveIntensity: 0.7 }));
        cincin.rotation.x = Math.PI / 2;
        cincin.position.y = -1.05;
        cincin.position.z = zJalur(i);
        scene.add(cincin);
        g.userData.cincin = cincin;
      }
      return g;
    });
    const matJejak = new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: 0.7 });
    const geoJejak = new THREE.SphereGeometry(1, 8, 6);
    const jejak = Array.from({ length: 24 }, () => {
      const b = new THREE.Mesh(geoJejak, matJejak);
      b.visible = false;
      scene.add(b);
      return { b, umur: 0 };
    });
    let jejakBerikut = 0;

    const gerak = geraklah();
    let sebelum = 0;
    const henti = putar((w) => {
      const dt = Math.min(w - sebelum, 0.1);
      sebelum = w;
      if (gerak) {
        animasiLaut(w, dt);
        animasiHidup(w, dt);
        kibarkan(w);
        camera.position.set(kameraDasar.x + Math.sin(w * 0.25) * 0.35, kameraDasar.y + Math.sin(w * 0.4) * 0.12, kameraDasar.z);
        camera.lookAt(0, 0.35, -1);
      }
      hewan.forEach((g, i) => {
        const p = data.current[i];
        const target = xLangkah(p.langkah);
        const jarak = target - g.position.x;
        g.position.x = gerak ? g.position.x + jarak * Math.min(1, dt * 3) : target;
        g.position.y = -0.35 + (gerak ? Math.sin(w * 2.2 + i) * 0.12 : 0);
        g.rotation.z = gerak ? Math.sin(w * 2.2 + i) * 0.08 : 0;
        if (gerak) g.userData.gerak?.(w + i);
        if (g.userData.cincin) g.userData.cincin.position.x = g.position.x;
        // Jejak gelembung saat pemain melaju.
        if (gerak && p.pemain && jarak > 0.05 && Math.random() < 0.6) {
          const j = jejak[jejakBerikut++ % jejak.length];
          j.b.position.set(g.position.x - 0.5, g.position.y + (Math.random() - 0.5) * 0.3, g.position.z + (Math.random() - 0.5) * 0.3);
          j.b.scale.setScalar(0.05 + Math.random() * 0.06);
          j.b.visible = true;
          j.umur = 1;
        }
        // Cincin langkah: emas untuk yang sudah dilewati pemain, berdenyut pelan.
        cincinLangkah[i].forEach((c, k) => {
          if (p.pemain && p.langkah >= k + 1) {
            c.material.color.copy(emas);
            c.material.emissive.copy(emas);
          }
          if (gerak) c.scale.setScalar(1 + Math.sin(w * 3 + k) * 0.06);
        });
      });
      jejak.forEach((j) => {
        if (!j.b.visible) return;
        j.umur -= dt * 1.5;
        j.b.position.y += dt * 0.6;
        j.b.visible = j.umur > 0;
      });
      renderer.render(scene, camera);
    });

    return () => {
      henti();
      s.tutup();
      bebaskan(scene);
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, [kunci, finis]); // eslint-disable-line react-hooks/exhaustive-deps

  return <div ref={wadah} className="adegan-3d" role="img" aria-label={pembalap.map((p) => `${p.pemain ? 'Kamu' : p.id}: ${p.langkah} dari ${finis} langkah`).join('; ')} />;
}

/** Pratinjau 3D hewan pilihan yang berputar pelan. */
export function Pratinjau3D({ id, onGagal }) {
  const wadah = useRef(null);
  useEffect(() => {
    const s = siapkan(wadah.current, 170, onGagal);
    if (!s) return undefined;
    const { renderer, scene, camera } = s;
    scene.fog = null;
    camera.position.set(0, 0.6, 3.6);
    camera.lookAt(0, 0, 0);
    const g = buatHewan3D(id);
    scene.add(g);
    const gerak = geraklah();
    g.rotation.y = -0.6;
    const henti = putar((w) => {
      if (gerak) {
        g.rotation.y = -0.6 + w * 0.6;
        g.position.y = Math.sin(w * 2) * 0.08;
        g.userData.gerak?.(w);
      }
      renderer.render(scene, camera);
    });
    return () => {
      henti();
      s.tutup();
      bebaskan(scene);
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, [id]); // eslint-disable-line react-hooks/exhaustive-deps
  return <div ref={wadah} className="adegan-3d pratinjau" role="img" aria-label={`Model 3D ${id}`} />;
}

export default Balap3D;
