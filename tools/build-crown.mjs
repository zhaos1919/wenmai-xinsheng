import * as THREE from 'three';
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js';
import { writeFile } from 'node:fs/promises';

// GLTFExporter uses the browser FileReader API to assemble the binary GLB.
globalThis.FileReader = class {
  async readAsArrayBuffer(blob) {
    this.result = await blob.arrayBuffer();
    this.onloadend();
  }
};

const crown = new THREE.Group();
crown.name = 'Xiaoduan crown — interpretive model';

function metal(color, metalness = 0.55) {
  return new THREE.MeshStandardMaterial({ color, metalness, roughness: 0.38 });
}

const gold = metal(0xd8a741);
const turquoise = metal(0x168998, 0.3);
const blue = metal(0x125a79, 0.3);
const silk = new THREE.MeshStandardMaterial({ color: 0x175747, roughness: 0.9 });
const lining = new THREE.MeshStandardMaterial({ color: 0x312923, roughness: 0.93 });
const pearl = metal(0xf5e7bf, 0.12);
const ruby = metal(0xb63042, 0.25);
const sapphire = metal(0x315aae, 0.25);
const sphere = new THREE.SphereGeometry(1, 12, 8);

function ellipsoid(parent, material, position, scale, tilt = 0) {
  const mesh = new THREE.Mesh(sphere, material);
  mesh.position.fromArray(position);
  mesh.scale.fromArray(scale);
  mesh.rotation.z = tilt;
  parent.add(mesh);
}

function tube(parent, material, points, radius) {
  const path = new THREE.CatmullRomCurve3(points.map((point) => new THREE.Vector3(...point)));
  parent.add(new THREE.Mesh(new THREE.TubeGeometry(path, 18, radius, 7), material));
}

function ring(height, radius, thickness, material) {
  const mesh = new THREE.Mesh(new THREE.TorusGeometry(radius, thickness, 10, 80), material);
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.y = height;
  crown.add(mesh);
}

function ornament(name, angle, height, distance) {
  const group = new THREE.Group();
  group.name = name;
  group.position.set(Math.sin(angle) * distance, height, Math.cos(angle) * distance);
  group.rotation.y = angle;
  crown.add(group);
  return group;
}

// The museum photographs show a green outer fabric field under the ornaments.
const shellProfile = [[.97, 0], [1, .13], [1.01, .43], [.99, .72], [.90, .99], [.75, 1.20], [.53, 1.36], [.27, 1.44], [0, 1.46]];
const shellGeometry = new THREE.LatheGeometry(
  shellProfile.map(([radius, height]) => new THREE.Vector2(radius, height)),
  80,
);
crown.add(new THREE.Mesh(shellGeometry, silk));
const innerShell = new THREE.Mesh(shellGeometry, lining);
lining.side = THREE.BackSide;
innerShell.scale.set(.966, .98, .966);
crown.add(innerShell);
ring(.05, 1, .055, gold);
ring(.13, 1.015, .05, turquoise);
ring(.26, 1.009, .028, gold);

for (let index = 0; index < 28; index += 1) {
  const setting = ornament('Rim jewel', index * Math.PI * 2 / 28, .16, 1.066);
  ellipsoid(setting, gold, [0, 0, 0], [.062, .059, .025]);
  ellipsoid(setting, index % 2 ? sapphire : ruby, [0, 0, .021], [.035, .035, .024]);
  for (let bead = 0; bead < 8; bead += 1) {
    const angle = bead * Math.PI / 4;
    ellipsoid(setting, pearl, [.051 * Math.cos(angle), .051 * Math.sin(angle), .023], [.013, .013, .013]);
  }
}

// Beaded jewel settings fill the green field below the phoenixes.
for (let index = 0; index < 18; index += 1) {
  const raised = index % 2 === 0;
  const setting = ornament('Beaded floral setting', index * Math.PI / 9, raised ? .49 : .33, 1.026);
  ellipsoid(setting, gold, [0, 0, .018], [.062, .074, .027]);
  ellipsoid(setting, index % 3 === 0 ? ruby : sapphire, [0, 0, .045], [.041, .051, .022]);
  for (let bead = 0; bead < 12; bead += 1) {
    const angle = bead * Math.PI / 6;
    const size = .013;
    ellipsoid(setting, pearl, [.063 * Math.cos(angle), .074 * Math.sin(angle), .038], [size, size, size]);
  }
}

