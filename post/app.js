// ย้ายมาจาก dm.html ของ Character Builder (27 ธ.ค. 2026) การ์ดและแท็กใช้โค้ดเดียวกับ card.html ของ Builder จึงโหลดจากที่นั่น
import { gate } from '../js/shell.js?v=3';
const BUILDER = new URL('../../Halcyon-Chronicle-Character-Builder/', location.href).href, app = document.getElementById('app');
const $ = (s) => document.querySelector(s);
const idOf = (u) => (String(u).match(/\/d\/([\w-]{20,})/) || String(u).match(/^([\w-]{20,})$/) || [])[1];
const cell = async (id, a1) => {
  const r = await fetch(`https://docs.google.com/spreadsheets/d/${id}/gviz/tq?tqx=out:csv&headers=0&sheet=v2.1&range=${a1}`);
  if (!r.ok) throw new Error('http ' + r.status);
  const t = await r.text(); if (/<html/i.test(t)) throw new Error('private');
  return t.trim().replace(/^"|"$/g, '').replace(/""/g, '"').trim();
};
const classOnly = (s) => s.split('/').map((x) => x.trim().replace(/\s+\d+$/, '')).filter(Boolean).join(' / ');

if (await gate(app, 'เปิดโพสต์ให้ตัวละคร')) {
  const [{ CONFIG }, { headerEmbed, playerLine, forumTags }] = await Promise.all([import(BUILDER + 'js/config.js'), import(BUILDER + 'js/header.js')]);
  app.replaceChildren($('#page').content.cloneNode(true));
  let last = null, turn = 0;
  const build = (v, url) => [`**Class:** ${classOnly(v.T5)}`, `**[Character Sheet](${url})**`, `**Background:** ${v.AJ11}`, `**Gender:** ${v.C150}`, `**Race:** ${v.T7}`, `**Age:** ${v.C148}`, playerLine($('#player').value, v.AE5)].join('\n');
  const fillTally = () => {
    if (!last) return;
    const f = $('#tallyForm'), img = $('#img').value.trim(), set = (n, v) => { f.querySelector(`input[name="${n}"]`).value = v; }; f.setAttribute('action', CONFIG.loreUrl);
    set('name', last.v.C6); set('content', playerLine($('#player').value, last.v.AE5)); set('embed', JSON.stringify(headerEmbed(img ? { ...last.v, C176: img } : last.v, last.id)));
    set('tags', forumTags(last.v).join(',')); set('cardUrl', `${BUILDER}card.html?s=${last.id}`); // ลิงก์ให้ผู้เล่นอัปเดตการ์ดเอง
    $('#tallyBtn').disabled = !CONFIG.loreUrl;
  };
  const clear = () => { last = null; turn++; $('#tallyBtn').disabled = true; $('#title').value = $('#out').value = $('#st').textContent = ''; };
  $('#url').oninput = clear; // เปลี่ยนลิงก์แล้วต้องอ่านใหม่ กันโพสต์ตัวละครตัวก่อน
  $('#go').onclick = async () => {
    const id = idOf($('#url').value.trim()); clear(); const n = turn;
    if (!id) { $('#st').textContent = 'ลิงก์ไม่ถูกต้อง'; return; }
    $('#st').textContent = 'กำลังอ่าน Sheet…';
    try {
      const keys = ['C6', 'T5', 'T7', 'AJ11', 'C148', 'C150', 'AE5', 'F148', 'I148', 'L148', 'F150', 'I150', 'L150', 'C176', 'I176'], vals = await Promise.all(keys.map((k) => cell(id, k))); if (n !== turn) return;
      const v = Object.fromEntries(keys.map((k, i) => [k, vals[i]])); last = { v, id, url: `https://docs.google.com/spreadsheets/d/${id}/edit?gid=359784640#gid=359784640` };
      $('#title').value = v.C6; $('#out').value = build(v, last.url); fillTally(); $('#st').textContent = `อ่าน ${v.C6 || 'Sheet'} แล้ว กดให้ Tally สร้างโพสต์ได้เลย`;
    } catch { if (n === turn) $('#st').textContent = 'อ่าน Sheet ไม่ได้ ตรวจว่า Sheet แชร์เป็น Anyone with the link (Viewer) แล้ว'; }
  };
  $('#player').oninput = () => { if (last) { $('#out').value = build(last.v, last.url); fillTally(); } };
  $('#img').oninput = fillTally;
  const copy = (sel, b) => navigator.clipboard.writeText($(sel).value).then(() => { const o = b.textContent; b.textContent = '✔ คัดลอกแล้ว'; setTimeout(() => { b.textContent = o; }, 1500); });
  $('#copy').onclick = (e) => copy('#out', e.target); $('#copyTitle').onclick = (e) => copy('#title', e.target);
}
