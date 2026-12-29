// ทดสอบตัวแปลง: node tests/run.mjs  (ต้องต่อเน็ต)
import { Bestiary, officialSources, brewSources } from '../js/data.js';
import { buildCommands, actionsOf } from '../js/avrae.js?v=5';
import { xpOf, crStr } from '../js/render.js';
const t0 = Date.now();
const { list, allIndex } = await officialSources();
console.log('เล่มทางการ 2024:', list.map(s => s.id).join(', '));
const brews = await brewSources();
console.log('Homebrew 2024 ที่มีมอน:', brews.length);
const b = new Bestiary(); b.allIndex = allIndex;
await b.add(list);
const nOff = b.list.length;
const pick = process.argv.includes('--allbrew') ? brews : brews.slice(0, 6);
await b.add(pick);
console.log('มอนทางการ', nOff, 'รวม homebrew', b.list.length, 'ใช้เวลา', ((Date.now() - t0) / 1000).toFixed(1), 's');
let fails = 0, noAtk = 0, long = 0, stats = { attack: 0, save: 0, auto: 0, other: 0, multi: 0 };
const bad = [];
for (const m of b.list) {
  try {
    const r = buildCommands(m, { count: 3 });
    for (const a of r.actions) stats[a.kind]++;
    if (!r.actions.some(a => ['attack', 'save', 'auto'].includes(a.kind) && a.dmg)) noAtk++;
    for (const l of r.lines) { if (l.length > 1900) long++; if ((l.match(/"/g) || []).length % 2) bad.push(m.name + ' : ' + l); }
    if (xpOf(m) === 0 && crStr(m) !== '0') bad.push('XP0 ' + m.name + ' ' + crStr(m));
  } catch (e) { fails++; if (fails < 5) console.log('ERR', m.name, m.source, e.message); }
}
console.log({ fails, noAtk, long, stats, quoteProblems: bad.length });
console.log(bad.filter(x=>!x.startsWith('XP0')).slice(0, 8).join('\n'));
for (const n of ['Goblin Warrior', 'Adult Red Dragon', 'Lich', 'Bandit Captain', 'Mage']) {
  const m = b.list.find(x => x.name === n && x.source === 'XMM'); if (!m) { console.log('ไม่เจอ', n); continue; }
  console.log('\n==', n); console.log(buildCommands(m, { count: n === 'Goblin Warrior' ? 4 : 1 }).lines.join('\n'));
}
// ชื่อซ้ำจากสองเล่มต้องไม่ชนกันใน Avrae
{ const { rowNames, rosterOf } = await import('../js/run.js'); const by = new Map([['a', { name: 'Goblin' }], ['b', { name: 'Goblin' }], ['c', { name: 'Orc' }]]), enc = [{ key: 'a', count: 1, name: '' }, { key: 'b', count: 2, name: '' }, { key: 'c', count: 1, name: 'goblin' }, { key: 'x', count: 1, name: '' }];
  const n = rowNames(enc, by); if (n.join() !== 'Goblin,Goblin B,goblin C,') throw new Error('ชื่อแถว ' + n); const r = rosterOf(enc, by).map(x => x.name.toLowerCase()); if (new Set(r).size !== 4) throw new Error('ชื่อซ้ำ ' + r); console.log('ชื่อไม่ซ้ำ ผ่าน'); }
