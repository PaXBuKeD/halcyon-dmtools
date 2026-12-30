// กลุ่ม "เปิดหา": ค้นหารวม (Spell, Magic Item, มอน, กฎ), กฎด่วน 2024, กฎแคมเปญ และหน้าต่างย่อยเมื่อกดชื่อในข้อความ
import { esc, crStr, crNum, typeOf, flat, squash, single } from './render.js?v=28';
import { getJSON, SRC } from './data.js?v=28';
import { rich, gearHtml, gearType, spellHtml, itemHtml, levelText, schoolText, itemType, rarityText } from './rich.js?v=28';
import { ICON } from './icons.js?v=28';
import { RULES, RULE_CATS, TILE, COMMANDS } from './rules.js?v=28';
import { CAMP, CAMP_CATS, TABLES } from './screen.js?v=28';

const low = s => String(s || '').toLowerCase(), plain = h => String(h || '').replace(/<[^>]*>/g, ' ');
const short = s => s.replace(/ \[[^\]]*\]$/, '');
const arr = x => x == null ? [] : Array.isArray(x) ? x : [x];

/** โหลดไฟล์ที่ขาดได้: จดไว้ใน miss แล้วรายการนั้นจะบอกว่าไม่ครบ และครั้งหน้าลองโหลดใหม่ */
const part = miss => f => getJSON(SRC + f).catch(() => { miss.push(f); return {}; });
const mark = (list, miss, forget) => { if (miss.length) { list.part = true; forget(); } return list; };

/* ---------- กฎ: สรุปไทย + ข้อความเต็ม ---------- */
let ruleP = null;
export const rules = () => ruleP ||= (async () => {
  const miss = [], get = part(miss), [cd, ac, vr, hz] = await Promise.all(['conditionsdiseases', 'actions', 'variantrules', 'trapshazards'].map(f => get(f + '.json'))), full = new Map();
  for (const [l, k] of [[vr.variantrule], [cd.status], [hz.hazard], [cd.condition], [ac.action, 1]]) for (const x of l || []) if (x.source === 'XPHB' || x.source === 'XDMG') if (!full.has(low(x.name)) || x.source === 'XPHB') full.set(low(x.name), { ...x, act: k });
  const have = new Set(RULES.map(r => low(r[0])));
  const T = a => { const t = arr(a.time)[0]; return typeof t === 'string' ? t === 'Free' ? 'ไม่เสีย Action' : '' : { action: 'Action', bonus: 'Bonus Action', reaction: 'Reaction' }[t?.unit] || ''; };
  const list = RULES.map(([name, cat, words, th, from]) => { const f = full.get(from || low(name)); return { name: short(name), key: low(name), cat, words, th, full: f?.entries, note: f?.act ? T(f) : '', tile: TILE[name], ref: /^item:/.test(from || '') ? from : '' }; });
  const ord = Object.keys(TILE); list.sort((a, b) => ord.indexOf(RULES.find(r => low(r[0]) === a.key)[0]) - ord.indexOf(RULES.find(r => low(r[0]) === b.key)[0])); // เรียงตาม TILE
  for (const t of TABLES) list.push({ name: t.name, key: low(t.name), cat: 'tab', tile: t.tile, words: t.words, th: [], html: t.html });
  for (const [c, t] of COMMANDS) list.push({ name: c, key: c, cat: 'av', words: 'avrae ' + t, th: [t], cmd: c });
  for (const [k, x] of full) if (!have.has(k)) list.push({ name: short(x.name), key: k, cat: 'etc', words: '', th: [], full: x.entries });
  for (const r of list) r.hay = low([r.name, r.words, r.tile?.[1], ...r.th, plain(r.html)].join(' ')), r.deep = low(plain(rich(r.full)));
  return mark(list, miss, () => { ruleP = null; });
})();
const campList = CAMP.map(c => ({ ...c, key: 'camp:' + c.name, hay: low([c.name, c.words, c.tile?.[1], ...c.th.map(plain), plain(c.html)].join(' ')), deep: '' }));

