// แปลงข้อมูลมอนเป็นค่าที่ใช้ได้ + ตัดแท็ก {@...}

export const ABIL = ['str', 'dex', 'con', 'int', 'wis', 'cha'];
export const ABIL_FULL = { str: 'strength', dex: 'dexterity', con: 'constitution', int: 'intelligence', wis: 'wisdom', cha: 'charisma' };
export const mod = s => Math.floor(((typeof s === 'number' ? s : 10) - 10) / 2); // บางตัวค่าไม่ใช่ตัวเลข
export const sgn = n => (n >= 0 ? '+' : '') + n;
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export const CR_XP = { '0': 10, '1/8': 25, '1/4': 50, '1/2': 100, '1': 200, '2': 450, '3': 700, '4': 1100, '5': 1800, '6': 2300, '7': 2900, '8': 3900, '9': 5000, '10': 5900, '11': 7200, '12': 8400, '13': 10000, '14': 11500, '15': 13000, '16': 15000, '17': 18000, '18': 20000, '19': 22000, '20': 25000, '21': 33000, '22': 41000, '23': 50000, '24': 62000, '25': 75000, '26': 90000, '27': 105000, '28': 120000, '29': 135000, '30': 155000 };
// XP Budget per Character (Dungeon Master's Guide 2024) : [Low, Moderate, High]
export const BUDGET = [null, [50, 75, 100], [100, 150, 200], [150, 225, 400], [250, 375, 500], [500, 750, 1100], [600, 1000, 1400], [750, 1300, 1700], [1000, 1700, 2100], [1300, 2000, 2600], [1600, 2300, 3100], [1900, 2900, 4100], [2200, 3700, 4700], [2600, 4200, 5400], [2900, 4900, 6200], [3300, 5400, 7800], [3800, 6100, 9800], [4500, 7200, 11700], [5000, 8700, 14200], [5500, 10700, 17200], [6400, 13200, 22000]];

