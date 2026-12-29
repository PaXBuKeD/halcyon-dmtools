// ปิดเล่มแล้วเปิดใหม่มอนต้องกลับมาครบ และลูกเต๋าที่อ่านไม่ออกต้องไม่ทอยมั่ว: node tests/sources.mjs (ไม่ใช้เน็ต)
import assert from 'node:assert/strict';
import { Bestiary } from '../js/data.js';
import { rollDice } from '../js/avrae.js';
const F = { a: [{ name: 'Wolf', source: 'A', cr: '1' }], b: [{ name: 'Dire Wolf', source: 'B', cr: '2', _copy: { name: 'Wolf', source: 'A' } }] }; let down = false;
globalThis.fetch = async u => (down ? { ok: false, status: 500 } : { ok: true, json: async () => ({ monster: structuredClone(F[u]) }) });
const S = k => ({ id: k.toUpperCase(), name: k, url: k, kind: 'official' }), names = b => b.list.map(m => m.name).join();
const B = new Bestiary(); await B.add([S('a'), S('b')]); assert.equal(names(B), 'Dire Wolf,Wolf');
B.list = B.list.filter(m => m._from === 'B'); await B.add([S('a'), S('b')]); assert.equal(names(B), 'Dire Wolf,Wolf');
const C = new Bestiary(); down = true; await C.add([S('a')]); assert.deepEqual([C.failed, C.list.length], [['a'], 0]); down = false; await C.add([S('a')]); assert.deepEqual([C.failed, names(C)], [[], 'Wolf']);
for (const x of ['4d6kh3', '2d6*2', 'abc', '', '99999d6']) assert.equal(rollDice(x), null, x);
for (let i = 0; i < 200; i++) { const r = rollDice('2d6 + 3'); assert(r >= 5 && r <= 15); assert(rollDice('1d4-3') >= 1); assert(rollDice('1D4-3', -Infinity) <= 1); }
console.log('sources ผ่านครบ');
