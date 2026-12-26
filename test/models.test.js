import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { PIECE_SHAPES, PIECE_SIZES } from '../src/constants.js';
import { getPieceDimensions } from '../src/utils/physicsUtils.js';
import { createPieceGeometry, tiltedBounds } from '../src/utils/pieceGeometry.js';
import { animationFrames, phaseAt, durationFor } from '../src/utils/timeline.js';

for (const { id: shape } of PIECE_SHAPES) {
  test(shape + ' · appoggio e altezza nelle tre misure', () => {
    for (const { id: size } of PIECE_SIZES) {
      const geometry = createPieceGeometry(shape, size);
      assert.equal(geometry, createPieceGeometry(shape, size));
      assert.ok(Math.abs(geometry.boundingBox.min.y) < .001);
      assert.ok(Math.abs(geometry.boundingBox.max.y - getPieceDimensions({shape,size}).height) < .001);
      for (const [rotationX,rotationZ] of [[.44,0], [1.57,.1], [0,Math.PI], [-.65,.83]]) {
        const transform = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rotationX,0,rotationZ,'ZXY'));
        const rotated = geometry.clone().applyMatrix4(transform);
        rotated.computeBoundingBox();
        const { min, max } = rotated.boundingBox;
        const dims = getPieceDimensions({shape,size,rotationX,rotationZ});
        assert.ok(Math.abs(dims.height - (max.y-min.y)) < .001);
        assert.ok(Math.abs(tiltedBounds(geometry,rotationX,rotationZ).min - min.y) < .001);
      }
    }
  });
}

test('GIF e riproduzione mantengono gli stessi tempi e gli estremi selezionati', () => {
  for (const route of [[0,1,2], [0,1], [1,2], [0,2]]) {
    for (const speed of [.5,1,1.5]) {
      const frames = animationFrames(route,speed);
      assert.equal(frames.reduce((sum,frame)=>sum+frame.delay,0), durationFor(route)/speed);
      assert.equal(phaseAt(frames[0].time,route)[0],route[0]);
      assert.deepEqual(phaseAt(frames.at(-1).time,route),[route.at(-2),route.at(-1),1]);
      assert.ok(frames.every(frame => frame.delay >= 30));
    }
  }
});

import { placeLabel } from '../src/utils/labels.js';
test('I nomi vicini si separano senza spostare quelli distanti', () => {
  const boxes = [];
  assert.equal(placeLabel(boxes,15,80,40,20,200),80);
  assert.equal(placeLabel(boxes,35,85,40,20,200),56);
  assert.equal(placeLabel(boxes,105,85,40,20,200),85);
});