/** คำค้น: ไม่สนตัวพิมพ์ใหญ่ ' (มือถือพิมพ์ ’) และตัวอักษรมีเครื่องหมาย / squash = ไม่สนช่องไฟและขีดด้วย / single = ตัด s ของพหูพจน์ */
export const flat = s => String(s ?? '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f’‘'`]/g, ''), squash = s => s.replace(/[\s-]+/g, '');
export const single = q => q.replace(/ves$/, 'f').replace(/(ch|sh|ss|x)es$/, '$1').replace(/([^s])s$/, '$1');
export const nameHit = (name, q) => { const n = flat(name), f = flat(q).trim(); return [f, f.length > 4 ? single(f) : f].some(x => n.includes(x) || squash(n).includes(squash(x)) || x.split(/\s+/).every(w => n.includes(w))); };

export const crStr = m => { const c = m.cr; return c == null ? '—' : typeof c === 'object' ? String(c.cr) : String(c); };
export const crNum = m => { const s = crStr(m); if (s.includes('/')) { const [a, b] = s.split('/'); return +a / parseInt(b) || 0; } return +s || 0; };
export function xpOf(m) {
  if (m.cr && typeof m.cr === 'object' && m.cr.xp != null) return m.cr.xp;
  return CR_XP[crStr(m)] ?? 0;
}
/** XP ตอนสู้ใน Lair (หนังสือให้ค่าต่างจากปกติ) */
export const lairXp = m => typeof m.cr === 'object' ? m.cr?.xpLair ?? CR_XP[m.cr?.lair] ?? 0 : 0;
const AL = { L: 'Lawful', C: 'Chaotic', N: 'Neutral', G: 'Good', E: 'Evil', U: 'Unaligned', A: 'Any Alignment' };
const alOne = l => {
  const a = asArr(l); if (a.some(x => typeof x === 'object')) return a.map(x => typeof x === 'string' ? AL[x] || x : x.special ? strip(x.special) : alOne(x.alignment) + (x.chance ? ` (${x.chance}%)` : '') + (x.note ? ' ' + strip(x.note) : '')).join(' / ');
  if (a.length === 5) return 'Any Non-' + (AL[['G', 'E', 'L', 'C'].find(x => !a.includes(x))] || '') + ' Alignment';
  if (a.length === 4) return `Any ${AL[a.includes('NY') ? ['L', 'C'].find(x => a.includes(x)) : ['G', 'E'].find(x => a.includes(x))] || ''} Alignment`;
  if (a.length > 1 && a.includes('A')) return `Any ${AL[a.find(x => x !== 'A')]} Alignment`;
  return a.map(x => /^N[XY]$/.test(x) ? '' : AL[x] || x).filter(Boolean).join(' ');
};
export const alignText = m => !m.alignment ? '' : /alignment/i.test(m.alignmentPrefix || '') ? m.alignmentPrefix : (m.alignmentPrefix || '') + alOne(m.alignment);
export function pbOf(m) {
  if (m.pbNote) { const n = parseInt(String(m.pbNote).replace(/[^\d-]/g, '')); if (n) return n; }
  const c = crNum(m); return c < 5 ? 2 : Math.min(9, 2 + Math.ceil((c - 4) / 4));
}
export function acOf(m) {
  const a = (m.ac || [])[0];
  if (a == null) return 10;
  return typeof a === 'number' ? a : (a.ac ?? (a.special ? parseInt(a.special) || 10 : 10));
}
export function acText(m) {
  return (m.ac || []).map(a => typeof a === 'number' ? a : a.special ? strip(a.special) : `${a.ac}${a.from ? ' (' + a.from.map(strip).join(', ') + ')' : ''}${a.condition ? ' ' + strip(a.condition) : ''}`).join(', ');
}
export const hpOf = m => m.hp?.average ?? (parseInt(m.hp?.special) || 1);
/** HP ที่เป็นสูตรหรือคำอธิบาย เช่น "20 + five times Spell Level" เว็บคิดให้ไม่ได้ */
export const hpOdd = m => { const s = strip(String(m.hp?.special ?? '')).trim(); return m.hp?.average == null && !/^\d+$/.test(s) ? s || 'ไม่ได้ระบุ' : ''; };
export const hpFormula = m => m.hp?.formula || '';
export function typeOf(m) {
  const t = m.type; if (!t) return '';
  if (typeof t === 'string') return t;
  const base = typeof t.type === 'string' ? t.type : (t.type?.choose || []).join('/');
  return (t.swarmSize ? `Swarm of ${SIZE[t.swarmSize] || ''} ` : '') + (t.swarmSize && !/s$|undead|fey/.test(base) ? base.replace(/y$/, 'ie') + 's' : base) + (t.note ? ' ' + strip(t.note) : '') + (t.tags?.length ? ` (${t.tags.map(x => typeof x === 'string' ? x : [x.prefix, x.tag].filter(Boolean).join(' ')).join(', ')})` : '');
}
export const baseType = m => { const t = m.type; return typeof t === 'string' ? t : typeof t?.type === 'string' ? t.type : (t?.type?.choose || [''])[0]; };
const SIZE = { F: 'Fine', D: 'Diminutive', C: 'Colossal', T: 'Tiny', S: 'Small', M: 'Medium', L: 'Large', H: 'Huge', G: 'Gargantuan' };
export const sizeOf = m => (m.size || []).map(s => SIZE[s] || s).join('/');
export function speedText(m) {
  const s = m.speed || {}; const out = [];
  for (const k of ['walk', 'burrow', 'climb', 'fly', 'swim']) {
    const v = s[k]; if (v == null) continue;
    const n = typeof v === 'object' ? `${v.number} ft.${v.condition ? ' ' + strip(v.condition) : ''}` : `${v} ft.`;
    out.push(k === 'walk' ? n : `${k} ${n}`);
  }
  for (const [k, l] of Object.entries(s.alternate || {})) for (const v of [].concat(l)) out.push(`${k === 'walk' ? '' : k + ' '}${v.number ?? v} ft.${v.condition ? ' ' + strip(v.condition) : ''}`);
  if (s.choose) out.push(`${s.choose.from.join(' / ')} ${s.choose.amount} ft.${s.choose.note ? ' ' + strip(s.choose.note) : ''}`);
  if (s.canHover && !out.some(x => x.includes('hover'))) out.push('(hover)');
  return out.join(', ');
}
export function initMod(m) {
  const dex = mod(m.dex); const i = m.initiative;
  if (i == null) return { mod: dex, adv: false };
  if (typeof i === 'number') return { mod: i, adv: false };
  let v = i.initiative != null ? i.initiative : dex + (i.proficiency ? i.proficiency * pbOf(m) : 0);
  return { mod: v, adv: i.advantageMode === 'adv', dis: i.advantageMode === 'dis' };
}

/* ---------- ตัดแท็ก ---------- */
const ATK = { mw: 'Melee Weapon Attack:', rw: 'Ranged Weapon Attack:', ms: 'Melee Spell Attack:', rs: 'Ranged Spell Attack:', 'mw,rw': 'Melee or Ranged Weapon Attack:', 'ms,rs': 'Melee or Ranged Spell Attack:', m: 'Melee Attack Roll:', r: 'Ranged Attack Roll:', 'm,r': 'Melee or Ranged Attack Roll:' };
const ABN = { str: 'Strength', dex: 'Dexterity', con: 'Constitution', int: 'Intelligence', wis: 'Wisdom', cha: 'Charisma' };
export function tag(t, body) {
  const [a, ...rest] = body.split('|');
  switch (t) {
    case 'hit': return isNaN(+a) ? a : sgn(+a);
    case 'h': return 'Hit: ';
    case 'm': return 'Miss: ';
    case 'hom': return 'Hit or Miss: ';
    case 'atk': case 'atkr': return ATK[a] || 'Attack:';
    case 'dc': return 'DC ' + a;
    case 'actSave': return (ABN[a] || a) + ' Saving Throw:';
    case 'actSaveFail': return a ? `${{ 1: 'First', 2: 'Second', 3: 'Third' }[a] || a} Failure:` : 'Failure:';
    case 'actSaveFailBy': return `Failure by ${a} or More:`;
    case 'actSaveSuccess': return 'Success:';
    case 'actSaveSuccessOrFail': return 'Failure or Success:';
    case 'actTrigger': return 'Trigger:';
    case 'actResponse': return 'Response:';
    case 'recharge': return a ? `(Recharge ${a}${+a < 6 ? '–6' : ''})` : '(Recharge 6)';
    case 'chance': return a + ' percent';
    case 'filter': case 'book': case 'adventure': case 'link': return a; // ตัวที่ 2–3 เป็นที่อยู่ ไม่ใช่ข้อความ
    case 'quickref': return rest[3] || a;
    case 'hitYourSpellAttack': return 'your spell attack modifier';
    case 'dcYourSpellSave': return 'your spell save DC';
    default: return rest.length >= 2 && rest[1] ? rest[1] : a;
  }
}
export function strip(s) {
  if (typeof s !== 'string') return '';
  let prev;
  do { prev = s; s = s.replace(/\{@(\w+)\s?([^{}]*)\}/g, (_, t, b) => tag(t, b)); } while (s !== prev);
  return s;
}
// entries -> ข้อความล้วน (สำหรับแสดงผล)
export function entriesText(e) {
  if (e == null) return '';
  if (typeof e === 'string') return strip(e);
  if (Array.isArray(e)) return e.map(entriesText).filter(Boolean).join('\n');
  if (e.type === 'list') return (e.items || []).map(i => '• ' + entriesText(i)).join('\n');
  if (e.type === 'item') return (e.name ? strip(e.name) + ' ' : '') + entriesText(e.entry || e.entries);
  if (e.type === 'table') return (e.rows || []).map(r => r.map(c => entriesText(c)).join(' | ')).join('\n');
  return (e.name ? strip(e.name) + '. ' : '') + entriesText(e.entries || e.entry || e.items);
}
export function rawText(e) { // ข้อความดิบพร้อมแท็ก (ใช้แยกตัวเลขโจมตี)
  if (e == null) return '';
  if (typeof e === 'string') return e;
  if (Array.isArray(e)) return e.map(rawText).join(' ');
  return rawText(e.entries || e.entry || e.items || '');
}

export function listJoin(arr, key) {
  return asArr(arr).map(x => typeof x === 'string' ? x : x[key] ? `${asArr(x[key]).map(y => typeof y === 'string' ? y : listJoin([y], key)).join(', ')}${x.note ? ' ' + strip(x.note) : ''}` : x.special ? strip(x.special) : '').filter(Boolean).join('; ');
}
const asArr = x => x == null ? [] : Array.isArray(x) ? x : [x];
export function condImm(m) { return asArr(m.conditionImmune).map(c => typeof c === 'string' ? c : (c.conditionImmune || []).join(', ') + (c.note ? ' ' + strip(c.note) : '') || strip(c.special || '')).filter(Boolean).join(', '); }
export function sensesText(m) { return [...asArr(m.senses).map(strip), m.passive != null ? `Passive Perception ${m.passive}` : ''].filter(Boolean).join(', '); }
export function langText(m) { return asArr(m.languages).map(strip).join(', '); }
export function spellNames(m) {
  const out = [];
  const grab = v => { for (const s of asArr(v)) out.push(strip(typeof s === 'string' ? s : s.entry || '')); };
  for (const sc of asArr(m.spellcasting)) {
    grab(sc.will);
    for (const g of ['daily', 'rest', 'restLong', 'weekly', 'monthly', 'yearly', 'recharge', 'legendary']) if (sc[g]) for (const v of Object.values(sc[g])) grab(v);
    if (sc.spells) for (const lv of Object.values(sc.spells)) grab(lv.spells);
  }
  return [...new Set(out.map(s => s.replace(/\s*\(.*$/, '').trim()).filter(Boolean))];
}
