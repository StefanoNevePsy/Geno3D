import * as THREE from 'three';
import { getPieceDimensions } from './physicsUtils.js';
import { createPieceGeometry } from './pieceGeometry.js';

// A closed brass collar with a rolled lip. Its skirt sits inside the wood.
// Both parts share a local axis (+Z) normal to the surface.
function turn(points) {
  const section = points.map(([radius, z]) => new THREE.Vector2(radius, z));
  return new THREE.LatheGeometry(section, 36).rotateX(Math.PI / 2);
}

const collar = turn([
  [.064, -.048], [.105, -.048], [.105, -.001], [.103, .004],
  [.098, .009], [.091, .012], [.076, .012], [.069, .010],
  [.065, .007], [.064, .003], [.064, -.048]
]);
const center = turn([
  [0, -.048], [.066, -.048], [.066, .002], [.062, .005], [.054, .0065], [0, .008]
]);
const ebony = new THREE.MeshStandardMaterial({ color: '#211911', roughness: .38 });
const brass = new THREE.MeshStandardMaterial({
  color: '#e5b865', roughness: .31, metalness: .33, emissive: '#553715', emissiveIntensity: .28
});

const mounts = new WeakMap();
const forward = new THREE.Vector3(0, 0, 1);

// Only trace the first time a shape/size is used. The result is local to
// the body, so orientation, animation and stacking need no new raycasts.
export function getMount(piece) {
  const geometry = createPieceGeometry(piece.shape, piece.size);
  if (mounts.has(geometry)) return mounts.get(geometry);
  const dims = getPieceDimensions(piece);
  const top = piece.shape === 'token';
  const origin = top
    ? new THREE.Vector3(0, geometry.boundingBox.max.y + 1, dims.width * .365)
    : new THREE.Vector3(0, dims.gazeY, geometry.boundingBox.max.z + 1);
  const direction = top ? new THREE.Vector3(0, -1, 0) : new THREE.Vector3(0, 0, -1);
  const ray = new THREE.Raycaster(origin, direction);
  const surface = new THREE.Mesh(geometry, ebony);
  const [hit] = ray.intersectObject(surface, false);
  if (!hit) throw new Error('Punto di innesto mancante per ' + piece.shape);
  // The actual face is flat on the disk, blocks, arch and wedge. Interpolated
  // bevel normals would tilt the mounting plane away from the face.
  const curved = ['pebble', 'pawn', 'sphere'].includes(piece.shape);
  const normal = curved ? hit.normal.clone().normalize() : direction.negate();
  const mount = {
    position: hit.point,
    rotation: new THREE.Quaternion().setFromUnitVectors(forward, normal),
    scale: THREE.MathUtils.clamp(dims.multiplier, .72, 1.3)
  };
  mounts.set(geometry, mount);
  return mount;
}

export function updateGazePinOnGroup(targetGroup, piece) {
  let pin = targetGroup.getObjectByName('front-dot');
  if (!pin) {
    pin = new THREE.Group();
    pin.name = 'front-dot';
    const inset = new THREE.Mesh(center, ebony);
    const rim = new THREE.Mesh(collar, brass);
    inset.name = 'intarsio';
    rim.name = 'ghiera';
    pin.add(inset, rim);
    targetGroup.add(pin);
  }
  const mount = getMount(piece);
  pin.position.copy(mount.position);
  pin.quaternion.copy(mount.rotation);
  pin.scale.setScalar(mount.scale);
}
