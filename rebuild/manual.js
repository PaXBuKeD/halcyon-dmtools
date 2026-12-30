// บันทึก Rebuild ที่ DM ตรวจใน Ticket แล้ว: นับสิทธิ์เดือนนี้ แก้การ์ดกับทะเบียน และให้ Tally โพสต์ ไม่เขียน Sheet (manualRebuild ใน worker/worker.js ของ halcyon-desk)
import { esc, stash, unstash, relogin } from '../js/shell.js?v=10';
const D03 = 'https://app.notion.com/p/429924cae7f881a99acef210f9908815', sum = t => (String(t).match(/\d+/g) || []).reduce((n, x) => n + +x, 0);
const day = t => new Date(t).toLocaleDateString('th-TH', { day: 'numeric', month: 'short', timeZone: 'Asia/Bangkok' });
export async function manual(app, load, still, me, desk) {
  const [{ call }, { rebuildText }, { plain }, { postBox }] = await Promise.all([load('api'), load('rebuildtext'), load('trade'), load('postbox')]), { list } = await call('GET', '/chars'); if (!still()) return;
  const chars = list.filter(c => c.thread && !c.clash).sort((a, b) => a.name.localeCompare(b.name)); let info = null, busy = false, turn = 0, last = null;
  document.title = 'บันทึก Rebuild · Halcyon DM';
  app.innerHTML = `<p class="back"><a href="#/">◀ คำขอทั้งหมด</a></p><h1>บันทึก Rebuild ที่ตรวจแล้ว</h1><p>ใช้กับ Rebuild ที่ผู้เล่นส่งใน Ticket ตรวจตาม <a href="${D03}" target="_blank" rel="noopener">เช็กลิสต์ใน D03</a> ให้ผ่านก่อน แล้วค่อยบันทึกที่นี่ เว็บไม่แก้ Sheet</p>
  <section class="link mr"><label>ตัวละคร<select id="mc"><option value="">— เลือกตัวละคร —</option>${chars.map(c => `<option value="${esc(c.thread)}">${esc(c.name)} (${esc(c.player)})</option>`).join('')}</select></label>
  <label>ลิงก์ Sheet ใหม่<small>เว้นว่างไว้ถ้าแก้ใน Sheet เดิม</small><input id="ml" type="url" placeholder="https://docs.google.com/spreadsheets/d/..."></label><p><button id="mv">อ่าน Sheet</button></p><p id="ms" role="status"></p></section>
  <div id="mn" hidden><section class="link mr"><div class="pair"><label>Class เดิม<input id="mf" maxlength="200"></label><label>Class ใหม่<input id="mt" maxlength="200"></label></div><p class="wrn" id="mw"></p>
  <label>สิ่งที่เปลี่ยน<small>บรรทัดละเรื่อง Tally จะโพสต์ลง thread ของตัวละคร</small><textarea id="mo" rows="5" maxlength="1500" placeholder="Species: Human เป็น Elf&#10;Feat: Alert เป็น Lucky&#10;คืน Spellbook"></textarea></label>
  <div id="mu"></div>
  <label class="tick"><input type="checkbox" id="mk"><span>มีสำเนา Sheet เดิม และตรวจตาม D03 ผ่านแล้ว</span></label></section>
  <h2>โพสต์ของ Tally</h2><div id="mp"></div><p><button class="main" id="mg" disabled>บันทึกและให้ Tally โพสต์</button></p><p id="me" class="err" role="alert"></p></div>`;
  const $ = i => document.getElementById(i), say = (t, bad) => { $('ms').textContent = t; $('ms').className = bad ? 'err' : ''; }, val = i => $(i)?.value.trim() || '';
  const ready = () => info && !info.wait && val('mf') && val('mt') && val('mo') && $('mk').checked && (!info.used || ($('mx').checked && val('my')));
  const draw = () => {
    if (!info) return; const a = sum(val('mf')), b = sum(val('mt')); $('mg').disabled = busy || !ready();
    $('mw').textContent = a && b && a !== b ? `⚠ Level ไม่เท่ากัน (${a} กับ ${b}) Rebuild ต้องอยู่ Level เดิม ตรวจอีกครั้ง ถ้าทะเบียนยังเป็น Level เก่า แก้ช่อง Class เดิมให้ถูก` : '';
    $('mp').innerHTML = postBox.look(rebuildText({ name: info.name, rows: val('mf') === val('mt') ? [] : [['Class', val('mf'), val('mt')]], note: val('mo'), dm: me.name }, plain));
  };
  const reset = () => { turn++; info = null; $('mn').hidden = true; say(''); };
  const FORM = ['mc', 'ml', 'mf', 'mt', 'mo', 'my'], expired = el => { stash('rebuild', { ...Object.fromEntries(FORM.map(i => [i, $(i)?.value || ''])), waive: !!$('mx')?.checked, open: !$('mn').hidden }); relogin(el); };
  const read = async () => {
    reset(); if (!val('mc')) return say('เลือกตัวละครก่อน', true); const n = turn; say('กำลังอ่าน Sheet…');
    try {
      const x = await call('POST', '/rebuilds', { thread: val('mc'), link: val('ml'), look: true }); if (n !== turn || !still()) return;
      if (x.wait) { const l = document.createElement('a'); l.href = `#/c/${val('mc')}`; l.textContent = 'เปิดคำขอ'; say('ตัวละครนี้มีคำขอจากเว็บรอตรวจอยู่ ตัดสินคำขอนั้นก่อน ', true); return $('ms').append(l); }
      info = x; $('mf').value = x.from; $('mt').value = x.to; $('mk').checked = false; $('me').textContent = '';
      $('mu').innerHTML = x.used ? `<label class="tick"><input type="checkbox" id="mx"><span>ยกเว้นกฎเดือนละ 1 ครั้ง<small>เดือนนี้ Rebuild ไปแล้วเมื่อ ${day(x.used)}</small></span></label><label>เหตุผลที่ยกเว้น<small>จดใน Notion ไม่โพสต์</small><input id="my" maxlength="1500"></label>` : '';
      say(!x.card ? 'ตัวละครนี้ไม่มีลิงก์ Google Sheet ในทะเบียน พิมพ์ Class ใหม่เอง' : x.problem ? 'อ่าน Sheet เดิมไม่ได้ พิมพ์ Class ใหม่เอง หรือให้ผู้เล่นแชร์แบบ Anyone with the link แล้วอ่านอีกครั้ง' : `อ่าน Sheet ของ ${x.name} แล้ว${x.moved ? ' บันทึกแล้วการ์ดและทะเบียนจะเปลี่ยนเป็น Sheet ใหม่นี้' : ''}`); $('mn').hidden = false; draw();
    } catch (e) { if (!e.code) console.error(e); if (n !== turn) return; if (e.code === 'login') expired($('ms')); else say(e.message, true); }
  };
  $('mc').onchange = () => { $('ml').value = ''; $('mo').value = ''; val('mc') ? read() : reset(); }; $('ml').oninput = reset; $('mv').onclick = read; $('mn').oninput = $('mn').onchange = draw;
  $('mg').onclick = async () => {
    if (busy || !ready()) return; busy = true; $('mg').textContent = 'กำลังบันทึก…'; $('me').textContent = ''; const c = chars.find(x => x.thread === val('mc')), body = { thread: c.thread, link: val('ml'), from: val('mf'), to: val('mt'), note: val('mo'), waive: !!$('mx')?.checked, why: val('my') };
    const lock = on => app.querySelectorAll('input,select,textarea,#mv').forEach(e => { e.disabled = on; }); lock(true); draw();
    try {
      last = await call('POST', '/rebuilds', body); if (!still()) return; const show = () => { app.innerHTML = `<p class="back"><a href="#/">◀ คำขอทั้งหมด</a></p><section class="link okbox"><h2>✓ บันทึก Rebuild ของ ${esc(c.name)} แล้ว</h2>${last.card ? (last.card.ok ? `<p>✓ แก้หัวโพสต์แล้ว${last.card.saved ? ' ทะเบียนตรงกับ Sheet แล้ว' : ' <span class="wrn">แต่แก้ทะเบียนใน Notion ไม่ได้</span>'}</p>` : '') : '<p>ไม่มี Google Sheet จึงไม่ได้แก้การ์ด แก้ Class ในทะเบียนเอง</p>'}${last.card && !(last.card.ok && last.card.saved) ? `<p class="wrn">⚠ แก้หัวโพสต์ให้ครบที่ <a href="${esc(desk)}#/c/${esc(c.thread)}/card" target="_blank" rel="noopener">แก้ไขหัวโพสต์และลิงก์ Sheet</a>${body.link ? ' วางลิงก์ Sheet ใหม่ด้วย' : ''} ไม่ต้องบันทึก Rebuild ซ้ำ</p>` : ''}${postBox(last, c)}<p>บอกผู้เล่นให้พิมพ์ ${body.link ? '<code>!import</code> ตามด้วยลิงก์ Sheet ใหม่' : '<code>!update</code>'} และจด DM Point ของคุณ</p></section>`; };
      app.onclick = async e => { if (await postBox.click(e, last, app)) show(); }; show(); scrollTo(0, 0);
    } catch (e) { if (!e.code) console.error(e); busy = false; lock(false); $('mg').textContent = 'บันทึกและให้ Tally โพสต์'; draw(); if (e.code === 'login') expired($('me')); else $('me').textContent = e.code === 'network' ? 'ไม่ได้รับคำตอบ อาจบันทึกไปแล้ว ดูใน thread ของตัวละครก่อนกดอีกครั้ง' : e.message; }
  };
  const old = unstash('rebuild'); // กลับมาจากล็อกอินใหม่: กรอกคืนให้ ยกเว้นช่องยืนยันว่าตรวจแล้ว
  if (old && chars.some(c => c.thread === old.mc)) { $('mc').value = old.mc; $('ml').value = old.ml; await read(); if (still() && info) { if (old.open) { $('mf').value = old.mf; $('mt').value = old.mt; } $('mo').value = old.mo; if ($('mx')) { $('mx').checked = old.waive; $('my').value = old.my; } draw(); } }
}
