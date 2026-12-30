// หน้าคุมมอน: Stat ท่า และของที่ใช้ไปแล้วของมอนแต่ละตัว พร้อมคำสั่ง Avrae ที่ใส่เป้าให้แล้ว
// Init และ HP อยู่ใน Avrae หน้านี้ไม่เก็บซ้ำ
import { esc, strip, entriesText, crStr, acText, hpOf, hpOdd, typeOf, sizeOf, speedText, sensesText, langText, listJoin, condImm, mod, sgn, ABIL, pbOf } from './render.js?v=28';
import { rich, inline, lairHtml } from './rich.js?v=28';
import { actionsOf, clean, tidy } from './avrae.js?v=28';

const q = s => `"${clean(s)}"`, CONDS = ['Blinded', 'Charmed', 'Deafened', 'Exhaustion', 'Frightened', 'Grappled', 'Incapacitated', 'Invisible', 'Paralyzed', 'Petrified', 'Poisoned', 'Prone', 'Restrained', 'Stunned', 'Unconscious'];
const arr = x => x == null ? [] : Array.isArray(x) ? x : [x];
const lines = l => l.length > 1 ? '!multiline\n' + l.join('\n') : l[0];
const TYPES = d => [...new Set([...String(d).matchAll(/\[(\w+)\]/g)].map(x => x[1]))];

