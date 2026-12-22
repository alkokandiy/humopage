import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { buildCar } from '../three/buildCar';
import { gsap, ScrollTrigger, prefersReduced } from '../lib/motion';

/**
 * The hero. HUMO-01 in three dimensions, lit like a studio product shot.
 *
 * The pointer turns the car and steers the front wheels -- the wheels follow
 * the cursor a beat later than the body, so it reads as a car being steered
 * rather than a model being rotated. Scrolling away turns it to profile and
 * rolls the wheels. The car powers up on arrival: the studio light rises
 * from nothing while it swings round into its three-quarter pose.
 *
 * Renders only while on screen and while the tab is visible.
 */
export default function Car3D({ onReady }) {
  const hostRef = useRef(null);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return undefined;
    const reduced = prefersReduced();

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    renderer.setClearColor(0x000000, 0);
    host.appendChild(renderer.domElement);
    renderer.domElement.style.display = 'block';

    const scene = new THREE.Scene();
    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environmentIntensity = reduced ? 1 : 0;

    const key = new THREE.DirectionalLight(0xffffff, 1.6);
    key.position.set(2.5, 4, 3);
    scene.add(key);
    // A cool rim from behind to lift the silhouette off a dark page.
    const rim = new THREE.DirectionalLight(0x7aa6ff, 2.4);
    rim.position.set(-4, 2.2, -3.5);
    scene.add(rim);
    const lights = [key, rim];
    const baseIntensity = lights.map((l) => l.intensity);
    if (!reduced) lights.forEach((l) => { l.intensity = 0; });

    const { car, frontPivots, spinners } = buildCar();
    const rig = new THREE.Group(); // yaw/pitch from pointer and scroll
    rig.add(car);
    scene.add(rig);

    // Contact shadow: a soft ellipse, cheaper and softer than a shadow map.
    const sc = document.createElement('canvas');
    sc.width = 256;
    sc.height = 128;
    const sx = sc.getContext('2d');
    const grd = sx.createRadialGradient(128, 64, 4, 128, 64, 128);
    grd.addColorStop(0, 'rgba(0,0,0,0.85)');
    grd.addColorStop(0.45, 'rgba(0,0,0,0.45)');
    grd.addColorStop(1, 'rgba(0,0,0,0)');
    sx.fillStyle = grd;
    sx.fillRect(0, 0, 256, 128);
    const shadowTex = new THREE.CanvasTexture(sc);
    const shadow = new THREE.Mesh(
      new THREE.PlaneGeometry(3.6, 1.9),
      new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false, opacity: 0.9 }),
    );
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.y = 0.002;
    rig.add(shadow);

    const camera = new THREE.PerspectiveCamera(26, 1, 0.1, 60);
    const target = new THREE.Vector3(0, 0.5, 0);

    const resize = () => {
      const w = host.clientWidth;
      const h = host.clientHeight;
      if (!w || !h) return;
      renderer.setSize(w, h, false);
      renderer.domElement.style.width = `${w}px`;
      renderer.domElement.style.height = `${h}px`;
      camera.aspect = w / h;
      // Fit the car's width to the horizontal field of view, which is what
      // shrinks on a portrait phone. About 3.1 m covers the car at any yaw.
      const tanHalfH = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * camera.aspect;
      const dist = Math.max(6.1, 3.1 / (2 * tanHalfH));
      camera.position.set(0, 0.5 + 1.0 * (dist / 6.1), dist); // same elevation angle at any distance
      camera.lookAt(target);
      camera.updateProjectionMatrix();
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(host);

    /* Input */
    const BASE_YAW = -0.62; // three-quarter front, nose toward the reader's left
    const state = {
      px: 0, py: 0, // pointer target, -1..1
      yaw: BASE_YAW, pitch: 0, steer: 0,
      intro: reduced ? 0 : 1, // 1 = still swinging in
      scroll: 0, // 0..1 through the hero
      roll: 0,
    };
    const onMove = (e) => {
      state.px = (e.clientX / window.innerWidth) * 2 - 1;
      state.py = (e.clientY / window.innerHeight) * 2 - 1;
    };
    window.addEventListener('pointermove', onMove, { passive: true });

    let st = null;
    if (!reduced) {
      st = ScrollTrigger.create({
        trigger: host.closest('section') || host,
        start: 'top top',
        end: 'bottom top',
        scrub: true,
        onUpdate: (self) => { state.scroll = self.progress; },
      });
    }

    /* Entrance */
    let introTl = null;
    if (!reduced) {
      introTl = gsap.timeline({ delay: 0.15 });
      introTl.to(state, { intro: 0, duration: 2.4, ease: 'power3.out' }, 0);
      introTl.to(scene, { environmentIntensity: 1, duration: 1.8, ease: 'power2.inOut' }, 0);
      lights.forEach((l, i) => introTl.to(l, { intensity: baseIntensity[i], duration: 1.6, ease: 'power2.inOut' }, 0.2));
    }

    /* Loop */
    let raf = 0;
    let visible = true;
    let lastT = performance.now();
    let readySent = false;
    const clock = new THREE.Clock();

    const frame = () => {
      raf = requestAnimationFrame(frame);
      if (!visible || document.hidden) return;
      const now = performance.now();
      const dt = Math.min(0.05, (now - lastT) / 1000);
      lastT = now;
      const t = clock.getElapsedTime();
      const k = 1 - Math.exp(-dt * 3.2); // body follows quickly
      const kw = 1 - Math.exp(-dt * 2.0); // wheels follow a beat later

      const idle = reduced ? 0 : Math.sin(t * 0.35) * 0.04;
      const targetYaw = BASE_YAW + state.px * 0.32 + idle + state.scroll * 1.15 - state.intro * 1.5;
      const targetPitch = state.py * 0.05;
      state.yaw += (targetYaw - state.yaw) * k;
      state.pitch += (targetPitch - state.pitch) * k;
      state.steer += (-state.px * 0.38 - state.steer) * kw;

      rig.rotation.y = state.yaw;
      rig.rotation.x = state.pitch;
      rig.position.y = state.scroll * 0.35;
      const s = 1 - state.intro * 0.08;
      rig.scale.setScalar(s);
      frontPivots.forEach((p) => { p.rotation.y = state.steer; });

      // Wheels roll with scroll, and creep while the car swings in.
      state.roll = state.scroll * 9 + state.intro * 3;
      spinners.forEach(({ spin, sd }) => { spin.rotation.z = -state.roll * sd; });

      renderer.render(scene, camera);
      if (!readySent) {
        readySent = true;
        onReady?.();
        window.dispatchEvent(new Event('humo:car-ready'));
      }
    };
    // Draw once straight away, whatever is on screen. Otherwise a reload
    // while scrolled down never draws the car, never reports ready, and the
    // loader sits out its full timeout.
    renderer.render(scene, camera);
    readySent = true;
    onReady?.();
    window.dispatchEvent(new Event('humo:car-ready'));
    raf = requestAnimationFrame(frame);

    const io = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; }, { threshold: 0 });
    io.observe(host);

    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      ro.disconnect();
      window.removeEventListener('pointermove', onMove);
      st?.kill();
      introTl?.kill();
      scene.traverse((o) => {
        if (o.geometry) o.geometry.dispose();
        if (o.material) {
          (Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => {
            m.map?.dispose();
            m.dispose();
          });
        }
      });
      pmrem.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, [onReady]);

  return <div ref={hostRef} className="absolute inset-0" aria-hidden="true" />;
}
