import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';

export async function mountModel(container, { asset, displayHeight = .485, wide = false, heading = 0 }) {
  const { scene: model } = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(
    import.meta.env.BASE_URL + 'models/' + asset,
  );
  model.rotateY(heading);
  const bounds = new THREE.Box3().setFromObject(model);
  const size = bounds.getSize(new THREE.Vector3());
  const center = bounds.getCenter(new THREE.Vector3());
  const scale = displayHeight / size.y;
  if (!Number.isFinite(scale) || scale <= 0) throw new Error('Invalid exhibit bounds');

  const display = new THREE.Group();
  display.scale.setScalar(scale);
  display.position.copy(center).multiplyScalar(-scale);
  display.position.y += displayHeight / 2;
  display.add(model);

  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.setClearColor(0x000000, 0);

  const scene = new THREE.Scene();
  scene.add(display, new THREE.HemisphereLight(0xfff0d0, 0x9688a0, 2.6));
  const key = new THREE.DirectionalLight(0xffedce, 3);
  key.position.set(1, 2, 3);
  scene.add(key);

  const camera = new THREE.PerspectiveCamera(38, 1, .01, 10);
  if (wide) camera.position.set(.44, .38, 1.23);
  else camera.position.set(.22, .38, 1.06);
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.target.set(0, displayHeight / 2, 0);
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
    if (wide) camera.zoom = Math.min(1, camera.aspect / 1.25);
    camera.updateProjectionMatrix();
    renderer.setSize(container.clientWidth, container.clientHeight, false);
    render();
  }).observe(container);
  return {
    reset: () => controls.reset(),
    rotate(yaw, pitch) {
      controls.rotateLeft(yaw);
      controls.rotateUp(pitch);
    },
    zoom(delta) {
      const offset = camera.position.clone().sub(controls.target);
      const distance = THREE.MathUtils.clamp(
        offset.length() * Math.exp(-delta * .15), controls.minDistance, controls.maxDistance,
      );
      camera.position.copy(controls.target).add(offset.setLength(distance));
      controls.update();
    },
    lookOpposite() {
      controls.reset();
      const offset = camera.position.clone().sub(controls.target);
      offset.x *= -1;
      offset.z *= -1;
      camera.position.copy(controls.target).add(offset);
      controls.update();
      render();
    },
  };
}
