// คิวคำขอ Rebuild และหน้าตรวจ: ลิงก์ #/c/<thread> หรือ #/t/<ไฟล์ TEST> แบบเดียวกับ Halcyon Desk
import { gate, recount, login, esc } from '../js/shell.js?v=10';
const DESK = new URL('../../halcyon-desk/', location.href).href, load = f => import(`${DESK}js/${f}.js`);
const app = document.getElementById('app'), dlg = document.getElementById('dlg'), toast = document.getElementById('toast');
const https = u => (/^https:\/\//.test(u || '') ? esc(u) : '');
const back = '<p class="back"><a href="#/">◀ คำขอทั้งหมด</a></p>';
let turn = 0, me = null;

async function review(kind, id, still) {
  const { call, MSG } = await load('api'), path = (kind === 't' ? '/sheets/' : '/chars/') + id, desk = `${DESK}#/${kind}/${id}`;
  const [{ list }, r] = await Promise.all([call('GET', '/rebuilds'), call('GET', path + '?fresh')]); if (!still()) return;
  const { char: c, sheet: s } = r, out = [[c.link, 'เปิด Sheet'], [c.threadUrl, 'เปิด thread'], [desk, 'เปิดใน Halcyon Desk']].filter(x => https(x[0])).map(x => `<a href="${https(x[0])}" target="_blank" rel="noopener">${x[1]}</a>`).join('');
  document.title = `${s?.name || c.name} · ตรวจ Rebuild`;
  const head = `${back}<h1>${esc(s?.name || c.name)}</h1><p>${s ? [s.cls, s.species, s.background].filter(Boolean).map(esc).join(' / ') : esc(c.cls)}</p><p class="mut">${esc(c.player)}${s ? ` / Level ${s.level ?? '–'}` : ''}</p><p class="out">${out}</p>`;
  if (!list.some(q => q.thread === id)) { app.innerHTML = head + '<section class="link"><h2>ไม่มีคำขอที่รอตรวจ</h2><p>คำขอนี้อาจถูกตัดสินหรือยกเลิกไปแล้ว</p></section>'; return; }
  if (!s) { app.innerHTML = head + `<section class="link warn"><h2>อ่าน Sheet ไม่ได้</h2><p>${esc(MSG[r.problem] || 'ลองใหม่อีกครั้ง')}</p></section>`; return; }
  app.innerHTML = head + '<div id="box"><p class="load">กำลังโหลดข้อมูลจากหนังสือ… <span id="pc"></span></p></div>';
  const [v, w] = await Promise.all([load('restview'), load('rebuildview')]);
  const db = await v.rules(k => { const e = document.getElementById('pc'); if (e) e.textContent = k + '%'; }).catch(e => { console.error(e); throw new Error('โหลดข้อมูลจากหนังสือไม่สำเร็จ ลองใหม่อีกครั้ง'); }); if (!still()) return;
  await w.rebuildView(document.getElementById('box'), r, path, db, id, me);
}
async function queue(still) {
  await (await load('rebuildview')).queueView(app, still); if (!still()) return;
  app.querySelector('h1').insertAdjacentHTML('afterend', '<section class="link"><h2>Rebuild จาก Ticket</h2><p>ตรวจใน Ticket ตาม D03 แล้วมาบันทึกที่นี่ เพื่อนับสิทธิ์เดือนนี้และให้ Tally โพสต์</p><p><a class="btnlink main" href="#/new">บันทึก Rebuild ที่ตรวจแล้ว</a></p></section><h2 class="qh">คำขอจากเว็บ (Beta)</h2>');
}
async function go() {
  app.onclick = null; app.className = '';
  const n = ++turn, still = () => n === turn, at = /^#\/(?:(c)\/(\d{15,22})|(t)\/([\w-]{20,80}))/.exec(location.hash);
  document.title = 'ตรวจ Rebuild · Halcyon DM'; app.innerHTML = '<p class="load">กำลังอ่านข้อมูล…</p>';
  try { if (location.hash === '#/new') await (await import('./manual.js?v=12')).manual(app, load, still, me, DESK); else if (at) await review(at[1] || at[3], at[2] || at[4], still); else await queue(still); recount(); }
  catch (e) { if (!still()) return; if (e.code === 'login') return location.reload(); if (!e.code) console.error(e); app.innerHTML = `${at || location.hash === '#/new' ? back : ''}<section class="empty"><h2>${esc(e.message)}</h2><p><button data-do="again">ลองใหม่</button></p></section>`; }
}
document.addEventListener('click', e => { if (e.target.closest('[data-close]')) dlg.close(); if (e.target.closest('[data-do=again]')) go(); if (e.target.closest('[data-do=login]')) login(); });
addEventListener('formulas', e => { toast.textContent = e.detail; toast.className = 'on'; setTimeout(() => { toast.className = ''; }, 9000); });
me = await gate(app, 'ตรวจคำขอ Rebuild');
if (me) { go(); addEventListener('hashchange', () => { go(); scrollTo(0, 0); }); }
