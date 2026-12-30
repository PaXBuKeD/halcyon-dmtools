// ทดสอบดาเมจเลขตายตัว ชื่อมอน และคำสั่งของหน้าคุมมอน: node tests/avrae.mjs (ไม่ต้องต่อเน็ต)
import assert from 'node:assert/strict';
import { buildCommands, chunkMultiline, actionsOf } from '../js/avrae.js?v=5';
import { rosterOf, attackCmd, saveCmd, perDay, spellsOf, spellCmd } from '../js/run.js';
const m = { name: 'Bat', cr: '0', hp: { average: 1 }, ac: [12], dex: 15, action: [
  { name: 'Bite', entries: ['{@atkr m} {@hit 4}, reach 5 ft. {@h}1 Piercing damage.'] },
  { name: 'Sickle', entries: ['{@atkr m} {@hit 3}, reach 5 ft. {@h}3 ({@damage 1d4 + 1}) Slashing damage plus 1 Necrotic damage.'] },
  { name: 'Blast {@recharge 5}', entries: ['{@actSave dex} {@dc 15}, each creature. {@actSaveFail} 22 ({@damage 5d8}) Thunder damage. {@actSaveSuccess} Half damage.'] }],
  spellcasting: [{ name: 'Spellcasting', headerEntries: ['(spell save {@dc 20}, {@hit 12} to hit)'], will: ['{@spell Fireball|XPHB} (level 5 version)'], daily: { '1e': ['{@spell Fly|XPHB}'], '2': ['{@spell Fear|XPHB}', '{@spell Haste|XPHB}'] } }] };
