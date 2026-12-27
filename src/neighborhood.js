import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

// One batch for the static street. Keep the interactive market and its animated
// shutters separate, so changing an outing doesn't rebuild the neighborhood.
export function createNeighborhood(scene) {
  scene.background = new THREE.Color('#b8e4ed');
  scene.fog = new THREE.Fog('#d5eadf', 17, 60);
  const sun = new THREE.DirectionalLight('#ffefda', 1.88);
  sun.position.set(-6, 12, 8);
  scene.add(sun, new THREE.HemisphereLight('#fffaf3', '#b1bec0', 2.02));

  const parts = [];
  const cube = new THREE.BoxGeometry();
  const sphere = new THREE.SphereGeometry(1, 10, 7);
  const post = new THREE.CylinderGeometry(.84, 1, 1, 8);
  const gable = new THREE.CylinderGeometry(1, 1, 1, 3, 1, false, Math.PI).rotateX(Math.PI / 2);
  const white = '#ffefcf';
  const wood = '#997256';

  function place(shape, color, x, y, z, width, height, depth, roll = 0) {
    const part = shape.clone();
    part.scale(width, height, depth);
    if (roll) part.rotateZ(roll);
    part.translate(x, y, z);
    const tint = new THREE.Color(color);
    const count = part.getAttribute('position').count;
    const colors = new THREE.BufferAttribute(new Float32Array(3 * count), 3);
    for (let i = 0; i < count; ++i) colors.setXYZ(i, tint.r, tint.g, tint.b);
    part.setAttribute('color', colors);
    parts.push(part);
  }
  const box = (color, x, y, z, w, h, d, roll) => place(cube, color, x, y, z, w, h, d, roll);
  const bush = (color, x, y, z, rx, ry, rz) => place(sphere, color, x, y, z, rx, ry, rz);

  // Match the raised curb and paving seams in dressStreet. A staggered,
  // low-contrast brick pattern gives the child a visible reference for walking.
  box('#94c49c', 0, -.20, -12, 44, .3, 64);
  box('#d4b591', 0, -.035, -10, 5, .1, 65);
  const stones = ['#e6c6a4', '#e9ccaf', '#e9cba7', '#e7c9ac', '#e5c8a9'];
  for (let row = 0; row < 57; ++row) {
    const z = 6.6 - row * .8;
    for (let column = 0; column < 5 + row % 2; ++column) {
      const left = column - 2.5 - (row % 2) / 2;
      const x0 = Math.max(-2.5, left);
      const x1 = Math.min(2.5, left + 1);
      const tint = stones[(row * row + column * 3 + row * column) % stones.length];
      box(tint, (x0 + x1) / 2, .011, z, x1 - x0 - .012, .012, .788);
    }
  }
  for (const side of [-1, 1]) {
    box('#f3dfc2', side * 3.6, 0, -10, 2, .16, 65);
    box('#e8d1af', side * 4.63, .03, -10, .12, .12, 65);
    box('#7eb38b', side * 4.94, 0, -10, .5, .09, 65);
  }

  // The door, mat, bench and letter box on the first house belong to the game.
  // Set the wall flush with their backs and leave the doorway clear.
  function cottage(side, z, height, wall, roof, shutters, home = false) {
    const edge = home ? 4.8 : 5.42;
    const x = side * (edge + 1.98);
    const front = z + 2.5;
    const rise = 1.35;
    box(wall, x, height / 2, z, 3.96, height, 5);
    box('#c7a888', x, .13, z, 4.02, .26, 5.04);
    box(white, x, height - .13, z, 4.14, .19, 5.14);
    place(gable, wall, x, height + rise / 3, z, 3.96 / Math.sqrt(3), rise / 1.5, 5);
    const slope = Math.atan2(rise, 1.98);
    for (const sign of [-1, 1]) {
      const tilt = -sign * slope;
      box(roof, x + sign * 1.10, height + .62, z, 2.73, .22, 5.54, tilt);
      box(white, x + sign * 1.10, height + .60, front + .27, 2.71, .13, .09, tilt);
      box(white, x + sign * 1.89, height / 2, front, .16, height, .13);
    }
    box(roof, x, height + rise, z, .22, .18, 5.56);
    box(wall, x + side * 1.16, height + .97, z - 1.3, .51, 1.55, .57);
    box(roof, x + side * 1.16, height + 1.77, z - 1.3, .64, .14, .69);
    box(shutters, x, height + .38, front + .04, .61, .61, .13);
    box(white, x, height + .38, front + .12, .08, .61, .03);
    box(white, x, height + .38, front + .12, .61, .08, .03);

    // A pair of deep windows on the gable, and one or two facing the road.
    function windowAt(centerX, centerZ, facingStreet) {
      function trim(color, offset, y, distance, w, h, d) {
        if (facingStreet) box(color, centerX - side * distance, y, centerZ + offset, d, h, w);
        else box(color, centerX + offset, y, centerZ + distance, w, h, d);
      }
      trim(white, 0, 1.64, .044, 1.19, 1.47, .12);
      trim('#649499', 0, 1.65, .12, .96, 1.22, .08);
      trim('#99c9c7', 0, 1.41, .165, .92, .68, .02);
      trim(white, 0, 1.65, .19, .055, 1.25, .045);
      trim(white, 0, 1.79, .19, .99, .055, .045);
      trim(white, 0, .91, .13, 1.36, .13, .32);
      for (const dx of [-.75, .75]) trim(shutters, dx, 1.64, .07, .27, 1.37, .12);
    }
    for (const dx of [-.93, .93]) windowAt(x + dx, front, false);
    windowAt(edge * side, z - 1.03, true);
    if (!home) windowAt(edge * side, z + 1.03, true);
  }

  const rows = [
    [-1, 1.26, 3.10, '#ffe6bd', '#c78362', '#68a397', true],
    [1, -3.74, 3.54, '#efc8af', '#9b6761', '#81ada9'],
    [-1, -8.74, 3.86, '#b0d0bf', '#557f83', '#ae735b'],
    [1, -13.1, 3.03, '#f8ddad', '#b58262', '#6c9988'],
    [-1, -17.9, 3.20, '#f0cabb', '#aa716c', '#58848a'],
    [1, -22.8, 3.75, '#b1cdbd', '#638c83', '#ae7965'],
    [-1, -27.5, 3.70, '#f9e3bd', '#af7961', '#6c9988'],
    [1, -32, 3.12, '#eacbbb', '#8d7174', '#6c9988'],
    [-1, -36.2, 2.95, '#b3cfbf', '#638c83', '#ae7965'],
  ];
  for (const row of rows) cottage(...row);

  // Keep the crowns beyond the pavement so they never cover the player's head.
  function tree(side, z, size) {
    const x = side * 6.13;
    place(post, wood, x, 1.08, z, .16, 2.3, .16);
    bush('#568f78', x, 2.19, z, size, size * .82, size);
    bush('#79ad83', x + side * .36, 2.84, z - .24, size * .87, size * .90, size * .9);
    bush('#91bb83', x - side * .54, 2.43, z + .55, size * .59, size * .59, size * .58);
    bush('#7cb189', x + .48, .23, z, .77, .45, 1.07);
    bush('#85b67b', x - .44, .21, z + .32, .78, .46, .8);
    const rail = side * 5.17;
    for (const y of [.25, .54]) box('#dbbc88', rail, y, z, .11, .13, 3.48);
    for (let i = -2; i <= 2; i++) box('#f8e1b5', rail - side * .06, .34, z + .77 * i, .15, .75, .17);
  }
  for (const z of [-3.85, -13.4, -22.85, -31.9]) tree(-1, z, 1.34);
  for (const z of [1.1, -8.45, -17.95, -27.64, -36.65]) tree(1, z, 1.24);

  const mesh = new THREE.Mesh(mergeGeometries(parts), new THREE.MeshLambertMaterial({vertexColors: true}));
  mesh.name = 'neighborhood';
  scene.add(mesh);
  for (const geometry of parts) geometry.dispose();
  for (const shape of [cube, sphere, post, gable]) shape.dispose();
}
