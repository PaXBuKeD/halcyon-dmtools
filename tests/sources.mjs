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
{ // ท่าที่มีหลาย Save แยกเป็นท่าย่อย / สุ่มเปลี่ยนมอนทีละตัว
  const { actionsOf } = await import('../js/avrae.js'), { strip, xpOf } = await import('../js/render.js'), { swap } = await import('../js/random.js'), ray = (name, t) => ({ type: 'item', name, entries: [t] });
  const l = actionsOf({ action: [{ name: 'Eye Rays {@recharge 5}', entries: ['intro', { type: 'list', items: [ray('1: Fear Ray', '{@actSave wis} {@dc 16}. {@actSaveFail} 14 ({@damage 4d6}) Psychic damage. {@actSaveSuccess} Half damage.'), ray('2: Sleep Ray', '{@actSave con} {@dc 15}. {@actSaveFail} asleep.'), ray('3: Nothing', 'no effect')] }] }] });
  assert.deepEqual(l.map(a => [a.name, a.save, a.dc, a.dmg, a.use]), [['Eye Rays (R5-6)', undefined, undefined, undefined, undefined], ['Fear Ray', 'WIS', 16, '4d6[psychic]', 'Eye Rays (R5-6)'], ['Sleep Ray', 'CON', 15, '', 'Eye Rays (R5-6)']]); assert.match(l[0].full, /no effect/);
  assert.equal(strip('{@actSaveFail 1} {@actSaveFailBy 5}'), 'First Failure: Failure by 5 or More:');
  const M = (name, cr) => ({ name, cr, type: 'beast' }), pool = [M('a', '1'), M('b', '1/2'), M('c', '1/4'), M('d', '2')], g = [{ m: pool[0], count: 1 }, { m: pool[2], count: 1 }], o = { budget: [200, 300, 400], diff: 1, chars: 4, maxLv: 1 };
  for (let i = 0; i < 100; i++) { const r = swap(g, 0, pool, {}, o); assert.equal(r.groups[1], g[1]); assert.notEqual(r.groups[0].m, g[0].m); assert(r.total > 200 && r.total <= 300 && r.total === r.groups.reduce((s, x) => s + xpOf(x.m) * x.count, 0)); } assert.equal(swap(g, 0, pool.slice(0, 1), {}, o), null);
  console.log('ท่าย่อยและเปลี่ยนมอน ผ่านครบ'); }
// มอนที่คัดลอกจากเล่มอื่น: อยู่ในเล่มที่เขียน ใช้ Template และแก้ Spell ตามที่เล่มนั้นสั่ง
{ const { resolveCopies: rc } = await import('../js/data.js'), base = { name: 'Mage', source: 'MM', cr: '1', str: 14, _from: 'MM', _kind: 'base', resist: null, action: [{ name: 'Hit', entries: ['x'] }], spellcasting: [{ daily: { '1e': ['A'] } }] };
  const c = { name: 'Zed', source: 'HB', _from: 'hb', _kind: 'brew', _copy: { name: 'Mage', source: 'MM', _templates: [{ name: 'tiefling', source: 'PHB' }], _mod: { action: [{ mode: 'renameArr', renames: { rename: 'Hit', with: 'Bonk' } }, { mode: 'appendArr', items: { name: 'Y', entries: ['{@hit <$to_hit__str$>}'] } }], _: { mode: 'addSpells', daily: { '1e': ['B'] } }, 'spellcasting.0.daily.1e': { mode: 'prependArr', items: 'C' } } } };
  const [z] = await rc([c], new Map([['mage|mm', base]]), null, async () => [{ name: 'Tiefling', source: 'PHB', apply: { _root: { size: ['M'] }, _mod: { resist: { mode: 'appendIfNotExistsArr', items: 'fire' } } } }]);
  const g = [z._from, z._kind, z.size, z.resist, z.action.map(a => a.name), z.action[1].entries, z.spellcasting[0].daily['1e']].join(); if (g !== 'hb,brew,M,fire,Bonk,Y,{@hit +4},C,A,B') throw new Error(g); console.log('มอนที่คัดลอก ผ่าน'); }
