import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';

export async function mountCrown(container) {
  const { scene: crown } = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(
    import.meta.env.BASE_URL + 'models/xiaoduan-crown-web.glb',
  );
  const bounds = new THREE.Box3().setFromObject(crown);
  const size = bounds.getSize(new THREE.Vector3());
  const center = bounds.getCenter(new THREE.Vector3());
  const scale = .485 / size.y;
  if (!Number.isFinite(scale) || scale <= 0) throw new Error('Invalid crown bounds');

  const display = new THREE.Group();
  display.scale.setScalar(scale);
  display.position.copy(center).multiplyScalar(-scale);
  display.position.y += .2425;
  display.add(crown);

  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.setClearColor(0x000000, 0);

  const scene = new THREE.Scene();
  scene.add(display, new THREE.HemisphereLight(0xfff0d0, 0x9688a0, 2.6));
  const key = new THREE.DirectionalLight(0xffedce, 3);
  key.position.set(1, 2, 3);
  scene.add(key);

  const camera = new THREE.PerspectiveCamera(38, 1, .01, 10);
  camera.position.set(.22, .38, 1.06);
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.target.set(0, .24, 0);
  controls.enablePan = false;
  controls.minDistance = .26;
  controls.maxDistance = 2.2;
  controls.update();
  controls.saveState();

  function render() {
    renderer.render(scene, camera);
  }

  controls.addEventListener('change', render);
  container.replaceChildren(renderer.domElement);
  new ResizeObserver(() => {
    if (!container.clientWidth || !container.clientHeight) return;
    camera.aspect = container.clientWidth / container.clientHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(container.clientWidth, container.clientHeight, false);
    render();
  }).observe(container);
  return controls;
}
