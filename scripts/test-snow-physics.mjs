import assert from 'node:assert/strict';

const STEP = 4;
const MIN_SNOW = 1.15;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// This mirrors addSnow() in applebook-snow.js so the collection floor and
// positive snowfall deposits are tested independently of browser canvas APIs.
function addSnow(profile, heights, x, area, radius) {
  let taken = 0;
  for (let i = Math.max(0, Math.floor((x - radius) / STEP)); i <= Math.min(heights.length - 1, Math.ceil((x + radius) / STEP)); i++) {
    const k = 1 - Math.abs(i * STEP - x) / radius;
    if (k <= 0) continue;
    const before = heights[i];
    const floor = Math.min(MIN_SNOW, Math.max(0, (profile[i] || 0) * .08));
    heights[i] = clamp(before + area * k, floor, 62);
    taken += before - heights[i];
  }
  return taken * STEP;
}

const profile = Array.from({ length: 81 }, () => 30);
const heights = profile.map(v => v * .48);
let firstBallRadius = 4.5;
let collectedFirst = 0;
for (let i = 0; i < 18; i++) {
  const area = addSnow(profile, heights, 160, -1.8, 15);
  collectedFirst += area;
  firstBallRadius = Math.min(25, Math.sqrt(firstBallRadius ** 2 + area / 4));
}
assert.ok(collectedFirst > 0, 'first ball must collect snow');
assert.ok(firstBallRadius > 6.5, 'first collected snowball must survive release');
assert.ok(heights[40] <= MIN_SNOW + .01, 'repeated scooping must reach the thin base');
assert.ok(heights.every(v => v >= 0), 'scooping must never create negative snow depth');

// A second ball at a fresh point must collect too; the first scoop must not
// globally disable further collection.
let secondBallRadius = 4.5;
let collectedSecond = 0;
for (let i = 0; i < 8; i++) {
  const area = addSnow(profile, heights, 240, -1.8, 15);
  collectedSecond += area;
  secondBallRadius = Math.min(25, Math.sqrt(secondBallRadius ** 2 + area / 4));
}
assert.ok(collectedSecond > 0, 'second ball must collect from an untouched ridge section');
assert.ok(secondBallRadius > 6.5, 'second snowball must also survive release');

// Falling flakes rebuild the same profile after it has been brushed/scooped.
const beforeDeposit = heights[40];
addSnow(profile, heights, 160, .9, 8);
assert.ok(heights[40] > beforeDeposit, 'falling snow must replenish a brushed area');

console.log('Snow physics passed: repeated collection, second snowball, thin base and snowfall replenishment.');


// The browser engine uses a reflected modulo so even a high-speed throw cannot
// skip a side wall. Exercise narrow mobile and wide desktop CSS-pixel platforms.
function reflectX(x, vx, radius, width, restitution = .58) {
  const left = Math.min(width * .5, radius + 2);
  const right = Math.max(left, width - radius - 2);
  if (right <= left) return { x: left, vx: 0 };
  if (x < left || x > right) {
    const span = right - left;
    const phase = ((x - left) % (span * 2) + span * 2) % (span * 2);
    const hitRight = phase > span;
    return { x: hitRight ? right - (phase - span) : left + phase, vx: vx * (hitRight ? -1 : 1) * restitution };
  }
  return { x, vx };
}
for (const width of [360, 390, 768, 1440, 1920]) {
  const min = 12, max = width - 12;
  const leftHit = reflectX(min - 120, -1200, 10, width);
  const rightHit = reflectX(max + 120, 1200, 10, width);
  assert.ok(leftHit.x >= min && leftHit.x <= max, `left wall must contain ball at ${width}px`);
  assert.ok(rightHit.x >= min && rightHit.x <= max, `right wall must contain ball at ${width}px`);
  assert.ok(leftHit.vx > 0, `left wall must reverse horizontal velocity at ${width}px`);
  assert.ok(rightHit.vx < 0, `right wall must reverse horizontal velocity at ${width}px`);
}

function wakeCount(distance) { return Math.max(1, Math.min(12, Math.ceil(distance / 13))); }
assert.equal(wakeCount(2), 1);
assert.equal(wakeCount(130), 10);
assert.equal(wakeCount(1000), 12);
console.log('Responsive wall collisions passed at mobile, tablet and desktop widths; cursor-wake emission limits passed.');
