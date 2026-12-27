import { Bestiary, officialSources, brewSources, getJSON, clearCache, SRC, ERA_2024 } from './data.js';
import { esc, strip, entriesText, crStr, crNum, xpOf, pbOf, acText, hpOf, hpFormula, typeOf, baseType, sizeOf, speedText, initMod, mod, sgn, ABIL, BUDGET, listJoin, condImm, sensesText, langText, spellNames, acOf } from './render.js';
import { buildCommands, chunkMultiline, rollDice } from './avrae.js';
import { rulesStatic, rulesFromData, campaign, npcNames, TIERS } from './screen.js';
import { REGIONS, ENVS, ENV_TH, SITUATIONS, TIMES, WEATHER } from './regions.js';
import { regionPool, generate } from './random.js';

{
const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const ls = { get(k, d) { try { const v = localStorage.getItem('hdm.' + k); return v ? JSON.parse(v) : d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem('hdm.' + k, JSON.stringify(v)); } catch {} } };
const status = (t, pct) => { $('#status').textContent = t; if (pct != null) $('#bar').style.width = pct + '%'; };
const keyOf = m => `${m.name}|${m.source}`;
const fmt = x => Number(x).toLocaleString('en-US');

const B = new Bestiary();
let byKey = new Map(), srcName = {}, offSources = [], brews = [];
const state = {
  party: ls.get('party', [{ count: 4, level: 1 }]),
  enc: ls.get('enc', []),
  trk: ls.get('trk', { list: [], turn: 0, round: 1 }),
  saved: ls.get('saved', {})
};
const save = () => { ls.set('party', state.party); ls.set('enc', state.enc); ls.set('trk', state.trk); ls.set('saved', state.saved); };

/* ---------- แท็บ ---------- */
const VIEWS = { enc: 'Encounter Builder', rand: 'สุ่ม Encounter', init: 'Initiative', find: 'ค้นหา Spell, Item และมอน', rules: 'กฎด่วน 2024', camp: 'กฎแคมเปญ', roll: 'สุ่มรางวัล ชื่อ และเต๋า', src: 'แหล่งข้อมูลมอน' };
const opened = new Set();
function show(v) {
  $('#vt').textContent = VIEWS[v]; document.title = VIEWS[v] + ' · Halcyon DM';
  $$('.view').forEach(s => s.classList.toggle('on', s.id === 'v-' + v));
  if (history.replaceState) history.replaceState(null, '', '#' + v); dispatchEvent(new Event('dm-view')); // ให้เมนูรู้ว่าอยู่หน้าไหน
  if (!opened.has(v)) { opened.add(v); if (v === 'rules') loadRules(); if (v === 'camp') $('#campBox').innerHTML = campaign(); }
  if (v === 'init') renderTrk();
  if (v === 'rand') renderRandPanel();
}
addEventListener('hashchange', () => { const v = location.hash.slice(1); if (VIEWS[v]) { show(v); scrollTo(0, 0); } });
document.addEventListener('click', e => {
  const c = e.target.closest('[data-copy]'); if (!c) return;
  const el = document.getElementById(c.dataset.copy); if (!el) return;
  navigator.clipboard?.writeText(el.textContent).then(() => { const o = c.textContent; c.textContent = 'ก๊อปแล้ว ✓'; setTimeout(() => c.textContent = o, 1200); }).catch(() => {});
});

/* ---------- โหลดข้อมูล ---------- */
async function boot() {
  try {
    status('กำลังอ่านรายชื่อเล่ม…', 5);
    const [off, br] = await Promise.all([officialSources(), brewSources()]);
    offSources = off.list; B.allIndex = off.allIndex; brews = br;
    for (const s of [...offSources, ...brews]) srcName[s.id] = s.name;
    renderSrcLists();
    await loadSelected();
  } catch (e) { status('โหลดข้อมูลไม่สำเร็จ: ' + e.message + ' (ลองรีเฟรชหน้า)'); console.error(e); }
}
function selected() {
  const sel = ls.get('src', null);
  const off = offSources.filter(s => !sel || sel.off.includes(s.id));
  const br = brews.filter(s => !sel || sel.brew.includes(s.id));
  return [...off, ...br];
}
async function loadSelected() {
  const list = selected();
  await B.add(list, (i, n, s) => status(`กำลังโหลด ${s.name} (${i + 1}/${n})…`, 10 + 85 * i / n));
  const want = new Set(list.map(s => s.id));
  B.list = B.list.filter(m => want.has(m._from));
  byKey = new Map(B.list.map(m => [keyOf(m), m]));
  const types = [...new Set(B.list.map(baseType).filter(Boolean))].sort();
  $('#ftype').innerHTML = '<option value="">ทุกประเภท</option>' + types.map(t => `<option>${esc(t)}</option>`).join('');
  const srcs = [...new Set(B.list.map(m => m._from))];
  $('#fsrc').innerHTML = '<option value="">ทุกแหล่ง</option><option value="@official">เฉพาะเล่มทางการ</option><option value="@brew">เฉพาะ Homebrew</option>' +
    srcs.map(s => `<option value="${esc(s)}">${esc(srcName[s] || s)}</option>`).join('');
  status(`พร้อมใช้งาน · มอน ${fmt(B.list.length)} ตัว จาก ${srcs.length} แหล่ง`, 100);
  setTimeout(() => $('#bar').style.width = '0', 800);
  renderList(); renderEnc(); renderRandPanel();
}

/* ---------- แหล่งข้อมูล ---------- */
function renderSrcLists() {
  const sel = ls.get('src', null);
  const box = (s, on) => `<label><input type="checkbox" data-src="${esc(s.id)}" data-kind="${s.kind}" ${on ? 'checked' : ''}><span>${esc(s.name)}${s.published ? ` <span class="muted">${s.published.slice(0, 4)}</span>` : ''}${s.partner ? ' <span class="tag hb">Partner</span>' : ''}${s.wip ? ' <span class="tag">ยังไม่เสร็จ</span>' : ''}${s.author ? ` <span class="muted">· ${esc(s.author)}</span>` : ''}</span></label>`;
  $('#srcOff').innerHTML = offSources.map(s => box(s, !sel || sel.off.includes(s.id))).join('');
  $('#srcBrew').innerHTML = brews.map(s => box(s, !sel || sel.brew.includes(s.id))).join('');
}
$('#srcAll').onclick = () => $$('[data-src]').forEach(c => c.checked = true);
$('#srcNone').onclick = () => $$('[data-src]').forEach(c => c.checked = false);
$('#srcApply').onclick = async () => {
  const pick = k => $$(`[data-src][data-kind=${k}]`).filter(c => c.checked).map(c => c.dataset.src);
  ls.set('src', { off: pick('official'), brew: pick('brew') });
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
$('#party').addEventListener('input', e => { const t = e.target; if (t.dataset.p == null) return; state.party[t.dataset.p][t.dataset.f] = Math.max(1, Math.min(t.dataset.f === 'level' ? 20 : 12, +t.value || 1)); save(); calc(); });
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
  for (const e of state.enc) { const m = byKey.get(e.key); if (!m) continue; total += xpOf(m) * e.count; creatures += e.count; if (crNum(m) > maxLv) warn.push(`${m.name} มี CR ${crStr(m)} สูงกว่า Level ของปาร์ตี้ อาจทำ Damage ครั้งเดียวจนล้มได้`); }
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
  return B.list.filter(m => (!q || m.name.toLowerCase().includes(q)) && (lo === '' || crNum(m) >= +lo) && (hi === '' || crNum(m) <= +hi)
    && (!t || baseType(m) === t) && (!s || (s === '@official' ? m._kind === 'official' : s === '@brew' ? m._kind === 'brew' : m._from === s)));
}
function renderList() {
  const all = filtered(); const list = all.slice(0, 300);
  $('#mcount').textContent = `${fmt(all.length)} ตัว${all.length > 300 ? ' (แสดง 300 ตัวแรก ค้นให้แคบลง)' : ''}`;
  $('#mlist').innerHTML = list.map(m => `<div class="mrow"><div><div class="n" data-sb="${esc(keyOf(m))}">${esc(m.name)}</div>
    <div class="s">${esc(sizeOf(m))} ${esc(typeOf(m))} · ${esc(srcName[m._from] || m.source)}${m._kind === 'brew' ? ' <span class="tag hb">HB</span>' : ''}</div></div>
    <div class="s" style="text-align:right">CR ${esc(crStr(m))}<br>${fmt(xpOf(m))} XP</div><button data-add="${esc(keyOf(m))}" aria-label="เพิ่ม">+</button></div>`).join('');
}
document.addEventListener('click', e => {
  const a = e.target.closest('[data-add]'); if (a) return addEnc(a.dataset.add);
  const s = e.target.closest('[data-sb]'); if (s) return openSB(s.dataset.sb);
});

/* ---------- Stat block ---------- */
let sbKey = null;
function openSB(k) {
  const m = byKey.get(k); if (!m) return; sbKey = k;
  const pb = pbOf(m), init = initMod(m);
  const sec = (title, arr) => arr?.length ? `<h3>${title}</h3>` + arr.map(a => `<p><b>${esc(strip(a.name || ''))}.</b> ${esc(entriesText(a.entries))}</p>`).join('') : '';
  const sv = Object.entries(m.save || {}).map(([k2, v]) => `${k2.toUpperCase()} ${v}`).join(', ');
  const sk = Object.entries(m.skill || {}).filter(([k2]) => k2 !== 'other').map(([k2, v]) => `${k2} ${v}`).join(', ');
  const spells = (m.spellcasting || []).map(sc => `<p><b>${esc(strip(sc.name || 'Spellcasting'))}.</b> ${esc(entriesText(sc.headerEntries))}</p>`).join('');
  const sn = spellNames(m);
  $('#sb').innerHTML = `<h2>${esc(m.name)}</h2><div class="muted">${esc(sizeOf(m))} ${esc(typeOf(m))} · ${esc(srcName[m._from] || m.source)}</div>
    <p><b>AC</b> ${esc(acText(m))} · <b>Initiative</b> ${sgn(init.mod)}${init.adv ? ' (Adv)' : ''}</p>
    <p><b>HP</b> ${hpOf(m)}${hpFormula(m) ? ` (${esc(hpFormula(m))})` : ''} · <b>Speed</b> ${esc(speedText(m))}</p>
    <div class="ab">${ABIL.map(a => `<div><small>${a.toUpperCase()}</small>${m[a] ?? 10} (${sgn(mod(m[a]))})</div>`).join('')}</div>
    ${sv ? `<p><b>Saves</b> ${esc(sv)}</p>` : ''}${sk ? `<p><b>Skills</b> ${esc(sk)}</p>` : ''}
    ${m.vulnerable ? `<p><b>Vulnerabilities</b> ${esc(listJoin(m.vulnerable, 'vulnerable'))}</p>` : ''}
    ${m.resist ? `<p><b>Resistances</b> ${esc(listJoin(m.resist, 'resist'))}</p>` : ''}
    ${m.immune ? `<p><b>Immunities</b> ${esc(listJoin(m.immune, 'immune'))}${condImm(m) ? '; ' + esc(condImm(m)) : ''}</p>` : condImm(m) ? `<p><b>Condition Immunities</b> ${esc(condImm(m))}</p>` : ''}
    <p><b>Senses</b> ${esc(sensesText(m))}</p><p><b>Languages</b> ${esc(langText(m) || '—')}</p>
    <p><b>CR</b> ${esc(crStr(m))} (XP ${fmt(xpOf(m))}; PB +${pb})</p>
    ${sec('Traits', m.trait)}${spells}${sn.length ? `<p class="muted">Spell: ${esc(sn.join(', '))}</p>` : ''}
    ${sec('Actions', m.action)}${sec('Bonus Actions', m.bonus)}${sec('Reactions', m.reaction)}
    ${m.legendary ? `<h3>Legendary Actions</h3>${m.legendaryHeader ? `<p>${esc(entriesText(m.legendaryHeader))}</p>` : ''}` + m.legendary.map(a => `<p><b>${esc(strip(a.name || ''))}.</b> ${esc(entriesText(a.entries))}</p>`).join('') : ''}
    ${sec('Mythic Actions', m.mythic)}
    <h3>คำสั่ง Avrae</h3>${buildCommands(m).lines.map((l, i) => `<div class="cmd"><button data-copy="sbc${i}">ก๊อป</button><pre id="sbc${i}">${esc(l)}</pre></div>`).join('')}`;
  $('#dlg').showModal();
}
$('#dlgClose').onclick = () => $('#dlg').close();
$('#dlgAdd').onclick = () => { if (sbKey) addEnc(sbKey); $('#dlg').close(); };

/* ---------- Encounter ---------- */
function addEnc(k) {
  const e = state.enc.find(x => x.key === k);
  if (e) e.count++; else state.enc.push({ key: k, count: 1, name: '', hidden: true, roll: false, hp: [] });
  save(); renderEnc();
}
function rerollHp(e) { const m = byKey.get(e.key); e.hp = Array.from({ length: e.count }, () => rollDice(hpFormula(m)) ?? hpOf(m)); }
function renderEnc() {
  const rows = state.enc.map((e, i) => {
    const m = byKey.get(e.key);
    if (!m) return `<div class="erow"><span></span><div class="muted">${esc(e.key.split('|')[0])} (ไม่อยู่ในแหล่งที่โหลด)</div><span></span><button data-erm="${i}">✕</button></div>`;
    return `<div class="erow"><input type="number" min="1" max="30" value="${e.count}" data-e="${i}" data-f="count" aria-label="จำนวน">
      <div><input type="text" value="${esc(e.name)}" placeholder="${esc(m.name)}" data-e="${i}" data-f="name" aria-label="ชื่อใน Avrae">
      <div class="row muted" style="margin-top:4px"><span>CR ${esc(crStr(m))} · ${fmt(xpOf(m) * e.count)} XP</span>
      <label class="row"><input type="checkbox" data-e="${i}" data-f="hidden" ${e.hidden ? 'checked' : ''}> ซ่อน HP/AC</label>
      <label class="row"><input type="checkbox" data-e="${i}" data-f="roll" ${e.roll ? 'checked' : ''}> ทอย HP</label>
      ${e.roll ? `<button data-rr="${i}" title="ทอยใหม่">🎲 ${esc(e.hp.join(', '))}</button>` : ''}</div></div>
      <button data-sb="${esc(e.key)}" aria-label="ดู Stat">👁</button><button data-erm="${i}" aria-label="ลบ">✕</button></div>`;
  });
  $('#encList').innerHTML = rows.length ? rows.join('') : '<p class="muted">ยังไม่มีมอน กด + ที่รายชื่อมอนเพื่อเพิ่ม</p>';
  renderAvrae(); calc(); renderSaved();
}
$('#encList').addEventListener('change', e => {
  const t = e.target; if (t.dataset.e == null) return; const row = state.enc[t.dataset.e];
  if (t.dataset.f === 'count') { row.count = Math.max(1, Math.min(30, +t.value || 1)); if (row.roll) rerollHp(row); }
  else if (t.type === 'checkbox') { row[t.dataset.f] = t.checked; if (t.dataset.f === 'roll' && t.checked) rerollHp(row); }
  else row[t.dataset.f] = t.value.trim();
  save(); setTimeout(renderEnc);
});
$('#encList').addEventListener('click', e => {
  const r = e.target.closest('[data-erm]'); if (r) { state.enc.splice(+r.dataset.erm, 1); save(); renderEnc(); }
  const rr = e.target.closest('[data-rr]'); if (rr) { rerollHp(state.enc[+rr.dataset.rr]); save(); renderEnc(); }
});
['#optBegin', '#optMulti'].forEach(s => { $(s).checked = ls.get(s, s === '#optBegin'); $(s).onchange = () => { ls.set(s, $(s).checked); renderAvrae(); }; });
$('#clearEnc').onclick = () => { state.enc = []; save(); renderEnc(); };

function renderAvrae() {
  const blocks = [];
  if ($('#optBegin').checked) blocks.push({ title: 'เริ่ม Combat', lines: ['!i begin'] });
  for (const e of state.enc) {
    const m = byKey.get(e.key); if (!m) continue;
    const r = buildCommands(m, { count: e.count, name: e.name, hidden: e.hidden, rolledHp: e.roll ? e.hp : null });
    blocks.push({ title: `${e.count}× ${e.name || m.name}`, lines: r.lines });
  }
  if (!state.enc.length) { $('#avrae').innerHTML = ''; return; }
  let html = '<h3>คำสั่ง Avrae</h3>';
  let id = 0;
  if ($('#optMulti').checked) {
    const chunks = chunkMultiline(blocks.flatMap(b => b.lines));
    html += `<p class="muted">ต้องมี alias <code>!multiline</code> ในเซิร์ฟเวอร์ · ${chunks.length} ข้อความ (ข้อความละไม่เกิน 2,000 ตัวอักษร)</p>`;
    html += chunks.map(c => `<div class="cmd"><button data-copy="av${id}">ก๊อป</button><pre id="av${id++}">${esc(c)}</pre></div>`).join('');
  } else {
    html += '<p class="muted">Avrae รันได้ 1 คำสั่งต่อ 1 ข้อความ ก๊อปทีละบรรทัด หรือเปิด "รวมเป็น !multiline"</p>';
    html += blocks.map(b => `<p style="margin:12px 0 0"><b>${esc(b.title)}</b></p>` + b.lines.map(l => `<div class="cmd"><button data-copy="av${id}">ก๊อป</button><pre id="av${id++}">${esc(l)}</pre></div>`).join('')).join('');
  }
  html += '<p class="muted">การโจมตีถูกใส่เป็น effect ตั้งชื่อตามท่า ใช้ <code>!i a "ชื่อท่า" -t เป้า</code> ท่าที่ต้องทอย Save จะลง Damage เต็มให้ DM ลดครึ่งเองเมื่อเป้าผ่าน</p>';
  $('#avrae').innerHTML = html;
}

/* ---------- บันทึก Encounter ---------- */
function renderSaved() {
  $('#savedEnc').innerHTML = '<option value="">เปิดที่บันทึกไว้…</option>' + Object.keys(state.saved).map(k => `<option>${esc(k)}</option>`).join('') + (Object.keys(state.saved).length ? '<option value="@del">— ลบที่เลือกล่าสุด —</option>' : '');
}
let lastLoaded = '';
$('#saveEnc').onclick = () => { const n = $('#encName').value.trim() || `Encounter ${Object.keys(state.saved).length + 1}`; state.saved[n] = { party: state.party, enc: state.enc }; $('#encName').value = n; save(); renderSaved(); };
$('#savedEnc').onchange = e => {
  const v = e.target.value;
  if (v === '@del') { if (lastLoaded) { delete state.saved[lastLoaded]; lastLoaded = ''; save(); } renderSaved(); return; }
  const s = state.saved[v]; if (!s) return;
  lastLoaded = v; state.party = structuredClone(s.party); state.enc = structuredClone(s.enc); $('#encName').value = v; save(); renderParty(); renderEnc();
};


/* ---------- สุ่ม Encounter ---------- */
const regCfg = () => { const o = ls.get('regions', {}); return REGIONS.map(r => ({ ...r, env: o[r.id] || r.env })); };
const rState = { types: ls.get('rtypes', {}), last: null };
function fillRegionSelect() {
  const cur = $('#rRegion').value || ls.get('rregion', 'automarath');
  const groups = [...new Set(REGIONS.map(r => r.group))];
  $('#rRegion').innerHTML = groups.map(g => `<optgroup label="${esc(g === 'Ruunkai' ? 'Novia · สมาพันธ์ Ruunkai' : g)}">${REGIONS.filter(r => r.group === g).map(r => `<option value="${r.id}">${esc(r.name)}</option>`).join('')}</optgroup>`).join('');
  $('#rRegion').value = cur;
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
  const types = [...new Set(regionPool(B.list, reg, { officialOnly: $('#rOfficial').checked }).map(baseType).filter(Boolean))].sort();
  $('#rTypes').innerHTML = types.map(t => `<button class="chip ${rState.types[t] === 1 ? 'on' : rState.types[t] === 2 ? 'off' : ''}" data-rt="${esc(t)}">${esc(t)}</button>`).join('') || '<span class="muted">—</span>';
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
  if (!L) { $('#rOut').innerHTML = '<h2>ผลสุ่ม</h2><p class="warn">ไม่มีมอนที่เข้าเงื่อนไข ลองปลดตัวกรองประเภท เพิ่มภูมิประเทศในตั้งค่าถิ่น หรือเปิด Homebrew เพิ่มที่หน้าแหล่งข้อมูล</p>'; return; }
  const { res, scene, diff } = L; const names = ['Low', 'Moderate', 'High'];
  const { bud } = partyInfo();
  $('#rOut').innerHTML = `<h2>${esc(L.reg.name)}</h2><p class="muted">${esc(L.reg.hook)}</p>
    <dl class="scene"><dt>สถานการณ์</dt><dd>${esc(scene.situation)} <button data-rs="situation" title="สุ่มใหม่">🎲</button></dd>
    <dt>เวลา</dt><dd>${esc(scene.time)} <button data-rs="time" title="สุ่มใหม่">🎲</button></dd>
    <dt>อากาศ</dt><dd>${esc(scene.weather)} <button data-rs="weather" title="สุ่มใหม่">🎲</button></dd></dl>
    <p class="muted">ผลของอากาศเป็นข้อเสนอให้ DM เลือกใช้ ไม่ใช่กฎบังคับ</p>
    <div>${res.groups.map(g => `<div class="mrow"><div><span class="n" data-sb="${esc(keyOf(g.m))}">${g.count}× ${esc(g.m.name)}</span><div class="s">${esc(typeOf(g.m))} · ${esc(srcName[g.m._from] || g.m.source)}</div></div><div class="s" style="text-align:right">CR ${esc(crStr(g.m))}<br>${fmt(xpOf(g.m) * g.count)} XP</div><span></span></div>`).join('')}</div>
    <p><b>${fmt(res.total)} XP</b> / งบ ${names[diff]} ${fmt(bud[diff])} XP ${res.inRange ? '' : '<span class="warn">· หามอนให้ลงช่วงนี้พอดีไม่ได้ ใช้ผลที่ใกล้ที่สุด</span>'}</p>
    <div class="row"><button id="rUse" class="pri">ใช้ Encounter นี้ → คำสั่ง Avrae</button><button id="rAgain">สุ่มมอนใหม่</button></div>`;
}
$('#rOut').addEventListener('click', e => {
  const L = rState.last; if (!L) return;
  const rs = e.target.closest('[data-rs]');
  if (rs) { const k = rs.dataset.rs; L.scene[k] = rollScene(L.reg)[k]; renderRandOut(); return; }
  if (e.target.id === 'rAgain') { $('#rGo').click(); return; }
  if (e.target.id === 'rUse') {
    state.enc = L.res.groups.map(g => ({ key: keyOf(g.m), count: g.count, name: '', hidden: true, roll: false, hp: [] }));
    $('#encName').value = `${L.reg.name.split(' (')[0]} · ${L.scene.time}`;
    save(); renderEnc(); show('enc');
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
  o[b.dataset.reg] = [...env]; ls.set('regions', o); renderRegionCfg(); renderRandPanel();
});
$('#rReset').onclick = () => { ls.set('regions', {}); renderRegionCfg(); renderRandPanel(); };

/* ---------- Initiative tracker ---------- */
const uid = () => Math.random().toString(36).slice(2, 9);
$('#toTracker').onclick = () => {
  for (const e of state.enc) {
    const m = byKey.get(e.key); if (!m) continue; const im = initMod(m);
    for (let i = 0; i < e.count; i++) state.trk.list.push({ id: uid(), name: (e.name || m.name) + (e.count > 1 ? ' ' + (i + 1) : ''), init: null, mod: im.mod, adv: im.adv, ac: acOf(m), hp: e.roll ? e.hp[i] : hpOf(m), max: e.roll ? e.hp[i] : hpOf(m), thp: 0, conds: [], mon: true });
  }
  save(); show('init');
};
const d20 = () => 1 + Math.floor(Math.random() * 20);
$('#tAdd').onclick = () => {
  const name = $('#tName').value.trim(); if (!name) return;
  const hp = +$('#tHp').value || 0;
  state.trk.list.push({ id: uid(), name, init: $('#tInit').value === '' ? null : +$('#tInit').value, mod: 0, ac: +$('#tAc').value || '', hp, max: hp, thp: 0, conds: [] });
  ['#tName', '#tInit', '#tHp', '#tAc'].forEach(s => $(s).value = ''); save(); renderTrk();
};
$('#tRoll').onclick = () => { for (const c of state.trk.list) if (c.mon && c.init == null) c.init = (c.adv ? Math.max(d20(), d20()) : d20()) + c.mod; save(); renderTrk(); };
const order = () => [...state.trk.list].sort((a, b) => (b.init ?? -99) - (a.init ?? -99) || b.mod - a.mod);
$('#tNext').onclick = () => { const n = state.trk.list.length; if (!n) return; state.trk.turn++; if (state.trk.turn >= n) { state.trk.turn = 0; state.trk.round++; } save(); renderTrk(); };
$('#tPrev').onclick = () => { const n = state.trk.list.length; if (!n) return; state.trk.turn--; if (state.trk.turn < 0) { state.trk.turn = n - 1; state.trk.round = Math.max(1, state.trk.round - 1); } save(); renderTrk(); };
$('#tClear').onclick = () => { state.trk = { list: [], turn: 0, round: 1 }; save(); renderTrk(); };
let condNames = ['Blinded', 'Charmed', 'Deafened', 'Exhaustion', 'Frightened', 'Grappled', 'Incapacitated', 'Invisible', 'Paralyzed', 'Petrified', 'Poisoned', 'Prone', 'Restrained', 'Stunned', 'Unconscious', 'Concentrating'];
function renderTrk() {
  const o = order();
  $('#round').textContent = 'รอบ ' + state.trk.round;
  $('#tBody').innerHTML = o.map((c, i) => {
    const pct = c.max ? Math.max(0, Math.min(100, c.hp / c.max * 100)) : 0;
    return `<tr class="${i === state.trk.turn ? 'cur' : ''} ${c.max && c.hp <= 0 ? 'down' : ''}">
    <td><input type="number" value="${c.init ?? ''}" data-t="${c.id}" data-f="init" style="width:4em" aria-label="Init"></td>
    <td><b>${esc(c.name)}</b>${c.mon ? ` <span class="muted">(${sgn(c.mod)})</span>` : ''}</td><td>${esc(c.ac)}</td>
    <td>${c.max ? `${c.hp}/${c.max}${c.thp ? ` <span class="tag">+${c.thp} temp</span>` : ''}<div class="hpbar"><i style="width:${pct}%"></i></div>` : '—'}</td>
    <td><div class="row" style="flex-wrap:nowrap"><input type="number" min="0" data-hpv="${c.id}" style="width:4em" aria-label="จำนวน"><button data-hp="${c.id}" data-op="-">−</button><button data-hp="${c.id}" data-op="+">+</button><button data-hp="${c.id}" data-op="t">T</button></div></td>
    <td>${c.conds.map((x, j) => `<span class="cond" data-cr="${c.id}" data-j="${j}">${esc(x)} ✕</span>`).join('')}
      <select data-ca="${c.id}" aria-label="เพิ่ม Condition"><option value="">+</option>${condNames.map(x => `<option>${esc(x)}</option>`).join('')}</select></td>
    <td><button data-tdel="${c.id}" aria-label="ลบ">✕</button></td></tr>`;
  }).join('') || '<tr><td colspan="7" class="muted">ยังว่าง เพิ่ม Player ด้านบน หรือกด "ส่งไป Initiative" จากหน้า Encounter</td></tr>';
}
const tfind = id => state.trk.list.find(c => c.id === id);
$('#tBody').addEventListener('change', e => {
  const t = e.target;
  if (t.dataset.t) { tfind(t.dataset.t).init = t.value === '' ? null : +t.value; }
  else if (t.dataset.ca && t.value) { tfind(t.dataset.ca).conds.push(t.value); }
  else return;
  save(); setTimeout(renderTrk);
});
$('#tBody').addEventListener('click', e => {
  const h = e.target.closest('[data-hp]');
  if (h) {
    const c = tfind(h.dataset.hp); const v = +document.querySelector(`[data-hpv="${h.dataset.hp}"]`).value || 0;
    if (h.dataset.op === '-') { const a = Math.min(c.thp, v); c.thp -= a; c.hp -= v - a; }
    else if (h.dataset.op === '+') c.hp = Math.min(c.max, c.hp + v);
    else c.thp = Math.max(c.thp, v);
  }
  const r = e.target.closest('[data-cr]'); if (r) tfind(r.dataset.cr).conds.splice(+r.dataset.j, 1);
  const d = e.target.closest('[data-tdel]'); if (d) { state.trk.list = state.trk.list.filter(c => c.id !== d.dataset.tdel); state.trk.turn = Math.min(state.trk.turn, Math.max(0, state.trk.list.length - 1)); }
  if (h || r || d) { save(); renderTrk(); }
});

/* ---------- กฎด่วน ---------- */
let rulesData = null;
async function loadRules() {
  $('#rulesBox').innerHTML = rulesStatic() + '<div class="card muted" id="rulesLoading">กำลังโหลด Condition และ Action…</div>';
  try {
    rulesData = rulesData || await Promise.all([getJSON(SRC + 'conditionsdiseases.json'), getJSON(SRC + 'actions.json'), getJSON(SRC + 'variantrules.json')]);
    const [cd, ac, vr] = rulesData;
    const conds = cd.condition.filter(c => c.source === 'XPHB'), acts = ac.action.filter(a => a.source === 'XPHB'), gl = vr.variantrule.filter(v => v.source === 'XPHB');
    $('#rulesBox').innerHTML = rulesStatic() + rulesFromData(conds, acts, gl);
  } catch (e) { $('#rulesLoading').textContent = 'โหลดไม่สำเร็จ: ' + e.message; }
}

/* ---------- ค้นหา ---------- */
const cache = {};
async function dataset(kind) {
  if (cache[kind]) return cache[kind];
  $('#fnote').textContent = 'กำลังโหลดข้อมูล…';
  if (kind === 'spell') {
    const idx = await getJSON(SRC + 'spells/index.json');
    const files = await Promise.all(Object.values(idx).map(f => getJSON(SRC + 'spells/' + f).catch(() => ({ spell: [] }))));
    const all = files.flatMap(f => f.spell || []);
    const newer = new Set(all.filter(s => s.source === 'XPHB').map(s => s.name.toLowerCase()));
    cache.spell = all.filter(s => s.source === 'XPHB' || !newer.has(s.name.toLowerCase()) || s.source !== 'PHB')
      .map(s => ({ name: s.name, sub: `Level ${s.level || 'Cantrip'} · ${s.source}`, text: () => entriesText(s.entries) + (s.entriesHigherLevel ? '\n' + entriesText(s.entriesHigherLevel) : '') }));
  } else if (kind === 'item') {
    const d = await getJSON(SRC + 'items.json');
    cache.item = d.item.filter(i => i.rarity && i.rarity !== 'none').map(i => ({ name: i.name, sub: `${i.rarity}${i.reqAttune ? ' · Attunement' : ''} · ${i.source}`, text: () => entriesText(i.entries), raw: i }));
  } else if (kind === 'cond') {
    const d = rulesData ? rulesData[0] : await getJSON(SRC + 'conditionsdiseases.json');
    cache.cond = [...d.condition, ...(d.disease || []), ...(d.status || [])].filter(c => c.source === 'XPHB' || c.source === 'XDMG').map(c => ({ name: c.name, sub: c.source, text: () => entriesText(c.entries) }));
  } else if (kind === 'monster') {
    return B.list.map(m => ({ name: m.name, sub: `CR ${crStr(m)} · ${srcName[m._from] || m.source}`, key: keyOf(m) }));
  }
  $('#fnote').textContent = '';
  return cache[kind];
}
let fTimer;
async function find() {
  const q = $('#fq').value.trim().toLowerCase(), kind = $('#fkind').value;
  const ds = await dataset(kind);
  const res = ds.filter(x => !q || x.name.toLowerCase().includes(q)).slice(0, 60);
  $('#fnote').textContent = `${res.length}${res.length === 60 ? '+' : ''} รายการ`;
  $('#fres').innerHTML = res.map((x, i) => x.key ? `<div class="fr"><span class="n" data-sb="${esc(x.key)}" style="cursor:pointer;font-weight:600">${esc(x.name)}</span> <span class="muted">${esc(x.sub)}</span></div>`
    : `<details class="fr" data-fi="${i}"><summary><b>${esc(x.name)}</b> <span class="muted">${esc(x.sub)}</span></summary><div></div></details>`).join('');
  $$('#fres details').forEach(d => d.addEventListener('toggle', () => { if (d.open && !d.lastChild.textContent) d.lastChild.textContent = res[+d.dataset.fi].text(); }, { once: false }));
}
$('#fq').addEventListener('input', () => { clearTimeout(fTimer); fTimer = setTimeout(find, 200); });
$('#fkind').onchange = find;

/* ---------- สุ่มรางวัล ---------- */
const RAR = ['common', 'uncommon', 'rare', 'very rare', 'legendary'];
$('#lTier').innerHTML = TIERS.map((t, i) => `<option value="${i}">${t.tier} · Lv ${t.lv}</option>`).join('');
$('#lRoll').onclick = async () => {
  const t = TIERS[+$('#lTier').value];
  const gp = Math.round((t.min + Math.random() * (t.max - t.min)) / 10) * 10;
  const items = (await dataset('item')).map(x => x.raw).filter(i => ['XDMG', 'TCE', 'FTD'].includes(i.source) && RAR.includes(i.rarity)
    && !i.sentient && !/^(Manual of (Bodily Health|Gainful Exercise|Quickness of Action)|Tome of (Clear Thought|Leadership and Influence|Understanding)|Deck of Many Things)$/i.test(i.name));
  const cap = RAR.indexOf(t.rarity.toLowerCase());
  const pickFrom = f => { const a = items.filter(f); return a[Math.floor(Math.random() * a.length)]; };
  const isCons = i => ['P', 'SC'].includes(String(i.type || '').split('|')[0]);
  const out = [pickFrom(i => RAR.indexOf(i.rarity) === cap && !isCons(i)), pickFrom(i => RAR.indexOf(i.rarity) < cap && RAR.indexOf(i.rarity) >= Math.max(0, cap - 2) && !isCons(i)),
    pickFrom(i => RAR.indexOf(i.rarity) <= cap && isCons(i)), pickFrom(i => RAR.indexOf(i.rarity) <= cap && isCons(i))].filter(Boolean);
  $('#lOut').innerHTML = `<p class="big">${fmt(gp)} GP</p><p class="muted">รวมทั้ง Party หลังสมาคมหัก 10% แล้ว แบ่งเท่ากัน</p><ul>${out.map((i, k) => `<li><b>${esc(i.name)}</b> <span class="muted">${esc(i.rarity)}${i.reqAttune ? ' · Attunement' : ''} · ${esc(i.source)}${k === 0 ? ' · ระดับเพดาน (1 ชิ้น/Session)' : isCons(i) ? ' · Consumable' : ''}</span></li>`).join('')}</ul><p class="muted">ตัวเลือกให้ DM ปรับตามเนื้อเรื่อง ไม่ต้องแจกครบ</p>`;
};

/* ---------- NPC + ลูกเต๋า ---------- */
$('#nRoll').onclick = () => { $('#nOut').innerHTML = npcNames($('#nStyle').value).map(n => `<div>${esc(n)}</div>`).join(''); };
$('#dRoll').onclick = () => { const r = rollDice($('#dExpr').value); $('#dOut').textContent = r == null ? 'รูปแบบไม่ถูก' : r; };
$('#dExpr').addEventListener('keydown', e => { if (e.key === 'Enter') $('#dRoll').click(); });

/* ---------- เริ่ม ---------- */
renderParty(); renderEnc(); renderTrk();
const start = (location.hash || '#enc').slice(1);
show(VIEWS[start] ? start : 'enc');
boot();
}
