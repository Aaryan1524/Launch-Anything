// lf/stage3d — Three.js stage for real product footage on lit 3D planes, with a deterministic camera rig.
import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
export { THREE };

export function stage(ctx, { background = null, exposure = 1.0, fov = 30 } = {}) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: background == null, preserveDrawingBuffer: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(ctx.dpr); renderer.setSize(ctx.width, ctx.height);
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = exposure;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.domElement.style.cssText = "position:absolute;inset:0;width:100%;height:100%";
  ctx.container.appendChild(renderer.domElement);
  const scene = new THREE.Scene();
  if (background) scene.background = new THREE.Color(background);
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  const camera = new THREE.PerspectiveCamera(fov, ctx.width / ctx.height, 0.1, 100);
  camera.position.set(0, 0, 6);
  return { THREE, renderer, scene, camera, render: () => renderer.render(scene, camera), dispose: () => { renderer.dispose(); pmrem.dispose(); renderer.domElement.remove(); } };
}

/** Soft key + fill + rim, the default product-shot lighting. */
export function studioLights(scene, { key = 2.2, fill = 0.6, rim = 1.4, tint = 0xffffff } = {}) {
  const k = new THREE.DirectionalLight(tint, key); k.position.set(3, 4, 5); scene.add(k);
  const f = new THREE.DirectionalLight(tint, fill); f.position.set(-4, 1, 3); scene.add(f);
  const r = new THREE.DirectionalLight(tint, rim); r.position.set(0, 3, -5); scene.add(r);
  scene.add(new THREE.AmbientLight(tint, 0.15));
  return { key: k, fill: f, rim: r };
}

/** A rounded screen plane carrying a real capture (video element or image URL). material: "matte" | "glass". */
export function screen({ source, width = 3.2, aspect = 16 / 10, radius = 0.08, material = "matte", bezel = 0.04 }) {
  const h = width / aspect, shape = new THREE.Shape(), w = width, r = radius;
  shape.moveTo(-w / 2 + r, -h / 2); shape.lineTo(w / 2 - r, -h / 2); shape.quadraticCurveTo(w / 2, -h / 2, w / 2, -h / 2 + r);
  shape.lineTo(w / 2, h / 2 - r); shape.quadraticCurveTo(w / 2, h / 2, w / 2 - r, h / 2); shape.lineTo(-w / 2 + r, h / 2);
  shape.quadraticCurveTo(-w / 2, h / 2, -w / 2, h / 2 - r); shape.lineTo(-w / 2, -h / 2 + r); shape.quadraticCurveTo(-w / 2, -h / 2, -w / 2 + r, -h / 2);
  const geo = new THREE.ShapeGeometry(shape, 24);
  const uv = geo.attributes.uv; for (let i = 0; i < uv.count; i++) { const x = geo.attributes.position.getX(i), y = geo.attributes.position.getY(i); uv.setXY(i, x / w + 0.5, y / h + 0.5); }
  // video → a canvas copy taken right after each exact seek (VideoTexture can upload the previous frame: nondeterministic)
  let tex, update = () => {};
  if (source instanceof HTMLVideoElement) {
    const cv = document.createElement("canvas"); cv.width = source.videoWidth || 1280; cv.height = source.videoHeight || 800;
    const g = cv.getContext("2d"); tex = new THREE.CanvasTexture(cv);
    update = () => { g.drawImage(source, 0, 0, cv.width, cv.height); tex.needsUpdate = true; };
    update();
  } else tex = new THREE.TextureLoader().load(source);
  tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  const mat = new THREE.MeshPhysicalMaterial(material === "glass"
    // a display emits its own image; a soft clearcoat gives the glass sheen without a mirror hotspot that washes out the UI
    ? { map: tex, emissiveMap: tex, emissive: 0xffffff, emissiveIntensity: 0.55, roughness: 0.45, metalness: 0, clearcoat: 0.6, clearcoatRoughness: 0.32, envMapIntensity: 0.45 }
    : { map: tex, roughness: 0.55, metalness: 0, envMapIntensity: 0.35 });
  const mesh = new THREE.Mesh(geo, mat);
  const back = new THREE.Mesh(new THREE.ExtrudeGeometry(shape, { depth: bezel, bevelEnabled: true, bevelSize: 0.01, bevelThickness: 0.01, bevelSegments: 3 }),
    new THREE.MeshPhysicalMaterial({ color: 0x1a1b1e, roughness: 0.35, metalness: 0.6, clearcoat: 0.6 }));
  // the bevel adds bevelThickness to both caps: sit the whole body behind the screen plane, or its front cap hides the video
  back.position.z = -bezel - 0.01 - 0.003;
  const group = new THREE.Group(); group.add(back, mesh);
  return { group, mesh, texture: tex, update };
}

/** Deterministic camera move: lerp position/target along an eased path for progress p in [0,1]. */
export function rig(camera, p, { from = [0, 0, 6], to = [0.8, 0.3, 4.6], lookFrom = [0, 0, 0], lookTo = [0, 0, 0], ease = (x) => 1 - Math.pow(1 - x, 3) } = {}) {
  const e = ease(Math.min(1, Math.max(0, p)));
  camera.position.set(...from.map((v, i) => v + (to[i] - v) * e));
  camera.lookAt(...lookFrom.map((v, i) => v + (lookTo[i] - v) * e));
  camera.updateProjectionMatrix();
}
