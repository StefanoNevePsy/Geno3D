import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { PIECE_SHAPES, PIECE_SIZES } from '../src/constants.js';
import { updateGazePinOnGroup } from '../src/utils/inlay.js';
import { createPieceGeometry } from '../src/utils/pieceGeometry.js';

for (const { id: shape } of PIECE_SHAPES) {
  test(shape + ' · la ghiera entra nel legno lungo tutto il bordo', () => {
    const pivot = new THREE.Group();
    const body = new THREE.Mesh();
    pivot.add(body);
    for (const { id: size } of PIECE_SIZES) {
      body.geometry = createPieceGeometry(shape, size);
      updateGazePinOnGroup(pivot, { shape, size });
      assert.equal(pivot.children.length, 2);
      const pin = pivot.getObjectByName('front-dot');
      assert.equal(pin.children.length, 2);
      const rim = pin.getObjectByName('ghiera');
      // Tilt and translate the whole assembly, then probe the wood at each
      // point around the rim, measuring depth in the pin's coordinate system.
      pivot.rotation.set(.63, -1.27, .29, 'ZXY');
      pivot.position.set(1.7, 2.2, -3.1);
      pivot.updateMatrixWorld(true);
      const { position } = rim.geometry.attributes;
      const axis = new THREE.Vector3(0,0,-1).transformDirection(rim.matrixWorld);
      const ray = new THREE.Raycaster();
      let checked = 0;
      for (let i=0; i<position.count; i++) {
        const at = new THREE.Vector3().fromBufferAttribute(position,i);
        if (at.z > -.047 || Math.hypot(at.x,at.y) < .104) continue;
        const origin = at.clone();
        origin.z = .1;
        ray.set(rim.localToWorld(origin), axis);
        const [hit] = ray.intersectObject(body, false);
        assert.ok(hit, size);
        const depth = rim.worldToLocal(hit.point).z;
        assert.ok(depth > at.z + .002 && depth < .01, size + ' bordo ' + depth);
        checked++;
      }
      assert.ok(checked >= 36);
      for (const part of [body, ...pin.children]) {
        for (const attr of Object.values(part.geometry.attributes)) {
          assert.ok(attr.array.every(Number.isFinite));
        }
      }
    }
  });
}
