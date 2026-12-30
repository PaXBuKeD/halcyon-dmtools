// แปลงข้อความในหนังสือเป็น HTML ที่อ่านง่าย: แยกย่อหน้า หัวข้อ รายการ ตาราง และทำชื่อ Condition, Spell, กฎ ให้กดดูได้ (data-ref)
import { esc, tag, strip } from './render.js?v=28';

const REF = { condition: 'rule', status: 'rule', disease: 'rule', action: 'rule', variantrule: 'rule', hazard: 'rule', spell: 'spell', item: 'item' };
const DICE = new Set(['damage', 'dice', 'd20', 'hit', 'dc', 'scaledice', 'scaledamage', 'recharge', 'chance', 'autodice']);
export function inline(s) {
  if (typeof s !== 'string') return typeof s === 'number' ? String(s) : '';
  s = esc(s.replace(/#\$prompt_number[^#]*#/g, 'Strength').replace(/<\$[^>]*\$>/g, '')); let prev;
  do { prev = s; s = s.replace(/\{[@=](\w+)\s?([^{}]*)\}/g, (_, t, b) => {
    const p = b.split('|');
    if (REF[t]) return `<button type="button" class="ref" data-ref="${REF[t]}:${p[0]}">${p[2] || p[0].replace(/ \[[^\]]*\]$/, '')}</button>`;
    if (DICE.has(t)) return `<b class="num">${tag(t, b)}</b>`;
    if (t === 'b' || t === 'bold') return `<b>${b}</b>`; if (t === 'i' || t === 'italic' || t === 'note') return `<i>${b}</i>`;
    return /^(atkr?|h|m|hom|actSave\w*|actTrigger|actResponse)$/.test(t) ? `<b>${tag(t, b).trim()}</b> ` : tag(t, b);
  }); } while (s !== prev);
  return s;
}
const cell = c => c == null ? '' : typeof c === 'object' && !Array.isArray(c) ? c.type === 'cell' ? c.entry != null ? rich(c.entry, 1) : c.roll ? c.roll.exact ?? `${c.roll.min}–${c.roll.max}` : '' : rich(c, 1) : rich(c, 1);
/** cellMode = 1: อยู่ในช่องตาราง ไม่ต้องครอบย่อหน้า */
export function rich(e, cellMode = 0) {
  if (e == null) return '';
  if (typeof e === 'string' || typeof e === 'number') return cellMode ? inline(e) : `<p>${inline(e)}</p>`;
  if (Array.isArray(e)) return e.map(x => rich(x, cellMode)).join('');
  if (e.type === 'list') return `<ul>${(e.items || []).map(i => `<li>${typeof i === 'object' ? (i.name ? `<b>${inline(i.name)}</b> ` : '') + rich(i.entry ?? i.entries ?? i.items ?? '', 1) : inline(i)}</li>`).join('')}</ul>`;
  if (e.type === 'table') return `<div class="scroll"><table class="tb">${e.caption ? `<caption>${inline(e.caption)}</caption>` : ''}${e.colLabels ? `<tr>${e.colLabels.map(c => `<th>${inline(c)}</th>`).join('')}</tr>` : ''}${(e.rows || []).map(r => `<tr>${(r.row || r).map(c => `<td>${cell(c)}</td>`).join('')}</tr>`).join('')}</table></div>`;
  if (e.type === 'abilityDc' || e.type === 'abilityAttackMod' || e.type === 'image' || e.type === 'gallery') return '';
  const body = e.entries ?? e.entry ?? e.items ?? '';
  if (!e.name) return rich(body, cellMode);
  const [first, ...rest] = [].concat(body), name = `<b>${inline(e.name).replace(/[.:]$/, '')}.</b> `;
  return (typeof first === 'string' ? `<p>${name}${inline(first)}</p>` : `<p>${name}</p>${rich(first)}`) + rich(rest);
}

/* ---------- หัวของ Spell และ Magic Item ---------- */
const SCHOOL = { A: 'Abjuration', C: 'Conjuration', D: 'Divination', E: 'Enchantment', V: 'Evocation', I: 'Illusion', N: 'Necromancy', T: 'Transmutation' };
const UNIT = { action: 'Action', bonus: 'Bonus Action', reaction: 'Reaction', minute: 'นาที', hour: 'ชั่วโมง', day: 'วัน', round: 'รอบ' }, AREA = { emanation: 'Emanation', cone: 'Cone', sphere: 'Sphere', line: 'Line', cube: 'Cube', cylinder: 'Cylinder', radius: 'รัศมี', hemisphere: 'Hemisphere' };
const cap = s => String(s).replace(/^\w/, c => c.toUpperCase());
export const levelText = s => s.level ? `Level ${s.level}` : 'Cantrip';
export const schoolText = s => SCHOOL[s.school] || '';
const dist = d => !d ? '' : d.type === 'self' ? 'Self' : d.type === 'touch' ? 'Touch' : d.type === 'sight' ? 'เท่าที่มองเห็น' : d.type === 'unlimited' ? 'ไม่จำกัด' : `${d.amount} ${d.type === 'miles' ? 'ไมล์' : 'ฟุต'}`;
const time = s => (s.time || []).map(t => typeof t === 'string' ? t : `${/action|bonus|reaction/.test(t.unit) ? '' : t.number + ' '}${UNIT[t.unit] || t.unit}`).join(' หรือ ');
const range = s => { const r = s.range; if (!r) return ''; if (r.type === 'point') return dist(r.distance); if (r.type === 'special') return 'พิเศษ'; return `Self (${dist(r.distance)} ${AREA[r.type] || r.type})`; };
const dur = s => (s.duration || []).map(d => d.type === 'instant' ? 'ทันที' : d.type === 'permanent' ? 'จนกว่าจะถูก dispel' : d.type === 'special' ? 'พิเศษ' : `${d.concentration ? 'Concentration, ' : ''}${d.concentration || d.duration.upTo ? 'ไม่เกิน ' : ''}${d.duration.amount} ${UNIT[d.duration.type] || d.duration.type}`).join(' หรือ ');
const comp = s => { const c = s.components || {}; return [c.v && 'V', c.s && 'S', c.m && 'M'].filter(Boolean).join(', '); };
const facts = l => `<dl class="facts">${l.filter(x => x[1]).map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>`;
export function spellHtml(s) {
  const mat = s.components?.m, ab = (s.savingThrow || []).map(cap).join(', '), cond = (s.time || []).map(t => t.condition).find(Boolean);
  return facts([['ร่าย', time(s) + (s.meta?.ritual ? ' หรือ Ritual' : '')], ['ระยะ', range(s)], ['นาน', dur(s)], ['Component', comp(s)], ['Save', ab], ['Damage', (s.damageInflict || []).map(cap).join(', ')]])
    + (cond ? `<p class="muted">${inline(cap(cond))}</p>` : '') + (mat && mat !== true ? `<p class="muted">Material: ${inline(typeof mat === 'string' ? mat : mat.text)}</p>` : '')
    + `<div class="prose">${rich(s.entries)}${rich(s.entriesHigherLevel)}</div>`;
}
const ITYPE = { P: 'Potion', SC: 'Scroll', RG: 'Ring', RD: 'Rod', WD: 'Wand', ST: 'Staff', M: 'Weapon', R: 'Weapon', A: 'Ammunition', LA: 'Light Armor', MA: 'Medium Armor', HA: 'Heavy Armor', S: 'Shield', SCF: 'Spellcasting Focus', INS: 'Instrument' };
const need = i => { const r = [].concat(i.requires || []); return !r.length ? '' : r.every(x => x.armor || /^(LA|MA|HA)/.test(x.type || '') || /Armor|Mail|Shirt|Breastplate|Leather|Hide|Plate/.test(x.name || '')) ? 'Armor' : r.every(x => /^S(\||$)/.test(x.type || '') || x.name === 'Shield') ? 'Shield' : r.every(x => /^AF?(\||$)/.test(x.type || '') || x.arrow || x.bolt) ? 'Ammunition' : r.some(x => x.weapon || x.net || x.crossbow || x.polearm || x.spear || x.dmgType || x.weaponCategory || /^[MR](\||$)/.test(x.type || '') || x.sword || x.axe || x.bow || x.name) ? 'Weapon' : ''; };
export const itemType = i => i.staff ? 'Staff' : ITYPE[String(i.type || '').split('|')[0]] || need(i) || (i.staff ? 'Staff' : i.weapon || i.weaponCategory ? 'Weapon' : i.armor ? 'Armor' : i.wondrous ? 'Wondrous Item' : '');
/** Spellcasting ของมอน: ข้อความนำ แล้วตามด้วย Spell แยกตามจำนวนครั้งเหมือนใน Stat Block */
/** Lair Actions และ Regional Effects */
export const lairHtml = g => !g ? '' : [['Lair Actions', g.lairActions], ['Regional Effects', g.regionalEffects]].filter(x => x[1]?.length).map(([t, l]) => `<h3>${t}</h3><div class="prose">${rich(l)}</div>`).join('');
export function castHtml(sc) {
  const hid = new Set(sc.hidden || []), out = [], ord = n => n + ({ 1: 'st', 2: 'nd', 3: 'rd' }[n] || 'th');
  const add = (k, label, v) => { const l = [].concat(v || []).filter(x => !x.hidden).map(x => typeof x === 'string' ? x : x.entry || ''); if (l.length && !hid.has(k)) out.push(`<li><b>${label}:</b> ${l.map(inline).join(', ')}</li>`); };
  add('constant', 'Constant', sc.constant); add('will', 'At Will', sc.will); add('ritual', 'Rituals', sc.ritual);
  for (const [g, t] of Object.entries({ daily: 'Day', rest: 'Short Rest', restLong: 'Long Rest', weekly: 'Week', monthly: 'Month', yearly: 'Year' })) for (const [k, v] of Object.entries(sc[g] || {}).sort((a, b) => parseInt(b[0]) - parseInt(a[0]))) add(g, `${parseInt(k)}/${t}${/e$/.test(k) && [].concat(v).length > 1 ? ' Each' : ''}`, v);
  for (const [k, v] of Object.entries(sc.recharge || {})) add('recharge', `Recharge ${k}${+k < 6 ? '–6' : ''}`, v);
  for (const [k, v] of Object.entries(sc.charges || {})) add('charges', `${parseInt(k)} Charge${parseInt(k) > 1 ? 's' : ''}`, v);
  for (const [k, v] of Object.entries(sc.legendary || {})) add('legendary', `Legendary (${parseInt(k)})`, v);
  for (const [k, v] of Object.entries(sc.spells || {})) add('spells', k === '0' ? 'Cantrips (At Will)' : `${v.lower && v.lower !== +k ? ord(v.lower) + '–' : ''}${ord(+k)} Level${v.slots ? ` (${v.slots} slot${v.slots > 1 ? 's' : ''})` : ''}`, v.spells);
  return rich({ name: strip(sc.name || 'Spellcasting'), entries: sc.headerEntries || [''] }) + (out.length ? `<ul>${out.join('')}</ul>` : '') + (sc.footerEntries ? rich(sc.footerEntries) : '');
}
/** ของธรรมดาที่ไม่ใช่ Magic Item: เปิดจากชื่อในคำอธิบาย */
const GTYPE = { G: 'อุปกรณ์', AT: "Artisan's Tools", T: 'Tool', GS: 'Gaming Set', '$G': 'อัญมณี', '$A': 'งานศิลปะ', FD: 'อาหารและเครื่องดื่ม', MNT: 'สัตว์พาหนะ', AF: 'Ammunition' }, PROP = { '2H': 'Two-Handed', A: 'Ammunition', AF: 'Ammunition', F: 'Finesse', H: 'Heavy', L: 'Light', LD: 'Loading', R: 'Reach', RLD: 'Reload', S: 'Special', T: 'Thrown', V: 'Versatile', BF: 'Burst Fire' }, DT = { B: 'Bludgeoning', P: 'Piercing', S: 'Slashing', R: 'Radiant', N: 'Necrotic', F: 'Fire', O: 'Force', L: 'Lightning' };
export const gearType = i => itemType(i) || GTYPE[String(i.type || '').split('|')[0]] || 'อุปกรณ์';
const coin = v => !v ? '' : v % 100 === 0 ? `${(v / 100).toLocaleString('en-US')} GP` : v % 10 === 0 ? `${v / 10} SP` : `${v} CP`;
const wargear = i => [['Damage', i.dmg1 && `${i.dmg1} ${DT[i.dmgType] || ''}${i.dmg2 ? ` (Versatile ${i.dmg2})` : ''}`], ['AC', i.ac && (/^S(\||$)/.test(i.type || '') ? `+${i.ac}` : /^LA/.test(i.type || '') ? `${i.ac} + Dex` : /^MA/.test(i.type || '') ? `${i.ac} + Dex (ไม่เกิน ${i.dexterityMax ?? 2})` : i.ac)], ['ระยะ', i.range && `${i.range} ฟุต`], ['Property', (i.property || []).map(p => PROP[String(p.uid || p).split('|')[0]]).filter(Boolean).join(', ')], ['Mastery', (i.mastery || []).map(p => esc(String(p.uid || p).split('|')[0])).join(', ')]];
export function gearHtml(i) {
  return facts([...wargear(i), ['ราคา', coin(i.value)], ['น้ำหนัก', i.weight && `${i.weight} ปอนด์`]])
    + (i.entries ? `<div class="prose">${rich(i.entries)}</div>` : '');
}
export const rarityText = i => String(i.rarity || '').replace(/\b\w/g, c => c.toUpperCase());
export function itemHtml(i) {
  const at = i.reqAttune; return facts([['ประเภท', itemType(i)], ['Rarity', rarityText(i)], ['Attunement', at ? at === true ? 'ต้องใช้' : inline(cap(String(at))) : 'ไม่ต้อง'], ['โบนัส', [i.bonusWeapon && `อาวุธ ${i.bonusWeapon}`, i.bonusAc && `AC ${i.bonusAc}`, i.bonusSpellAttack && `Spell Attack ${i.bonusSpellAttack}`, i.bonusSpellSaveDc && `Spell DC ${i.bonusSpellSaveDc}`].filter(Boolean).join(', ')], ...wargear(i)])
    + `<div class="prose">${rich(i.entries) || (i.items ? `<p>มีหลายแบบ กดดูแต่ละแบบได้</p>${rich([{ type: 'list', items: i.items.map(x => `{@item ${x}}`) }])}` : '<p class="muted">ไม่มีคำอธิบายเพิ่ม</p>')}</div>`;
}
