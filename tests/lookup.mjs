// ตรวจกฎสรุปไทยกับข้อมูลหนังสือ และข้อความที่แปลงเป็น HTML: node tests/lookup.mjs (ต้องต่อเน็ต)
import assert from 'node:assert/strict';
import { rules, spells, items, score } from '../js/lookup.js?v=5';
import { spellHtml, itemHtml, rich } from '../js/rich.js?v=5';
import { RULES, RULE_CATS } from '../js/rules.js?v=5';
const R = await rules(), S = await spells(), I = await items(), cats = new Set(RULE_CATS.map(c => c[0]));
assert.equal(new Set(RULES.map(r => r[0])).size, RULES.length, 'ชื่อกฎซ้ำ'); for (const r of RULES) assert(cats.has(r[1]), r[0]);
const none = R.filter(r => r.th.length && !r.full && !r.cmd && !r.html); console.log('กฎ', R.length, 'ไม่มีข้อความเต็ม:', none.map(r => r.name).join(', ') || 'ไม่มี');
const bad = [], chk = (n, h) => { const t = h.replace(/<[^>]*>/g, ' '); if (/undefined|\[object|\{[@#=]|\}\}|\|XPHB|5e ?tools|\bNaN\b/i.test(t)) bad.push(n + ': ' + (t.match(/.{0,40}(?:undefined|\[object|\{[@#=]|\}\}|\|XPHB|5e ?tools|\bNaN\b).{0,40}/i)?.[0])); };
for (const r of R) chk(r.name, rich(r.full)); for (const s of S) chk(s.name, spellHtml(s.raw)); for (const i of I) chk(i.name, itemHtml(i.raw));
console.log('Spell', S.length, 'Item', I.length, 'ข้อความเพี้ยน', bad.length, bad.slice(0, 12));
const first = (l, q) => l.map(x => [score(x, q), x.name]).filter(x => x[0]).sort((a, b) => b[0] - a[0] || a[1].localeCompare(b[1])).slice(0, 8).map(x => x[1]);
for (const [q, want] of [['ล้ม', 'Prone'], ['จับ', 'Grappled'], ['ตกจากที่สูง', 'Falling'], ['cover', 'Cover'], ['ซุ่มโจมตี', 'Surprised'], ['สมาธิ', 'Concentration'], ['death', 'Death Saving Throw']]) { const f = first(R, q); console.log(q, '→', f.join(', ')); assert(f.includes(want), q); }
assert(S.find(s => s.name === 'Fireball').book.includes("Player's Handbook")); assert(I.some(i => /\+1 Weapon|Weapon, \+1/.test(i.name)), '+1 Weapon'); assert.equal(bad.length, 0);
console.log('lookup ผ่านครบ');
