import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const E = require('../engine.js');
const L = require('../lite-ai.js');
const B = require('../brilliant.js');
const AI = require('../ai.js');
const Classics = require('../classics.js');

const ROOT = path.resolve(__dirname, '..');

test('draughts-brilliant has real Scan 3.1 WASM + brilliant.js + GPL-3.0', () => {
  assert.ok(fs.existsSync(path.join(ROOT, 'brilliant.js')));
  assert.ok(fs.existsSync(path.join(ROOT, 'vendor/scan/scan_normal.wasm')));
  assert.ok(fs.existsSync(path.join(ROOT, 'vendor/scan/scan_normal.wasm.js')));
  assert.ok(fs.existsSync(path.join(ROOT, 'vendor/scan/scan_normal.data')));
  const lic = fs.readFileSync(path.join(ROOT, 'LICENSE'), 'utf8');
  assert.match(lic, /GNU GENERAL PUBLIC LICENSE/);
});

test('All 6 curated 10x10 BRILLIANT_SETUPS are valid and legal', () => {
  assert.equal(B.BRILLIANT_SETUPS.length, 6);
  for (const s of B.BRILLIANT_SETUPS) {
    const st = E.fromFEN(s.fen);
    assert.equal(E.validateSetup(st).ok, true, `setup ${s.id} invalid`);
    const hm = E.parseMove(st, s.hintMove);
    assert.ok(hm, `setup ${s.id} hintMove ${s.hintMove} not legal`);
  }
});

test('Coup Royal 1-for-3 setup detects !! sacrifice shot and multi-ply ghost path', () => {
  const s = B.BRILLIANT_SETUPS[0];
  const st = E.fromFEN(s.fen);
  const hm = E.parseMove(st, s.hintMove);
  const shot = B.detectSacrificeShot(E, st, hm);
  assert.equal(shot.isShot, true);
  assert.equal(shot.sacrificed, 1);
  assert.equal(shot.replyCap, 3);
  assert.equal(shot.replyCrowns, true);

  const cls = B.classifyMove(E, st, hm, 400, 400, 0);
  assert.equal(cls.badge, '!!');
  const ghost = B.buildGhostPath(E, st, [E.formatMove(hm)], 4, cls.replyMoves);
  assert.ok(ghost.length >= 3, `expected >=3 ghost plies, got ${ghost.length}`);
  assert.equal(ghost[0].notation, '28-22');
  assert.equal(ghost[1].notation, '17x28');
  assert.equal(ghost[2].notation, '32x3');
});

test('Flying King boomerang sweep & Backward-Capture trap detect !!', () => {
  const fk = B.BRILLIANT_SETUPS[1];
  const st1 = E.fromFEN(fk.fen);
  const m1 = E.parseMove(st1, fk.hintMove);
  assert.equal(B.isFlyingKingSweep(E, st1, m1), true);
  assert.equal(B.classifyMove(E, st1, m1, 400, 400, 0).badge, '!!');

  const bw = B.BRILLIANT_SETUPS[2];
  const st2 = E.fromFEN(bw.fen);
  const m2 = E.parseMove(st2, bw.hintMove);
  const shot2 = B.detectSacrificeShot(E, st2, m2);
  assert.equal(shot2.isShot, true);
  assert.equal(shot2.replyCap, 2);
});

test('AI evaluatePosition enriches with brilliant & ghostPath', () => {
  const st = E.fromFEN('W:W28,32,37,39:B9,12,17,19');
  const ev = AI.evaluatePosition(st, { profile: 'fast', brilliantMode: 'active', ghostPlies: 4 });
  assert.ok(ev && ev.bestMove);
  assert.equal(ev.brilliant.badge, '!!');
  assert.ok(Array.isArray(ev.ghostPath) && ev.ghostPath.length >= 3);
});

test('All Classics studies (including !! Brilliant category) replay legally', () => {
  const brGames = Classics.GAMES.filter(g => g.cat === 'brilliant');
  assert.ok(brGames.length >= 3);
  for (const g of Classics.GAMES) {
    let st = g.fen ? E.fromFEN(g.fen) : E.createInitialState();
    for (const tok of g.moves) {
      const mv = E.parseMove(st, tok);
      assert.ok(mv, `Study ${g.id} illegal move: ${tok}`);
      st = E.applyMove(st, mv);
    }
  }
});