for (let index = 0; index < 44; index += 1) {
  const row = Math.floor(index / 11);
  const angle = (index % 11 + (row % 2) * .5) * Math.PI * 2 / 11;
  const cloud = ornament('Kingfisher-blue cloud', angle, .35 + row * .215, [1.026, 1.018, .996, .924][row]);
  tube(cloud, gold, [[-.19, -.02, 0], [-.1, .037, .023], [-.02, .093, .036], [.08, .065, .035], [.16, .012, 0]], .016);
  for (const offset of [-1, 0, 1]) {
    ellipsoid(cloud, row % 2 ? turquoise : blue, [offset * .084, .036 - Math.abs(offset) * .024, .025], [.099, .051, .031], offset * -.25);
  }
  ellipsoid(cloud, pearl, [0, .054, .06], [.024, .024, .024]);
}

for (let index = 0; index < 9; index += 1) {
  const front = index < 8;
  const angle = front ? (index % 4 - 1.5) * .66 : Math.PI;
  const bird = ornament('Phoenix ' + (index + 1), angle, index < 4 ? .59 : .98, index < 4 ? 1.024 : .912);
  ellipsoid(bird, gold, [0, 0, .12], [.036, .098, .036]);
  ellipsoid(bird, gold, [0, .112, .135], [.033, .033, .036]);
  for (const side of [-1, 1]) {
    for (let feather = 0; feather < 5; feather += 1) {
      const tilt = -side * (.35 + feather * .19);
      const position = [side * (.049 + feather * .027), .064 - feather * .021, .122];
      ellipsoid(bird, gold, position, [.032, .136 - feather * .01, .031], tilt);
      ellipsoid(bird, turquoise, [position[0], position[1], .148], [.022, .106 - feather * .008, .013], tilt);
    }
    tube(bird, gold, [[0, -.045, .11], [side * .028, -.119, .13], [side * .074, -.16, .12]], .013);
  }
  ellipsoid(bird, pearl, [0, .016, .184], [.027, .036, .027]);
}

for (let index = 0; index < 9; index += 1) {
  const angle = (index - 4) * .39;
  const distance = .37 + Math.abs(index - 4) * .067;
  const rise = .59 - Math.abs(index - 4) * .052;
  const dragon = ornament('Dragon ' + (index + 1), angle, 1.20, distance);
  tube(dragon, gold, [[-.11, 0, -.06], [-.21, .17, 0], [-.04, .31, .08], [.10, .37, .10], [.05, rise, .20]], .026);
  tube(dragon, gold, [[-.03, .10, .03], [.09, .22, .08], [.18, .24, .14]], .014);
  ellipsoid(dragon, gold, [.06, rise, .225], [.052, .041, .071]);
  for (const side of [-1, 1]) {
    tube(dragon, gold, [[.06 + side * .019, rise, .205], [.06 + side * .043, rise + .064, .18], [.06 + side * .059, rise + .086, .166]], .009);
  }
  ellipsoid(dragon, ruby, [.063, rise - .043, .278], [.025, .025, .025]);
  ellipsoid(dragon, pearl, [.063, rise - .104, .278], [.027, .034, .027]);
}

for (const side of [-1, 1]) {
  for (let index = 0; index < 3; index += 1) {
    const wing = ornament('Side fan ' + side + ' / ' + (index + 1), side * (1.86 + index * .24), .23 + index * .075, .86);
    const tilt = -side * (.64 + index * .12);
    ellipsoid(wing, gold, [side * .11, 0, 0], [.22, .41, .034], tilt);
    ellipsoid(wing, blue, [side * .11, 0, .031], [.20, .38, .018], tilt);
    for (let detail = 0; detail < 3; detail += 1) {
      ellipsoid(wing, detail === 1 ? ruby : gold, [side * (.015 + detail * .085), .12 - detail * .12, .055], [.042, .042, .022]);
      ellipsoid(wing, pearl, [side * (.035 + detail * .10), -.23 - detail * .02, .06], [.026, .034, .025]);
    }
  }
}

const bounds = new THREE.Box3().setFromObject(crown);
const scale = .485 / (bounds.max.y - bounds.min.y);
crown.position.y = -bounds.min.y * scale;
crown.scale.setScalar(scale);
const glb = await new GLTFExporter().parseAsync(crown, { binary: true });
await writeFile(new URL('../public/models/xiaoduan-crown.glb', import.meta.url), Buffer.from(glb));
