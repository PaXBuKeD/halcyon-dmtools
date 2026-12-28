// กลุ่ม "เปิดหา": ค้นหารวม (Spell, Magic Item, มอน, กฎ), กฎด่วน 2024, กฎแคมเปญ และหน้าต่างย่อยเมื่อกดชื่อในข้อความ
import { esc, crStr, crNum, typeOf } from './render.js?v=4';
import { getJSON, SRC } from './data.js?v=4';
import { rich, spellHtml, itemHtml, levelText, schoolText, itemType, rarityText } from './rich.js?v=4';
import { RULES, RULE_CATS, COMMANDS } from './rules.js?v=4';
import { CAMP, CAMP_CATS, TABLES } from './screen.js?v=4';

const low = s => String(s || '').toLowerCase(), plain = h => String(h || '').replace(/<[^>]*>/g, ' ');
const short = s => s.replace(/ \[[^\]]*\]$/, '');
const arr = x => x == null ? [] : Array.isArray(x) ? x : [x];

/* ---------- กฎ: สรุปไทย + ข้อความเต็ม ---------- */
let ruleP = null;
export const rules = () => ruleP ||= (async () => {
  const [cd, ac, vr, hz] = await Promise.all(['conditionsdiseases', 'actions', 'variantrules', 'trapshazards'].map(f => getJSON(SRC + f + '.json').catch(() => ({})))), full = new Map();
  for (const [l, k] of [[vr.variantrule], [cd.status], [hz.hazard], [cd.condition], [ac.action, 1]]) for (const x of l || []) if (x.source === 'XPHB' || x.source === 'XDMG') if (!full.has(low(x.name)) || x.source === 'XPHB') full.set(low(x.name), { ...x, act: k });
  const have = new Set(RULES.map(r => low(r[0])));
  const T = a => { const t = arr(a.time)[0]; return typeof t === 'string' ? t === 'Free' ? 'ไม่เสีย Action' : '' : { action: 'Action', bonus: 'Bonus Action', reaction: 'Reaction' }[t?.unit] || ''; };
  const list = RULES.map(([name, cat, words, th]) => { const f = full.get(low(name)); return { name: short(name), key: low(name), cat, words, th, full: f?.entries, note: f?.act ? T(f) : '' }; });
  for (const t of TABLES) list.push({ name: t.name, key: low(t.name), cat: 'tab', words: t.words, th: [], html: t.html });
  for (const [c, t] of COMMANDS) list.push({ name: c, key: c, cat: 'av', words: 'avrae ' + t, th: [t], cmd: c });
  for (const [k, x] of full) if (!have.has(k)) list.push({ name: short(x.name), key: k, cat: 'etc', words: '', th: [], full: x.entries });
  for (const r of list) r.hay = low([r.name, r.words, ...r.th, plain(r.html)].join(' ')), r.deep = low(plain(rich(r.full)));
  return list;
})();
const campList = CAMP.map(c => ({ ...c, key: 'camp:' + c.name, hay: low([c.name, c.words, ...c.th.map(plain), plain(c.html)].join(' ')), deep: '' }));