const [bite, sickle, blast] = actionsOf(m);
assert.equal(bite.dmg, '1[piercing]'); assert.equal(sickle.dmg, '(1d4+1)[slashing]+1[necrotic]'); assert.equal(blast.dmg, '5d8[thunder]'); assert.equal(blast.recharge, '5–6'); assert.equal(blast.title, 'Blast');
const one = t => actionsOf({ action: [{ name: 'X', entries: ['{@atkr m} {@hit 4}, reach 5 ft. {@h}' + t] }] })[0];
assert.equal(one('18 ({@damage 4d8}) Cold, Fire, or Lightning damage.').dmg, '4d8[cold]'); assert.match(one('18 ({@damage 4d8}) Cold, Fire, or Lightning damage.').text, /cold\/fire\/lightning/); assert.equal(one('The target is Restrained. A creature can deal 5 Slashing damage to the net.').dmg, '');
const cmds = buildCommands(m, { count: 2 }).lines; for (const a of [bite, sickle, blast]) assert(cmds.some(l => l.startsWith(`!i effect "Bats" "${a.av}" -attack`)), a.av);
const by = new Map([['b', m]]); assert.deepEqual(rosterOf([{ key: 'b', count: 2, name: '' }], by, ['Bat1']).map(x => x.name), ['Bat2', 'Bat3']); assert.deepEqual(rosterOf([{ key: 'b', count: 1, name: 'Bo' }], by).map(x => x.name), ['Bo']);
const T = [['Tam', 1], ['Bo Li', 2]];
assert.equal(attackCmd('Bat1', bite, T, { adv: 'adv', times: 2 }), '!i aoo "Bat1" "Bite" adv -rr 2 -t "Tam" -t "Bo Li"');
assert.equal(attackCmd('Bat1', blast, T, { adv: 'adv', times: 2 }), '!i aoo "Bat1" "Blast (R5-6)" -t "Tam" -t "Bo Li|-resist thunder"');
assert.equal(attackCmd('Bat1', { ...blast, half: false }, [['Tam', 2]]), '');
assert.equal(saveCmd(blast, T), '!multiline\n!i os "Tam" dex -dc 15\n!i os "Bo Li" dex -dc 15');
const sp = spellsOf(m); assert.equal(sp.list.length, 4); const by1 = n => sp.list.find(x => x.name === n); assert.equal(by1('Fly').limit, 1); assert(by1('Fear').share && by1('Fear').share === by1('Haste').share);
assert.equal(spellCmd('Lich', sp.list[0], sp, [['Tam', 1]]), '!i rc "Lich" "Fireball" -i -l 5 -dc 20 -b 12 -t "Tam"');
assert.equal(perDay('Legendary Resistance (4/Day, or 5/Day in Lair)'), 4);
const ch = chunkMultiline(Array.from({ length: 45 }, (_, i) => '!i x ' + i)); assert.deepEqual(ch.map(c => c.split('\n').length - 1), [20, 20, 5]);
console.log('avrae ผ่านครบ');
{ // Spell: DC ที่ Stat Block ไม่ได้เขียนไว้คิดจาก Ability, DC แยกตามชุด Spell และชื่อที่มีเครื่องหมายเชิงอรรถ
  const { spellsOf, spellCmd } = await import('../js/run.js');
  const m = { cr: '5', int: 16, spellcasting: [{ headerEntries: ['using Intelligence as the spellcasting ability'], will: ['{@spell Bless}{@sup C}', '{@spell Mage Armor}*'] }] }, s = spellsOf(m);
  if (s.dc !== 14 || s.hit !== 6 || !s.calc || s.list.map(x => x.name).join() !== 'Bless,Mage Armor') throw Error('spell ' + JSON.stringify(s));
  const t = spellsOf({ cr: '5', spellcasting: [{ headerEntries: ['save DC is 21, and it has +13 to hit with spell attacks'], will: ['Fly'] }, { headerEntries: ['{@dc 15}'], will: ['Bane'] }] });
  if (!spellCmd('X', t.list[0], t, []).includes('-dc 21 -b 13') || !spellCmd('X', t.list[1], t, []).includes('-dc 15 -b 7')) throw Error('spell dc ' + JSON.stringify(t));
  console.log('spell ผ่าน');
}
// ดาเมจของ Save หลังโดน และดาเมจต่อเทิร์น ไม่รวมกับดาเมจตอนโดน
{ const { actionsOf: ao } = await import('../js/avrae.js'), m = { name: 'X', cr: '1', action: [{ name: 'Bite', entries: ['{@atkr m} {@hit 4}, reach 5 ft. {@h}4 ({@damage 1d4 + 2}) Piercing damage. {@actSave con} {@dc 12}. {@actSaveFail} 18 ({@damage 4d8}) Poison damage. {@actSaveSuccess} Half damage.'] }, { name: 'Suck', entries: ['{@atkr m} {@hit 5}, reach 5 ft. {@h}8 ({@damage 1d8 + 3}) Piercing damage plus 3 ({@damage 1d6}) Fire damage. While attached, the target takes 8 ({@damage 1d8 + 3}) Necrotic damage at the start of each of its turns.'] }] };
  const l = ao(m), g = l.map(a => a.av + '=' + a.dmg).join(' ; '); if (g !== 'Bite=(1d4+2)[piercing] ; Bite Save=4d8[poison] ; Suck=(1d8+3)[piercing]+1d6[fire] ; Suck Each Turn=(1d8+3)[necrotic]' || !l[1].half || l[1].dc !== 12 || !/necrotic at the start/.test(l[2].text)) throw new Error(g + JSON.stringify(l[2])); console.log('ดาเมจทีหลัง ผ่าน'); }

// ดาเมจที่พิมพ์ผิดแบบใน Homebrew
for (const [t, want] of [['{@atkr m} {@hit 4}, reach 5 ft. {@h}1 (1) Piercing damage.', '1[piercing]'], ['{@atkr m} {@hit 9}, reach 5 ft. {@h}8 ({@damage 1d8 + 4}) Nludgeoning damage.', '(1d8+4)[bludgeoning]'], ["{@atkr r} {@hit 4}, range 60 ft. {@h}9 ({@dice 2d6 + 2}) of a type of the kobold's choice: Acid, Cold.", '(2d6+2)[acid]'], ['{@atkr r} {@hit 4}, range 30 ft. {@h}The target is covered by webbing (AC 10; 5 HP).', '']]) {
  const { parseAction } = await import('../js/avrae.js'), g = parseAction({ name: 'X', entries: [t] }).dmg; if (g !== want) throw new Error(`${t} ได้ ${g}`);
}
{ const { parseAction, actionsOf } = await import('../js/avrae.js');
  const g = parseAction({ name: "Dragon's Breath", entries: ['{@actSave dex} {@dc 14}, each creature in a 30-foot Cone. {@actSaveFail} 28 ({@damage 8d6}) damage of the type chosen for the trait. {@actSaveSuccess} Half damage.'] }); if (g.dmg !== '8d6' || !g.half) throw new Error('ไม่บอกชนิด ' + g.dmg);
  const l = actionsOf({ name: 'Y', cr: '5', action: [{ name: 'Life Leech', entries: ['The target takes 36 ({@damage 7d8 + 4}) Necrotic damage and is subjected to the following effect. {@actSave con} {@dc 16}. {@actSaveFail} It is dazed.'] }] }); if (l.length !== 2 || l[1].dmg !== '(7d8+4)[necrotic]') throw new Error('ดาเมจก่อน Save ' + JSON.stringify(l)); console.log('ดาเมจรอบ Save ผ่าน'); }
