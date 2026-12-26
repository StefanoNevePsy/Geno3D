import * as THREE from 'three';

// Two square swatches in one atlas, long grain on the left and end grain
// on the right. Only the two natural woods and one shared stain are baked.
const swatches = new Map();
const TAU = 2 * Math.PI;
const SIZE = 384;

function grainTable(seed) {
  let state = seed;
  const random = () => {
    state = Math.imul(1664525, state) + 1013904223 | 0;
    return (state >>> 0) / 4294967296;
  };
  const noise = Float32Array.from({ length: 256 * 256 }, () => random() - .5);
  const sample = (x, y) => noise[(x & 255) + ((y & 255) << 8)];
  const smooth = t => t*t*(3-2*t);
  function field(x, y) {
    const i = Math.floor(x), j = Math.floor(y);
    const dx = smooth(x-i), dy = smooth(y-j);
    const a = sample(i,j)*(1-dx) + sample(i+1,j)*dx;
    const b = sample(i,j+1)*(1-dx) + sample(i+1,j+1)*dx;
    return a + (b-a)*dy;
  }
  return { field, random };
}

function grainPixels(finish) {
  const walnut = finish === 'walnut';
  const stain = finish === 'stain';
  const { field, random } = grainTable(walnut ? 148 : stain ? 904 : 392);
  const base = walnut ? [102, 74, 54] : stain ? [251, 250, 249] : [229, 211, 186];
  const pixels = new Uint8ClampedArray(2 * SIZE * SIZE * 4);
  const relief = new Uint8ClampedArray(pixels.length);
  for (let row = 0; row < SIZE; row++) {
    const y = row / SIZE;
    for (let col = 0; col < 2*SIZE; col++) {
      const end = col >= SIZE;
      const x = (col % SIZE) / SIZE;
      // Vary the spacing of the bands along the grain. The face cut
      // crosses the same bands at an angle, with an off-centre heart.
      const bend = .058*field(x*8,y*3) + .009*field(x*32,y*7);
      const u = x + bend * Math.sin(Math.PI*x);
      const radius = end ? Math.hypot((x-.28)*.88, y+.23) : 0;
      const growth = end
        ? radius * 21 + .9*field(x*5,y*5) + .14*field(x*28,y*28)
        : u*38 + 2.95*field(u*8,y*1.65) + .41*field(u*54,y*3);
      const wave = .5 + .5*Math.cos(TAU*growth);
      const late = wave**6 * (.85 + field(growth*2.7,y*4));
      const fibre = end ? field(radius*182,x*25) : field(u*250,y*17);
      const pores = Math.max(0, fibre-.21) * (end ? .6 : 1);
      const broad = end ? field(11*x,11*y) : field(17*u,y*2.7);
      const fine = random()-.5;
      const value = .21 - late*.69 - wave*.18 + broad*1.1 + fibre*1.15 - pores*3.1 + fine*.37;
      const delta = value * (end ? .72 : 1) * (stain ? 11 : walnut ? 20 : 19);
      const i = (row * SIZE*2 + col) * 4;
      pixels[i] = base[0] + delta;
      pixels[i+1] = base[1] + delta * (walnut ? .84 : 1);
      pixels[i+2] = base[2] + delta * (walnut ? .66 : 1.08);
      pixels[i+3] = 255;
      relief[i] = relief[i+1] = relief[i+2] = 135 - late*30 - pores*130 + fine*12;
      relief[i+3] = 255;
    }
  }
  return { pixels, relief };
}

function texture(data) {
  const canvas = document.createElement('canvas');
  canvas.width = SIZE*2;
  canvas.height = SIZE;
  canvas.getContext('2d').putImageData(new ImageData(data, SIZE*2, SIZE), 0, 0);
  const map = new THREE.CanvasTexture(canvas);
  map.anisotropy = 4;
  return map;
}

export function getWoodTextures(color) {
  const finish = color.isWood ? color.id : 'stain';
  if (!swatches.has(finish)) {
    const { pixels, relief } = grainPixels(finish);
    const map = texture(pixels);
    map.colorSpace = THREE.SRGBColorSpace;
    swatches.set(finish, { map, bumpMap: texture(relief) });
  }
  return swatches.get(finish);
}

// Map caps in the horizontal plane. Split vertices at the chart boundary,
// preserving the original smooth normals around bevels and turned edges.
export function woodUVs(geometry, shape) {
  geometry.computeBoundingBox();
  const box = geometry.boundingBox;
  const size = box.getSize(new THREE.Vector3());
  const center = box.getCenter(new THREE.Vector3());
  const turned = geometry.type === 'LatheGeometry';
  const rounded = ['sphere', 'pawn', 'pebble'].includes(shape);
  const source = geometry.attributes;
  const pos = source.position, normal = source.normal;
  const output = new THREE.BufferGeometry();
  const vertices = [], normals = [], uvs = [], faces = [];
  const used = new Map();
  const direction = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
  const count = geometry.index?.count ?? pos.count;
  const index = i => geometry.index ? geometry.index.getX(i) : i;
  for (let i=0; i<count; i+=3) {
    a.fromBufferAttribute(pos,index(i));
    b.fromBufferAttribute(pos,index(i+1));
    c.fromBufferAttribute(pos,index(i+2));
    direction.crossVectors(b.sub(a),c.sub(a));
    if (direction.lengthSq() < 1e-18) continue;
    direction.normalize();
    const cap = Math.abs(direction.y) > (rounded ? .965 : .76);
    const side = !turned && Math.abs(direction.x) > Math.abs(direction.z);
    const chart = cap ? 2 : side ? 1 : 0;
    for (let k=0; k<3; k++) {
      const id = index(i+k);
      const key = id*3 + chart;
      if (!used.has(key)) {
        const x = pos.getX(id), y = pos.getY(id), z = pos.getZ(id);
        // On turned, convex surfaces use distance from a displaced trunk
        // axis. The grain flows through the whole profile without mirroring.
        const u = cap ? .5 + (x-center.x)/Math.max(size.x,size.z)
          : rounded ? .5 + (Math.hypot(x/size.x+.86, z/size.z+.38)-.94)*.62
          : turned ? source.uv.getX(id)
          : .5 + (side ? z-center.z : x-center.x)/(side ? size.z : size.x) * .54;
        const v = cap ? .5 + (z-center.z)/Math.max(size.x,size.z) : (y-box.min.y)/size.y;
        used.set(key, vertices.length/3);
        vertices.push(x,y,z);
        normals.push(normal.getX(id),normal.getY(id),normal.getZ(id));
        uvs.push((cap ? .51 : .01) + u*.48, .02 + v*.96);
      }
      faces.push(used.get(key));
    }
  }
  output.setAttribute('position', new THREE.Float32BufferAttribute(vertices,3));
  output.setAttribute('normal', new THREE.Float32BufferAttribute(normals,3));
  output.setAttribute('uv', new THREE.Float32BufferAttribute(uvs,2));
  output.setIndex(faces);
  return output;
}
