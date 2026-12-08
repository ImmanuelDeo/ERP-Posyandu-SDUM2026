import assert from 'node:assert/strict';
import { zLines, zScore } from './permenkesAntropometri.js';
import { statusAntropometri } from './nutritionStatus.js';

// LK/U memakai tabel WHO 0-60 bulan (bukan estimasi linear).
const lkuBoys24 = zLines('lku', 'L', 24);
assert.equal(lkuBoys24.length, 7);
assert.ok(Math.abs(lkuBoys24[3] - 48.2) < 0.15, `median LK/U 24 bln laki-laki = ${lkuBoys24[3]}`);
const lkuGirls60 = zLines('lku', 'P', 60);
assert.ok(Math.abs(lkuGirls60[3] - 49.9) < 0.15, `median LK/U 60 bln perempuan = ${lkuGirls60[3]}`);
assert.ok(Math.abs(zScore('lku', 'L', 24, 48.2)) < 0.05);

const norm = statusAntropometri({ usia: 24, bb: 12, tb: 87, lk: 48 }, 'L');
assert.equal(norm.bbU.code, 'N');
assert.equal(norm.tbU.code, 'N');
assert.equal(norm.bbTb.code, 'N');
assert.equal(norm.imtU.code, 'N');
assert.equal(norm.lkU.code, 'N');

const under = statusAntropometri({ usia: 12, bb: 5.5, tb: 72, lk: 42 }, 'P');
assert.equal(under.bbU.code, 'SK');
assert.ok(under.bbU.z < -3);

const short = statusAntropometri({ usia: 30, bb: 11, tb: 82, lk: 47 }, 'L');
assert.equal(short.tbU.code, 'P');

assert.equal(statusAntropometri({ usia: 10, bb: 9, tb: 72 }, 'L').lkU, null);
console.log('LK/U tabel WHO + kategori BB/U, TB/U, BB/TB, IMT/U, LK/U lolos');
