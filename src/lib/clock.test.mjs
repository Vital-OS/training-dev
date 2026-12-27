import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createStopwatch, createRestTimer, formatClock, formatElapsed } from './clock.js';

const fake = () => {
  let t = 1_000_000;
  return { now: () => t, advance: (ms) => { t += ms; }, setInterval: () => 1, clearInterval: () => {} };
};

test('Stoppuhr zählt hoch und gibt abgerundete Sekunden zurück', () => {
  const c = fake();
  const sw = createStopwatch(c);
  c.advance(47_300);
  assert.equal(sw.seconds(), 47);
  c.advance(1_000);
  assert.equal(sw.stop(), 48);
});

test('Stoppuhr direkt gestoppt = 0 Sekunden', () => {
  const c = fake();
  const sw = createStopwatch(c);
  assert.equal(sw.stop(), 0);
});

test('Pause zählt herunter, dann Überzeit, Signal genau einmal', () => {
  const c = fake();
  let ended = 0;
  const rest = createRestTimer(90, { ...c, onRestEnd: () => { ended++; } });
  c.advance(60_000);
  let s = rest.state();
  assert.equal(Math.round(s.left / 1000), 30);
  assert.equal(s.ended, false);
  assert.equal(ended, 0);
  c.advance(40_000);
  s = rest.state();
  assert.equal(s.left, 0);
  assert.equal(Math.round(s.over / 1000), 10);
  assert.equal(s.ended, true);
  c.advance(5_000); rest.state();
  assert.equal(ended, 1);
  rest.stop();
});

test('Pause verlängern setzt das Signal neu scharf', () => {
  const c = fake();
  let ended = 0;
  const rest = createRestTimer(30, { ...c, onRestEnd: () => { ended++; } });
  c.advance(31_000); rest.state();
  assert.equal(ended, 1);
  rest.add(30_000);
  assert.ok(rest.state().left > 0);
  c.advance(31_000); rest.state();
  assert.equal(ended, 2);
  rest.stop();
});

test('Uhr springt nicht bei gedrosseltem Tab: Wanduhr zählt', () => {
  const c = fake();
  const sw = createStopwatch(c);
  c.advance(120_000); // Tab lag 2 Minuten im Hintergrund, kein Tick
  assert.equal(sw.stop(), 120);
});

test('Formate', () => {
  assert.equal(formatClock(90_000), '1:30');
  assert.equal(formatClock(89_100), '1:30'); // aufgerundet beim Countdown
  assert.equal(formatClock(0), '0:00');
  assert.equal(formatElapsed(47_900), '0:47'); // abgerundet beim Zählen
  assert.equal(formatElapsed(125_000), '2:05');
});
