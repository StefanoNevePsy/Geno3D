import * as THREE from 'three';
import { PIECE_SIZES } from '../constants.js';
import { turnedProfile } from './profiles.js';

const geometryCache = new Map();

// Helper: crea un profilo rettangolare con angoli arrotondati
function createRoundedRectShape(width, depth, radius) {
  const shape = new THREE.Shape();
  const hw = width / 2;
  const hd = depth / 2;
  const r = Math.min(radius, hw * 0.45, hd * 0.45);

  shape.moveTo(-hw + r, -hd);
  shape.lineTo(hw - r, -hd);
  shape.quadraticCurveTo(hw, -hd, hw, -hd + r);
  shape.lineTo(hw, hd - r);
  shape.quadraticCurveTo(hw, hd, hw - r, hd);
  shape.lineTo(-hw + r, hd);
  shape.quadraticCurveTo(-hw, hd, -hw, hd - r);
  shape.lineTo(-hw, -hd + r);
  shape.quadraticCurveTo(-hw, -hd, -hw + r, -hd);

  return shape;
}

// Crea e memorizza in cache la geometria artigianale del pezzo (ottimizzata per fluidità 60fps e raycasting rapido)
export function createPieceGeometry(shape, sizeId) {
  const key = `${shape}-${sizeId}`;
  if (geometryCache.has(key)) return geometryCache.get(key);

  const sizeDef = PIECE_SIZES.find((s) => s.id === sizeId) || PIECE_SIZES[1];
  const m = sizeDef.multiplier;
  const h = sizeDef.height;
  const w = 1.1 * m;

  let geo;

  switch (shape) {
    case 'pawn':
    case 'pebble':
    case 'sphere':
    case 'token':
    case 'cylinder': {
      const points = turnedProfile(shape, w, h, m).map(([r,y]) => new THREE.Vector2(r,y));
      geo = new THREE.LatheGeometry(points, 40);
      break;
    }
    case 'arch': {
      const r = w * .84, inner = w * .43, bevel = .04*m;
      const spring = h - r;
      const path = new THREE.Shape();
      path.moveTo(-r+bevel, bevel);
      path.lineTo(-r+bevel, spring);
      path.absarc(0, spring, r-bevel, Math.PI, 0, true);
      path.lineTo(r-bevel, bevel);
      path.lineTo(inner+bevel, bevel);
      path.lineTo(inner+bevel, spring);
      path.absarc(0, spring, inner+bevel, 0, Math.PI, false);
      path.lineTo(-inner-bevel, bevel);
      path.closePath();
      geo = new THREE.ExtrudeGeometry(path, {
        depth: w*.72-2*bevel, bevelSegments: 3, curveSegments: 14,
        bevelSize: bevel, bevelThickness: bevel
      });
      geo.translate(0,0,bevel-w*.36);
      break;
    }

    case 'cube': {
      const s = 1.45 * m;
      const bevel = 0.05 * m;
      const rectShape = createRoundedRectShape(s - bevel * 2, s - bevel * 2, 0.13 * m);
      geo = new THREE.ExtrudeGeometry(rectShape, {
        depth: s - bevel * 2,
        bevelEnabled: true,
        bevelSegments: 3,
        curveSegments: 4,
        steps: 1,
        bevelSize: bevel,
        bevelThickness: bevel
      });
      geo.rotateX(-Math.PI / 2);
      geo.computeBoundingBox();
      geo.translate(0, -geo.boundingBox.min.y, 0);
      break;
    }

    case 'wedge': {
      const baseW = w * 1.15;
      const depth = w * 1.1;
      const bevel = 0.04 * m;
      const shape2d = new THREE.Shape();

      shape2d.moveTo(-baseW / 2, -depth * 0.45 + bevel);
      shape2d.lineTo(baseW / 2, -depth * 0.45 + bevel);
      shape2d.lineTo(0, depth * 0.55 - bevel * 2);
      shape2d.closePath();

      geo = new THREE.ExtrudeGeometry(shape2d, {
        depth: h - bevel * 2,
        bevelEnabled: true,
        bevelSegments: 3,
        curveSegments: 3,
        steps: 1,
        bevelSize: bevel,
        bevelThickness: bevel
      });
      geo.rotateX(-Math.PI / 2);
      geo.computeBoundingBox();
      geo.translate(0, -geo.boundingBox.min.y, 0);
      break;
    }

    case 'box':
    default: {
      const bevel = 0.045 * m;
      const bw = w - bevel * 2;
      const bd = w * 0.85 - bevel * 2;
      const rectShape = createRoundedRectShape(bw, bd, 0.11 * m);
      geo = new THREE.ExtrudeGeometry(rectShape, {
        depth: h - bevel * 2,
        bevelEnabled: true,
        bevelSegments: 3,
        curveSegments: 4,
        steps: 1,
        bevelSize: bevel,
        bevelThickness: bevel
      });
      geo.rotateX(-Math.PI / 2);
      geo.computeBoundingBox();
      geo.translate(0, -geo.boundingBox.min.y, 0);
      break;
    }
  }

  geo.computeVertexNormals();
  geo.computeBoundingBox();
  geo.computeBoundingSphere();
  geometryCache.set(key, geo);
  return geo;
}

// Project the actual vertices onto the vertical axis after the ZXY rotation.
// Keep only the most recent tilt per geometry, including during slider gestures.
const extents = new WeakMap();
export function tiltedBounds(geometry, rx, rz) {
  const cached = extents.get(geometry);
  if (cached && cached.rx === rx && cached.rz === rz) return cached;
  const x = Math.sin(rz);
  const y = Math.cos(rx) * Math.cos(rz);
  const z = -Math.sin(rx) * Math.cos(rz);
  const vertices = geometry.attributes.position.array;
  let min = Infinity;
  let max = -Infinity;
  for (let i = 0; i < vertices.length; i += 3) {
    const level = vertices[i]*x + vertices[i+1]*y + vertices[i+2]*z;
    min = Math.min(min, level);
    max = Math.max(max, level);
  }
  const bounds = { rx, rz, min, height: max-min };
  extents.set(geometry, bounds);
  return bounds;
}
