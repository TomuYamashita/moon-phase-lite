import { test } from 'node:test';
import assert from 'node:assert/strict';
import { julian, phaseTime, phasesBetween, moonInfo, moonTransitHour } from '../src/index.js';

const jd = (s) => julian(new Date(s));
// NASA GSFC "Phases of the Moon: 2001 to 2100" (UT). 0 = new, 90 = first quarter, 180 = full, 270 = last quarter.
// https://eclipse.gsfc.nasa.gov/phase/phases2001.html
const NASA = [
  [0, '2026-01-18T19:52'], [90, '2026-01-26T04:47'], [180, '2026-02-01T22:09'], [270, '2026-02-09T12:43'], [0, '2026-02-17T12:01'], [180, '2026-03-03T11:38'],
  [0, '2026-05-16T20:01'], [180, '2026-05-31T08:45'], [0, '2026-08-12T17:37'], [90, '2026-08-20T02:46'], [180, '2026-08-28T04:18'], [270, '2026-09-04T07:51'],
  [180, '2026-10-26T04:12'], [0, '2026-11-09T07:02'], [180, '2026-11-24T14:53'], [270, '2026-12-01T06:09'],
  [0, '2027-01-07T20:24'], [90, '2027-01-15T20:34'], [180, '2027-01-22T12:17'], [270, '2027-01-29T10:55'], [0, '2027-02-06T15:56'], [180, '2027-02-20T23:23'],
  [0, '2027-04-06T23:51'], [180, '2027-06-19T00:44'], [0, '2027-08-02T10:05'], [180, '2027-08-17T07:29'], [90, '2027-10-07T11:47'], [0, '2027-12-27T20:12'],
];

test('phase times match NASA within 10 minutes', () => {
  let worst = 0;
  for (const [target, s] of NASA) {
    const want = jd(s + 'Z');
    for (const [from, dir] of [[want - 3, 1], [want + 3, -1]]) {
      const min = Math.abs(phaseTime(from, target, dir) - want) * 1440;
      worst = Math.max(worst, min);
      assert.ok(min < 10, `${target} ${s}: ${min.toFixed(1)} min`);
    }
  }
  console.log(`  worst difference: ${worst.toFixed(1)} min (${NASA.length} phases)`);
});

test('a year has 12 or 13 full moons and phases alternate', () => {
  const y = phasesBetween(new Date('2026-01-01T00:00Z'), new Date('2027-01-01T00:00Z'));
  assert.equal(y.filter((e) => e.name === 'new').length, 12);
  assert.equal(y.filter((e) => e.name === 'full').length, 13);
  for (let i = 1; i < y.length; i++) assert.equal(y[i].phase, (y[i - 1].phase + 90) % 360);
});

test('illumination and age', () => {
  assert.ok(moonInfo(jd('2026-11-24T14:53Z')).illumination > 0.995);
  assert.ok(moonInfo(jd('2026-11-09T07:02Z')).illumination < 0.005);
  const q = moonInfo(jd('2026-08-20T02:46Z'));
  assert.ok(Math.abs(q.illumination - 0.5) < 0.01);
  assert.ok(Math.abs(q.age - (jd('2026-08-20T02:46Z') - jd('2026-08-12T17:37Z'))) < 0.05);
  for (let d = 0; d < 400; d += 3.7) { const m = moonInfo(jd('2026-01-01T00:00Z') + d); assert.ok(m.age >= 0 && m.age < 29.9); assert.ok(m.distanceKm > 356000 && m.distanceKm < 407000); }
});

test('transit hour', () => {
  assert.deepEqual([0, 90, 180, 270].map(moonTransitHour), [12, 18, 0, 6]);
});
