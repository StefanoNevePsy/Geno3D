import { getWoodTextures } from './wood.js';
import { tiltedBounds } from './pieceGeometry.js';
export { createPieceGeometry } from './pieceGeometry.js';
import * as THREE from 'three';
import { PIECE_COLORS, LINK_TYPES } from '../constants';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
export { updateGazePinOnGroup } from './inlay.js';

// Cache globali per evitare allocazioni ridondanti e ridurre il consumo energetico GPU/CPU
const textureCache = new Map();
const materialCache = new Map();

// Generatore deterministico pseudo-random per texture coerenti
function seededRandom(seed) {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

// Genera texture per il vassoio di lavoro
export function createTrayWoodTexture() {
  if (textureCache.has('tray-wood')) return textureCache.get('tray-wood');

  const size = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#EAE0D0';
  ctx.fillRect(0, 0, size, size);

  const rand = seededRandom(4201);

  const numPlanks = 6;
  const plankWidth = size / numPlanks;
  for (let p = 0; p < numPlanks; p++) {
    const x0 = p * plankWidth;
    const toneShift = Math.round((rand() - 0.5) * 10);
    ctx.fillStyle = `rgb(${234 + toneShift}, ${224 + toneShift}, ${208 + toneShift})`;
    ctx.fillRect(x0, 0, plankWidth, size);

    if (p > 0) {
      ctx.strokeStyle = 'rgba(110, 88, 65, 0.14)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(x0, 0);
      ctx.lineTo(x0, size);
      ctx.stroke();
    }

    // Cut each plank from a different strip of the ash swatch.
    const ash = getWoodTextures(PIECE_COLORS[0]).map.image;
    const strip = ash.width * .15;
    const start = ash.width * (.025 + .29 * rand());
    ctx.save();
    ctx.globalAlpha = .42;
    ctx.drawImage(ash, start, 0, strip, ash.height, x0, 0, plankWidth, size);
    ctx.restore();
  }

  const center = size / 2;
  const radGrad = ctx.createRadialGradient(center, center, size * 0.25, center, center, size * 0.5);
  radGrad.addColorStop(0, 'rgba(255, 252, 245, 0.08)');
  radGrad.addColorStop(0.8, 'rgba(160, 135, 105, 0.02)');
  radGrad.addColorStop(1, 'rgba(110, 88, 64, 0.18)');
  ctx.fillStyle = radGrad;
  ctx.fillRect(0, 0, size, size);

  const rings = [90, 175, 260, 345, 430];
  rings.forEach((r, idx) => {
    ctx.strokeStyle = idx === 1 ? 'rgba(65, 55, 45, 0.15)' : 'rgba(65, 55, 45, 0.09)';
    ctx.lineWidth = idx === 1 ? 1.8 : 1.2;
    ctx.setLineDash(idx % 2 === 0 ? [6, 8] : []);
    ctx.beginPath();
    ctx.arc(center, center, r, 0, Math.PI * 2);
    ctx.stroke();
  });
  ctx.setLineDash([]);

  ctx.strokeStyle = 'rgba(55, 45, 35, 0.11)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(center - 440, center);
  ctx.lineTo(center + 440, center);
  ctx.moveTo(center, center - 440);
  ctx.lineTo(center, center + 440);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(46, 71, 59, 0.28)';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(center - 18, center);
  ctx.lineTo(center + 18, center);
  ctx.moveTo(center, center - 18);
  ctx.lineTo(center, center + 18);
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(center, center, 5, 0, Math.PI * 2);
  ctx.stroke();

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  textureCache.set('tray-wood', texture);
  return texture;
}

// Materiale cachato per ogni pezzo
export function getPieceMaterial(colorId) {
  const key = colorId;
  if (materialCache.has(key)) return materialCache.get(key);

  const colorDef = PIECE_COLORS.find((c) => c.id === colorId) || PIECE_COLORS[0];
  const { map, bumpMap } = getWoodTextures(colorDef);

  const mat = new THREE.MeshStandardMaterial({
    color: colorDef.isWood ? '#FFFFFF' : colorDef.hex,
    map,
    bumpMap,
    bumpScale: colorDef.isWood ? 0.014 : 0.006,
    roughness: colorDef.roughness - .09,
    metalness: 0
  });

  materialCache.set(key, mat);
  return mat;
}

// Applica la rotazione tridimensionale completa (asse Y = sguardo, asse X = beccheggio/ribaltamento, asse Z = rollio/fianco)
// garantendo che il punto più basso del pezzo poggi sempre esattamente sul piano d'appoggio (y = 0 locale) senza compenetrare il tavolo
const _tempEuler = new THREE.Euler();
const _tempQuat = new THREE.Quaternion();

export function applyPieceTransform3D(meshGroup, piece) {
  meshGroup.position.set(piece.x, piece.y || 0, piece.z);
  meshGroup.rotation.set(0, piece.rotationY || 0, 0);

  let tiltGroup = meshGroup.getObjectByName('tilt-pivot');
  if (!tiltGroup) return;

  const rx = piece.rotationX || 0;
  const rz = piece.rotationZ || 0;

  if (Math.abs(rx) < 0.001 && Math.abs(rz) < 0.001) {
    tiltGroup.rotation.set(0, 0, 0);
    tiltGroup.position.set(0, 0, 0);
    return;
  }

  _tempEuler.set(rx, 0, rz, 'ZXY');
  _tempQuat.setFromEuler(_tempEuler);
  tiltGroup.quaternion.copy(_tempQuat);

  const mainMesh = tiltGroup.getObjectByName('piece-body');
  const min = mainMesh ? tiltedBounds(mainMesh.geometry, rx, rz).min : 0;
  tiltGroup.position.set(0, -min, 0);
}

// Costruisce la geometria 3D specifica per ciascuno dei 5 tipi di filo relazionale sistemico
export function buildLinkMeshGroup(link, sourcePiece, targetPiece) {
  const linkGroup = new THREE.Group();
  const linkTypeDef = LINK_TYPES.find((t) => t.id === link.type) || LINK_TYPES[0];

  const p1 = new THREE.Vector3(sourcePiece.x, (sourcePiece.y || 0) + 0.26, sourcePiece.z);
  const p2 = new THREE.Vector3(targetPiece.x, (targetPiece.y || 0) + 0.26, targetPiece.z);

  const dir = new THREE.Vector3().subVectors(p2, p1);
  const dist = dir.length();
  if (dist < 0.05) return linkGroup;

  const unitDir = dir.clone().normalize();
  const up = new THREE.Vector3(0, 1, 0);
  const side = new THREE.Vector3().crossVectors(unitDir, up).normalize();
  if (side.lengthSq() < 0.001) side.set(1, 0, 0);

  const midPoint = new THREE.Vector3().addVectors(p1, p2).multiplyScalar(0.5);
  const baseArcY = Math.max(0.12, Math.min(p1.y, p2.y) + Math.min(0.35, dist * 0.04));
  midPoint.y = baseArcY;

  const mat = new THREE.MeshStandardMaterial({
    color: linkTypeDef.color,
    roughness: 0.58,
    metalness: 0.08
  });

  const radius = linkTypeDef.thickness || 0.07;

  if (linkTypeDef.style === 'zigzag') {
    const segments = Math.max(8, Math.min(20, Math.floor(dist * 3.0)));
    const points = [p1.clone()];
    const amp = Math.min(0.26, Math.max(0.12, dist * 0.055));

    for (let i = 1; i < segments; i++) {
      const t = i / segments;
      const basePt = new THREE.Vector3().lerpVectors(p1, p2, t);
      basePt.y = THREE.MathUtils.lerp(p1.y, p2.y, t) + Math.sin(t * Math.PI) * 0.12;
      const sign = i % 2 === 0 ? 1 : -1;
      const env = Math.sin(t * Math.PI);
      basePt.addScaledVector(side, sign * amp * env);
      basePt.y += (i % 2 === 0 ? 0.04 : -0.04) * env;
      points.push(basePt);
    }
    points.push(p2.clone());

    const curve = new THREE.CatmullRomCurve3(points, false, 'catmullrom', 0.12);
    const geo = new THREE.TubeGeometry(curve, segments * 4, radius * 0.88, 6, false);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.castShadow = true;
    linkGroup.add(mesh);
  } else if (linkTypeDef.style === 'dashed') {
    const curve = new THREE.CatmullRomCurve3([p1, midPoint, p2]);
    const dashCount = Math.max(5, Math.min(16, Math.floor(dist * 2.0)));
    const dashes = [];
    for (let i = 0; i < dashCount; i++) {
      const tStart = (i + 0.15) / dashCount;
      const tEnd = (i + 0.72) / dashCount;
      const ptA = curve.getPoint(tStart);
      const ptB = curve.getPoint(tEnd);
      const segCurve = new THREE.LineCurve3(ptA, ptB);
      dashes.push(new THREE.TubeGeometry(segCurve, 2, radius * 0.95, 6, false));
    }
    const mesh = new THREE.Mesh(mergeGeometries(dashes), mat);
    dashes.forEach((geometry) => geometry.dispose());
    mesh.castShadow = true;
    linkGroup.add(mesh);
  } else if (linkTypeDef.style === 'double') {
    const steps = 24;
    const strandA = [];
    const strandB = [];
    const twistTurns = Math.max(2, Math.round(dist * 0.85));
    const offsetR = radius * 1.35;

    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const basePt = new THREE.Vector3().lerpVectors(p1, p2, t);
      basePt.y = THREE.MathUtils.lerp(p1.y, p2.y, t) + Math.sin(t * Math.PI) * 0.16;

      const env = Math.sin(t * Math.PI);
      const angle = t * Math.PI * 2 * twistTurns;
      const dx = Math.cos(angle) * offsetR * env;
      const dy = Math.sin(angle) * offsetR * 0.65 * env;

      const ptA = basePt.clone().addScaledVector(side, dx);
      ptA.y += dy;
      strandA.push(ptA);

      const ptB = basePt.clone().addScaledVector(side, -dx);
      ptB.y -= dy;
      strandB.push(ptB);
    }

    const curveA = new THREE.CatmullRomCurve3(strandA);
    const curveB = new THREE.CatmullRomCurve3(strandB);
    const geoA = new THREE.TubeGeometry(curveA, 32, radius * 0.78, 6, false);
    const geoB = new THREE.TubeGeometry(curveB, 32, radius * 0.78, 6, false);

    const meshA = new THREE.Mesh(geoA, mat);
    const meshB = new THREE.Mesh(geoB, mat);
    meshA.castShadow = true;
    meshB.castShadow = true;
    linkGroup.add(meshA, meshB);
  } else if (linkTypeDef.style === 'cutoff') {
    const curve = new THREE.CatmullRomCurve3([p1, midPoint, p2]);
    const leftPts = [];
    const rightPts = [];
    for (let i = 0; i <= 10; i++) {
      leftPts.push(curve.getPoint((i / 10) * 0.43));
      rightPts.push(curve.getPoint(0.57 + (i / 10) * 0.43));
    }

    const leftGeo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(leftPts), 12, radius, 6, false);
    const rightGeo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(rightPts), 12, radius, 6, false);
    const leftMesh = new THREE.Mesh(leftGeo, mat);
    const rightMesh = new THREE.Mesh(rightGeo, mat);
    leftMesh.castShadow = true;
    rightMesh.castShadow = true;
    linkGroup.add(leftMesh, rightMesh);

    const barrierGroup = new THREE.Group();
    barrierGroup.position.copy(midPoint);
    barrierGroup.lookAt(p2.x, midPoint.y, p2.z);

    const barGeo = new THREE.BoxGeometry(0.65, 0.55, 0.07);
    const bar1 = new THREE.Mesh(barGeo, mat);
    bar1.position.set(0, 0.08, -0.09);
    bar1.rotation.z = 0.22;
    bar1.castShadow = true;

    const bar2 = new THREE.Mesh(barGeo, mat);
    bar2.position.set(0, 0.08, 0.09);
    bar2.rotation.z = 0.22;
    bar2.castShadow = true;

    barrierGroup.add(bar1, bar2);
    linkGroup.add(barrierGroup);
  } else {
    const curve = new THREE.CatmullRomCurve3([p1, midPoint, p2]);
    const tubeGeo = new THREE.TubeGeometry(curve, 24, radius, 8, false);
    const mesh = new THREE.Mesh(tubeGeo, mat);
    mesh.castShadow = true;
    linkGroup.add(mesh);
  }

  return linkGroup;
}
