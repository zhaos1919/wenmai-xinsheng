import * as THREE from 'three';
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js';
import { writeFile } from 'node:fs/promises';

globalThis.FileReader = class {
  async readAsArrayBuffer(blob) {
    this.result = await blob.arrayBuffer();
    this.onloadend();
  }
};

const site = new THREE.Group();
site.name = 'Juyongguan Cloud Platform — architectural study';
const stone = new THREE.MeshStandardMaterial({ color: 0xc8c1b2, roughness: .94 });
const trim = new THREE.MeshStandardMaterial({ color: 0xddd5c3, roughness: .9 });
const seam = new THREE.MeshStandardMaterial({ color: 0xa39786, roughness: 1 });
const width = 26.84;
const depth = 17.57;
const height = 9.5;
const portal = [[-3.16, 0], [-3.16, 4.8], [-1.9, 7.27], [1.9, 7.27], [3.16, 4.8], [3.16, 0]];

function box(material, size, position) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(...size), material);
  mesh.position.fromArray(position);
  site.add(mesh);
}

function faceDepth(y) {
  return depth / 2 - (depth - 12.9) / 2 * y / height;
}

function faceWidth(y) {
  return width / 2 - (width - 25.21) / 2 * y / height;
}

const outline = new THREE.Shape();
const shapePoints = [[-width / 2, 0], ...portal, [width / 2, 0], [width / 2, height], [-width / 2, height]];
shapePoints.forEach(([x, y], index) => index ? outline.lineTo(x, y) : outline.moveTo(x, y));
outline.closePath();
const body = new THREE.ExtrudeGeometry(outline, { depth: 1, bevelEnabled: false });
const vertices = body.getAttribute('position');
for (let index = 0; index < vertices.count; index += 1) {
  const y = vertices.getY(index);
  const x = vertices.getX(index);
  const xTapered = Math.abs(x) < 3.2 ? x : Math.sign(x) * faceWidth(y);
  vertices.setXYZ(index, xTapered, y, (vertices.getZ(index) * 2 - 1) * faceDepth(y));
}
body.computeVertexNormals();
site.add(new THREE.Mesh(body, stone));

// Recessed joints give scale to the masonry without depicting individual historic stones.
for (const direction of [-1, 1]) {
  for (const heightBand of [.28, .56, 1.1, 8.58, 8.86, 9.28]) {
    const upper = heightBand > 8;
    if (upper) {
      box(trim, [faceWidth(heightBand) * 2 + .21, .15, .20], [0, heightBand, direction * faceDepth(heightBand)]);
    } else {
      const span = faceWidth(heightBand) - 3.18;
      for (const side of [-1, 1]) {
        box(trim, [span + .13, .16, .21], [side * (3.18 + span / 2), heightBand, direction * faceDepth(heightBand)]);
      }
    }
    box(trim, [.20, .15, faceDepth(heightBand) * 2 + .2], [direction * faceWidth(heightBand), heightBand, 0]);
  }

  for (let row = 0; row < 10; row += 1) {
    const y = 1.42 + row * .66;
    const reveal = y < 4.8 ? 3.86 : 3.86 - .53 * (y - 4.8);
    const end = faceWidth(y) - .12;
    for (const side of [-1, 1]) {
      box(seam, [end - reveal, .024, .04], [side * (end + reveal) / 2, y, direction * faceDepth(y)]);
      for (let x = reveal + 1.25 + (row % 2) * .86; x < end - .4; x += 2.14) {
        const jointY = y + .31;
        const joint = new THREE.Mesh(new THREE.CylinderGeometry(.017, .017, .66, 4), seam);
        joint.position.set(side * x, jointY, direction * faceDepth(jointY));
        joint.rotation.x = -direction * Math.atan((depth - 12.9) / (2 * height));
        site.add(joint);
      }
    }
    box(seam, [.04, .022, faceDepth(y) * 2 - .16], [direction * faceWidth(y), y, 0]);
  }

  // Cut stones frame the half-octagonal arch on both façades.
  const frame = portal.map(([x, y]) => new THREE.Vector3(x, y, direction * (faceDepth(y) + .06)));
  for (let segment = 0; segment < frame.length - 1; segment += 1) {
    const start = frame[segment];
    const end = frame[segment + 1];
    const rise = end.clone().sub(start);
    const offset = new THREE.Vector3(-rise.y, rise.x, 0).normalize();
    offset.multiplyScalar(.34);
    const count = Math.ceil(rise.length() / .58);
    for (let index = 0; index < count; index += 1) {
      const center = start.clone().lerp(end, (index + .5) / count).add(offset);
      const block = new THREE.Mesh(new THREE.BoxGeometry(.61, rise.length() / count - .027, .25), trim);
      block.position.copy(center);
      block.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), rise.clone().normalize());
      site.add(block);
    }
  }
}

const glb = await new GLTFExporter().parseAsync(site, { binary: true });
await writeFile(new URL('../public/models/juyongguan-yuntai.glb', import.meta.url), Buffer.from(glb));
