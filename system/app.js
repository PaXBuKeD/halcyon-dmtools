// ตรวจว่า Tally ต่อกับทุกระบบครบ และทดสอบเขียน Sheet (Worker ของ halcyon-desk เป็นคนตรวจ)
import { gate, esc, stash, unstash, relogin } from '../js/shell.js?v=10';
const DESK = new URL('../../halcyon-desk/', location.href).href, app = document.getElementById('app');
const NAME = { notion: 'ทะเบียนตัวละคร (Notion)', key: 'บัญชีบอทของ Google', sheets: 'Google Sheets API', drive: 'Google Drive API', rebuild: 'คำขอ Rebuild (Notion)', tally: 'Webhook ของ Tally (forum ตัวละคร)', tags: 'บอท Tally แก้ Tag ของโพสต์ตัวละคร', atlas: 'เมืองและสถานที่ของ Halcyon Atlas (Notion)', atlasNotes: 'โน้ตลับของ Halcyon Atlas (D1)', calendar: 'ปฏิทินวันว่าง DM (Google Sheet)', codex: 'สมุดบันทึก DM (D1 และเทพ ดินแดน ใน Notion)' };
const input = t => `<input name="link" type="url" required placeholder="ลิงก์ Google Sheets ของไฟล์ทดสอบ" aria-label="${t}">`;
async function check(call, MSG) {
  const box = document.getElementById('checks'); box.innerHTML = '<p class="muted">กำลังตรวจ…</p>';
  try { const r = await call('GET', '/setup'); box.innerHTML = `<ul class="checks">${Object.entries(r).map(([k, x]) => `<li class="${x.ok ? 'ok' : 'no'}"><b>${x.ok ? '✓' : '✕'} ${esc(NAME[k] || k)}</b><span>${esc(x.ok ? x.note : MSG[x.code] || 'ผิดพลาด ดู log ของ Worker')}</span></li>`).join('')}</ul>`; }
  catch (e) { if (e.code === 'login') return location.reload(); box.innerHTML = `<p role="alert">✕ ${esc(e.message)}</p>`; }
}
if (await gate(app, 'ตรวจระบบ')) {
  const [{ call, MSG }, { sheetId }] = await Promise.all([import(DESK + 'js/api.js'), import(DESK + 'js/sheet21.js')]);
  app.innerHTML = `<h1>ตรวจระบบ</h1><p class="muted">สถานะของระบบที่ Tally ใช้ใน Halcyon Desk, Character Builder และ Halcyon Atlas</p><div id="checks" aria-live="polite"></div><button id="again">ตรวจใหม่</button>
  <section class="card"><h2>ทดสอบเขียน</h2><p>ใช้กับไฟล์สำเนาที่ชื่อมีคำว่า TEST และแชร์ให้บัญชีบอทเป็น Editor แล้ว ระบบจะเพิ่ม DOWNTIME 1 อ่านกลับ แล้วคืนค่าเดิม</p><form id="tw">${input('ลิงก์ไฟล์ทดสอบ')}<button class="pri">ทดสอบเขียน</button></form><p id="twr" role="status"></p></section>
  <section class="card"><h2>เปิดไฟล์ทดสอบ</h2><p>เปิดใน Halcyon Desk เพื่อลอง Rest ร้านค้า และอัปเวล บันทึกลงไฟล์ TEST ได้จริง ไม่แตะตัวละครในทะเบียนและไม่โพสต์ลง Discord</p><form id="to">${input('ลิงก์ไฟล์ทดสอบที่จะเปิด')}<button class="pri">เปิด</button></form><p id="tor" role="status"></p></section>`;
  const $ = i => document.getElementById(i);
  $('again').onclick = () => check(call, MSG); check(call, MSG);
  $('to').onsubmit = e => { e.preventDefault(); const id = sheetId(e.target.link.value); $('tor').textContent = id ? '' : 'ลิงก์ Google Sheets ไม่ถูกต้อง'; if (id) window.open(`${DESK}#/t/${id}`, '_blank', 'noopener'); };
  $('tw').onsubmit = async e => { e.preventDefault(); const b = e.target.querySelector('button'), o = $('twr'); b.disabled = true; o.textContent = 'กำลังทดสอบ…'; try { const x = await call('POST', '/test-write', { link: e.target.link.value }); o.textContent = `✓ เขียนได้: ${x.name} DOWNTIME ${x.was || 0} → ${x.next} แล้วคืนค่าเดิม`; } catch (x) { if (x.code === 'login') { stash('system', { link: e.target.link.value }); relogin(o); } else o.textContent = '✕ ' + x.message; } b.disabled = false; };
  const old = unstash('system'); if (old?.link) $('tw').link.value = old.link;
}