// ท่าที่พิมพ์เป็นข้อความล้วน และดาเมจที่มีเงื่อนไขนำหน้า
{ const { actionsOf } = await import('../js/avrae.js'), one = (t, i = 0) => actionsOf({ name: 'Z', cr: '1', action: [{ name: 'Hit', entries: [t] }] })[i];
  const a = one('Melee Attack Roll: +6, reach 5 ft. Hit: 7 (1d6 + 4) Bludgeoning damage. If the target is a Large or smaller creature and the bull moved 20+ feet straight toward it immediately before the hit, the target takes an extra 7 (2d6) Bludgeoning damage.');
  if (a.hit !== 6 || a.dmg !== '(1d6+4)[bludgeoning]' || !/\+2d6 bludgeoning if the target/.test(a.text)) throw new Error('ข้อความล้วน ' + JSON.stringify(a));
  const s = one('{@actSave dex} DC 19, each creature within 30 feet. {@actSaveFail} 18 ({@damage 4d8}) Bludgeoning damage. {@actSaveSuccess} Half damage only.'); if (s.dc !== 19 || !s.half) throw new Error('Save ข้อความล้วน ' + JSON.stringify(s)); console.log('ท่าที่พิมพ์เป็นข้อความล้วน ผ่าน'); }
// Damage ที่โดนซ้ำทุกเทิร์น และมอนอัญเชิญที่คิดเลขจากผู้ร่าย
{ const { actionsOf } = await import('../js/avrae.js'), { summoned, caster, needsCaster } = await import('../js/summon.js'), eq = (a, b, t) => { if (JSON.stringify(a) !== JSON.stringify(b)) throw new Error(`${t} ${JSON.stringify(a)}`); };
  const turn = t => actionsOf({ name: 'Z', cr: '1', action: [{ name: 'Hit', entries: [t] }] }).filter(a => a.turn).map(a => a.dmg);
  eq(turn('{@atkr m} {@hit 5}, reach 5 ft. {@h}8 ({@damage 1d10 + 3}) Slashing damage. While wounded, the target loses 5 ({@damage 1d10}) {@variantrule Hit Points|XPHB} at the start of each of its turns.'), ['1d10'], 'เสีย HP ทุกเทิร์น');
  eq(turn('At the start of each of its turns, the target takes 7 ({@damage 2d6}) Fire damage.'), ['2d6[fire]'], 'ต้นเทิร์นขึ้นก่อน');
  eq(turn('{@actSave wis} {@dc 12}. {@actSaveFail} 10 ({@damage 3d6}) Psychic damage, and the target repeats the save at the end of each of its turns.'), [], 'ทอย Save ซ้ำไม่ใช่ Damage ทุกเทิร์น');
  const s = { name: 'S', source: 'X', ac: [{ special: '11 + the spell\'s level' }], hp: { special: '20 + 5 for each spell level above 2' }, summonedBySpellLevel: 2, str: 18, dex: 10, con: 10, int: 4, wis: 10, cha: 5, action: [{ name: 'Rend', entries: ['{@atkr m} {@hitYourSpellAttack}, reach 5 ft. {@h}{@damage 1d8 + 4 + summonSpellLevel} Piercing damage.'] }] };
  if (!needsCaster(s)) throw new Error('needsCaster'); const m = summoned(s, caster(s, { lv: 9, sl: 5, mod: 5 })), a = actionsOf(m)[0]; eq([m._odd?.length || 0, a.hit, a.dmg], [0, 9, '(1d8+9)[piercing]'], 'มอนอัญเชิญ'); if (JSON.stringify(m.hp).indexOf('35') < 0) throw new Error('HP ' + JSON.stringify(m.hp)); console.log('Damage ทุกเทิร์นและมอนอัญเชิญ ผ่าน'); }
