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
  const air = warna('--laut-dalam', '#0c4a6e');
  scene.background = air;
  scene.fog = new THREE.Fog(air, 12, 34);
  scene.add(new THREE.HemisphereLight(warna('--laut-langit', '#e0f2fe'), warna('--game-pasir', '#fde68a'), 1.1));
  const matahari = new THREE.DirectionalLight(0xffffff, 1.6);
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

  const karangWarna = ['--karang-1', '--karang-2', '--karang-3'].map((t) => new THREE.MeshStandardMaterial({ color: warna(t), roughness: 0.7 }));
  const posisiKarang = [
    [-6, -3.6], [-3.5, -4.2], [-1, -3.8], [1.5, -4.3], [4, -3.7], [6.5, -4.1], [-5, 3.2], [5.5, 3.4],
  ];
  posisiKarang.forEach(([x, z], i) => {
    const g = new THREE.Group();
    const mat = karangWarna[i % 3];
    for (let c = 0; c < 4; c++) {
      const tinggi = 0.6 + ((i + c) % 3) * 0.35;
      const cabang = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.1, tinggi, 8), mat);
      cabang.position.set((c - 1.5) * 0.18, tinggi / 2, ((c % 2) - 0.5) * 0.2);
      cabang.rotation.z = (c - 1.5) * 0.25;
      cabang.castShadow = true;
      const ujung = new THREE.Mesh(new THREE.SphereGeometry(0.1, 10, 8), mat);
      ujung.position.set(cabang.position.x * 1.4, tinggi, cabang.position.z);
      g.add(cabang, ujung);
    }
    const otak = new THREE.Mesh(new THREE.SphereGeometry(0.28, 16, 12), karangWarna[(i + 1) % 3]);
    otak.scale.y = 0.6;
    otak.position.set(0.45, 0.05, 0.1);
    g.add(otak);
    g.position.set(x, -1.2, z);
    scene.add(g);
  });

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

  const putih = new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: 0.45, roughness: 0.1 });
  const gelembung = Array.from({ length: 18 }, (_, i) => {
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.05 + (i % 3) * 0.03, 8, 6), putih);
    b.position.set(-7 + (i * 0.83) % 14, -1 + (i * 0.37) % 4, -2.5 + (i % 5) * 1.2);
    scene.add(b);
    return { b, laju: 0.4 + (i % 4) * 0.15 };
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
      if (x.b.position.y > 3.5) x.b.position.y = -1.1;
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
        new THREE.MeshStandardMaterial({ color: warna(p.pemain ? '--primary' : '--laut-atas'), transparent: true, opacity: p.pemain ? 0.45 : 0.25 }),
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
