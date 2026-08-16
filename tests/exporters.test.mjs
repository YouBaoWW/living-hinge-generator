import test from 'node:test';
import assert from 'node:assert/strict';
import { patternToSvg, patternToDxf, swatchesToSvg } from '../js/exporters.mjs';

const fixture = {
  width: 20,
  height: 10,
  paths: [
    { kind: 'polyline', points: [{ x: 1, y: 1 }, { x: 19, y: 1 }] },
    { kind: 'polyline', points: [{ x: 1, y: 5 }, { x: 19, y: 5 }] },
  ],
  stats: { segmentCount: 2, rowCount: 2 },
};

test('patternToSvg exports a dimensioned SVG viewBox and cut geometry', () => {
  const svg = patternToSvg(fixture, { unit: 'mm', title: 'Living Hinge' });
  assert.match(svg, /viewBox="0 0 20 10"/);
  assert.match(svg, /width="20mm"/);
  assert.match(svg, /Living Hinge/);
  assert.match(svg, /<polyline/);
});

test('patternToDxf exports line entities in a valid ENTITIES section', () => {
  const dxf = patternToDxf(fixture);
  assert.match(dxf, /SECTION\s+2\s+ENTITIES/);
  assert.match(dxf, /\s0\s+LINE\s/);
  assert.match(dxf, /ENDSEC/);
  assert.match(dxf, /EOF/);
});

test('swatchesToSvg exports labels for each variant', () => {
  const svg = swatchesToSvg([
    { label: 'A', spacing: 3, pattern: fixture },
    { label: 'B', spacing: 4, pattern: fixture },
  ], { unit: 'mm' });
  assert.match(svg, />A · 3 mm</);
  assert.match(svg, />B · 4 mm</);
});