/** ชื่อของแต่ละแถวใน Encounter: ชื่อซ้ำกัน (เช่นมอนชื่อเดียวกันจากสองเล่ม) เติมตัวอักษรให้ต่างกัน เพราะ Avrae ไม่รับชื่อซ้ำ */
export function rowNames(enc, byKey) {
  const used = new Set();
  return enc.map(e => { const m = byKey.get(e.key); if (!m) return ''; const base = tidy(e.name) || tidy(m.name); let n = base; for (let c = 66; used.has(n.toLowerCase()); c++) n = `${base} ${c < 91 ? String.fromCharCode(c) : c}`; used.add(n.toLowerCase()); return n; });
}
/** ชื่อใน Avrae ของมอนแต่ละตัว ตรงกับที่ !i add ตั้งให้ (ชื่อเดียว = ไม่มีเลข, หลายตัว = เติมเลขจากเลขว่างตัวแรก) */
export function rosterOf(enc, byKey, taken = []) {
  const used = new Set(taken.map(x => x.toLowerCase())), out = [], names = rowNames(enc, byKey);
  for (const [k, e] of enc.entries()) {
    const m = byKey.get(e.key); if (!m) continue; const base = names[k];
    for (let i = 0, n = 1; i < e.count; i++) {
      let name = base; if (e.count > 1) { while (used.has((base + n).toLowerCase())) n++; name = base + n; }
      used.add(name.toLowerCase()); out.push({ id: Math.random().toString(36).slice(2, 9), key: e.key, name, dead: false, used: {}, ...(e.sum ? { sum: e.sum } : {}) });
    }
  }
  return out;
}
/** จำนวนครั้งต่อวันจากชื่อท่า เช่น Legendary Resistance (3/Day, or 4/Day in Lair) */
export const perDay = (name, lair) => +((lair && strip(name || '').match(/(\d+)\/Day in Lair/i)?.[1]) || strip(name || '').match(/\((?:[^)]*?)(\d+)\/Day/i)?.[1] || 0);
/** Spell ของมอน: [{ name, level, note, limit, share }] พร้อม DC และค่าโจมตี */
const ABN = ['Strength', 'Dexterity', 'Constitution', 'Intelligence', 'Wisdom', 'Charisma'];
const spName = t => strip(t.replace(/\{@sup [^{}]*\}/g, '')).replace(/\s*\(.*$/, '').replace(/[\s*†‡]+$/, '').trim(); // ตัดเครื่องหมายเชิงอรรถที่ติดท้ายชื่อ
export function spellsOf(m) {
  const out = []; let dc = 0, hit = null, calc = false;
  for (const sc of arr(m.spellcasting)) {
    const h = JSON.stringify(sc.headerEntries || '');
    const ab = ABIL[ABN.findIndex(a => new RegExp(`(?:using|uses) ${a} as|spellcasting ability is ${a}`, 'i').test(h))] || sc.ability;
    let d = +(h.match(/\{@dc (\d+)/)?.[1] || h.match(/save DC (?:is |of )?(\d+)/i)?.[1] || 0), b = h.match(/\{@hit ([+-]?\d+)/)?.[1] ?? h.match(/([+-]\d+) to hit with spell/i)?.[1] ?? null;
    if (!d && typeof m[ab] === 'number') { d = 8 + pbOf(m) + mod(m[ab]); if (!dc) calc = true; } // Stat Block ไม่ได้เขียน DC ไว้: คิดจาก Ability ที่บอกว่าใช้ร่าย
    if (b == null && d) b = d - 8;
    if (!dc && d) { dc = d; hit = b; }
    const mine = d && (d !== dc || +b !== +hit) ? { dc: d, hit: +b } : {};
    const add = (v, limit, share, note) => { for (const s of arr(v)) { const raw = typeof s === 'string' ? s : s.entry || '', t = strip(raw), n = spName(raw); if (!n) continue; const lv = t.match(/level (\d) version/i)?.[1]; out.push({ ...mine, name: n, level: lv ? +lv : 0, note: [note, lv && `Level ${lv}`].filter(Boolean).join(' · '), limit, share, by: strip(sc.name || 'Spellcasting') }); } };
    add(sc.will, 0, '', '');
    for (const g of ['daily', 'restLong', 'rest']) for (const [k, v] of Object.entries(sc[g] || {})) { const n = parseInt(k), each = /e$/.test(k); add(v, n, each ? '' : `${sc.name}|${g}${k}`, `${n}/${g === 'daily' ? 'Day' : g === 'rest' ? 'Rest' : 'Long Rest'}${each && arr(v).length > 1 ? ' อย่างละ' : arr(v).length > 1 ? ' รวมกัน' : ''}`); }
    for (const [k, v] of Object.entries(sc.recharge || {})) add(v, -parseInt(k), '', `Recharge ${k}${+k < 6 ? '–6' : ''}`);
    for (const v of Object.values(sc.legendary || {})) for (const x of arr(v)) { const n = spName(typeof x === 'string' ? x : x.entry || ''); if (n) out.push({ ...mine, name: n, level: 0, note: `Legendary Action: ${strip(sc.name || '')}`, limit: 0, share: '', la: true }); }
    for (const lv of Object.values(sc.spells || {})) add(lv.spells, 0, '', '');
  }
  const seen = new Set(); return { dc, calc, hit: hit == null ? null : +hit, list: out.filter(s => { const k = s.name + (s.la ? '|la' : ''); return !seen.has(k) && seen.add(k); }) };
}
/** คำสั่งใช้ท่า: เป้า = [[ชื่อ, 1 หรือ 2 (ผ่าน Save)]] */
export function attackCmd(name, a, targets, { adv = '', times = 1 } = {}) {
  const save = a.kind === 'save', t = [];
  for (const [n, st] of targets) {
    if (save && st === 2) { if (a.half) t.push(`-t "${clean(n)}|${TYPES(a.dmg).map(x => '-resist ' + x).join(' ')}"`); } // ผ่านแล้วโดนครึ่ง
    else t.push(`-t ${q(n)}`);
  }
  if (save && targets.length && !t.length) return ''; // ทุกคนผ่านและไม่โดนอะไร
  return [`!i aoo ${q(name)} ${q(a.av)}`, a.kind === 'attack' && adv, a.kind === 'attack' && times > 1 && `-rr ${times}`, ...t].filter(Boolean).join(' ');
}
export const saveCmd = (a, targets) => targets.length ? lines(targets.map(([n]) => `!i os ${q(n)} ${a.save.toLowerCase()} -dc ${a.dc}`)) : '';
export const spellCmd = (name, s, sp, targets) => [`!i rc ${q(name)} ${q(s.name)} -i`, s.level && `-l ${s.level}`, (s.dc || sp.dc) && `-dc ${s.dc || sp.dc}`, (s.hit ?? sp.hit) != null && `-b ${s.hit ?? sp.hit}`, ...targets.map(([n]) => `-t ${q(n)}`)].filter(Boolean).join(' ');

export function runPage({ box, ls, monster: find, lair = () => null, srcOf, pcs, addPc, delPc }) {
  const read = () => { const s = { mons: [], cur: '', tg: {}, adv: '', times: 1, lair: false, ...ls.get('run', {}) }; s.mons = (Array.isArray(s.mons) ? s.mons : []).filter(x => x?.id && x.key && x.name).map(x => ({ ...x, used: x.used || {} })); s.tg ||= {}; return s; };
  const monster = c => find(c.key, c.sum), hasLair = m => !!m && (m.legendaryActionsLair > 0 || (m.trait || []).some(t => /Day in Lair/i.test(strip(t.name || ''))) || !!lair(m));
  let st = read(), loading = true, msg = '';
  const save = () => ls.set('run', st), cur = () => st.mons.find(x => x.id === st.cur) || st.mons[0];
  const targets = () => pcs().map(p => [p.name, st.tg[p.name]]).filter(x => x[1]);
  let cmds = [], uses = [];
  const copy = (cmd, label, use, o = {}) => { if (!cmd) return ''; const i = cmds.push(cmd) - 1; uses[i] = use; return `<button class="${o.cls || ''}" data-cp="${i}" title="${esc(cmd)}">${esc(label)}</button>`; };
  const pips = (k, n, c, label) => { const u = c.used[k] || 0; return `<span class="use"><span>${esc(label)}</span>${Array.from({ length: n }, (_, i) => `<button class="pip ${i < n - u ? 'on' : ''}" data-pip="${esc(k)}" data-n="${n}" data-i="${i}" aria-label="${esc(label)} ${i < n - u ? 'ยังเหลือ กดเพื่อใช้' : 'ใช้แล้ว กดเพื่อคืน'}"></button>`).join('')}</span>`; };

  function card(c, m, a) {
    const tg = targets(), re = a.recharge, day = a.day || +a.rest, k = `a:${a.group}:${a.use || a.name}`;
    const spent = !a.free && ((re && c.used[k]) || (day && (c.used[k] || 0) >= day)), use = a.free ? null : re || day ? [k, re ? 1 : day] : /^[LM]A$/.test(a.group) && c.la ? ['la', c.la, a.cost] : a.group === 'R' ? ['re', 1] : null;
    const btn = !a.dmg ? a.kind === 'attack' ? copy(`${attackCmd(c.name, { ...a, av: a.name }, [], st)} custom -b ${a.hit}${tg.map(([n]) => ` -t ${q(n)}`).join('')}`, 'คัดลอกทอยโจมตี', use, { cls: 'pri' }) : '' : a.kind === 'save' ? copy(saveCmd(a, tg), tg.length > 1 ? `ให้ทุกเป้าทอย ${a.save} Save` : `ทอย ${a.save} Save`) + copy(attackCmd(c.name, a, tg, st), 'ใส่ Damage', use, { cls: 'pri' })
      : copy(attackCmd(c.name, a, tg, st), 'คัดลอกคำสั่ง', use, { cls: 'pri' });
    const only = !a.dmg && a.kind === 'save' ? copy(saveCmd(a, tg), `ทอย ${a.save} Save`) : '';
    return `<article class="act ${a.sub ? 'sub ' : ''}${spent ? 'spent' : ''}"><div class="act-h"><b>${esc(a.title)}</b>${a.sub ? '' : re ? pips(k, 1, c, 'Recharge ' + re) : day ? pips(k, day, c, a.rest ? '1/Rest' : `${day}/Day`) : ''}<span class="act-b">${btn}${only}</span></div><div class="prose">${rich(a.entries)}</div>${a.kind === 'save' && a.dmg && !tg.length ? '<p class="muted">เลือกเป้าด้านบนก่อน ถึงจะมีปุ่มทอย Save</p>' : ''}</article>`;
  }
  function detail(c) {
    const m = monster(c); if (!m) return `<div class="card"><h2>${esc(c.name)}</h2><p>${loading ? 'กำลังโหลดข้อมูลมอน…' : 'ไม่มีมอนตัวนี้ในแหล่งข้อมูลที่เปิดไว้ เปิดเล่มนั้นที่หน้าแหล่งข้อมูลมอน'}</p></div>`;
    c.la = m.legendary?.length || [].concat(m.spellcasting || []).some(x => x.displayAs === 'legendary') ? (st.lair && m.legendaryActionsLair) || m.legendaryActions || 3 : 0;
    const acts = actionsOf(m), sp = spellsOf(m), tg = targets(), G = [['', 'Action'], ['BA', 'Bonus Action'], ['R', 'Reaction'], ['LA', 'Legendary Action'], ['MA', 'Mythic Action']];
    const lr = (m.trait || []).filter(t => perDay(t.name)), multi = acts.find(a => a.kind === 'multi'), nm = q(c.name);
    const bonus = (ab) => { const v = m.save?.[ab]; return v != null ? strip(String(v)) : sgn(mod(m[ab])); };
    const sk = Object.entries(m.skill || {}).filter(([k]) => k !== 'other' && k !== 'special' && !k.includes('|'));
    const defs = [m.vulnerable && ['Vulnerable', listJoin(m.vulnerable, 'vulnerable')], m.resist && ['Resist', listJoin(m.resist, 'resist')], m.immune && ['Immune', listJoin(m.immune, 'immune')], condImm(m) && ['ไม่ติด', condImm(m)]].filter(Boolean);
    return `<div class="card stack mon"><div class="mon-h"><div><h2>${esc(c.name)}</h2><p class="muted">${esc([c.name.replace(/\d+$/, '') !== m.name && m.name, `${sizeOf(m)} ${typeOf(m)}`, m.cr != null && `CR ${crStr(m)}`, srcOf(m)].filter(Boolean).join(' · '))}</p></div>
      <div class="row"><button class="pri" data-do="turn">เริ่มตาตัวนี้</button><button data-do="dead">${c.dead ? 'กลับมาสู้' : 'ล้มแล้ว'}</button></div></div>
      ${msg ? `<p class="note" role="status">${esc(msg)}</p>` : ''}
      <p class="nums"><span>AC <b>${esc(acText(m))}</b></span><span>HP เต็ม <b>${esc(hpOdd(m) || hpOf(m))}</b></span><span>Speed <b>${esc(speedText(m))}</b></span></p>
      ${defs.length ? `<p class="defs">${defs.map(([k, v]) => `<b>${k}</b> ${esc(v)}`).join('<br>')}</p>` : ''}
      <div class="uses">${pips('re', 1, c, 'Reaction')}${c.la ? pips('la', c.la, c, 'Legendary Action') : ''}${lr.map(t => pips('t:' + strip(t.name), perDay(t.name, st.lair), c, strip(t.name).replace(/\s*\(.*/, ''))).join('')}</div>
      <div class="abs">${ABIL.map(ab => copy(`!i os ${nm} ${ab}`, `${ab.toUpperCase()} ${bonus(ab)}`)).join('')}</div>
      <p class="muted">กดค่าด้านบนเพื่อคัดลอกคำสั่งทอย Save ของมอน${sk.length ? ' · Skill: ' : ''}${sk.map(([k, v]) => copy(`!i oc ${nm} ${q(k)}`, `${k} ${strip(String(v))}`, null, { cls: 'lnk' })).join(' ')}</p>
    </div>
    <div class="card stack aim"><div class="row"><b>เป้า</b>${pcs().map(p => `<button class="tgt s${st.tg[p.name] || 0}" data-tg="${esc(p.name)}" aria-pressed="${!!st.tg[p.name]}">${esc(p.name)}${st.tg[p.name] === 2 ? ' ผ่าน Save' : ''}</button>`).join('') || '<span class="muted">ยังไม่มี Player เพิ่มที่ช่อง Player ในปาร์ตี้</span>'}</div>
      <div class="row"><select id="rAdv" aria-label="Advantage"><option value="">ทอยปกติ</option><option value="adv"${st.adv === 'adv' ? ' selected' : ''}>Advantage</option><option value="dis"${st.adv === 'dis' ? ' selected' : ''}>Disadvantage</option></select>
      <label class="row">โจมตีเป้าละ <input id="rTimes" type="number" min="1" max="9" value="${st.times}"> ครั้ง</label></div>
      <p class="muted">กดชื่อ 1 ครั้ง = เป้า, 2 ครั้ง = ผ่าน Save (โดนครึ่งหรือไม่โดนตามท่า), 3 ครั้ง = เอาออก</p></div>
    ${multi ? `<div class="multi prose">${rich({ name: 'Multiattack', entries: multi.entries })}</div>` : ''}
    ${G.map(([g, t]) => { const l = acts.filter(a => a.group === g && a.kind !== 'multi'); return l.length ? `<h3>${t}</h3>${l.map(a => card(c, m, a)).join('')}` : ''; }).join('')}
    ${sp.list.length ? `<h3>Spell</h3><p class="muted">${[sp.dc && `Save DC ${sp.dc}`, sp.hit != null && `โจมตี ${sgn(sp.hit)}`, sp.calc && 'คิดจาก Stat เพราะ Stat Block ไม่ได้เขียนไว้'].filter(Boolean).join(' · ')}</p><div class="spl">${sp.list.map(s => { const k = 's:' + (s.share || s.name), n = s.limit < 0 ? 1 : s.limit; return `<div class="${n && (c.used[k] || 0) >= n ? 'spent' : ''}"><span>${inline(`{@spell ${s.name}}`)} <span class="muted">${esc([s.note, s.dc && `DC ${s.dc}`].filter(Boolean).join(' · '))}</span></span>${n ? pips(k, n, c, '') : ''}${copy(spellCmd(c.name, s, sp, tg), 'คัดลอก', n ? [k, n] : s.la && c.la ? ['la', c.la] : null)}</div>`; }).join('')}</div>` : ''}
    ${m.trait?.length ? `<h3>Trait</h3>${`<div class="prose">${m.trait.map(t => rich({ name: strip(t.name || ''), entries: t.entries })).join('')}</div>`}` : ''}
    ${lairHtml(lair(m)) ? `<details class="card lair"${lairOpen ? ' open' : ''}><summary><b>Lair Action และ Regional Effect</b></summary>${lairHtml(lair(m))}</details>` : ''}
    <p class="muted">${esc(sensesText(m))} · ภาษา ${esc(langText(m) || '—')}</p>
    <details class="card"${fixOpen ? ' open' : ''}><summary><b>แก้ HP และ Condition ใน Avrae</b></summary><div class="row" style="margin-top:10px"><label class="row">HP <input id="rHp" type="number" placeholder="-7"></label><button data-do="hp">คัดลอก</button>
      <select id="rCond" aria-label="Condition">${CONDS.map(x => `<option>${x}</option>`).join('')}</select><button data-do="cond">คัดลอกใส่</button><button data-do="uncond">คัดลอกเอาออก</button>${copy(`!i remove ${nm}`, 'เอาออกจาก Combat')}</div></details>`;
  }
  let fixOpen = false, lairOpen = st.lair; const same = (a, b) => a.tagName === b.tagName && a.id === b.id && ['mon', 'tg', 'pip', 'i', 'delpc', 'do', 'cp'].every(k => a.dataset[k] === b.dataset[k]);
  function draw() {
    const was = box.contains(document.activeElement) ? document.activeElement : null, cond = box.querySelector('#rCond')?.value; fixOpen = !!box.querySelector('details.card:not(.lair)')?.open; lairOpen = box.querySelector('details.lair')?.open ?? lairOpen; // วาดใหม่แล้วโฟกัสกับกล่องที่เปิดอยู่ต้องไม่หาย
    cmds = []; uses = []; const c = cur(); if (c) st.cur = c.id;
    const live = st.mons.filter(x => !x.dead).length;
    box.innerHTML = !st.mons.length ? '<div class="card" style="max-width:640px"><h2>ยังไม่มีมอน</h2><p>จัดมอนที่ Encounter Builder หรือสุ่ม Encounter แล้วกด "ไปหน้าคุมมอน" หน้านี้จะแสดง Stat ท่า และปุ่มคัดลอกคำสั่ง Avrae ของมอนแต่ละตัว</p><p class="row"><a class="btn pri" href="#enc">Encounter Builder</a><a class="btn" href="#rand">สุ่ม Encounter</a></p></div>'
      : `<div class="run"><div class="run-l"><div class="card stack"><h3>มอน เหลือ ${live}/${st.mons.length}</h3><div class="roster">${st.mons.map(x => `<button data-mon="${x.id}" class="${x.dead ? 'dead' : ''}" ${x.id === st.cur ? 'aria-current="true"' : ''}><span>${esc(x.name)}</span>${x.dead ? '<small>ล้ม</small>' : x.used.re ? '<small>ใช้ Reaction แล้ว</small>' : ''}</button>`).join('')}</div></div>
      <div class="card stack"><h3>Avrae</h3><div class="row">${copy('!i next', 'ตาถัดไป')}${copy('!i list', 'ดูลำดับ')}${copy('!i end', 'จบ Combat')}</div>${st.mons.some(x => hasLair(monster(x))) ? `<label class="row"><input type="checkbox" id="rLair"${st.lair ? ' checked' : ''}> สู้ใน Lair ของมอน</label>` : ''}<p class="muted">Init และ HP ดูใน Avrae</p></div>
      <div class="card stack"><h3>ปาร์ตี้</h3><div class="row">${pcs().map(p => `<span class="pc">${esc(p.name)} <button data-delpc="${esc(p.name)}" aria-label="เอา ${esc(p.name)} ออก">✕</button></span>`).join('')}</div><form id="rPc" class="row"><input id="rPcN" list="pcList" placeholder="ชื่อ Player ใน Avrae" aria-label="ชื่อ Player ใน Avrae" autocomplete="off"><button>เพิ่ม</button></form></div>
      <button data-do="clear">ล้างหน้านี้</button></div><div class="run-r">${detail(c)}</div></div>`;
    if (cond && box.querySelector('#rCond')) box.querySelector('#rCond').value = cond;
    if (was) [...box.querySelectorAll('button,input,select')].find(x => same(x, was))?.focus({ preventScroll: true });
  }
  const put = async (t, b, use) => { try { await navigator.clipboard.writeText(t); } catch { const x = document.createElement('textarea'); x.value = t; document.body.append(x); x.select(); document.execCommand('copy'); x.remove(); }
    if (use) { const c = cur(); c.used[use[0]] = Math.min(use[1], (c.used[use[0]] || 0) + (use[2] || 1)); save(); }
    const o = b._label || b.textContent, i = b.dataset.cp; if (use) draw(); const e = i != null ? box.querySelector(`[data-cp="${i}"]`) || b : b; e._label = o; e.textContent = 'คัดลอกแล้ว ✓'; setTimeout(() => { if (e.isConnected) { e.textContent = o; delete e._label; } }, 1200); };
  box.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return; const d = b.dataset, c = cur();
    if (d.cp != null) return void put(cmds[+d.cp], b, uses[+d.cp]);
    if (d.mon) { st.cur = d.mon; msg = ''; save(); draw(); if (innerWidth < 900) box.querySelector('.run-r').scrollIntoView(); return; }
    if (d.tg) { const n = ((st.tg[d.tg] || 0) + 1) % 3; if (n) st.tg[d.tg] = n; else delete st.tg[d.tg]; }
    else if (d.pip) { const n = +d.n, u = c.used[d.pip] || 0, on = +d.i < n - u; c.used[d.pip] = Math.max(0, Math.min(n, u + (on ? 1 : -1))); if (!c.used[d.pip]) delete c.used[d.pip]; }
    else if (d.delpc) { delPc(d.delpc); delete st.tg[d.delpc]; }
    else if (d.do === 'turn') {
      const m = monster(c), out = []; delete c.used.re; delete c.used.la;
      if (m) { const re = [...actionsOf(m).filter(a => a.recharge && !a.sub).map(a => [`a:${a.group}:${a.name}`, a.title, a.recharge]), ...spellsOf(m).list.filter(s => s.limit < 0).map(s => ['s:' + s.name, s.name, String(-s.limit)])];
        for (const [k, t, r] of re) if (c.used[k]) { const x = 1 + Math.floor(Math.random() * 6); if (x >= parseInt(r)) delete c.used[k]; out.push(`${t} ทอยได้ ${x} ${x >= parseInt(r) ? 'กลับมาใช้ได้' : 'ยังใช้ไม่ได้'}`); } }
      msg = ['คืน Reaction' + (c.la ? ' และ Legendary Action' : '') + ' แล้ว', ...out].join(' · ');
    } else if (d.do === 'dead') { c.dead = !c.dead; msg = ''; if (c.dead) { const n = st.mons.find(x => !x.dead); if (n) st.cur = n.id; } }
    else if (d.do === 'hp') { const v = +box.querySelector('#rHp').value; if (v) put(`!i hp ${q(c.name)} ${v > 0 ? '+' : ''}${v}`, b); return; }
    else if (d.do === 'cond' || d.do === 'uncond') return void put(`!i ${d.do === 'cond' ? 'effect' : 're'} ${q(c.name)} ${q(box.querySelector('#rCond').value)}`, b);
    else if (d.do === 'clear') { if (b.dataset.sure) { st = { ...st, mons: [], cur: '', tg: {} }; msg = ''; } else { b.dataset.sure = 1; b.textContent = 'กดอีกครั้งเพื่อล้างมอนทั้งหมด'; setTimeout(() => { if (b.isConnected) { delete b.dataset.sure; b.textContent = 'ล้างหน้านี้'; } }, 4000); return; } }
    else return;
    save(); draw();
  });
  box.addEventListener('change', e => { if (e.target.id === 'rLair') { lairOpen = st.lair = e.target.checked; const l = box.querySelector('details.lair'); if (l) l.open = lairOpen; } else if (e.target.id === 'rAdv') st.adv = e.target.value; else if (e.target.id === 'rTimes') st.times = Math.max(1, Math.min(9, +e.target.value || 1)); else return; save(); draw(); });
  box.addEventListener('submit', e => { e.preventDefault(); if (addPc(box.querySelector('#rPcN').value)) { save(); draw(); box.querySelector('#rPcN').focus(); } });
  return { draw, sync() { const c = st.cur; st = read(); if (st.mons.some(x => x.id === c)) st.cur = c; draw(); }, ready() { loading = false; draw(); }, get count() { return st.mons.length; }, names: () => st.mons.map(x => x.name),
    fill(list, add) { st.mons = add ? [...st.mons, ...list] : list; st.cur = (add ? st.cur : '') || st.mons[0]?.id || ''; if (!add) { st.tg = {}; lairOpen = st.lair = false; } msg = ''; save(); draw(); } };
}
