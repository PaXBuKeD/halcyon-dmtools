// มอนจาก Spell อัญเชิญหรือความสามารถของ Class: HP, AC, โจมตี และ DC ขึ้นกับผู้ร่าย จึงคิดเป็นตัวเลขจาก Level กับ Modifier ก่อนส่งให้ Avrae
import { strip } from './render.js?v=28';

const WORD = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10 }, num = s => WORD[String(s).toLowerCase()] ?? +s;
const pbAt = lv => 2 + Math.floor((lv - 1) / 4);
const CLASS = String.raw`\{@hitYour|\{@dcYour|summonSpellLevel|summonClassLevel|your spell save DC|spell(?:'s)? (?:slot )?level|\byou(?:r)? [A-Za-z]+ (?:level|modifier)|equals? (?:to )?your|\(\d+ \+ PB\)|\+ PB\b`;
/** Stat Block นี้ต้องรู้ค่าของผู้ร่ายไหม */
export const needsCaster = m => m._sum ??= m.cr == null && new RegExp(CLASS, 'i').test(JSON.stringify([m.ac, m.hp, m.pbNote, m.action, m.bonus, m.reaction, m.trait]));
export const bySpell = m => m.summonedBySpell || m.summonedBySpellLevel || /spell(?:'s)? (?:slot )?level|Level of the Spell/i.test(JSON.stringify([m.ac, m.hp]));
const minLv = m => m.summonedBySpellLevel || +(String(m.hp?.special || '').match(/level above (\d)/)?.[1] || 1);
/** ค่าของผู้ร่าย: { lv Level ตัวละคร, sl Level ของ Spell, mod Modifier ของ Ability ที่ใช้ร่าย } */
export function caster(m, p, party = 1) {
  const sl0 = bySpell(m) ? minLv(m) : 0, lv = Math.min(20, Math.max(1, Math.round(+p?.lv) || Math.max(party, sl0 * 2 - 1))), can = Math.min(9, Math.ceil(lv / 2));
  return { lv, sl: sl0 ? Math.min(9, Math.max(sl0, Math.round(+p?.sl) || sl0)) : 0, mod: p?.mod == null || p.mod === '' || isNaN(+p.mod) ? (lv < 4 ? 3 : lv < 8 ? 4 : 5) : Math.max(-5, Math.min(10, Math.round(+p.mod))), can };
}

/** บวกสูตรในหนังสือทีละก้อน เช่น "30 + 5 for each spell level above 2" ก้อนไหนอ่านไม่ออก = null */
function sum(text, c) {
  let t = strip(text).replace(/\((?:the|M\.A\.C\.|natural|plating)[^)]*\)|\[[^\]]*Hit Dice[^\]]*\]/gi, '').trim(); let pick = false;
  t = t.replace(/^(\d+)(?: \([^)]*\))?(?:(?:,| or|, or) \d+ \([^)]*\))+/i, (_, n) => { pick = true; return n; }).replace(/\+ ?\d+ \([^)]*only\)/gi, () => { pick = true; return ''; }).trim();
  let n = 0;
  for (const p of t.split(/\s*(?:\+|\bplus\b)\s*/i)) {
    const s = p.trim().replace(/[.;]$/, ''); let x;
    if (/^\d+$/.test(s)) n += +s;
    else if ((x = /^(\d+) for each spell (?:slot )?level above (\d)/i.exec(s))) n += x[1] * Math.max(0, c.sl - x[2]);
    else if ((x = /^(\d+) per spell level$/i.exec(s))) n += x[1] * c.sl;
    else if (/^\[?(?:the |level of the )spell(?:'s level)?\]?$/i.test(s)) n += c.sl;
    else if ((x = /^(\w+)(?: times|\s*\*) ?(?:your?) [\w' ]*level$/i.exec(s)) && num(x[1])) n += num(x[1]) * c.lv;
    else if (/^half (?:of )?your [\w ]*level$/i.test(s)) n += Math.floor(c.lv / 2);
    else if (/^your [\w ]*modifier$/i.test(s)) n += c.mod;
    else if (/^(?:PB|your Proficiency Bonus)$/i.test(s)) n += pbAt(c.lv);
    else return null;
  }
  return { n, pick };
}
const level = c => `(?:(?:this|the) spell's level)`;
/** Stat Block ที่คิดเป็นตัวเลขแล้ว ส่วนที่อ่านไม่ออกคงข้อความเดิมไว้ */
export function summoned(m, c) {
  if (!needsCaster(m)) return m;
  const pb = pbAt(c.lv), atk = pb + c.mod, dc = 8 + atk, L = level(c);
  let t = JSON.stringify({ ...m, _versions: undefined, _sum: undefined });
  t = t.replace(/\{@hitYourSpellAttack([^}]*)\}/g, (_, x) => `{@hit ${atk + +(x.match(/\+ ?(\d+)/)?.[1] || 0)}}`).replace(/\{@dcYourSpellSave[^}]*\}/g, `{@dc ${dc}}`).replace(/\bDC (?:(?:equals|equal to) your (?:spell|[\w ]{0,20}?) ?save DC|\(your spell save DC\))/gi, `{@dc ${dc}}`)
    .replace(/\b(Strength|Dexterity|Constitution|Intelligence|Wisdom|Charisma) saving throw against your spell save DC/g, `{@dc ${dc}} $1 saving throw`)
    .replace(/Bonus equals your \w+ modifier (?:plus|\+) your (?:\{@variantrule Proficiency[^}]*\}|Proficiency Bonus)/gi, `{@hit ${atk}}`).replace(/\+ ?\((\d+) \+ PB\)(?= to hit)/g, (_, n) => `{@hit ${+n + pb}}`)
    .replace(new RegExp(`\\bhalf ${L}(?: \\(round(?:ed)? down\\))?`, 'gi'), String(Math.floor(c.sl / 2)))
    .replace(/\{@(damage|dice) ([^{}|]*)(?:\|[^{}]*)?\}((?: (?:plus|\+) (?:your [A-Z]\w+ modifier|(?:this|the) spell's level))*)/g, (all, k, d, more) => {
      if (/;/.test(d)) return all;
      let e = d.replace(/summonSpellLevel/g, c.sl).replace(/summonClassLevel/g, c.lv).replace(/\bPB\b/g, pb).replace(/\((\d+)\s*([-+])\s*(\d+)\)d/g, (_, a, o, b) => Math.max(1, o === '-' ? a - b : +a + +b) + 'd');
      if (/modifier/.test(more)) e += ` + ${c.mod}`; if (/spell's level/.test(more)) e += ` + ${c.sl}`;
      if (!/^[\dd\s+-]+$/.test(e)) return all;
      const die = [], k0 = e.replace(/\s+/g, '').match(/[+-]?[^+-]+/g) || []; let flat = 0; for (const x of k0) if (/d/.test(x)) die.push(x.replace(/^\+/, '')); else flat += +x;
      return `{@${k} ${die.join(' + ')}${flat && die.length ? (flat > 0 ? ' + ' : ' - ') + Math.abs(flat) : flat || !die.length ? flat : ''}}`; });
  const o = JSON.parse(t), odd = [];
  if (/^\s*(?:equals?|your|PB)\b/i.test(String(m.pbNote || ''))) o.pbNote = '+' + pb;
  const hp = m.hp?.special && !/^\d+$/.test(m.hp.special) ? sum(m.hp.special, c) : null; if (hp) { o.hp = { average: Math.max(1, hp.n) }; if (hp.pick) odd.push(`HP มีหลายแบบ: ${strip(m.hp.special)}`); }
  const a0 = [].concat(m.ac || [])[0], ac = a0?.special ? sum(a0.special, c) : null; if (ac) { o.ac = [ac.n]; if (ac.pick) odd.push(`AC มีหลายแบบ: ${strip(a0.special)}`); } else if (a0?.special && !/^\d+$/.test(a0.special)) odd.push(`AC คือ "${strip(a0.special)}" แก้เลขหลัง -ac ก่อนวาง`);
  o._odd = odd; o._sum = true; return o;
}