/* ---------- Spell และ Magic Item ---------- */
const SPELL_ORDER = ['XPHB', 'AU', 'FRHoF', 'EFA', 'WoW', 'XGE', 'TCE', 'FTD', 'SCC', 'BMT', 'AAG', 'EGW', 'IDRotF', 'GGR', 'AI']; // ลำดับหนังสือตาม C04
const SPELL_BAN = new Set('Bonestorm|Chains of Ice|Chaos Nova|Collapsing Star|Consume Soul|Death and Decay|Death Grip|Demon Spikes|Eye Beam|Fel Rush|Fiery Brand|Frostscythe|Infernal Strike|Leeching Strike|Metamorphosis|Remorseless Winter|Rune Strike|Scourge Strike|Sigil of Chains|Sigil of Flame|Soul Reap|Throw Glaive|Vampiric Blood'.toLowerCase().split('|')); // C04
const ITEM_ORDER = ['XDMG', 'XPHB', 'TCE', 'FTD'];
const pickFirst = (list, order) => { const best = new Map(), rk = x => { const i = order.indexOf(x.source); return i < 0 ? 99 : i; }; for (const x of list) { const k = low(x.name), o = best.get(k); if (!o || rk(x) < rk(o)) best.set(k, x); } return [...best.values()]; };
let bookP = null; const books = () => bookP ||= Promise.all(['books', 'adventures'].map(f => getJSON(SRC + f + '.json').catch(() => ({})))).then(([b, a]) => new Map([...(b.book || []), ...(a.adventure || [])].map(x => [x.source || x.id, x.name])));
let spellP = null, itemP = null;
export const spells = () => spellP ||= (async () => {
  const miss = [], get = part(miss), [idx, bk] = await Promise.all([getJSON(SRC + 'spells/index.json'), books()]);
  const all = (await Promise.all(Object.values(idx).map(f => get('spells/' + f)))).flatMap(f => f.spell || []);
  return mark(pickFirst(all.filter(s => !s._copy), SPELL_ORDER).map(s => ({ kind: 'spell', name: s.name, key: 'spell:' + low(s.name), level: s.level, sub: [levelText(s), schoolText(s)].filter(Boolean).join(' · '), book: bk.get(s.source) || s.source, raw: s, hay: low(s.name), off: SPELL_BAN.has(low(s.name)) ? 'แคมเปญนี้ห้ามใช้ Spell นี้' : SPELL_ORDER.includes(s.source) ? '' : 'หนังสือเล่มนี้ไม่อยู่ในรายชื่อ Spell ของแคมเปญ' })), miss, () => { spellP = null; });
})().catch(e => { spellP = null; throw e; });
export const items = () => itemP ||= (async () => {
  const miss = [], get = part(miss), [d, gv, base, bk] = await Promise.all([getJSON(SRC + 'items.json'), get('magicvariants.json'), get('items-base.json'), books()]);
  const tpl = new Map((base.itemEntry || []).map(x => [`${x.name}|${x.source}`, x.entriesTemplate]));
  const fill = (e, i) => typeof e === 'string' ? /^\{#itemEntry /.test(e) ? fill(tpl.get(((a, b) => `${a}|${b || 'DMG'}`)(...e.slice(12, -1).split('|'))) || '', i) : e.replace(/\{\{item\.(\w+)\}\}|\{\{getFullImmRes item\.(\w+)\}\}|\{=([\w.]+)(?:\/\w+)?\}/g, (_, a, c, b) => c ? arr(i[c]).filter(v => typeof v === 'string').join(', ') : i[a || b] ?? '') : Array.isArray(e) ? e.flatMap(x => typeof x === 'string' && /^\{#itemEntry /.test(x) ? fill(x, i) : [fill(x, i)]) : e && typeof e === 'object' ? Object.fromEntries(Object.entries(e).map(([k, v]) => [k, typeof v === 'object' || typeof v === 'string' ? fill(v, i) : v])) : e;
  const orig = new Map([...d.item, ...(base.baseitem || [])].map(x => [low(`${x.name}|${x.source}`), x])), un = x => x._copy ? { ...un(orig.get(low(`${x._copy.name}|${x._copy.source}`)) || {}), ...x, _copy: undefined } : x;
  const all = [...d.item.map(un), ...(gv.magicvariant || []).filter(v => v.inherits).map(v => ({ ...v.inherits, name: v.name.replace(/ \(\*\)$/, ''), type: v.type, requires: v.requires, entries: v.entries || v.inherits.entries, source: v.inherits.source }))].filter(i => i.rarity && !/^(none|unknown.*)$/.test(i.rarity)).map(i => ({ ...i, entries: fill(i.entries || [], i) }));
  return mark(pickFirst(all, ITEM_ORDER).map(i => ({ kind: 'item', name: i.name, key: 'item:' + low(i.name), rarity: i.rarity, sub: [rarityText(i), itemType(i), i.reqAttune && 'Attunement'].filter(Boolean).join(' · '), book: bk.get(i.source) || i.source, raw: i, hay: low(i.name), off: ['XDMG', 'TCE', 'FTD'].includes(i.source) || /^(P|SC)/.test(i.type || '') && i.source === 'XPHB' ? '' : 'ไม่อยู่ในหนังสือที่ D02 ให้แจก' })), miss, () => { itemP = null; });
})().catch(e => { itemP = null; throw e; });

/** ของธรรมดา เช่น Dagger หรือ Smith's Tools ใช้เฉพาะตอนกดชื่อในคำอธิบาย ไม่ปนในผลค้นหา Magic Item */
let gearP = null;
const gear = () => gearP ||= (async () => {
  const [d, b, bk] = await Promise.all([getJSON(SRC + 'items.json'), getJSON(SRC + 'items-base.json'), books()]);
  const grp = i => (d.itemGroup || []).includes(i);
  return pickFirst([...b.baseitem, ...d.item, ...(d.itemGroup || [])].filter(i => !i._copy && (grp(i) || /^(none|unknown.*)$/.test(i.rarity || 'none'))), ['XPHB', 'XDMG', 'PHB', 'DMG']).map(i => ({ kind: grp(i) && !/^(none|unknown.*)$/.test(i.rarity || 'none') ? 'item' : 'gear', name: i.name, sub: gearType(i), book: bk.get(i.source) || i.source, raw: i }));
})().catch(e => { gearP = null; throw e; });

/* ---------- การ์ดกฎ ---------- */
const campNote = name => { const c = campList.find(x => x.cat === 'r08' && low(x.name) === low(name)); return c ? `<div class="note"><b>กฎที่ปรับในแคมเปญ*</b><ul>${c.th.map(t => `<li>${t}</li>`).join('')}</ul></div>` : ''; };
function ruleBody(r, open) {
  return `${r.html || ''}${r.th.length ? `<ul>${r.th.map(t => `<li>${r.key.startsWith('camp:') ? t : esc(t).replace(/Disadvantage|Advantage|DC \d+/g, '<b>$&</b>')}</li>`).join('')}</ul>` : ''}${r.full ? r.th.length ? `<details class="full"${open ? ' open' : ''}><summary>ข้อความเต็มในหนังสือ</summary><div class="prose">${rich(r.full)}</div></details>` : `<div class="prose">${rich(r.full)}</div>` : ''}${r.ref ? `<p class="more"><button type="button" class="ref" data-ref="${r.ref}">ดูรายละเอียดของ ${esc(r.name)}</button></p>` : ''}${r.link ? `<p class="more">${r.link}</p>` : ''}`;
}
const icon = n => ICON[n] ? `<svg viewBox="0 0 512 512" aria-hidden="true"><path fill="currentColor" d="${ICON[n]}"/></svg>` : '';
const hl = (t, q) => { const i = q.length > 1 ? low(t).indexOf(q) : -1; return i < 0 ? esc(t) : `${esc(t.slice(0, i))}<mark>${esc(t.slice(i, i + q.length))}</mark>${esc(t.slice(i + q.length))}`; };
/** บรรทัดเดียวใต้ชื่อ: ตอนค้น ถ้าคำไม่อยู่ในชื่อหรือบรรทัดนี้ ให้แสดงข้อที่เจอแทน */
function line(r, q) { const s = r.tile?.[1] || ''; if (!q || low(r.name + ' ' + s).includes(q)) return hl(s, q); const t = r.th.map(plain).find(x => low(x).includes(q)); return t ? hl(t, q) : r.hay.includes(q) ? esc(s) : s ? esc(s) : ''; }
const tile = (r, i, q) => r.cmd ? `<button class="tl cmd-t" data-cmd="${esc(r.cmd)}"><code>${esc(r.cmd)}</code><small>${esc(r.th[0])}</small></button>`
  : r.cat === 'etc' ? `<button class="tw" data-t="${i}">${hl(r.name, q)}</button>`
  : `<${r.href ? `a href="${esc(r.href)}" target="_blank" rel="noopener"` : `button data-t="${i}"`} class="tl"><span class="ic">${icon(r.tile?.[0])}</span><span class="tx"><b>${hl(r.name, q)}</b><small>${line(r, q)}</small></span></${r.href ? 'a' : 'button'}>`;
/** คะแนนการตรง: ชื่อตรงเป๊ะ > ขึ้นต้น > ขึ้นต้นคำ > อยู่ในชื่อ > อยู่ในสรุป > อยู่ในข้อความเต็ม / 0 = ไม่ตรง */
export function score(x, q0) {
  const q = flat(q0), f = x._f ||= { n: flat(x.name), ks: flat(x.words).split(/\s+/).filter(Boolean), hay: flat(x.hay), deep: flat(x.deep) }, { n, ks } = f;
  if (n === q) return 9; if (ks.includes(q)) return 8; if (n.startsWith(q)) return 7; if (n.includes(' ' + q)) return 5; if (n.includes(q)) return 4; if (ks.some(k => k.includes(q))) return 3.5;
  const sn = squash(n), sq = squash(q); if (sn === sq) return 8.5; if (q.length > 3 && sn.includes(sq)) return sn.startsWith(sq) ? 3.2 : 3.1; if (f.hay.includes(q)) return 3; const ws = q.split(/\s+/); if (ws.length > 1 && ws.every(w => f.hay.includes(w))) return 2;
  if (ks.some(k => k.length > 2 && (/[a-z]/.test(k) ? ws.includes(k) : q.includes(k)))) return 1.5; return q.length > 2 && f.deep.includes(q) ? 1 : 0; // คำอังกฤษต้องตรงทั้งคำ ไม่อย่างนั้น sword ไปเจอ word
}
const rank = (list, q) => { const f = flat(q), one = f.length > 4 ? single(f) : f; // goblins = goblin
  return list.map(x => [Math.max(score(x, f), one === f ? 0 : score(x, one) - .5), x]).filter(x => x[0] > 0).sort((a, b) => b[0] - a[0] || a[1].name.localeCompare(b[1].name)).map(x => x[1]); };

/* ---------- หน้ากฎ (ใช้ทั้งกฎด่วนและกฎแคมเปญ): ทุกเรื่องอยู่หน้าเดียว ไอคอน + บรรทัดเดียว กดแล้วเปิดรายละเอียด ---------- */
function library(box, { cats, load, hint, other, open }) {
  let list = null, best = null;
  box.innerHTML = `<div class="lk-top"><input type="search" class="lk-q" placeholder="${hint}" aria-label="ค้นหาในหน้านี้" autocomplete="off"><nav class="jump" aria-label="ไปที่หมวด">${cats.map(([k, t]) => `<button data-jump="${k}">${t}</button>`).join('')}</nav></div><p class="muted lk-n" role="status"></p><div class="secs"></div>`;
  const q = box.querySelector('.lk-q'), out = box.querySelector('.secs'), n = box.querySelector('.lk-n');
  const draw = () => {
    if (!list) { n.textContent = 'กำลังโหลด…'; return; } const s = low(q.value.trim()), hit = s ? new Set(rank(list, s)) : null, has = new Set(); best = hit ? [...hit][0] : null;
    out.innerHTML = cats.map(([k, t, lim]) => { const l = list.map((r, i) => [r, i]).filter(([r]) => r.cat === k && (!hit || hit.has(r))); if (!l.length) return ''; has.add(k); return `<section class="sec c-${k}" data-sec="${k}"><header><h2>${t}</h2>${lim ? `<span>${lim}</span>` : ''}</header><div class="${k === 'etc' ? 'words' : k === 'av' ? 'tiles wide' : 'tiles'}">${l.map(([r, i]) => tile(r, i, s)).join('')}</div></section>`; }).join('')
      || `<p>ไม่พบ "${esc(q.value.trim())}" ในหน้านี้</p>${other ? `<button data-other>${other[0]}</button>` : ''}`;
    box.querySelectorAll('[data-jump]').forEach(b => { b.disabled = !has.has(b.dataset.jump); }); n.hidden = !s && !list.part; n.textContent = [s && hit.size && `พบ ${hit.size} เรื่อง กด Enter เพื่อเปิด ${best.name}`, list.part && 'โหลดข้อความเต็มบางส่วนไม่สำเร็จ รีเฟรชหน้าแล้วลองใหม่'].filter(Boolean).join(' · ');
  };
  q.oninput = draw; q.onkeydown = e => { if (e.key === 'Enter' && best && !best.cmd && !best.href) open(best); };
  box.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.t) open(list[+b.dataset.t]); else if (b.dataset.jump) { const top = box.querySelector('.lk-top'), y = parseFloat(getComputedStyle(top).top) + top.offsetHeight; out.style.setProperty('--top', y + 8 + 'px'); out.querySelector(`[data-sec="${b.dataset.jump}"]`)?.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' }); } else if ('other' in b.dataset) other[1](q.value.trim()); });
  draw(); Promise.resolve(load()).then(l => { list = l; draw(); }).catch(() => { n.hidden = false; n.textContent = 'โหลดไม่สำเร็จ รีเฟรชหน้าแล้วลองใหม่'; });
}

const credit = box => box.insertAdjacentHTML('beforeend', '<p class="muted cr">ไอคอนจาก <a href="https://game-icons.net" target="_blank" rel="noopener">game-icons.net</a> (CC BY 3.0)</p>');
const GEAR = /sword|axe|bow|dagger|mace|maul|hammer|spear|staff$|club|flail|glaive|halberd|javelin|lance|morningstar|pick|pike|rapier|scimitar|sickle|sling|trident|whip|weapon|shield|armor|mail|plate|leather/;
const ALIAS = { grapple: 'grappled', 'prone condition': 'prone', 'total cover': 'cover' }; // ชื่อที่บางเล่มเขียนไม่ตรงกับกฎ
/** "+1 Longsword" ใช้คำอธิบายของ +1 Weapon */
const plus = (l, n) => { const [, b, t] = n.match(/^(\+\d) (.+)$/) || []; return b && l.find(y => low(y.name).startsWith(`${b} ${/shield/.test(t) ? 'shield' : /armor|mail|plate|leather/.test(t) ? 'armor' : 'weapon'}`)); };
export function lookupPages({ find, rule, camp, monsters, loading = () => false, monsterHtml, defs, ls, go }) {
  /* ---------- หน้าต่างย่อย ---------- */
  const dlg = document.createElement('dialog'); dlg.id = 'ref'; document.body.append(dlg); dlg.addEventListener('click', e => { if (e.target === dlg || e.target.closest('[data-close]')) dlg.close(); });
  const body = x => x.kind === 'spell' ? campNote(x.name) + spellHtml(x.raw) : x.kind === 'item' ? campNote(x.name) + itemHtml(x.raw) : x.kind === 'gear' ? gearHtml(x.raw) : x.kind === 'monster' ? monsterHtml(x.raw) : ruleBody(x);
  const CATN = Object.fromEntries([...RULE_CATS, ...CAMP_CATS]);
  const view = x => `${x.kind === 'monster' ? '' : `<div class="dh">${!x.kind && x.tile ? `<span class="ic c-${x.cat}">${icon(x.tile[0])}</span>` : ''}<h2>${esc(x.name)}</h2></div><p class="muted lk-sub">${esc([x.kind ? x.sub : CATN[x.cat], x.note, x.book].filter(Boolean).join(' · '))}</p>`}${x.off ? `<p class="warn">${esc(x.off)}</p>` : ''}${body(x)}`;
  const showDlg = h => { dlg.innerHTML = `<div class="sb">${h}</div><div class="dlg-f"><button data-close>ปิด</button></div>`; if (!dlg.open) dlg.showModal(); dlg.scrollTop = 0; };
  async function openRef(ref) {
    const i = ref.indexOf(':'), k = ref.slice(0, i), n = low(ref.slice(i + 1)); showDlg('<p class="muted">กำลังโหลด…</p>');
    const own = (k, n) => { const y = defs().get(`${k}:${n}`); return y && { name: y.raw.name, cat: '', kind: k === 'rule' ? '' : k === 'item' && /^(none|unknown.*)?$/.test(y.raw.rarity || '') ? 'gear' : k, sub: k === 'spell' ? [levelText(y.raw), schoolText(y.raw)].filter(Boolean).join(' · ') : k === 'item' ? itemType(y.raw) : '', book: y.book, raw: y.raw, th: [], key: '', full: y.raw.entries }; };
    try {
      const l = await (k === 'spell' ? spells() : k === 'item' ? items() : rules()), m = ALIAS[n] || n;
      const x = l.find(y => (k === 'rule' ? y.key : low(y.name)) === m) || l.find(y => low(y.name) === m.replace(/ \[[^\]]*\]$/, '')) || (k === 'item' && ((await gear()).find(y => low(y.name) === n) || plus(l, n))) || own(k, n) || own('rule', n);
      showDlg(x ? (l.part ? '<p class="warn">โหลดข้อมูลบางส่วนไม่สำเร็จ อาจไม่ใช่ฉบับ 2024 ปิดแล้วกดใหม่อีกครั้ง</p>' : '') + view(x) : l.part ? '<p>โหลดไม่สำเร็จ ลองใหม่อีกครั้ง</p>' : `<h2>${esc(ref.slice(i + 1))}</h2><p>ไม่มีคำอธิบายในข้อมูล</p>`);
    } catch { showDlg('<p>โหลดไม่สำเร็จ ลองใหม่อีกครั้ง</p>'); }
  }
  document.addEventListener('click', e => {
    const r = e.target.closest('[data-ref]'); if (r) { e.preventDefault(); openRef(r.dataset.ref); return; }
    const c = e.target.closest('[data-cmd]'); if (c) navigator.clipboard?.writeText(c.dataset.cmd).then(() => { const t = c.querySelector('small'), o = t.textContent; if (o === 'คัดลอกแล้ว ✓') return; t.textContent = 'คัดลอกแล้ว ✓'; setTimeout(() => { t.textContent = o; }, 1200); }).catch(() => {});
  });
  addEventListener('keydown', e => { if (e.key !== '/' || e.ctrlKey || e.metaKey || /INPUT|TEXTAREA|SELECT/.test(e.target.tagName) || document.querySelector('dialog[open]')) return; const q = document.querySelector('.view.on .lk-q'); if (q) { e.preventDefault(); q.focus(); q.select(); } });

  /* ---------- ค้นหารวม ---------- */
  let kind = 'all', cur = null, res = [], turn = 0; const KINDS = [['all', 'ทั้งหมด'], ['spell', 'Spell'], ['item', 'Magic Item'], ['monster', 'มอน'], ['rule', 'กฎ']], KN = { spell: 'Spell', item: 'Magic Item', monster: 'มอน', rule: 'กฎ', camp: 'กฎแคมเปญ' };
  function makeFind() {
    find.innerHTML = `<div class="lk-top"><input type="search" class="lk-q" placeholder="ชื่อ Spell, Magic Item, มอน หรือกฎ" aria-label="ค้นหา" autocomplete="off"><div class="lk-f"><div class="chips" role="group" aria-label="ประเภท">${KINDS.map(([k, t]) => `<button class="chip" data-kind="${k}">${t}</button>`).join('')}</div>
      <select id="lkLv" aria-label="Level ของ Spell"><option value="">ทุก Level</option><option value="0">Cantrip</option>${[1, 2, 3, 4, 5, 6, 7, 8, 9].map(i => `<option value="${i}">Level ${i}</option>`).join('')}</select>
      <select id="lkRa" aria-label="Rarity"><option value="">ทุก Rarity</option>${['common', 'uncommon', 'rare', 'very rare', 'legendary', 'artifact'].map(r => `<option value="${r}">${r.replace(/\b\w/g, c => c.toUpperCase())}</option>`).join('')}</select></div></div>
      <div class="lk"><div class="lk-l"><p class="muted lk-n" role="status"></p><div class="lk-list"></div></div><div class="lk-d card" tabindex="-1"></div></div>`;
    const q = find.querySelector('.lk-q'), $ = s => find.querySelector(s), wide = () => innerWidth >= 900;
    const recent = () => ls.get('recent', []).filter(r => r?.key), pane = x => { $('.lk-d').innerHTML = x ? view(x) : '<p class="muted">เลือกรายการทางซ้ายเพื่ออ่านตรงนี้</p>'; $('.lk-d').scrollTop = 0; };
    const open = x => { cur = x.key; ls.set('recent', [{ key: x.key, name: x.name, kind: x.kind || 'rule' }, ...recent().filter(r => r.key !== x.key)].slice(0, 12)); if (wide()) { pane(x); find.querySelectorAll('[data-i]').forEach(b => b.setAttribute('aria-current', res[+b.dataset.i]?.key === cur)); } else showDlg(view(x)); };
    const mons = () => monsters().map(m => ({ kind: 'monster', name: m.name, key: `mon:${m.name}|${m.source}`, hay: low(m.name), sub: `${m.cr == null ? 'ไม่มี CR' : `CR ${crStr(m)}`} · ${typeOf(m)}`, cr: crNum(m), raw: m }));
    async function draw() {
      const t = ++turn, s = low(q.value.trim()), lv = $('#lkLv').value, ra = $('#lkRa').value; $('#lkLv').hidden = kind !== 'spell'; $('#lkRa').hidden = kind !== 'item';
      find.querySelectorAll('[data-kind]').forEach(b => { b.classList.toggle('sel', b.dataset.kind === kind); b.setAttribute('aria-pressed', b.dataset.kind === kind); });
      if (!s && kind === 'all') { res = []; const l = recent(); $('.lk-n').textContent = l.length ? 'เปิดล่าสุด' : ''; $('.lk-list').innerHTML = l.map(r => `<button data-rec="${esc(r.key)}" data-rk="${esc(r.kind)}"><b>${esc(r.name)}</b><small>${KN[r.kind] || 'กฎ'}</small></button>`).join('') || '<p class="muted">พิมพ์ชื่อด้านบน หรือเลือกประเภทเพื่อดูรายชื่อทั้งหมด</p>'; if (!cur) pane(null); return; }
      $('.lk-n').textContent = 'กำลังโหลด…';
      const get = { spell: spells, item: items, monster: async () => mons(), rule: async () => [...campList.filter(c => !c.href), ...(await rules()).filter(r => !r.cmd)] }, ks = kind === 'all' ? Object.keys(get) : [kind];
      let bad = false; const lists = await Promise.all(ks.map(k => get[k]().catch(() => { bad = true; return []; }))); if (t !== turn) return; bad ||= lists.some(x => x.part);
      let l = lists.flat(); if (kind === 'spell' && lv !== '') l = l.filter(x => x.level === +lv); if (kind === 'item' && ra) l = l.filter(x => x.rarity === ra);
      res = s ? rank(l, s) : [...l].sort((a, b) => a.name.localeCompare(b.name)); const pn = s.match(/^(?:(\+[1-3])\s*(.+)|(.+?)\s*(\+[1-3]))$/), px = pn && GEAR.test(pn[2] || pn[3]) && plus(l.filter(x => x.kind === 'item'), `${pn[1] || pn[4]} ${pn[2] || pn[3]}`); if (px) res = [px, ...res.filter(x => x !== px)]; const N = res.length, top = 200;
      $('.lk-n').textContent = `${N.toLocaleString('en-US')} รายการ${N > top ? ` แสดง ${top} รายการแรก` : ''}${bad ? ' · โหลดบางส่วนไม่สำเร็จ' : ''}${ks.includes('monster') && loading() ? ' · กำลังโหลดมอน' : ''}`;
      $('.lk-list').innerHTML = res.slice(0, top).map((x, i) => `<button data-i="${i}" ${x.key === cur ? 'aria-current="true"' : ''}><b>${esc(x.name)}</b><small>${esc([kind === 'all' && (KN[x.kind] || (x.key.startsWith('camp:') ? KN.camp : KN.rule)), x.kind ? x.sub : x.note || CATN[x.cat]].filter(Boolean).join(' · '))}</small></button>`).join('') || `<p>ไม่พบ "${esc(q.value.trim())}"${kind !== 'all' ? ` ใน${KN[kind]}` : ''}</p>${kind !== 'all' && s ? '<button class="btn" data-kind="all">ค้นทุกประเภท</button>' : ''}`;
      if (s && !N) { cur = null; pane(null); }
      if (s && res[0] && wide() && score(res[0], s) >= 4) { cur = res[0].key; pane(res[0]); find.querySelector('[data-i="0"]')?.setAttribute('aria-current', 'true'); }
    }
    let tm; q.oninput = () => { clearTimeout(tm); tm = setTimeout(draw, 160); }; $('#lkLv').onchange = $('#lkRa').onchange = draw;
    q.onkeydown = e => { if (e.key === 'Enter' && res[0]) open(res[0]); };
    find.addEventListener('click', async e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.kind) { kind = b.dataset.kind; draw(); } else if (b.dataset.i) open(res[+b.dataset.i]);
      else if (b.dataset.rec) try { const l = b.dataset.rk === 'spell' ? await spells() : b.dataset.rk === 'item' ? await items() : b.dataset.rk === 'monster' ? mons() : [...campList, ...await rules()], x = l.find(y => y.key === b.dataset.rec); if (x) open(x); } catch { showDlg('<p>โหลดไม่สำเร็จ ลองใหม่อีกครั้ง</p>'); } });
    draw(); return s => { if (s != null) { q.value = s; kind = 'all'; } draw(); };
  }
  let findDraw = null; const openFind = s => { if (!findDraw) { findDraw = makeFind(); if (s != null) findDraw(s); } else findDraw(s); };
  let r = false, c = false; const toFind = s => { go('find'); openFind(s); };
  return { find: openFind, openRef,
    rules() { if (!r) { r = true; library(rule, { cats: RULE_CATS, open: x => showDlg(view(x)), load: rules, hint: 'ค้นกฎ เช่น ล้ม, จับ, Cover, ตกจากที่สูง', other: ['ค้นใน Spell, Magic Item และมอน', toFind] }); credit(rule); } },
    camp() { if (!c) { c = true; library(camp, { cats: CAMP_CATS, open: x => showDlg(view(x)), load: () => campList, hint: 'ค้นกฎแคมเปญ เช่น Wish, Charm, DM Point', other: ['ค้นใน Spell, Magic Item, มอน และกฎด่วน', toFind] }); credit(camp); } } };
}