/* ---------- Spell และ Magic Item ---------- */
const SPELL_ORDER = ['XPHB', 'AU', 'FRHoF', 'EFA', 'WoW', 'XGE', 'TCE', 'FTD', 'SCC', 'BMT', 'AAG', 'EGW', 'IDRotF', 'GGR', 'AI']; // ลำดับหนังสือตาม C04
const SPELL_BAN = new Set('Bonestorm|Chains of Ice|Chaos Nova|Collapsing Star|Consume Soul|Death and Decay|Death Grip|Demon Spikes|Eye Beam|Fel Rush|Fiery Brand|Frostscythe|Infernal Strike|Leeching Strike|Metamorphosis|Remorseless Winter|Rune Strike|Scourge Strike|Sigil of Chains|Sigil of Flame|Soul Reap|Throw Glaive|Vampiric Blood'.toLowerCase().split('|')); // C04
const ITEM_ORDER = ['XDMG', 'XPHB', 'TCE', 'FTD'];
const pickFirst = (list, order) => { const best = new Map(), rk = x => { const i = order.indexOf(x.source); return i < 0 ? 99 : i; }; for (const x of list) { const k = low(x.name), o = best.get(k); if (!o || rk(x) < rk(o)) best.set(k, x); } return [...best.values()]; };
let bookP = null; const books = () => bookP ||= Promise.all(['books', 'adventures'].map(f => getJSON(SRC + f + '.json').catch(() => ({})))).then(([b, a]) => new Map([...(b.book || []), ...(a.adventure || [])].map(x => [x.source || x.id, x.name])));
let spellP = null, itemP = null;
export const spells = () => spellP ||= (async () => {
  const [idx, bk] = await Promise.all([getJSON(SRC + 'spells/index.json'), books()]);
  const all = (await Promise.all(Object.values(idx).map(f => getJSON(SRC + 'spells/' + f).catch(() => ({}))))).flatMap(f => f.spell || []);
  return pickFirst(all.filter(s => !s._copy), SPELL_ORDER).map(s => ({ kind: 'spell', name: s.name, key: 'spell:' + low(s.name), level: s.level, sub: [levelText(s), schoolText(s)].filter(Boolean).join(' · '), book: bk.get(s.source) || s.source, raw: s, hay: low(s.name), off: SPELL_BAN.has(low(s.name)) ? 'แคมเปญนี้ห้ามใช้ Spell นี้' : SPELL_ORDER.includes(s.source) ? '' : 'หนังสือเล่มนี้ไม่อยู่ในรายชื่อ Spell ของแคมเปญ' }));
})().catch(e => { spellP = null; throw e; });
export const items = () => itemP ||= (async () => {
  const [d, gv, base, bk] = await Promise.all([getJSON(SRC + 'items.json'), getJSON(SRC + 'magicvariants.json').catch(() => ({})), getJSON(SRC + 'items-base.json').catch(() => ({})), books()]);
  const tpl = new Map((base.itemEntry || []).map(x => [`${x.name}|${x.source}`, x.entriesTemplate]));
  const fill = (e, i) => typeof e === 'string' ? /^\{#itemEntry /.test(e) ? fill(tpl.get(((a, b) => `${a}|${b || 'DMG'}`)(...e.slice(12, -1).split('|'))) || '', i) : e.replace(/\{\{item\.(\w+)\}\}|\{\{getFullImmRes item\.(\w+)\}\}|\{=([\w.]+)(?:\/\w+)?\}/g, (_, a, c, b) => c ? arr(i[c]).filter(v => typeof v === 'string').join(', ') : i[a || b] ?? '') : Array.isArray(e) ? e.flatMap(x => typeof x === 'string' && /^\{#itemEntry /.test(x) ? fill(x, i) : [fill(x, i)]) : e && typeof e === 'object' ? Object.fromEntries(Object.entries(e).map(([k, v]) => [k, typeof v === 'object' || typeof v === 'string' ? fill(v, i) : v])) : e;
  const orig = new Map([...d.item, ...(base.baseitem || [])].map(x => [low(`${x.name}|${x.source}`), x])), un = x => x._copy ? { ...un(orig.get(low(`${x._copy.name}|${x._copy.source}`)) || {}), ...x, _copy: undefined } : x;
  const all = [...d.item.map(un), ...(gv.magicvariant || []).filter(v => v.inherits).map(v => ({ ...v.inherits, name: v.name, type: v.type, entries: v.entries || v.inherits.entries, source: v.inherits.source }))].filter(i => i.rarity && !/^(none|unknown.*)$/.test(i.rarity)).map(i => ({ ...i, entries: fill(i.entries || [], i) }));
  return pickFirst(all, ITEM_ORDER).map(i => ({ kind: 'item', name: i.name, key: 'item:' + low(i.name), rarity: i.rarity, sub: [rarityText(i), itemType(i), i.reqAttune && 'Attunement'].filter(Boolean).join(' · '), book: bk.get(i.source) || i.source, raw: i, hay: low(i.name), off: ['XDMG', 'TCE', 'FTD'].includes(i.source) || /^(P|SC)/.test(i.type || '') && i.source === 'XPHB' ? '' : 'ไม่อยู่ในหนังสือที่ D02 ให้แจก' }));
})().catch(e => { itemP = null; throw e; });

/* ---------- การ์ดกฎ ---------- */
const campNote = name => { const c = campList.find(x => x.cat === 'r08' && low(x.name) === low(name)); return c ? `<div class="note"><b>กฎที่ปรับในแคมเปญ*</b><ul>${c.th.map(t => `<li>${t}</li>`).join('')}</ul></div>` : ''; };
function ruleBody(r, open) {
  return `${r.html || ''}${r.th.length ? `<ul>${r.th.map(t => `<li>${r.key.startsWith('camp:') ? t : esc(t).replace(/Disadvantage|Advantage|DC \d+/g, '<b>$&</b>')}</li>`).join('')}</ul>` : ''}${r.full ? r.th.length ? `<details class="full"${open ? ' open' : ''}><summary>ข้อความเต็มในหนังสือ</summary><div class="prose">${rich(r.full)}</div></details>` : `<div class="prose">${rich(r.full)}</div>` : ''}${r.link ? `<p class="more">${r.link}</p>` : ''}`;
}
const card = r => r.cmd ? `<article class="rc cmdrow"><code>${esc(r.cmd)}</code><span>${esc(r.th[0])}</span><button data-cmd="${esc(r.cmd)}">คัดลอก</button></article>` : `<article class="rc"><h3>${esc(r.name)}${r.note ? ` <small>${esc(r.note)}</small>` : ''}</h3>${ruleBody(r)}</article>`;
/** ระบายคำที่ค้น */
function mark(root, q) {
  if (q.length < 2) return; const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT), hit = []; while (w.nextNode()) if (low(w.currentNode.data).includes(q) && !w.currentNode.parentElement.closest('button:not(.ref)')) hit.push(w.currentNode);
  for (const t of hit) { let n = t, i; while ((i = low(n.data).indexOf(q)) >= 0) { const m = n.splitText(i), r = m.splitText(q.length), e = document.createElement('mark'); e.textContent = m.data; m.replaceWith(e); n = r; } }
}
/** คะแนนการตรง: ชื่อตรงเป๊ะ > ขึ้นต้น > ขึ้นต้นคำ > อยู่ในชื่อ > อยู่ในสรุป > อยู่ในข้อความเต็ม / 0 = ไม่ตรง */
export function score(x, q) {
  const n = low(x.name); if (n === q) return 9; const ks = low(x.words).split(/\s+/).filter(Boolean); if (ks.includes(q)) return 8; if (n.startsWith(q)) return 7; if (n.includes(' ' + q)) return 5; if (n.includes(q)) return 4; if (ks.some(k => k.includes(q))) return 3.5;
  if (x.hay?.includes(q)) return 3; const ws = q.split(/\s+/); if (ws.length > 1 && ws.every(w => x.hay?.includes(w))) return 2; if (ks.some(k => k.length > 2 && q.includes(k))) return 1.5; return x.deep && q.length > 2 && x.deep.includes(q) ? 1 : 0;
}
const rank = (list, q) => list.map(x => [score(x, q), x]).filter(x => x[0]).sort((a, b) => b[0] - a[0] || a[1].name.localeCompare(b[1].name)).map(x => x[1]);

