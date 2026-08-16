import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateHingeWidth,
  validateSettings,
  generatePattern,
  generateSwatchVariants,
} from '../js/geometry.mjs';

test('calculateHingeWidth uses centerline arc length', () => {
  const width = calculateHingeWidth({ insideRadius: 20, thickness: 3, angleDeg: 90 });
  assert.ok(Math.abs(width - 33.7721) < 0.001);
});

test('validateSettings rejects a bridge that is not larger than kerf', () => {
  const errors = validateSettings({
    width: 40,
    height: 100,
    cutLength: 15,
    bridge: 0.1,
    spacing: 4,
    kerf: 0.15,
  });
  assert.ok(errors.some((message) => message.includes('Bridge')));
});

test('generatePattern keeps straight pattern geometry inside the requested area', () => {
  const result = generatePattern({
    pattern: 'straight',
    width: 40,
    height: 80,
    cutLength: 14,
    bridge: 3,
    spacing: 4,
    kerf: 0.15,
    margin: 2,
  });
  assert.equal(result.width, 40);
  assert.equal(result.height, 80);
  assert.ok(result.paths.length > 5);
  for (const path of result.paths) {
    for (const point of path.points) {
      assert.ok(point.x >= 0 && point.x <= 40);
      assert.ok(point.y >= 0 && point.y <= 80);
    }
  }
});

test('generatePattern supports all advertised pattern styles', () => {
  for (const pattern of ['straight', 'diamond', 'cross', 'wave']) {
    const result = generatePattern({
      pattern,
      width: 35,
      height: 60,
      cutLength: 12,
      bridge: 3,
      spacing: 4,
      kerf: 0.15,
      margin: 2,
    });
    assert.ok(result.paths.length > 0, `${pattern} should create paths`);
  }
});

test('generateSwatchVariants creates six spacing variants around the base value', () => {
  const variants = generateSwatchVariants({
    pattern: 'straight',
    width: 30,
    height: 50,
    cutLength: 12,
    bridge: 3,
    spacing: 4,
    kerf: 0.15,
    margin: 2,
  });
  assert.equal(variants.length, 6);
  assert.deepEqual(variants.map((item) => item.spacing), [2.5, 3, 3.5, 4, 4.5, 5]);
});
