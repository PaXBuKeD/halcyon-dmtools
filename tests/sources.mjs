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
{ // ดาเมจที่ไม่ได้บอกชนิดติดกับตัวเลข ค่าที่ไม่ใช่ตัวเลข และ CR แปลก
  const { actionsOf, buildCommands } = await import('../js/avrae.js'), a = t => actionsOf({ action: [{ name: 'X', entries: [t] }] })[0];
  const H = '{@atkr m} {@hit 5}, reach 5 ft. {@h}25 ({@damage 5d6 + 8}) ';
  assert.equal(a(H + 'damage of a type chosen by the cataclysm: Acid, Cold, or Fire.').dmg, '(5d6+8)[acid]'); assert.match(a(H + 'damage of a type chosen by it: Acid or Cold.').text, /acid\/cold \(choose\)/);
  assert.equal(a(H + 'Necrotic Damage and more.').dmg, '(5d6+8)[necrotic]'); assert.equal(a(H.replace('@damage', '@dice') + 'Mega Radiant damage.').dmg, '(5d6+8)[radiant]'); assert.equal(a(H + 'Piercing.').dmg, '(5d6+8)[piercing]'); assert.equal(a(H + 'damage. The fire spreads.').dmg, '(5d6+8)'); assert.equal(a(H + 'Mega Radiant damage.').dmg, '(5d6+8)[radiant]');
  assert.equal(a('{@actSave dex} {@dc 12}. {@actSaveFail} regains 9 ({@damage 2d8}) Hit Points.').dmg, '');
  const l = buildCommands({ name: 'M', cr: '1/4 or so', str: { special: 'x' }, dex: 12, hp: { special: '20 + x' }, ac: [12] }).lines[0]; assert(!/NaN|object/.test(l), l);
  console.log('คำสั่งมอนแปลก ผ่านครบ'); }