/* ---------- หน้ากฎ (ใช้ทั้งกฎด่วนและกฎแคมเปญ) ---------- */
function library(box, { cats, load, hint, other }) {
  let cat = cats[0][0], list = null;
  box.innerHTML = `<div class="lk-top"><input type="search" class="lk-q" placeholder="${hint}" aria-label="ค้นหาในหน้านี้" autocomplete="off"><div class="chips" role="group" aria-label="หมวด">${cats.map(([k, t]) => `<button class="chip" data-cat="${k}">${t}</button>`).join('')}</div></div><p class="muted lk-n" role="status"></p><div class="rcs"></div>`;
  const q = box.querySelector('.lk-q'), out = box.querySelector('.rcs'), n = box.querySelector('.lk-n');
  const draw = () => {
    if (!list) { n.textContent = 'กำลังโหลด…'; return; } const s = low(q.value.trim()), res = s ? rank(list, s) : list.filter(r => r.cat === cat);
    box.querySelectorAll('[data-cat]').forEach(b => { const on = !s && b.dataset.cat === cat; b.classList.toggle('sel', on); b.setAttribute('aria-pressed', on); });
    n.textContent = s ? `พบ ${res.length} เรื่องจากทุกหมวด` : ''; n.hidden = !s;
    out.className = 'rcs' + (res.every(r => r.cmd) && res.length ? ' one' : '') + (s ? ' hits' : ''); out.innerHTML = res.slice(0, 60).map(card).join('') || `<div class="rc"><p>ไม่พบ "${esc(q.value.trim())}" ในหน้านี้</p>${other ? `<button data-other>${other[0]}</button>` : ''}</div>`;
    if (s) { mark(out, s); out.querySelectorAll('details.full').forEach(d => { if (d.querySelector('mark') && !d.closest('.rc').querySelector('h3 mark, :scope > ul mark')) d.open = true; }); }
  };
  q.oninput = draw; box.addEventListener('click', e => { const b = e.target.closest('[data-cat]'); if (b) { cat = b.dataset.cat; q.value = ''; draw(); } if (e.target.closest('[data-other]')) other[1](q.value.trim()); });
  draw(); Promise.resolve(load()).then(l => { list = l; draw(); }).catch(() => { n.hidden = false; n.textContent = 'โหลดไม่สำเร็จ รีเฟรชหน้าแล้วลองใหม่'; });
}

