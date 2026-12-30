import { Bestiary, officialSources, brewSources, getJSON, clearCache, SRC, ERA_2024 } from './data.js?v=28';
import { summoned, needsCaster, caster } from './summon.js?v=28';
import { nameHit, esc, strip, entriesText, crStr, crNum, xpOf, pbOf, acText, hpOf, hpOdd, hpFormula, typeOf, baseType, sizeOf, speedText, initMod, mod, sgn, ABIL, BUDGET, listJoin, condImm, sensesText, langText, acOf, alignText, lairXp } from './render.js?v=28';
import { buildCommands, chunkMultiline, rollDice } from './avrae.js?v=28';
import { npcNames, TIERS } from './screen.js?v=28';
import { REGIONS, ENVS, ENV_TH, SITUATIONS, TIMES, WEATHER } from './regions.js?v=28';
import { regionPool, generate, swap } from './random.js?v=28';
import { runPage, rosterOf, rowNames } from './run.js?v=28';
import { ready, call } from './shell.js?v=10';
import { lookupPages, items as loadItems } from './lookup.js?v=28';
import { lairHtml, rich, inline, castHtml } from './rich.js?v=28';

{
const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const ls = { get(k, d) { try { const v = JSON.parse(localStorage.getItem('hdm.' + k)); return v == null || (d != null && (typeof v !== typeof d || Array.isArray(v) !== Array.isArray(d))) ? d : v; } catch { return d; } }, // ค่าที่เสียหรือผิดชนิด ใช้ค่าเริ่มต้น
  set(k, v) { try { localStorage.setItem('hdm.' + k, JSON.stringify(v)); } catch {} } };
const status = (t, pct) => { $('#status').textContent = t; if (pct != null) $('#bar').style.width = pct + '%'; };
const keyOf = m => `${m.name}|${m.source}`;
const fmt = x => Number(x).toLocaleString('en-US');

const B = new Bestiary();
let byKey = new Map(), srcName = {}, offSources = [], brews = [];
const okParty = l => { l = l.filter(p => p?.count > 0 && BUDGET[p.level]); return l.length ? l : [{ count: 4, level: 1 }]; };
const state = {
  party: okParty(ls.get('party', [])),
  enc: ls.get('enc', []).filter(e => e?.key && e.count > 0),
  pcs: ls.get('pcs', []).filter(p => p?.name), // [{ name, level }] ชื่อตรงกับใน Avrae
  saved: ls.get('saved', {})
};
/** มอนในแถวของ Encounter: มอนอัญเชิญคิดเลขจากค่าของผู้ร่ายในแถวนั้น */
const topLv = () => Math.max(1, ...state.party.map(p => p.level)), whoOf = (m, e) => caster(m, e?.sum, topLv()), monOf = e => { const m = byKey.get(e.key); return m && needsCaster(m) ? summoned(m, whoOf(m, e)) : m; };
const save = () => { ls.set('party', state.party); ls.set('enc', state.enc); ls.set('pcs', state.pcs); ls.set('saved', state.saved); };

/** วาดกล่องใหม่แล้วให้โฟกัสกลับไปที่ปุ่มหรือช่องเดิม คนใช้คีย์บอร์ดจะได้ทำต่อได้ */
const refocus = (box, fn) => { const a = document.activeElement, k = a && box.contains(a) && a !== box ? [a.id, JSON.stringify(a.dataset)] : null; fn(); if (k && !box.contains(document.activeElement)) [...box.querySelectorAll('button,input,select')].find(x => x.id === k[0] && JSON.stringify(x.dataset) === k[1])?.focus({ preventScroll: true }); };

/* ---------- แท็บ ---------- */
const VIEWS = { enc: 'Encounter Builder', rand: 'สุ่ม Encounter', run: 'คุมมอน', find: 'ค้นหารวม', rules: 'กฎด่วน 2024', camp: 'กฎแคมเปญ', roll: 'สุ่มรางวัล ชื่อ และเต๋า', src: 'แหล่งข้อมูลมอน' };
const opened = new Set();
function show(v) {
  $$('dialog[open]').forEach(d => d.close()); // กดย้อนกลับบนมือถือ หน้าต่างต้องไม่ค้างทับหน้าอื่น
  $('#vt').textContent = VIEWS[v]; document.title = VIEWS[v] + ' · Halcyon DM';
  $$('.view').forEach(s => s.classList.toggle('on', s.id === 'v-' + v));
  if (history.replaceState) history.replaceState(null, '', '#' + v); dispatchEvent(new Event('dm-view')); // ให้เมนูรู้ว่าอยู่หน้าไหน
  if (!opened.has(v)) { opened.add(v); if (v === 'rules') look.rules(); if (v === 'camp') look.camp(); if (v === 'find') look.find(); }
  if (v === 'run') run.draw();
  if (v === 'rand') renderRandPanel();
}
addEventListener('hashchange', () => { const v = location.hash.slice(1).replace(/^init$/, 'run'); if (VIEWS[v]) { show(v); scrollTo(0, 0); } });
document.addEventListener('click', e => {
  const c = e.target.closest('[data-copy]'); if (!c) return;
  const el = document.getElementById(c.dataset.copy); if (!el) return;
  navigator.clipboard?.writeText(el.textContent).then(() => { const o = c._label ||= c.textContent; c.textContent = 'คัดลอกแล้ว ✓'; setTimeout(() => { c.textContent = o; delete c._label; }, 1200); }).catch(() => {});
});

/* ---------- โหลดข้อมูล ---------- */
let noBrew = false; // โหลดรายชื่อ Homebrew ไม่ได้ ใช้เล่มทางการไปก่อน
async function boot() {
  try {
    status('กำลังอ่านรายชื่อเล่ม…', 5);
    const [off, br] = await Promise.all([officialSources(), brewSources().catch(e => { console.error(e); noBrew = true; return []; })]);
    offSources = off.list; B.allIndex = off.allIndex; brews = br;
    for (const s of [...offSources, ...brews]) srcName[s.id] = s.name;
    renderSrcLists();
    await loadSelected();
  } catch (e) { status('โหลดข้อมูลไม่สำเร็จ: ' + e.message + ' (ลองรีเฟรชหน้า)'); loading = false; renderEnc(); console.error(e); }
}
function selected() {
  const sel = ls.get('src', null);
  const off = offSources.filter(s => !sel?.off || sel.off.includes(s.id));
  const br = brews.filter(s => !sel?.brew || sel.brew.includes(s.id));
  return [...off, ...br];
}
let loading = true; // ยังโหลดมอนไม่ครบ: ห้ามบอกว่าไม่มีมอน และห้ามให้คำสั่ง Avrae ที่ขาดมอน
async function loadSelected() {
  loading = true; renderEnc();
  const list = selected();
  await B.add(list, (i, n, s) => status(`กำลังโหลด ${s.name} (${i + 1}/${n})…`, 10 + 85 * i / n));
  const want = new Set(list.map(s => s.id));
  B.list = B.list.filter(m => want.has(m._from));
  byKey = new Map(B.list.map(m => [keyOf(m), m])); loading = false;
  const types = [...new Set(B.list.map(baseType).filter(Boolean))].sort();
  $('#ftype').innerHTML = '<option value="">ทุกประเภท</option>' + types.map(t => `<option>${esc(t)}</option>`).join('');
  const srcs = [...new Set(B.list.map(m => m._from))];
  $('#fsrc').innerHTML = '<option value="">ทุกแหล่ง</option><option value="@official">เฉพาะเล่มทางการ</option><option value="@brew">เฉพาะ Homebrew</option>' +
    srcs.map(s => `<option value="${esc(s)}">${esc(srcName[s] || s)}</option>`).join('');
  status(`พร้อมใช้งาน · มอน ${fmt(B.list.length)} ตัว จาก ${srcs.length} แหล่ง${B.failed.length ? ` · โหลดไม่ได้ ${B.failed.length} เล่ม: ${B.failed.slice(0, 3).join(', ')}${B.failed.length > 3 ? '…' : ''} ลองรีเฟรชหน้า` : ''}${noBrew ? ' · โหลดรายชื่อ Homebrew ไม่ได้ ลองรีเฟรชหน้า' : ''}`, 100);
  setTimeout(() => $('#bar').style.width = '0', 800);
  renderList(); renderEnc(); renderRandPanel(); run.ready(); if (opened.has('find')) look.find(); if (rState.wait) { rState.wait = false; $('#rGo').click(); }
}

/* ---------- แหล่งข้อมูล ---------- */
function renderSrcLists() {
  const sel = ls.get('src', null);
  const box = (s, on) => `<label><input type="checkbox" data-src="${esc(s.id)}" data-kind="${s.kind}" ${on ? 'checked' : ''}><span>${esc(s.name)}${s.published ? ` <span class="muted">${s.published.slice(0, 4)}</span>` : ''}${s.partner ? ' <span class="tag hb">Partner</span>' : ''}${s.wip ? ' <span class="tag">ยังไม่เสร็จ</span>' : ''}${s.author ? ` <span class="muted">· ${esc(s.author)}</span>` : ''}</span></label>`;
  $('#srcOff').innerHTML = offSources.map(s => box(s, !sel?.off || sel.off.includes(s.id))).join('');
  $('#srcBrew').innerHTML = brews.map(s => box(s, !sel?.brew || sel.brew.includes(s.id))).join('');
}
$('#srcAll').onclick = () => $$('[data-src]').forEach(c => c.checked = true);
$('#srcNone').onclick = () => $$('[data-src]').forEach(c => c.checked = false);
$('#srcApply').onclick = async () => {
  const pick = k => $$(`[data-src][data-kind=${k}]`).filter(c => c.checked).map(c => c.dataset.src);
  ls.set('src', { off: pick('official'), brew: noBrew ? ls.get('src', null)?.brew : pick('brew') });
  show('enc'); await loadSelected();
};
$('#srcClear').onclick = async () => { await clearCache(); location.reload(); };

/* ---------- ปาร์ตี้ + งบ XP ---------- */
function renderParty() {
  $('#party').innerHTML = state.party.map((p, i) => `<div class="row" style="margin-bottom:6px">
    <input type="number" min="1" max="12" value="${p.count}" data-p="${i}" data-f="count" aria-label="จำนวน"> คน Level
    <input type="number" min="1" max="20" value="${p.level}" data-p="${i}" data-f="level" aria-label="Level">
    ${state.party.length > 1 ? `<button data-prm="${i}" aria-label="ลบ">✕</button>` : ''}</div>`).join('');
  calc();
}
$('#party').addEventListener('input', e => { const t = e.target; if (t.dataset.p == null) return; state.party[t.dataset.p][t.dataset.f] = Math.max(1, Math.min(t.dataset.f === 'level' ? 20 : 12, Math.floor(+t.value) || 1)); save(); calc(); });
$('#party').addEventListener('click', e => { const b = e.target.closest('[data-prm]'); if (!b) return; state.party.splice(+b.dataset.prm, 1); save(); renderParty(); });
$('#addParty').onclick = () => { state.party.push({ count: 1, level: state.party.at(-1)?.level || 1 }); save(); renderParty(); };

function partyInfo() {
  const bud = [0, 0, 0]; let chars = 0, maxLv = 0;
  for (const p of state.party) { const b = BUDGET[p.level]; for (let i = 0; i < 3; i++) bud[i] += b[i] * p.count; chars += p.count; maxLv = Math.max(maxLv, p.level); }
  return { bud, chars, maxLv };
}
function calc() {
  const bud = [0, 0, 0]; let chars = 0, maxLv = 0;
  for (const p of state.party) { const b = BUDGET[p.level]; for (let i = 0; i < 3; i++) bud[i] += b[i] * p.count; chars += p.count; maxLv = Math.max(maxLv, p.level); }
  let total = 0, creatures = 0; const warn = [];
  for (const e of state.enc) { const m = monOf(e); if (!m) { if (!loading) warn.push(`XP และคำสั่ง Avrae ไม่รวม ${e.key.split('|')[0]} เพราะเล่มของมอนตัวนี้ปิดอยู่หรือโหลดไม่ได้ เปิดได้ที่หน้าแหล่งข้อมูลมอน`); continue; } total += xpOf(m) * e.count; creatures += e.count; for (const o of m._odd || []) warn.push(`${m.name}: ${o}`); if (m.cr != null && !xpOf(m)) warn.push(`${m.name} มี CR ${crStr(m)} ไม่มีค่า XP ในตาราง จึงนับเป็น 0 XP`); if (hpOdd(m)) warn.push(`${m.name} HP คือ "${hpOdd(m)}" ในคำสั่งใส่ไว้ ${hpOf(m)} แก้เลขหลัง -hp ก่อนวาง`); if (crNum(m) > maxLv) warn.push(`${m.name} มี CR ${crStr(m)} สูงกว่า Level ของปาร์ตี้ อาจทำ Damage ครั้งเดียวจนล้มได้`); }
  if (chars && creatures > chars * 2) warn.push('มอนมากกว่า 2 ตัวต่อ Character ควรใช้มอนที่ล้มง่าย โดยเฉพาะปาร์ตี้ Level 1–2');
  $('#partySum').textContent = `${chars} Character`;
  $('#xpTotal').textContent = fmt(total) + ' XP';
  const names = ['Low', 'Moderate', 'High'];
  let lvl = total === 0 ? -1 : bud.findIndex(b => total <= b);
  const label = total === 0 ? '—' : lvl < 0 ? 'เกิน High' : names[lvl];
  $('#budget').innerHTML = names.map((nm, i) => `<tr class="${i === lvl ? 'hit' : ''}"><td>${nm}</td><td>${fmt(bud[i])}</td></tr>`).join('');
  const top = bud[2] * 1.25 || 1;
  $('#mfill').style.width = Math.min(100, total / top * 100) + '%';
  $('#mk1').style.left = bud[0] / top * 100 + '%'; $('#mk2').style.left = bud[2] / top * 100 + '%';
  $('#mlabel').textContent = label;
  $('#encWarn').innerHTML = warn.map(w => `<p>⚠ ${esc(w)}</p>`).join('');
}

/* ---------- รายชื่อมอน ---------- */
let qTimer;
['#q', '#crmin', '#crmax', '#ftype', '#fsrc'].forEach(s => $(s).addEventListener('input', () => { clearTimeout(qTimer); qTimer = setTimeout(renderList, 120); }));
function filtered() {
  const q = $('#q').value.trim().toLowerCase(), lo = $('#crmin').value, hi = $('#crmax').value, t = $('#ftype').value, s = $('#fsrc').value;
  return B.list.filter(m => (!q || nameHit(m.name, q)) && (m.cr != null || lo === '' && hi === '') && (lo === '' || crNum(m) >= +lo) && (hi === '' || crNum(m) <= +hi)
    && (!t || baseType(m) === t) && (!s || (s === '@official' ? m._kind === 'official' : s === '@brew' ? m._kind === 'brew' : m._from === s)));
}
/** ที่มาของมอนที่ไม่มี CR: ชื่อ Spell หรือ Class */
const fromOf = m => String(m.summonedBySpell || m.summonedByClass || '').split('|')[0].replace(/^\w/, c => c.toUpperCase());
function renderList() {
  const all = filtered(); const list = all.slice(0, 300);
  $('#mcount').textContent = `${fmt(all.length)} ตัว${all.length > 300 ? ' (แสดง 300 ตัวแรก ค้นให้แคบลง)' : ''}`;
  $('#mlist').innerHTML = list.map(m => `<div class="mrow"><div><div class="n" role="button" tabindex="0" data-sb="${esc(keyOf(m))}">${esc(m.name)}</div>
    <div class="s">${esc(sizeOf(m))} ${esc(typeOf(m))} · ${esc(srcName[m._from] || m.source)}${m._kind === 'brew' ? ' <span class="tag hb">HB</span>' : ''}</div></div>
    <div class="s" style="text-align:right">${m.cr == null ? `ไม่มี CR${fromOf(m) ? `<br>${esc(fromOf(m))}` : ''}` : `CR ${esc(crStr(m))}<br>${fmt(xpOf(m))} XP`}</div><button data-add="${esc(keyOf(m))}" aria-label="เพิ่ม">+</button></div>`).join('');
}
document.addEventListener('click', e => {
  const a = e.target.closest('[data-add]'); if (a) return addEnc(a.dataset.add);
  const s = e.target.closest('[data-sb]'); if (s) return openSB(s.dataset.sb, s.dataset.row);
});

document.addEventListener('keydown', e => { if (e.key !== 'Enter' && e.key !== ' ') return; const s = e.target.closest('[role=button][data-sb]'); if (s) { e.preventDefault(); openSB(s.dataset.sb); } });

/* ---------- Stat block ---------- */
let sbKey = null;
function sbHtml(m, cmds) {
  const pb = pbOf(m), init = initMod(m);
  const ent = a => rich({ name: strip(a.name || ''), entries: a.entries }), cast = as => [].concat(m.spellcasting || []).filter(sc => (sc.displayAs || 'trait') === as).map(castHtml).join('');
  const sec = (title, k, as, head) => { const c = as ? cast(as) : ''; return m[k]?.length || c ? `<h3>${title}</h3><div class="prose">${head ? rich(head) : ''}${(m[k] || []).map(ent).join('')}${c}</div>` : ''; };
  const sv = Object.entries(m.save || {}).map(([k2, v]) => k2 === 'special' ? strip(v) : `${k2.toUpperCase()} ${v}`).join(', ');
  const sk = Object.entries(m.skill || {}).flatMap(([k2, v]) => k2 !== 'other' ? [k2 === 'special' ? strip(String(v)) : `${k2.split('|')[0]} ${v}`] : v.map(o => 'เลือกหนึ่ง: ' + Object.entries(o.oneOf || {}).map(x => x.join(' ')).join(' / '))).join(', ');
  const gear = (m.gear || m.attachedItems || []).map(g => (g.quantity > 1 ? `${g.quantity} × ` : '') + inline(`{@item ${g.item || g}}`).replace(/>([a-z])/, (_, c) => '>' + c.toUpperCase())).join(', ');
  const la = m.legendary?.length || cast('legendary') ? m.legendaryActions || 3 : 0, lair = m.legendaryActionsLair;
  return `<h2>${esc(m.name)}</h2><div class="muted">${esc(sizeOf(m))} ${esc(typeOf(m))}${alignText(m) ? ', ' + esc(alignText(m)) : ''} · ${esc(srcName[m._from] || m.source)}</div>
    <p><b>AC</b> ${esc(acText(m))} · <b>Initiative</b> ${sgn(init.mod)}${init.adv ? ' (Adv)' : init.dis ? ' (Dis)' : ''}</p>
    <p><b>HP</b> ${hpOdd(m) ? esc(hpOdd(m)) : hpOf(m)}${hpFormula(m) ? ` (${esc(hpFormula(m))})` : ''} · <b>Speed</b> ${esc(speedText(m))}</p>
    <div class="ab">${ABIL.map(a => `<div><small>${a.toUpperCase()}</small>${esc(typeof m[a] === 'object' ? m[a]?.special ?? 10 : m[a] ?? 10)} (${sgn(mod(m[a]))})</div>`).join('')}</div>
    ${sv ? `<p><b>Saves</b> ${esc(sv)}</p>` : ''}${sk ? `<p><b>Skills</b> ${esc(sk)}</p>` : ''}
    ${m.vulnerable ? `<p><b>Vulnerabilities</b> ${esc(listJoin(m.vulnerable, 'vulnerable'))}</p>` : ''}
    ${m.resist ? `<p><b>Resistances</b> ${esc(listJoin(m.resist, 'resist'))}</p>` : ''}
    ${m.immune ? `<p><b>Immunities</b> ${esc(listJoin(m.immune, 'immune'))}${condImm(m) ? '; ' + esc(condImm(m)) : ''}</p>` : condImm(m) ? `<p><b>Condition Immunities</b> ${esc(condImm(m))}</p>` : ''}
    ${gear ? `<p><b>Gear</b> ${gear}</p>` : ''}
    <p><b>Senses</b> ${esc(sensesText(m))}</p><p><b>Languages</b> ${esc(langText(m) || '—')}</p>
    ${m.cr == null ? `<p>${fromOf(m) ? `<b>ที่มา</b> ${esc(fromOf(m))} · ` : ''}ไม่มี CR และ XP</p>` : ''}${m.cr == null ? '' : `<p><b>CR</b> ${esc(crStr(m))} (XP ${fmt(xpOf(m))}${lairXp(m) ? `, ใน Lair ${fmt(lairXp(m))}` : ''}; PB ${m.pbNote && !/^\+?\d+$/.test(m.pbNote) ? esc(m.pbNote) : '+' + pb})</p>`}
    ${sec('Traits', 'trait', 'trait')}${sec('Actions', 'action', 'action')}${sec('Bonus Actions', 'bonus', 'bonus')}${sec('Reactions', 'reaction', 'reaction', m.reactionHeader)}
    ${la ? sec('Legendary Actions', 'legendary', 'legendary', m.legendaryHeader || [`ใช้ได้ ${la} ครั้งต่อรอบ${lair ? ` (${lair} ครั้ง ${m.legendaryActionsLairCondition ? strip(m.legendaryActionsLairCondition) : 'ใน Lair'})` : ''} ทีละ 1 ท่าหลังจบเทิร์นของคนอื่น และได้คืนครบตอนเริ่มเทิร์นตัวเอง`]) : ''}
    ${sec('Mythic Actions', 'mythic', 'mythic', m.mythicHeader)}
    ${lairHtml(B.lairOf(m))}
    ${m.variant?.length ? `<h3>Variant</h3><div class="prose">${m.variant.map(ent).join('')}</div>` : ''}
    ${cmds ? '<h3>คำสั่ง Avrae</h3>' + buildCommands(m).lines.map((l, i) => `<div class="cmd"><button data-copy="sbc${i}">คัดลอก</button><pre id="sbc${i}">${esc(l)}</pre></div>`).join('') : ''}`;
}
const sumNote = (m, w) => `<p class="note">HP, AC, โจมตี และ DC คิดจากผู้ร่าย Level ${w.lv}, Modifier ${sgn(w.mod)}${w.sl ? `, Spell Level ${w.sl}` : ''} แก้ได้ที่แถวของมอนใน Encounter<br><span class="muted">สูตรในหนังสือ: AC ${esc(acText(m))} · HP ${esc(hpOdd(m) || hpOf(m))}</span></p>`;
const sbOf = (m, e) => { if (!needsCaster(m)) return [m, '']; const w = whoOf(m, e); return [summoned(m, w), sumNote(m, w)]; };
function openSB(k, row) { const m0 = byKey.get(k); if (!m0) return; sbKey = k; const [m, n] = sbOf(m0, state.enc[row]); $('#sb').innerHTML = sbHtml(m, true).replace('</h2>', '</h2>' + n); $('#dlg').showModal(); }
$('#dlgClose').onclick = () => $('#dlg').close();
$('#dlgAdd').onclick = () => { if (sbKey) addEnc(sbKey); $('#dlg').close(); };

/* ---------- Encounter ---------- */
function addEnc(k) {
  const e = state.enc.find(x => x.key === k);
  if (e) { e.count = Math.min(25, e.count + 1); if (e.roll) rerollHp(e); } else state.enc.push({ key: k, count: 1, name: '', hidden: true, roll: false, hp: [] });
  save(); renderEnc();
}
function rerollHp(e) { const m = monOf(e); e.hp = Array.from({ length: e.count }, () => rollDice(hpFormula(m)) ?? hpOf(m)); }
function renderEnc() {
  const names = rowNames(state.enc, byKey);
  const rows = state.enc.map((e, i) => {
    const m = monOf(e), w = m?._odd ? whoOf(byKey.get(e.key), e) : null, box = (f, t, v, a) => `<label class="row">${t} <input type="number" ${a} value="${v}" data-e="${i}" data-f="${f}"></label>`;
    if (!m) return `<div class="erow"><span></span><div class="muted">${esc(e.key.split('|')[0])} ${loading ? 'กำลังโหลด…' : '(ไม่อยู่ในแหล่งที่โหลด)'}</div><span></span><button data-erm="${i}">✕</button></div>`;
    return `<div class="erow"><input type="number" min="1" max="25" value="${e.count}" data-e="${i}" data-f="count" aria-label="จำนวน">
      <div><input type="text" value="${esc(e.name)}" placeholder="${esc(e.name ? m.name : names[i])}" data-e="${i}" data-f="name" aria-label="ชื่อใน Avrae">
      <div class="row muted" style="margin-top:4px"><span>${m.cr == null ? `HP ${hpOf(m)} · AC ${acOf(m)}` : `CR ${esc(crStr(m))} · ${fmt(xpOf(m) * e.count)} XP`}</span>
      <label class="row"><input type="checkbox" data-e="${i}" data-f="hidden" ${e.hidden ? 'checked' : ''}> ซ่อน HP/AC</label>
      <label class="row"><input type="checkbox" data-e="${i}" data-f="roll" ${e.roll ? 'checked' : ''}> ทอย HP</label>
      ${e.roll ? `<button data-rr="${i}" title="ทอยใหม่">🎲 ${esc(e.hp.join(', '))}</button>` : ''}</div>${w ? `<div class="row muted" style="margin-top:4px">${box('lv', 'ผู้ร่าย Level', w.lv, 'min="1" max="20"')}${box('mod', 'Modifier', w.mod, 'min="-5" max="10"')}${w.sl ? box('sl', 'Spell Level', w.sl, 'min="1" max="9"') : ''}</div>` : ''}</div>
      <button data-sb="${esc(e.key)}" data-row="${i}" aria-label="ดู Stat">👁</button><button data-erm="${i}" aria-label="ลบ">✕</button></div>`;
  });
  refocus($('#encList'), () => { $('#encList').innerHTML = rows.length ? rows.join('') : '<p class="muted">ยังไม่มีมอน กด + ที่รายชื่อมอนเพื่อเพิ่ม</p>'; });
  renderAvrae(); calc(); renderSaved();
}
$('#encList').addEventListener('change', e => {
  const t = e.target; if (t.dataset.e == null) return; const row = state.enc[t.dataset.e];
  if (t.dataset.f === 'count') { row.count = Math.max(1, Math.min(25, Math.floor(+t.value) || 1)); if (row.roll) rerollHp(row); }
  else if (['lv', 'mod', 'sl'].includes(t.dataset.f)) { const m = byKey.get(row.key), w = whoOf(m, { sum: { ...whoOf(m, row), ...(t.dataset.f === 'lv' && !row.sum ? { mod: null } : {}), [t.dataset.f]: t.value } }); row.sum = { lv: w.lv, mod: w.mod, sl: w.sl }; if (row.roll) rerollHp(row); }
  else if (t.type === 'checkbox') { row[t.dataset.f] = t.checked; if (t.dataset.f === 'roll' && t.checked) rerollHp(row); }
  else row[t.dataset.f] = t.value.trim();
  save(); setTimeout(renderEnc);
});
$('#encList').addEventListener('click', e => {
  const r = e.target.closest('[data-erm]'); if (r) { state.enc.splice(+r.dataset.erm, 1); save(); renderEnc(); }
  const rr = e.target.closest('[data-rr]'); if (rr) { rerollHp(state.enc[+rr.dataset.rr]); save(); renderEnc(); }
});
['#optBegin', '#optMulti'].forEach(s => { $(s).checked = ls.get(s, true); $(s).onchange = () => { ls.set(s, $(s).checked); renderAvrae(); }; });
/** Encounter ก่อนถูกล้างหรือแทนที่ เก็บ 1 ชุด กดสลับไปมาได้ จึงไม่มีอะไรหาย */
let undo = ls.get('undo', null); const snap = why => ({ why, enc: structuredClone(state.enc), party: structuredClone(state.party), name: $('#encName').value });
function keepUndo(why) { if (state.enc.length) { undo = snap(why); ls.set('undo', undo); } }
function renderUndo() { const u = Array.isArray(undo?.enc) && undo.enc.length ? undo : null, n = u?.enc.reduce((s, e) => s + (+e.count || 0), 0); $('#encUndo').hidden = !u; $('#encUndo').innerHTML = u ? `<div class="row"><span>${esc(u.why)}</span><button id="undoGo">เอา${u.name ? ` "${esc(u.name)}"` : 'ชุดเดิม'} (มอน ${n} ตัว) กลับมา</button><button id="undoNo" aria-label="ซ่อน">✕</button></div>` : ''; }
$('#encUndo').onclick = e => { const b = e.target.closest('button'); if (!b) return; const u = undo; undo = null;
  if (b.id === 'undoGo') { if (state.enc.length) undo = snap('เอาชุดเดิมกลับมาแล้ว'); state.enc = u.enc.filter(x => x?.key && x.count > 0); if (!state.pcs.length) state.party = okParty(u.party || []); $('#encName').value = u.name || ''; save(); renderParty(); renderEnc(); }
  ls.set('undo', undo); renderUndo(); };
$('#clearEnc').onclick = () => { keepUndo('ล้าง Encounter แล้ว'); state.enc = []; $('#encName').value = ''; save(); renderEnc(); renderUndo(); };

function renderAvrae() {
  const blocks = [];
  if ($('#optBegin').checked) blocks.push({ title: 'เริ่ม Combat', lines: ['!i begin'] });
  const names = rowNames(state.enc, byKey);
  for (const [i, e] of state.enc.entries()) {
    const m = monOf(e); if (!m) continue;
    const r = buildCommands(m, { count: e.count, name: names[i], hidden: e.hidden, rolledHp: e.roll ? e.hp : null });
    blocks.push({ title: `${e.count}× ${names[i]}`, lines: r.lines });
  }
  if (!state.enc.length) { $('#avrae').innerHTML = ''; return; }
  if (loading && state.enc.some(e => !byKey.has(e.key))) { $('#avrae').innerHTML = '<h3>คำสั่ง Avrae</h3><p class="muted">กำลังโหลดข้อมูลมอน คำสั่งจะขึ้นเมื่อโหลดเสร็จ</p>'; return; }
  let html = '<h3>คำสั่ง Avrae</h3>';
  let id = 0;
  if ($('#optMulti').checked) {
    const chunks = chunkMultiline(blocks.flatMap(b => b.lines));
    html += `<p class="muted">วางใน Discord ทีละข้อความ (${chunks.length} ข้อความ) Avrae จะรันทีละคำสั่ง รอให้จบก่อนวางข้อความถัดไป</p>`;
    html += chunks.map(c => `<div class="cmd"><button data-copy="av${id}">คัดลอก</button><pre id="av${id++}">${esc(c)}</pre></div>`).join('');
  } else {
    html += '<p class="muted">Avrae รันได้ 1 คำสั่งต่อ 1 ข้อความ คัดลอกทีละบรรทัด หรือติ๊ก "รวมเป็นข้อความเดียว"</p>';
    html += blocks.map(b => `<p style="margin:12px 0 0"><b>${esc(b.title)}</b></p>` + b.lines.map(l => `<div class="cmd"><button data-copy="av${id}">คัดลอก</button><pre id="av${id++}">${esc(l)}</pre></div>`).join('')).join('');
  }
  html += '<p class="muted">วางครบแล้วกด "ไปหน้าคุมมอน" ที่นั่นมีปุ่มคัดลอกคำสั่งใช้ท่าของมอนแต่ละตัว</p>';
  $('#avrae').innerHTML = html;
}

/* ---------- บันทึก Encounter ---------- */
function renderSaved() {
  $('#savedEnc').innerHTML = '<option value="">เปิดที่บันทึกไว้…</option>' + Object.keys(state.saved).map(k => `<option value="${esc(k)}">${esc(k)}</option>`).join('') + (Object.keys(state.saved).length ? '<option value="@del">— ลบที่เลือกล่าสุด —</option>' : '');
}
let lastLoaded = '';
$('#saveEnc').onclick = () => { let i = 1; while (state.saved[`Encounter ${i}`]) i++; const n = $('#encName').value.trim() || `Encounter ${i}`; state.saved[n] = structuredClone({ party: state.party, enc: state.enc }); $('#encName').value = n; save(); renderSaved(); };
$('#savedEnc').onchange = e => {
  const v = e.target.value;
  if (v === '@del') { if (lastLoaded) { delete state.saved[lastLoaded]; lastLoaded = ''; save(); } renderSaved(); return; }
  const s = state.saved[v]; if (!s) return;
  keepUndo('เปิด Encounter ที่บันทึกไว้แทนชุดเดิมแล้ว'); lastLoaded = v; state.party = structuredClone(s.party); state.enc = structuredClone(s.enc); $('#encName').value = v; save(); renderParty(); renderEnc(); renderUndo();
};


/* ---------- สุ่ม Encounter ---------- */
const regCfg = () => { const o = ls.get('regions', {}); return REGIONS.map(r => ({ ...r, env: o[r.id] || r.env })); };
const rState = { types: ls.get('rtypes', {}), last: null };
function fillRegionSelect() {
  const cur = $('#rRegion').value || ls.get('rregion', 'automarath');
  const groups = [...new Set(REGIONS.map(r => r.group))];
  $('#rRegion').innerHTML = groups.map(g => `<optgroup label="${esc(g === 'Ruunkai' ? 'Novia · สมาพันธ์ Ruunkai' : g)}">${REGIONS.filter(r => r.group === g).map(r => `<option value="${r.id}">${esc(r.name)}</option>`).join('')}</optgroup>`).join('');
  $('#rRegion').value = cur; if (!$('#rRegion').value) $('#rRegion').selectedIndex = 0;
}
function rOpts() {
  const t = rState.types;
  return { include: Object.keys(t).filter(k => t[k] === 1), exclude: Object.keys(t).filter(k => t[k] === 2), officialOnly: $('#rOfficial').checked };
}
function renderRandPanel() {
  if (!$('#rRegion').options.length) fillRegionSelect();
  const reg = regCfg().find(r => r.id === $('#rRegion').value) || regCfg()[0];
  const pool = regionPool(B.list, reg, rOpts());
  const { bud, chars, maxLv } = partyInfo();
  $('#rPool').textContent = `ภูมิประเทศ: ${reg.env.map(e => ENV_TH[e] || e).join(', ')} · มอนในถิ่นนี้ ${fmt(pool.length)} ตัว`;
  $('#rParty').innerHTML = `ปาร์ตี้ ${chars} Character (Level สูงสุด ${maxLv}) · งบ Low ${fmt(bud[0])} / Moderate ${fmt(bud[1])} / High ${fmt(bud[2])} XP<br>แก้ปาร์ตี้ได้ที่หน้า Encounter Builder`;
  const types = [...new Set([...regionPool(B.list, reg, { officialOnly: $('#rOfficial').checked }).map(baseType).filter(Boolean), ...Object.keys(rState.types)])].sort(); // ประเภทที่เลือกไว้ต้องเห็นเสมอ ไม่อย่างนั้นเอาออกไม่ได้
  refocus($('#rTypes'), () => { $('#rTypes').innerHTML = types.map(t => `<button class="chip ${rState.types[t] === 1 ? 'on' : rState.types[t] === 2 ? 'off' : ''}" data-rt="${esc(t)}">${esc(t)}</button>`).join('') || '<span class="muted">—</span>'; });
}
$('#rRegion').onchange = () => { ls.set('rregion', $('#rRegion').value); renderRandPanel(); };
$('#rOfficial').onchange = renderRandPanel;
$('#rTypes').addEventListener('click', e => { const b = e.target.closest('[data-rt]'); if (!b) return; const t = b.dataset.rt; rState.types[t] = ((rState.types[t] || 0) + 1) % 3; if (!rState.types[t]) delete rState.types[t]; ls.set('rtypes', rState.types); renderRandPanel(); });
const pickOne = a => a[Math.floor(Math.random() * a.length)];
function rollScene(reg) { return { situation: pickOne(SITUATIONS), time: pickOne(TIMES), weather: pickOne(WEATHER[reg.climate] || WEATHER.temperate) }; }
$('#rGo').onclick = () => {
  const reg = regCfg().find(r => r.id === $('#rRegion').value);
  const diff = +$('#rDiff').value;
  const { bud, chars, maxLv } = partyInfo();
  const pool = regionPool(B.list, reg, rOpts());
  const res = pool.length ? generate(pool, reg, { budget: bud, diff, chars, maxLv }) : null;
  rState.last = res ? { reg, diff, res, scene: rollScene(reg) } : null;
  renderRandOut(reg);
};
function renderRandOut(reg) {
  const L = rState.last;
  if (!L && loading) { rState.wait = true; $('#rOut').innerHTML = '<h2>ผลสุ่ม</h2><p class="muted" role="status">กำลังโหลดข้อมูลมอน โหลดเสร็จแล้วจะสุ่มให้เอง</p>'; return; }
  if (!L) { $('#rOut').innerHTML = '<h2>ผลสุ่ม</h2><p class="warn">ไม่มีมอนที่เข้าเงื่อนไข ลองปลดตัวกรองประเภท เพิ่มภูมิประเทศในตั้งค่าถิ่น หรือเปิด Homebrew เพิ่มที่หน้าแหล่งข้อมูล</p>'; return; }
  const { res, scene, diff } = L; const names = ['Low', 'Moderate', 'High'];
  const { bud } = partyInfo();
  $('#rOut').innerHTML = `<h2>${esc(L.reg.name)}</h2><p class="muted">${esc(L.reg.hook)}</p>
    <dl class="scene"><dt>สถานการณ์</dt><dd>${esc(scene.situation)} <button data-rs="situation" title="สุ่มใหม่">🎲</button></dd>
    <dt>เวลา</dt><dd>${esc(scene.time)} <button data-rs="time" title="สุ่มใหม่">🎲</button></dd>
    <dt>อากาศ</dt><dd>${esc(scene.weather)} <button data-rs="weather" title="สุ่มใหม่">🎲</button></dd></dl>
    <p class="muted">ผลของอากาศเป็นข้อเสนอให้ DM เลือกใช้ ไม่ใช่กฎบังคับ</p>
    <div>${res.groups.map((g, i) => `<div class="mrow"><div><span class="n" role="button" tabindex="0" data-sb="${esc(keyOf(g.m))}">${g.count}× ${esc(g.m.name)}</span><div class="s">${esc(typeOf(g.m))} · ${esc(srcName[g.m._from] || g.m.source)}</div></div><div class="s" style="text-align:right">CR ${esc(crStr(g.m))}<br>${fmt(xpOf(g.m) * g.count)} XP</div><button data-swap="${i}" title="เปลี่ยนตัวนี้ ตัวอื่นคงเดิม" aria-label="สุ่มเปลี่ยน ${esc(g.m.name)}">🎲</button></div>`).join('')}</div>
    <p><b>${fmt(res.total)} XP</b> / งบ ${names[diff]} ${fmt(bud[diff])} XP ${res.inRange ? '' : '<span class="warn">· หามอนให้ลงช่วงนี้พอดีไม่ได้ ใช้ผลที่ใกล้ที่สุด</span>'}</p>
    ${L.msg ? `<p class="warn" role="status">${esc(L.msg)}</p>` : ''}<div class="row"><button id="rUse" class="pri">ใช้ Encounter นี้ → คำสั่ง Avrae</button><button id="rAgain">สุ่มมอนใหม่</button></div>`;
}
$('#rOut').addEventListener('click', e => {
  const L = rState.last; if (!L) return;
  const sw = e.target.closest('[data-swap]');
  if (sw) { const i = +sw.dataset.swap, { bud, chars, maxLv } = partyInfo(), x = swap(L.res.groups, i, regionPool(B.list, L.reg, rOpts()), L.reg, { budget: bud, diff: L.diff, chars, maxLv }); if (x) L.res = x; L.msg = x ? '' : `ไม่มีมอนอื่นในถิ่นนี้ที่แทน ${L.res.groups[i].m.name} แล้วยังลงงบพอดี`; renderRandOut(); $(`#rOut [data-swap="${i}"]`)?.focus(); return; }
  const rs = e.target.closest('[data-rs]');
  if (rs) { const k = rs.dataset.rs; L.scene[k] = rollScene(L.reg)[k]; renderRandOut(); return; }
  if (e.target.id === 'rAgain') { $('#rGo').click(); return; }
  if (e.target.id === 'rUse') {
    keepUndo('ใช้ Encounter ที่สุ่มได้แทนชุดเดิมแล้ว'); state.enc = L.res.groups.map(g => ({ key: keyOf(g.m), count: g.count, name: '', hidden: true, roll: false, hp: [] }));
    $('#encName').value = `${L.reg.name.split(' (')[0]} · ${L.scene.time}`;
    save(); renderEnc(); renderUndo(); show('enc');
  }
});
function renderRegionCfg() {
  const cfg = regCfg();
  $('#rCfg').innerHTML = cfg.map(r => `<div class="rgrp"><b>${esc(r.name)}</b> <span class="muted">${esc(r.group)} · มอน ${fmt(regionPool(B.list, r).length)} ตัว</span>
    <div class="chips" style="margin-top:6px">${ENVS.map(e => `<button class="chip env ${r.env.includes(e) ? 'on' : ''}" data-reg="${r.id}" data-env="${esc(e)}">${esc(ENV_TH[e] || e)}</button>`).join('')}</div></div>`).join('');
}
$('#rCfgBox').addEventListener('toggle', () => { if ($('#rCfgBox').open) renderRegionCfg(); });
$('#rCfg').addEventListener('click', e => {
  const b = e.target.closest('[data-env]'); if (!b) return;
  const o = ls.get('regions', {}); const base = regCfg().find(r => r.id === b.dataset.reg);
  const env = new Set(base.env); env.has(b.dataset.env) ? env.delete(b.dataset.env) : env.add(b.dataset.env);
  o[b.dataset.reg] = [...env]; ls.set('regions', o); refocus($('#rCfg'), renderRegionCfg); renderRandPanel();
});
$('#rReset').onclick = () => { ls.set('regions', {}); renderRegionCfg(); renderRandPanel(); };

/* ---------- Player ในปาร์ตี้ ---------- */
let roster = []; // ตัวละครในทะเบียน อ่านได้เมื่อล็อกอิน
const levelOf = cls => Math.min(20, (String(cls || '').match(/\d+/g) || []).reduce((n, x) => n + +x, 0));
function addPc(raw) {
  const name = String(raw || '').trim(); if (!name || state.pcs.some(p => p.name.toLowerCase() === name.toLowerCase())) return false;
  const r = roster.find(x => x.name.toLowerCase() === name.toLowerCase());
  state.pcs.push({ name: r?.name || name, level: r ? levelOf(r.cls) : 0 }); pcChanged(); return true;
}
const delPc = name => { state.pcs = state.pcs.filter(p => p.name !== name); pcChanged(); };
function pcChanged() { // Level จากทะเบียนไปคิดงบ XP / ชื่อที่ไม่อยู่ในทะเบียนใช้ Level ของกลุ่มแรก
  if (state.pcs.length) { const n = new Map(), d = state.pcs.find(p => p.level)?.level || state.party[0]?.level || 1; for (const p of state.pcs) { const l = p.level || d; n.set(l, (n.get(l) || 0) + 1); } state.party = [...n].sort((a, b) => a[0] - b[0]).map(([level, count]) => ({ count, level })); }
  save(); renderParty(); renderPcs(); renderRandPanel();
}
function renderPcs() { $('#pcs').innerHTML = state.pcs.map(p => `<span class="pc">${esc(p.name)}${p.level ? ` <small>Lv ${p.level}</small>` : ''} <button data-delpc="${esc(p.name)}" aria-label="เอา ${esc(p.name)} ออก">✕</button></span>`).join(''); }
$('#pcForm').onsubmit = e => { e.preventDefault(); if (addPc($('#pcName').value)) $('#pcName').value = ''; };
$('#pcs').onclick = e => { const b = e.target.closest('[data-delpc]'); if (b) delPc(b.dataset.delpc); };
ready.then(async me => { if (!me) return; try { roster = (await call('/chars')).list.filter(c => c.name && !/retire/i.test(c.status || '')); $('#pcList').innerHTML = roster.map(c => `<option value="${esc(c.name)}">${esc([c.cls, c.player].filter(Boolean).join(' · '))}</option>`).join(''); $('#pcHint').textContent = 'เลือกจากทะเบียนแล้วได้ Level ไปคิดงบ XP เลย'; } catch { /* พิมพ์ชื่อเองได้ */ } });

/* ---------- คุมมอน ---------- */
const run = runPage({ box: $('#runBox'), ls, monster: (k, sum) => { const m = byKey.get(k); return m && needsCaster(m) ? summoned(m, caster(m, sum, topLv())) : m; }, lair: m => B.lairOf(m), srcOf: m => srcName[m._from] || m.source, pcs: () => state.pcs, addPc, delPc });
const toRun = add => { run.fill(rosterOf(state.enc.map(e => { const m = byKey.get(e.key); return m && needsCaster(m) ? { ...e, sum: whoOf(m, e) } : e; }), byKey, add ? run.names() : []), add); $('#runAsk').hidden = true; show('run'); scrollTo(0, 0); };
$('#toRun').onclick = () => { if (!state.enc.some(e => byKey.has(e.key))) return; if (run.count) { $('#runAsk').hidden = false; $('#runDup').textContent = ''; $('#runN').textContent = run.count; } else toRun(false); };
$('#runNew').onclick = () => toRun(false); $('#runAdd').onclick = () => { // มอนตัวเดียวชื่อซ้ำ Avrae จะไม่ยอมเพิ่ม
  const have = new Set(run.names().map(n => n.toLowerCase())), all = rowNames(state.enc, byKey), dup = all.filter((_, i) => state.enc[i].count === 1).filter(n => have.has(n.toLowerCase()));
  if (dup.length) { $('#runDup').textContent = `มี ${dup.join(', ')} อยู่แล้ว ตั้งชื่ออื่นในช่องชื่อมอนก่อน แล้วคัดลอกคำสั่งใหม่`; return; } toRun(true); }; $('#runGo').onclick = () => { $('#runAsk').hidden = true; show('run'); scrollTo(0, 0); };

/* ---------- เปิดหา (js/lookup.js) ---------- */
const look = lookupPages({ find: $('#findBox'), rule: $('#rulesBox'), camp: $('#campBox'), monsters: () => B.list, loading: () => loading, monsterHtml: m => { const [x, n] = sbOf(m); return sbHtml(x).replace('</h2>', '</h2>' + n); }, defs: () => B.defs, ls, go: v => { show(v); scrollTo(0, 0); } });

/* ---------- สุ่มรางวัล ---------- */
const RAR = ['common', 'uncommon', 'rare', 'very rare', 'legendary'];
$('#lTier').innerHTML = TIERS.map((t, i) => `<option value="${i}">${t.tier} · Lv ${t.lv}</option>`).join('');
$('#lRoll').onclick = async () => {
  const t = TIERS[+$('#lTier').value];
  const gp = Math.round((t.min + Math.random() * (t.max - t.min)) / 10) * 10;
  const box = $('#lOut'); let all;
  if (!box.querySelector('ul')) box.textContent = 'กำลังโหลดรายการของ';
  try { all = await loadItems(); } catch { box.innerHTML = '<p class="muted">โหลดรายการของไม่สำเร็จ กดสุ่มใหม่อีกครั้ง</p>'; return; }
  const items = all.map(x => x.raw).filter(i => ['XDMG', 'TCE', 'FTD'].includes(i.source) && RAR.includes(i.rarity)
    && !i.sentient && !/^(Manual of (Bodily Health|Gainful Exercise|Quickness of Action)|Tome of (Clear Thought|Leadership and Influence|Understanding)|Deck of Many Things)$/i.test(i.name));
  const cap = RAR.indexOf(t.rarity.toLowerCase());
  const got = new Set(), pickFrom = f => { const a = items.filter(i => f(i) && !got.has(i)), x = a[Math.floor(Math.random() * a.length)]; got.add(x); return x; }; // ไม่ให้ได้ของซ้ำในรอบเดียว
  const isCons = i => ['P', 'SC'].includes(String(i.type || '').split('|')[0]);
  const out = [pickFrom(i => RAR.indexOf(i.rarity) === cap && !isCons(i)), pickFrom(i => RAR.indexOf(i.rarity) < cap && RAR.indexOf(i.rarity) >= Math.max(0, cap - 2) && !isCons(i)),
    pickFrom(i => RAR.indexOf(i.rarity) <= cap && isCons(i)), pickFrom(i => RAR.indexOf(i.rarity) <= cap && isCons(i))].filter(Boolean);
  box.innerHTML = `<p class="big">${fmt(gp)} GP</p><p class="muted">รวมทั้ง Party หลังสมาคมหัก 10% แล้ว แบ่งเท่ากัน</p><ul>${out.map((i, k) => `<li><button type="button" class="ref" data-ref="item:${esc(i.name)}">${esc(i.name)}</button> <span class="muted">${esc(i.rarity)}${i.reqAttune ? ' · Attunement' : ''} ${k === 0 ? ' · ระดับเพดาน (1 ชิ้น/Session)' : isCons(i) ? ' · Consumable' : ''}</span></li>`).join('')}</ul><p class="muted">ตัวเลือกให้ DM ปรับตามเนื้อเรื่อง ไม่ต้องแจกครบ</p>`;
};

/* ---------- NPC + ลูกเต๋า ---------- */
$('#nRoll').onclick = () => { $('#nOut').innerHTML = npcNames($('#nStyle').value).map(n => `<div>${esc(n)}</div>`).join(''); };
$('#dRoll').onclick = () => { const r = rollDice($('#dExpr').value, -Infinity); $('#dOut').textContent = r == null ? 'ใส่แบบ 2d6+3' : r; };
$('#dExpr').addEventListener('keydown', e => { if (e.key === 'Enter') $('#dRoll').click(); });

/* ---------- เริ่ม ---------- */
renderParty(); renderPcs(); renderEnc(); renderUndo(); run.draw();
// แท็บอื่นแก้: รายการที่บันทึกไว้ ชื่อ Player และหน้าคุมมอนใช้ร่วมกันทุกแท็บ ส่วน Encounter ที่กำลังจัดเป็นของแต่ละแท็บ
addEventListener('storage', e => {
  if (e.key === 'hdm.saved') { state.saved = ls.get('saved', {}); renderSaved(); }
  if (e.key === 'hdm.pcs') { state.pcs = ls.get('pcs', []).filter(p => p?.name); renderPcs(); run.draw(); }
  if (e.key === 'hdm.run') run.sync();
});
const start = (location.hash || '#enc').slice(1).replace(/^init$/, 'run');
show(VIEWS[start] ? start : 'enc');
boot();
}
