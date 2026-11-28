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
 * Lintasan balap 3D.
 * @param {{pembalap: {id:any, langkah:number, pemain?:boolean}[], finis:number, onGagal?:() => void}} props
 */
export function Balap3D({ pembalap, finis, onGagal }) {
  const wadah = useRef(null);
  const data = useRef(pembalap);
  data.current = pembalap;

  const kunci = pembalap.map((p) => p.id).join(',');
  useEffect(() => {
    // Kamera dijauhkan otomatis agar seluruh lintasan muat di layar sempit (HP).
    const pasKamera = (cam) => {
      const hf = 2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(cam.fov / 2)) * cam.aspect);
      const d = Math.max(7, 6.9 / Math.tan(hf / 2));
      cam.position.set(0, d * 0.62, d * 0.8);
      cam.lookAt(0, -0.6, -0.3);
    };
    const s = siapkan(wadah.current, 270, onGagal, pasKamera);
    if (!s) return undefined;
    const { renderer, scene, camera } = s;

    const animasiLaut = dasarLaut(scene);
    const AWAL = -4.6;
    const AKHIR = 4.6;
    const zJalur = (i) => 2 - i * 2;

    // Jalur dan gapura finis.
    pembalap.forEach((p, i) => {
      const jalur = new THREE.Mesh(
        new THREE.BoxGeometry(AKHIR - AWAL + 1.5, 0.04, 1.6),
        new THREE.MeshStandardMaterial({ color: warna(p.pemain ? '--primary' : '--hewan-putih'), transparent: true, opacity: p.pemain ? 0.4 : 0.35 }),
      );
      jalur.position.set((AWAL + AKHIR) / 2, -1.15, zJalur(i));
      jalur.receiveShadow = true;
      scene.add(jalur);
    });
    const papan = document.createElement('canvas');
    papan.width = 64;
    papan.height = 16;
    const ctx = papan.getContext('2d');
    for (let x = 0; x < 16; x++) for (let y = 0; y < 4; y++) {
      ctx.fillStyle = (x + y) % 2 ? '#111111' : '#ffffff';
      ctx.fillRect(x * 4, y * 4, 4, 4);
    }
    const tiang = new THREE.MeshStandardMaterial({ color: warna('--game-pasir', '#fde68a') });
    for (const z of [3.2, -3.2]) {
      const t = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 3.4, 10), tiang);
      t.position.set(AKHIR + 0.6, 0.5, z);
      t.castShadow = true;
      scene.add(t);
    }
    const spanduk = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.5, 6.4), new THREE.MeshStandardMaterial({ map: new THREE.CanvasTexture(papan) }));
    spanduk.position.set(AKHIR + 0.6, 2.1, 0);
    scene.add(spanduk);

    // Hewan + cincin penanda pemain.
    const hewan = pembalap.map((p, i) => {
      const g = buatHewan3D(p.id);
      g.scale.setScalar(0.85);
      g.position.set(AWAL, -0.35, zJalur(i));
      scene.add(g);
      if (p.pemain) {
        const cincin = new THREE.Mesh(new THREE.TorusGeometry(0.6, 0.05, 8, 32), new THREE.MeshStandardMaterial({ color: warna('--bintang-laut', '#facc15'), emissive: warna('--bintang-laut', '#facc15'), emissiveIntensity: 0.6 }));
        cincin.rotation.x = Math.PI / 2;
        cincin.position.y = -1.05;
        cincin.position.z = zJalur(i);
        scene.add(cincin);
        g.userData.cincin = cincin;
      }
      return g;
    });

    const gerak = geraklah();
    let sebelum = 0;
    const henti = putar((w) => {
      const dt = Math.min(w - sebelum, 0.1);
      sebelum = w;
      if (gerak) animasiLaut(w, dt);
      hewan.forEach((g, i) => {
        const p = data.current[i];
        const target = AWAL + (Math.min(p.langkah, finis) / finis) * (AKHIR - AWAL);
        g.position.x = gerak ? g.position.x + (target - g.position.x) * Math.min(1, dt * 3) : target;
        g.position.y = -0.35 + (gerak ? Math.sin(w * 2.2 + i) * 0.12 : 0);
        g.rotation.z = gerak ? Math.sin(w * 2.2 + i) * 0.08 : 0;
        if (gerak) g.userData.gerak?.(w + i);
        if (g.userData.cincin) g.userData.cincin.position.x = g.position.x;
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
