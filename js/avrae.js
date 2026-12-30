// แปลงมอนเป็นคำสั่ง Avrae: !i add (ค่าพื้นฐาน) + !i effect (การโจมตี/ค่าที่ปรับเพิ่ม)
import { ABIL, ABIL_FULL, mod, strip, rawText, pbOf, acOf, hpOf, hpFormula, crStr, crNum, baseType, initMod, condImm, speedText, sensesText } from './render.js?v=28';

const asArr = x => x == null ? [] : Array.isArray(x) ? x : [x];
// ข้อความที่ใส่ใน "..." ของ Avrae: ห้ามมี " | และ backtick
export const clean = s => String(s ?? '').replace(/[“”"]/g, "'").replace(/[|`]/g, '/').replace(/\s+/g, ' ').trim();
/** ชื่อใน Combat: Avrae แทน # ด้วยเลข และตัดเครื่องหมายคำพูดหัวท้ายตอนค้นชื่อ จึงเอาออกตั้งแต่แรก */
export const tidy = s => clean(String(s ?? '').replace(/[“”"#]/g, '')).replace(/^'+\s*|\s*'+$/g, '');
const q = s => `"${clean(s)}"`;
const DMG_TYPES = ['acid', 'bludgeoning', 'cold', 'fire', 'force', 'lightning', 'necrotic', 'piercing', 'poison', 'psychic', 'radiant', 'slashing', 'thunder'];
const SKILL_KEY = s => s.replace(/\s+(\w)/g, (_, c) => c.toUpperCase()).replace(/^\w/, c => c.toLowerCase()); // "sleight of hand" -> sleightOfHand
const SKILL_ABIL = { acrobatics: 'dex', animalHandling: 'wis', arcana: 'int', athletics: 'str', deception: 'cha', history: 'int', insight: 'wis', intimidation: 'cha', investigation: 'int', medicine: 'wis', nature: 'int', perception: 'wis', performance: 'cha', persuasion: 'cha', religion: 'int', sleightOfHand: 'dex', stealth: 'dex', survival: 'wis' };

/* ---------- ความต้านทาน ---------- */
function resistArgs(m, prop, flag, notes) {
  const out = [];
  const walk = (items, prefix) => {
    for (const r of asArr(items)) {
      if (typeof r === 'string') { if (DMG_TYPES.includes(r)) out.push(`-${flag} ${q(prefix + r)}`); continue; }
      if (r.special) { notes.push(`${flag}: ${strip(r.special)}`); continue; }
      const note = strip(r.note || '');
      let pre = '';
      if (/nonmagical/i.test(note)) pre = 'nonmagical ';
      else if (note) { notes.push(`${flag}: ${asArr(r[prop]).filter(x => typeof x === 'string').join('/')} ${note}`); continue; }
      walk(r[prop], pre);
    }
  };
  walk(m[prop], '');
  return out;
}

/* ---------- แยกการโจมตีจากข้อความ ---------- */
function damageFrom(raw, cond, flat) {
  const parts = []; let first = -1;
  // flat: นับดาเมจที่เป็นเลขตายตัวด้วย เฉพาะที่ขึ้นต้นผลหรือตามหลัง plus/and เช่น Bite ของ Bat (1 Piercing damage)
  const T = '\\s*(?:Mega )?((?:[A-Za-z]+(?:, or |, | or ))*)([A-Za-z]+) [Dd]amage', D = '\\{@(?:damage|dice) ([^}]+)\\}\\)?';
  const re = new RegExp(flat ? `(?:${D}|(?<=^\\s*|\\bplus |\\band )(\\d+) )${T}` : `${D}()${T}`, 'g');
  let x;
  while ((x = re.exec(raw))) {
    const before = raw.slice(Math.max(0, x.index - 25), x.index);
    if (/\bor\b[^,.;]*$/i.test(before) && parts.length) continue; // ทางเลือก เช่น ใช้สองมือ
    const dice = (x[1] || x[2]).replace(/\s+/g, '');
    const choice = (x[3] || '').toLowerCase().match(/[a-z]+/g)?.filter(t => DMG_TYPES.includes(t)) || [], type = choice[0] || x[4].toLowerCase(); // มีให้เลือกหลายแบบ = ใส่แบบแรก แล้วจดตัวเลือกไว้
    if (!DMG_TYPES.includes(type)) continue;
    if (choice.length) cond?.push(`${[...choice, x[4].toLowerCase()].join('/')} (choose)`);
    const after = strip(raw.slice(re.lastIndex).split(/[.;]/)[0]);
    if (parts.length && /^\s*,?\s*(if|while|when|against|to a)\b/i.test(after) ) { cond?.push(`+${dice} ${type} ${after.trim().replace(/^,\s*/, '')}`); continue; }
    // ดาเมจที่มาทีหลัง เช่น "takes 5 (1d10) Fire damage at the start of each of its turns" ไม่รวมกับดาเมจตอนโดน
    const at = raw.slice(0, x.index).search(/[.:](?:\s|")[^.:]*$/), sent = strip(raw.slice(at + 1, x.index));
    if (parts.length && at !== first && /\b(whenever|each time|at the (?:start|end) of (?:each|its|the|their)|instead|until the grapple ends|start(?:s|ing) its turn)\b/i.test(sent + ' ' + (after.match(/^\s*,?\s*(?:at the|each time|whenever|instead).*/i)?.[0] || ''))) { cond?.push(`${dice} ${type} ${(after.match(/^\s*,?\s*(?:at the|each time|whenever).*/i)?.[0] || sent.replace(/[\s(]*\d+[\s(]*$/, '')).replace(/^[\s,.:"]+/, '').slice(0, 90).trim()}`); continue; }
    // ดาเมจที่มีเงื่อนไขนำหน้า เช่น "If … moved 20+ feet straight toward it …, the target takes an extra 3 (1d6)" ไม่บวกให้เอง จดไว้ในข้อความ
    const iff = parts.length && at !== first && /^[\s"]*((?:if|when|while)\b.*?),[^,]*$/i.exec(sent); if (iff) { cond?.push(`+${dice} ${type} ${iff[1].replace(/^\w/, c => c.toLowerCase()).slice(0, 150)}`); continue; }
    if (!parts.length) first = at;
    parts.push(/[+-]/.test(dice) ? `(${dice})[${type}]` : `${dice}[${type}]`);
  }
  if (!parts.length && flat) { // ไม่ได้บอกชนิดติดกับตัวเลข เช่น "damage of a type chosen by the cataclysm: Acid, Cold, …" หรือ "(1d6) Piercing."
    const y = /\{@damage ([^}]+)\}\)?\s*((?:[Dd]amage\b|[A-Za-z]+\s*[.,]|\.)[^{]{0,130})/.exec(raw);
    if (y) { const t = (/^[Dd]amage (?:of|\. )?.*\btypes?\b/.test(y[2]) || !/^[Dd]amage/.test(y[2]) ? y[2] : '').toLowerCase().match(/[a-z]+/g)?.filter(w => DMG_TYPES.includes(w)) || [], d = y[1].replace(/\s+/g, ''), all = [...new Set(t)];
      if (all.length > 1) cond?.push(`${all.join('/')} (choose)`);
      if (all.length || flat === 'any') return `${/[+-]/.test(d) ? `(${d})` : d}${all.length ? `[${all[0]}]` : ''}`; }
  }
  return parts.join('+');
}

/** ข้อความหลังโดนโจมตีที่ให้ทอย Save ต่อ ดาเมจของ Save นั้นไม่รวมกับดาเมจตอนโดน */
const SAVE = /\{@actSave \w+\}|must (?:make|succeed on) an? \{@dc|\{@dc \d+\} (?:Strength|Dexterity|Constitution|Intelligence|Wisdom|Charisma) saving throw/i;
function afterHit(raw) { const h = raw.indexOf('{@h}'); if (h < 0) return null; const i = raw.slice(h).search(SAVE); if (i < 0 || !damageFrom(raw.slice(h + 4, h + i), null, 'any') || !/\{@damage /.test(raw.slice(h + i))) return null; return [raw.slice(0, h + i), raw.slice(h + i)]; }
/** Homebrew ที่พิมพ์ผิดแบบ: "9 ({@dice 2d6 + 2}) of a type…", "1 (1) Piercing damage", "8 ({@damage 1d8 + 4}) Nludgeoning damage" ใช้เมื่ออ่านแบบปกติไม่ได้ และต้องขึ้นต้นด้วยตัวเลข */
function looseDamage(t) {
  const x = /^\s*(\d+)\s*(?:\(?\{@(?:damage|dice) ([^}]+)\}\s*([+-]\s*\d+)?\)?|\(\1\))([^{]{0,130})/.exec(t); if (!x) return '';
  const d = (x[2] ? x[2] + (x[3] || '') : x[1]).replace(/\s+/g, ''), w = (x[4].toLowerCase().match(/[a-z]+/g) || []).map(w => DMG_TYPES.find(y => y === w || (y.length > 5 && [y.length, y.length + 1].includes(w.length) && w.endsWith(y.slice(1))))).find(Boolean);
  return /^[-+\dd]+$/.test(d) ? `${/[+-]/.test(d) ? `(${d})` : d}${w ? `[${w}]` : ''}` : '';
}
/** Save ที่ไม่บอกชนิดดาเมจเพราะขึ้นกับอย่างอื่น เช่น Dragon's Breath ของ Half-Dragon */
const untyped = t => { const d = /^(?:[^.{]{0,120}?\btakes )?\s*(?:\d+ )?\(?\{@damage ([^}]+)\}\)? damage\b/.exec(t.trim())?.[1].replace(/\s+/g, '') || ''; return /^[-+\dd]+$/.test(d) ? /[+-]/.test(d) ? `(${d})` : d : ''; };
/** ดาเมจที่โดนแน่ ๆ ก่อนทอย Save เช่น Life Leech ของ Yagnoloth: เป็นท่าย่อยแยก */
const before = raw => { const i = raw.search(/\{@actSave \w+\}/), t = i > 0 && !/\{@hit /.test(raw) ? raw.slice(0, i) : ''; return /(?:\btakes|;) (?:an extra )?\d+ \(\{@damage /.test(t) && damageFrom(t) ? t : ''; };
export function parseAction(a) {
  const raw = rawText(a.entries);
  const name = clean(strip(a.name || '').replace(/\s*\(.*?\)\s*/g, ' ')) || 'Action';
  const recharge = (a.name || '').match(/\{@recharge ?(\d?)\}/);
  const tagName = recharge ? `${name} (R${recharge[1] || 6}${recharge[1] && recharge[1] < 6 ? '-6' : ''})` : name;
  const hit = raw.match(/\{@hit ([-+]?\d+)\}/);
  if (/^multiattack/i.test(name)) return { name, kind: 'multi', text: clean(strip(raw)) };
  if (hit) {
    const cut = afterHit(raw), hitPart = (cut ? cut[0] : raw).split(/\{@h\}/)[1] ?? raw;
    const cond = [];
    const head = hitPart.split(/\{@m\}|\{@hom\}/)[0], dmg = (/^\s*\d+ \(\{@damage [^}]+\}\)\s*\./.test(head) ? looseDamage(head.slice(0, head.indexOf('.'))) : damageFrom(head, cond, 'any')) || (raw.includes('{@h}') && looseDamage(head)) || '';
    if (cut) { const d = cut[1].match(/\{@dc (\d+)/), v = cut[1].match(/\{@actSave (\w+)/) || strip(cut[1]).match(/(\w+) saving throw/i); cond.push(`then ${d ? `DC ${d[1]} ` : ''}${v ? v[1].slice(0, 3).toUpperCase() + ' ' : ''}save`); }
    const rng = strip(raw).match(/(?:reach \d+ ft\.(?: or range [\d/]+ ft\.)?|range [\d/]+ ft\.)/i);
    return { name: tagName, kind: 'attack', hit: +hit[1], dmg, text: clean([rng ? rng[0] : '', ...cond].filter(Boolean).join('; ')) };
  }
  const dc = raw.match(/\{@dc (\d+)\}/);
  const save = raw.match(/\{@actSave (\w+)\}/) || strip(raw).match(/(Strength|Dexterity|Constitution|Intelligence|Wisdom|Charisma) saving throw/i) || strip(raw).match(/DC \d+ (Strength|Dexterity|Constitution|Intelligence|Wisdom|Charisma) save\b/i);
  if (dc && save) {
    const ab = save[1].slice(0, 3).toUpperCase();
    const failPart = raw.split(/\{@actSaveFail[^}]*\}/)[1] ?? raw;
    const cond = [], fail = failPart.split(/\{@actSaveSuccess\}/)[0], dmg = damageFrom(fail, cond, true) || untyped(fail);
    const half = /half as much|half damage|save for half\b(?! dist)|Success:?\s*\{?@?[^.]*half/i.test(strip(raw));
    return { name: tagName, kind: 'save', dc: +dc[1], save: ab, dmg, half, text: clean(`DC ${dc[1]} ${ab} save${dmg ? (half ? ', half on success' : ', none on success') : ''}${cond.map(c => '; ' + c).join('')}`) };
  }
  const dmg = damageFrom(raw);
  if (dmg) return { name: tagName, kind: 'auto', dmg, text: '' };
  return { name: tagName, kind: 'other', text: clean(strip(raw)).slice(0, 160) };
}

/** ท่าที่มีหลายผลให้เลือก เช่น Eye Rays: แยกข้อที่มี Save หรือโจมตีเป็นท่าย่อย ข้อความที่เหลืออยู่กับท่าหลัก */
function split(a) {
  const own = asArr(a.entries), li = own.findIndex(e => e?.type === 'list' && asArr(e.items).filter(i => i?.name && /\{@(actSave|hit) /.test(rawText(i))).length > 1);
  const pre = li < 0 && before(rawText(a.entries)); if (pre) return [[a], [{ name: strip(a.name).replace(/\s*\(.*?\)\s*/g, ' ').trim() + ' Damage', entries: [pre] }, a, 'Damage ก่อนทอย Save', true]];
  if (li < 0) { const cut = afterHit(rawText(a.entries)); return cut && !/^multiattack/i.test(a.name) ? [[a], [{ name: strip(a.name).replace(/\s*\(.*?\)\s*/g, ' ').trim() + ' Save', entries: [cut[1].replace(/^must/, 'Target must')] }, a, 'Save หลังโดนโจมตี', true]] : [[a]]; } const is = i => i?.name && /\{@(actSave|hit) /.test(rawText(i)), items = own[li].items, keep = items.filter(i => !is(i));
  return [[{ ...a, entries: own.flatMap((e, k) => k !== li ? [e] : keep.length ? [{ ...e, items: keep }] : []) }], ...items.filter(is).map(i => [{ name: strip(i.name).replace(/^[\d–-]+\s*[:.]\s*/, '').replace(/[.:]$/, ''), entries: asArr(i.entries ?? i.entry) }, a, strip(i.name)])];
}
/** บางเล่มเขียน "{@hit 15 + PB}" หรือ "{@damage 2d4;2d6;2d8}" ซึ่ง Avrae ทอยไม่ได้: คิด PB เป็นเลข และใช้ลูกเต๋าขั้นแรก */
const plainNums = (a, pb) => { const t = JSON.stringify(a.entries ?? ''), u = t.replace(/\{@(hit|dc|damage|dice) ([^{}|]*?)\s*\+\s*PB\b([^{}]*)\}/g, (_, k, n, z) => `{@${k} ${/^[-+]?\d+$/.test(n.trim()) ? (+n + pb) + z : `${n} + ${pb}${z}`}}`).replace(/\{@(damage|dice) ([^{};|]+);[^{}|]*/g, '{@$1 $2'); return u === t ? a : { ...a, entries: JSON.parse(u), _pb: /\bPB\b/.test(t) }; };
/** บางเล่มพิมพ์ "Attack Roll: +6 … Hit:", "DC 15 Wisdom save" เป็นข้อความธรรมดา: ใส่แท็กให้ก่อนอ่าน ไม่อย่างนั้นกลายเป็นท่าที่โดนเสมอ */
const AB6 = 'Strength|Dexterity|Constitution|Intelligence|Wisdom|Charisma';
const tagged = a => { const t = JSON.stringify(a.entries ?? ''); let u = t;
  if (!u.includes('{@hit ')) { u = u.replace(/((?:\{@atkr? [^}]*\}|(?:Attack Roll|Weapon Attack|Spell Attack)(?:\|\w+)*\}?)\s*:?\s*)\+\s*(\d+)(?:\s*(?:plus|\+)\s*PB\b)?/i, (x, k, n) => `${k}{@hit ${n}${/PB$/i.test(x) ? ' + PB' : ''}}`); if (u !== t && !u.includes('{@h}')) u = u.replace(/\bHit:\s*/, '{@h}'); }
  if (!u.includes('{@dc ')) u = u.replace(new RegExp(`\\bDC (\\d+)(?= (?:${AB6}) sav)`, 'gi'), '{@dc $1}').replace(new RegExp(`((?:\\{@actSave \\w+\\}|(?:${AB6}) saving throw):?\\s*)DC (\\d+)`, 'gi'), '$1{@dc $2}');
  if (u !== t && !u.includes('{@actSaveFail') && /\{@dc /.test(u)) u = u.replace(/\bFailure:\s*/, '{@actSaveFail} ').replace(/\bSuccess:\s*/, '{@actSaveSuccess} ');
  u = u.replace(/\((\d+d\d+(?:\s*[+-]\s*\d+)?)\)(?=\s*\w+ damage)/gi, '({@damage $1})');
  return u === t ? a : { ...a, entries: JSON.parse(u) }; };
/** ดาเมจที่โดนทุกเทิร์น เช่น "takes 21 (6d6) Poison damage at the start of each of its turns": คืนประโยคนั้นกับดาเมจ เป็นปุ่มแยกให้กดทุกเทิร์น */
const TURN = String.raw`at the (?:start|end) of (?:each|every) (?:of )?[^.;]{0,60}?\bturns?\b`;
function ongoing(raw) {
  const flatRaw = raw.replace(/(\d) ?ft\./g, '$1 ft'), D = String.raw`(?:\d+ )?\(?\{@(?:damage|dice) [^}]+\}\)?(?: points of)? (?:(?:[A-Za-z]+ ){0,2}damage|\{@variantrule Hit Points[^}]*\}|Hit Points\b|HP\b)`, gap = n => String.raw`(?:[^.;{]|\{@(?!damage|dice)[^}]*\}){0,${n}}?`, V = '(?:tak(?:es?|s|ing)|suffers?|deals?|dealing|loses?)(?: an(?:other| extra| additional)?)?', many = `${D}(?:(?:,? and |,? plus |, )(?:an extra )?${D})*`;
  let x = new RegExp(`${V} (${many})(${gap(70)}) ?${TURN}`, 'i').exec(flatRaw); let hit = x?.[1], mid = x?.[2]; if (!x) { x = new RegExp(`${TURN}(${gap(110)})${V} (${many})(?! on a (?:failure|failed))`, 'i').exec(flatRaw); hit = x?.[2]; mid = x?.[1]; }
  if (!x || /\b(?:repeats?|saves?|until|instead)\b/i.test(strip(mid))) return null; const dmg = damageFrom(hit.replace(/ points of/g, '')) || hit.match(/\{@(?:damage|dice) ([-+\dd\s]+)\}/)?.[1].replace(/\s+/g, '').replace(/^(.*[+-].*)$/, '($1)'); if (!dmg) return null;
  const from = flatRaw.lastIndexOf('. ', x.index) + 1, end = flatRaw.indexOf('. ', x.index + x[0].length - 1); return { dmg, text: flatRaw.slice(from, end < 0 ? undefined : end + 1).replace(/^\s*(?:\{@\w+\}\s*)*/, '') };
}
export function actionsOf(m) {
  const groups = [['action', ''], ['bonus', 'BA'], ['reaction', 'R'], ['legendary', 'LA'], ['mythic', 'MA']];
  const out = [];
  const seen = new Set();
  for (const [p, tagx] of groups) for (const a0 of asArr(m[p])) if (a0 && a0.name) for (const [b0, parent, label, hit] of split(tagged(a0))) {
    const a = plainNums(b0, pbOf(m));
    const x = { ...parseAction(a), group: tagx, title: strip(a.name), full: strip(rawText(a.entries)).trim(), entries: a.entries, recharge: (a.name.match(/\{@recharge ?(\d?)/) || [])[1] ?? '', day: +(strip(a.name).match(/(\d+)\/Day/i)?.[1] || 0), rest: /\(recharges? after a?\s*(short|long)/i.test(strip(a.name)), cost: +(strip(a.name).match(/\((?:costs? )?(\d) (?:legendary )?(?:actions?|uses?)\b/i)?.[1] || 1) };
    if (a._pb && /\D/.test(String(m.pbNote || '').replace('+', ''))) x.text = clean([x.text, `คิด PB เป็น +${pbOf(m)}`].filter(Boolean).join('; '));
    if (/\{@recharge/.test(a.name)) x.recharge = (x.recharge || '6') === '6' ? '6' : x.recharge + '–6';
    x.title = x.title.replace(/\s*\((?:Recharge [^)]*|\d+\/Day)\)/i, '');
    if (['attack', 'save', 'auto'].includes(x.kind) && x.dmg) { x.av = (tagx ? tagx + ': ' : '') + x.name; while (seen.has(x.av.toLowerCase())) x.av += "'"; seen.add(x.av.toLowerCase()); } // ชื่อท่าใน Avrae
    if (parent) { const up = out.findLast(y => !y.sub); Object.assign(x, { sub: true, title: label.replace(/[.:]$/, ''), use: up.name, recharge: up.recharge, day: up.day, rest: up.rest, free: !!hit }); }
    out.push(x);
    const o = !hit && x.kind !== 'multi' && ongoing(rawText(a.entries)); if (!o) continue;
    if (x.dmg === o.dmg && !x.half && (rawText(a.entries).match(/\{@(?:damage|dice) /g) || []).length <= o.dmg.split('+').filter(p => /d\d/.test(p)).length) { x.dmg = ''; delete x.av; if (x.kind === 'auto') x.kind = 'other'; } // ท่านี้ไม่มีดาเมจตอนโดน มีแต่ทุกเทิร์น
    const up = out.findLast(y => !y.sub), y = { name: x.name + ' Each Turn', kind: 'auto', dmg: o.dmg, text: '', group: tagx, title: 'Damage ทุกเทิร์น', full: strip(o.text), entries: [o.text], recharge: up.recharge, day: up.day, rest: up.rest, cost: 1, sub: true, use: up.name, free: true, turn: true };
    y.av = (tagx ? tagx + ': ' : '') + y.name; while (seen.has(y.av.toLowerCase())) y.av += "'"; seen.add(y.av.toLowerCase()); out.push(y);
  }
  return out;
}

/* ---------- สร้างคำสั่ง ---------- */
// opt: { count, name, group, hidden, rolledHp:[...], prefix }
export function buildCommands(m, opt = {}) {
  const count = Math.max(1, opt.count | 0 || 1);
  const display = tidy(opt.name) || tidy(m.name);
  const pb = pbOf(m);
  const init = initMod(m);
  const notes = [];
  const args = [];

  // ค่า Ability
  for (const ab of ABIL) if (typeof m[ab] === 'number' && m[ab] !== 10) args.push(`-${ABIL_FULL[ab]} ${m[ab]}`);
  args.push(`-pb ${pb}`);
  // Save: ตรงกับ mod+PB = proficient, ไม่ตรง = ใช้ effect ปรับ
  const saveFix = [];
  for (const [ab, v] of Object.entries(m.save || {})) {
    if (!ABIL.includes(ab)) continue;
    const n = parseInt(String(v).replace(/\s/g, '')); if (isNaN(n)) continue;
    const base = mod(m[ab]);
    if (n === base + pb) args.push(`-save ${ab}`);
    else if (n > base + pb) { args.push(`-save ${ab}`); saveFix.push([ab, n - base - pb]); }
    else if (n !== base) saveFix.push([ab, n - base]);
  }
  // Skill
  const skillNote = [];
  for (const [sk, v] of Object.entries(m.skill || {})) {
    const k = SKILL_KEY(sk); const ab = SKILL_ABIL[k]; if (!ab) continue;
    const n = parseInt(String(v).replace(/\s/g, '')); if (isNaN(n)) continue;
    const base = mod(m[ab]);
    if (n === base + pb) args.push(`-prof ${k}`);
    else if (n === base + 2 * pb) args.push(`-exp ${k}`);
    else if (n !== base) skillNote.push(`${sk} ${n >= 0 ? '+' : ''}${n}`);
  }
  args.push(...resistArgs(m, 'resist', 'resist', notes), ...resistArgs(m, 'immune', 'immune', notes), ...resistArgs(m, 'vulnerable', 'vuln', notes));
  if (m.cr != null) args.push(`-cr ${crNum(m)}`);
  const bt = baseType(m); if (bt) args.push(`-type ${bt.replace(/\s+/g, '')}`);

  const ci = condImm(m);
  const acts = actionsOf(m);
  const noteParts = [m.cr != null && `CR ${crStr(m)}`, speedText(m), ci && `CI: ${ci}`,
    ...notes, acts.find(a => a.kind === 'multi') && 'Multiattack', skillNote.length && `Skill: ${skillNote.join(', ')}`].filter(Boolean);
  // ยาวเกินให้ตัดเป็นรายการ Skill อยู่ท้ายเพราะสำคัญน้อยกว่า Resistance
  let note = noteParts.join(' · '); if (note.length > 400) note = note.slice(0, 399).replace(/\s*[,·][^,·]*$/, '') + '…';
  args.push(`-note ${q(note)}`);

  const initArg = `${init.adv ? ' adv' : ''}${init.dis ? ' dis' : ''}`;
  const lines = [];
  const multi = count > 1;
  const group = opt.group || (multi ? display + 's' : '');
  const target = group || display;
  const hide = opt.hidden ? ' -h' : '';
  const grp = group ? ` -group ${q(group)}` : '';
  if (opt.rolledHp && opt.rolledHp.length === count && multi) {
    opt.rolledHp.forEach((hp, i) => lines.push(`!i add ${init.mod} ${q(display + (i + 1))}${grp}${hide} -hp ${hp} -ac ${acOf(m)} ${args.join(' ')}${initArg}`));
  } else {
    const hp = opt.rolledHp?.[0] ?? hpOf(m);
    lines.push(`!i add ${init.mod} ${q(multi ? display + '#' : display)}${multi ? ` -n ${count}` : ''}${grp}${hide} -hp ${hp} -ac ${acOf(m)} ${args.join(' ')}${initArg}`);
  }

  // effect: การโจมตีทีละท่า
  for (const a of acts) {
    if (!a.av) continue;
    const hit = a.kind === 'attack' ? a.hit : '';
    lines.push(`!i effect ${q(target)} ${q(a.av)} -attack "${hit}|${a.dmg}|${clean(a.text)}"`);
  }
  // effect: Save ที่ไม่ตรงสูตร
  for (const [ab, bonus] of saveFix) lines.push(`!i effect ${q(target)} ${q('Save ' + ab.toUpperCase())} -sb "${bonus}|${ab}"`);

  return { lines, target, actions: acts, hpFormula: hpFormula(m), senses: sensesText(m) };
}

// รวมหลายบรรทัดเป็นข้อความสำหรับ !multiline (คำสั่งในตัวของ Avrae) ไม่เกิน 2000 ตัวอักษรและ 20 คำสั่งต่อข้อความ
export function chunkMultiline(lines, limit = 1990, max = 20) {
  const out = []; let cur = '!multiline', n = 0;
  for (const l of lines) {
    if (n && (n >= max || cur.length + 1 + l.length > limit)) { out.push(cur); cur = '!multiline'; n = 0; }
    cur += '\n' + l; n++;
  }
  if (n) out.push(cur);
  return out;
}

export function rollDice(formula, min = 1) {
  const f = String(formula || '').replace(/\s+/g, '').replace(/−/g, '-');
  if (!/^[+-]?(\d{0,3}d\d{1,4}|\d{1,6})([+-](\d{0,3}d\d{1,4}|\d{1,6}))*$/i.test(f)) return null; // รูปแบบอื่น เช่น 4d6kh3 ยังไม่รองรับ บอกว่าผิดดีกว่าทอยมั่ว
  let total = 0; const re = /([+-]?)(\d*)d(\d+)|([+-]?)(\d+)/gi; let x; let any = false;
  while ((x = re.exec(f))) {
    any = true;
    if (x[3]) { const n = +(x[2] || 1); const s = x[1] === '-' ? -1 : 1; for (let i = 0; i < n; i++) total += s * (1 + Math.floor(Math.random() * +x[3])); }
    else total += (x[4] === '-' ? -1 : 1) * +x[5];
  }
  return any ? Math.max(min, total) : null;
}
