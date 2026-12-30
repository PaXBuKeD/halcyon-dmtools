// เปิดโพสต์ให้ตัวละครใหม่: Worker ของ halcyon-desk ตรวจ role แล้วโพสต์และลงทะเบียนเอง (worker/card.js) หน้านี้ส่งแค่ลิงก์กับผู้เล่น
import { gate, esc, stash, unstash, relogin } from '../js/shell.js?v=10';
const DESK = new URL('../../halcyon-desk/', location.href).href, app = document.getElementById('app'), $ = i => document.getElementById(i);
if (await gate(app, 'เปิดโพสต์ให้ตัวละคร')) {
  const [{ call }, { cardLook }] = await Promise.all([import(DESK + 'js/api.js'), import(DESK + 'js/cardview.js')]);
  app.replaceChildren($('page').content.cloneNode(true));
  let info = null, busy = false, turn = 0;
  const say = (t, bad) => { $('st').textContent = t; $('st').style.color = bad ? 'var(--bad)' : ''; }, base = () => ({ link: $('url').value.trim(), img: $('img').value.trim() });
  const clear = () => { turn++; info = null; $('next').hidden = true; $('done').textContent = ''; say(''); };
  $('url').oninput = $('img').oninput = clear; // เปลี่ยนลิงก์แล้วต้องอ่านใหม่ กันโพสต์ตัวละครตัวก่อน
  const pick = () => { const p = info.players.find(x => x.uid === $('who').value); $('new').hidden = !!p; $('uid').value = p ? p.uid : $('who').value === 'new' ? info.uid : ''; $('player').value = p ? p.player : ''; $('send').disabled = !$('who').value; };
  const FORM = ['url', 'img', 'who', 'uid', 'player'], expired = el => { stash('post', Object.fromEntries(FORM.map(i => [i, $(i).value]))); relogin(el); el.style.color = ''; };
  $('go').onclick = async () => {
    if (busy) return; clear(); const n = turn; say('กำลังอ่าน Sheet…');
    try {
      const x = await call('POST', '/posts', { ...base(), look: true }); if (n !== turn) return; info = x;
      const known = x.players.some(p => p.uid === x.uid); $('look').innerHTML = cardLook(x.embed);
      $('who').innerHTML = `<option value="">— เลือกผู้เล่น —</option>${x.players.sort((a, b) => a.player.localeCompare(b.player)).map(p => `<option value="${esc(p.uid)}">${esc(p.player)}</option>`).join('')}<option value="new">ผู้เล่นใหม่ (ยังไม่มีตัวละครในทะเบียน)</option>`;
      $('who').value = known ? x.uid : x.uid ? 'new' : ''; pick(); $('next').hidden = false;
      say(`อ่าน ${x.name} แล้ว ${known ? 'เลือกผู้เล่นให้จากบัญชีที่สร้าง Sheet ตรวจอีกครั้งก่อนเปิดโพสต์' : 'เลือกผู้เล่นแล้วเปิดโพสต์ได้เลย'}${x.is21 ? '' : ' (Sheet นี้ไม่ใช่ GSheet 2.1)'}`);
    } catch (e) { if (n !== turn) return; if (e.code === 'login') expired($('st')); else say(e.message, true); }
  };
  const send = async thread => {
    if (busy || !info) return; busy = true; const b = { ...base(), uid: $('uid').value.trim(), player: $('player').value.trim(), ...(thread ? { thread } : {}) }; $('send').disabled = true; $('done').textContent = 'กำลังเปิดโพสต์…';
    for (const i of ['url', 'img', 'who', 'uid', 'player', 'go']) $(i).disabled = true;
    try {
      const x = await call('POST', '/posts', b);
      $('done').innerHTML = `✓ เปิดโพสต์ให้ ${esc(x.name)} แล้ว <a href="${esc(x.url)}" target="_blank" rel="noopener">เปิดใน Discord</a>${x.links ? '' : '<br>⚠ ยังไม่ได้ใส่ลิงก์บนหัวโพสต์ ให้ผู้เล่นกด "แก้ไขหัวโพสต์และลิงก์ Sheet" ใน Halcyon Desk'}${x.saved ? '<br>เพิ่มลงทะเบียนแล้ว' : '<br>⚠ ลงทะเบียนใน Notion ไม่สำเร็จ <button id="again">ลงทะเบียนอีกครั้ง</button>'}`;
      if (x.saved) $('next').hidden = true; else $('again').onclick = () => { busy = false; send(x.thread); };
    } catch (e) {
      if (e.code === 'login') { expired($('done')); $('send').disabled = false; } else {
      const unsure = ['post_unsure', 'network'].includes(e.code); $('done').textContent = '✕ ' + (unsure ? 'ไม่ได้รับคำตอบ อาจเปิดโพสต์ไปแล้ว ดูใน forum ตัวละครก่อนกดอีกครั้ง' : e.message);
      $('send').disabled = false; if (thread) { const a = document.createElement('button'); a.textContent = 'ลงทะเบียนอีกครั้ง'; a.onclick = () => send(thread); $('done').append(' ', a); $('send').disabled = true; } }
    }
    busy = false; for (const i of ['url', 'img', 'who', 'uid', 'player', 'go']) $(i).disabled = false;
  };
  $('who').onchange = pick; $('send').onclick = () => send();
  const old = unstash('post'); if (old?.url) { $('url').value = old.url; $('img').value = old.img; await $('go').onclick(); if (info && old.who) { $('who').value = old.who; pick(); if (old.who === 'new') { $('uid').value = old.uid; $('player').value = old.player; } } } // กลับมาจากล็อกอินใหม่
}