export function lookupPages({ find, rule, camp, monsters, monsterHtml, ls, go }) {
  /* ---------- หน้าต่างย่อย ---------- */
  const dlg = document.createElement('dialog'); dlg.id = 'ref'; document.body.append(dlg); dlg.addEventListener('click', e => { if (e.target === dlg || e.target.closest('[data-close]')) dlg.close(); });
  const body = x => x.kind === 'spell' ? campNote(x.name) + spellHtml(x.raw) : x.kind === 'item' ? campNote(x.name) + itemHtml(x.raw) : x.kind === 'monster' ? monsterHtml(x.raw) : ruleBody(x, true);
  const CATN = Object.fromEntries([...RULE_CATS, ...CAMP_CATS]);
  const view = x => `${x.kind === 'monster' ? '' : `<h2>${esc(x.name)}</h2><p class="muted lk-sub">${esc([x.kind ? x.sub : CATN[x.cat], x.note, x.book].filter(Boolean).join(' · '))}</p>`}${x.off ? `<p class="warn">${esc(x.off)}</p>` : ''}${body(x)}`;
  const showDlg = h => { dlg.innerHTML = `<div class="sb">${h}</div><div class="dlg-f"><button data-close>ปิด</button></div>`; if (!dlg.open) dlg.showModal(); dlg.scrollTop = 0; };
  async function openRef(ref) {
    const i = ref.indexOf(':'), k = ref.slice(0, i), n = low(ref.slice(i + 1)); showDlg('<p class="muted">กำลังโหลด…</p>');
    try { const l = await (k === 'spell' ? spells() : k === 'item' ? items() : rules()), x = l.find(y => (k === 'rule' ? y.key : low(y.name)) === n) || l.find(y => low(y.name) === n.replace(/ \[[^\]]*\]$/, '')); showDlg(x ? view(x) : `<h2>${esc(ref.slice(i + 1))}</h2><p>ไม่มีคำอธิบายในข้อมูล</p>`); } catch { showDlg('<p>โหลดไม่สำเร็จ ลองใหม่อีกครั้ง</p>'); }
  }
  document.addEventListener('click', e => {
    const r = e.target.closest('[data-ref]'); if (r) { e.preventDefault(); openRef(r.dataset.ref); return; }
    const c = e.target.closest('[data-cmd]'); if (c) navigator.clipboard?.writeText(c.dataset.cmd).then(() => { c.textContent = 'คัดลอกแล้ว ✓'; setTimeout(() => { c.textContent = 'คัดลอก'; }, 1200); }).catch(() => {});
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
    const recent = () => ls.get('recent', []), pane = x => { $('.lk-d').innerHTML = x ? view(x) : '<p class="muted">เลือกรายการทางซ้ายเพื่ออ่านตรงนี้</p>'; $('.lk-d').scrollTop = 0; };
    const open = x => { cur = x.key; ls.set('recent', [{ key: x.key, name: x.name, kind: x.kind || 'rule' }, ...recent().filter(r => r.key !== x.key)].slice(0, 12)); if (wide()) { pane(x); find.querySelectorAll('[data-i]').forEach(b => b.setAttribute('aria-current', res[+b.dataset.i]?.key === cur)); } else showDlg(view(x)); };
    const mons = () => monsters().map(m => ({ kind: 'monster', name: m.name, key: `mon:${m.name}|${m.source}`, hay: low(m.name), sub: `CR ${crStr(m)} · ${typeOf(m)}`, cr: crNum(m), raw: m }));
    async function draw() {
      const t = ++turn, s = low(q.value.trim()), lv = $('#lkLv').value, ra = $('#lkRa').value; $('#lkLv').hidden = kind !== 'spell'; $('#lkRa').hidden = kind !== 'item';
      find.querySelectorAll('[data-kind]').forEach(b => { b.classList.toggle('sel', b.dataset.kind === kind); b.setAttribute('aria-pressed', b.dataset.kind === kind); });
      if (!s && kind === 'all') { res = []; const l = recent(); $('.lk-n').textContent = l.length ? 'เปิดล่าสุด' : ''; $('.lk-list').innerHTML = l.map(r => `<button data-rec="${esc(r.key)}" data-rk="${esc(r.kind)}"><b>${esc(r.name)}</b><small>${KN[r.kind] || 'กฎ'}</small></button>`).join('') || '<p class="muted">พิมพ์ชื่อด้านบน หรือเลือกประเภทเพื่อดูรายชื่อทั้งหมด</p>'; if (!cur) pane(null); return; }
      $('.lk-n').textContent = 'กำลังโหลด…';
      const get = { spell: spells, item: items, monster: async () => mons(), rule: async () => [...campList, ...(await rules()).filter(r => !r.cmd)] }, ks = kind === 'all' ? Object.keys(get) : [kind];
      let bad = false; const lists = await Promise.all(ks.map(k => get[k]().catch(() => { bad = true; return []; }))); if (t !== turn) return;
      let l = lists.flat(); if (kind === 'spell' && lv !== '') l = l.filter(x => x.level === +lv); if (kind === 'item' && ra) l = l.filter(x => x.rarity === ra);
      res = s ? rank(l, s) : [...l].sort((a, b) => a.name.localeCompare(b.name)); const N = res.length, top = 200;
      $('.lk-n').textContent = `${N.toLocaleString('en-US')} รายการ${N > top ? ` แสดง ${top} รายการแรก` : ''}${bad ? ' · โหลดบางส่วนไม่สำเร็จ' : ''}`;
      $('.lk-list').innerHTML = res.slice(0, top).map((x, i) => `<button data-i="${i}" ${x.key === cur ? 'aria-current="true"' : ''}><b>${esc(x.name)}</b><small>${esc([kind === 'all' && (KN[x.kind] || (x.key.startsWith('camp:') ? KN.camp : KN.rule)), x.kind ? x.sub : x.note || CATN[x.cat]].filter(Boolean).join(' · '))}</small></button>`).join('') || `<p>ไม่พบ "${esc(q.value.trim())}"${kind !== 'all' ? ` ใน${KN[kind]}` : ''}</p>${kind !== 'all' && s ? '<button class="btn" data-kind="all">ค้นทุกประเภท</button>' : ''}`;
      if (s && !N) { cur = null; pane(null); }
      if (s && res[0] && wide() && score(res[0], s) >= 4) { cur = res[0].key; pane(res[0]); find.querySelector('[data-i="0"]')?.setAttribute('aria-current', 'true'); }
    }
    let tm; q.oninput = () => { clearTimeout(tm); tm = setTimeout(draw, 160); }; $('#lkLv').onchange = $('#lkRa').onchange = draw;
    q.onkeydown = e => { if (e.key === 'Enter' && res[0]) open(res[0]); };
    find.addEventListener('click', async e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.kind) { kind = b.dataset.kind; draw(); } else if (b.dataset.i) open(res[+b.dataset.i]);
      else if (b.dataset.rec) { const l = b.dataset.rk === 'spell' ? await spells() : b.dataset.rk === 'item' ? await items() : b.dataset.rk === 'monster' ? mons() : [...campList, ...await rules()], x = l.find(y => y.key === b.dataset.rec); if (x) open(x); } });
    draw(); return s => { if (s != null) { q.value = s; kind = 'all'; } draw(); };
  }
  let findDraw = null; const openFind = s => { if (!findDraw) { findDraw = makeFind(); if (s != null) findDraw(s); } else findDraw(s); };
  let r = false, c = false; const toFind = s => { go('find'); openFind(s); };
  return { find: openFind, openRef,
    rules() { if (!r) { r = true; library(rule, { cats: RULE_CATS, load: rules, hint: 'ค้นกฎ เช่น ล้ม, จับ, Cover, ตกจากที่สูง', other: ['ค้นใน Spell, Magic Item และมอน', toFind] }); } },
    camp() { if (!c) { c = true; library(camp, { cats: CAMP_CATS, load: () => campList, hint: 'ค้นกฎแคมเปญ เช่น Wish, Charm, DM Point', other: ['ค้นใน Spell, Magic Item, มอน และกฎด่วน', toFind] }); } } };
}
