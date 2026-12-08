import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { demoMeasurement, findDemoChild } from '../src/services/demoStore.js';
assert.throws(() => demoMeasurement('31', {}));
assert.throws(() => demoMeasurement('1;drop table children', {}));
const value = demoMeasurement('1', { tgl:'2026-11-01',bb:10,tb:80,lk:45,lila:14,nama:'not sent',nik:'not sent' });
assert.deepEqual(Object.keys(value), ['child_id','tgl','usia','bb','tb','lk','lila']);
const withLayanan = demoMeasurement('1', { tgl:'2026-11-01', usia: 10, bb:10, tb:80, lk:45, lila:14, layanan: { vitaminA: 'Ya' } });
assert.deepEqual(withLayanan.layanan, { vitaminA: 'Ya' });
assert.equal(demoMeasurement('1', { tgl:'2026-11-01', bb:10, tb:80, lk:45, lila:14 }).layanan, undefined);
assert.equal(findDemoChild([{id:'1',nama:'Anak Demo 1',namaOrtu:'Ibu Demo 1',tglLahir:'2025-01-15'}],{mother:'Ibu Demo 1',child:'Anak Demo 1',dob:'2025-01-15'}).id,'1');
assert.ok(!readFileSync(new URL('../src/context/DemoContext.jsx',import.meta.url),'utf8').includes('localStorage'));
console.log('PASS demo adapter: identifier bounds, payload allowlist, exact fixture selection, no local storage fallback');

