// เมนูรวมและล็อกอิน Discord ของเว็บ DM ใช้ทุกหน้า ล็อกอินร่วมกับ Halcyon Desk, Character Builder และ Halcyon Atlas (hd_token)
export const API = 'https://halcyon-desk.momlalalove.workers.dev';
export const ROOT = new URL('../', import.meta.url).href;
const get = (s, k) => { try { return window[s].getItem(k); } catch { return null; } }, set = (s, k, v) => { try { v == null ? window[s].removeItem(k) : window[s].setItem(k, v); } catch { /* เบราว์เซอร์ไม่ให้เก็บ */ } };
export const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
/** เมนูทั้งหมด: [รหัส, ชื่อ, ที่อยู่] รหัสที่ขึ้นต้นด้วย # คือส่วนหนึ่งของหน้าเครื่องมือ (VIEWS ใน app.js) */
const MENU = [
  ['รันเกม', [['#enc', 'Encounter Builder'], ['#rand', 'สุ่ม Encounter'], ['#run', 'คุมมอน']]],
  ['เปิดหา', [['#find', 'ค้นหารวม'], ['#rules', 'กฎด่วน 2024'], ['#camp', 'กฎแคมเปญ'], ['#roll', 'สุ่มรางวัล ชื่อ เต๋า']]],
  ['งานของ DM', [['calendar', 'ปฏิทินวันว่าง', 'calendar/'], ['rebuild', 'ตรวจ Rebuild', 'rebuild/'], ['post', 'เปิดโพสต์ตัวละคร', 'post/'], ['notes', 'สมุดบันทึก DM', 'notes/'], ['atlas', 'แก้แผนที่ ↗', '../Halcyon-Chronicle-Atlas/']]],
  ['ตั้งค่า', [['#src', 'แหล่งข้อมูลมอน'], ['system', 'ตรวจระบบ', 'system/']]],
];

export async function call(path, body) {
  const t = get('localStorage', 'hd_token'); let r, j;
  try { r = await fetch(API + path, { method: body ? 'POST' : 'GET', headers: { ...(t ? { Authorization: 'Bearer ' + t } : {}), ...(body ? { 'Content-Type': 'application/json' } : {}) }, body: body && JSON.stringify(body), signal: AbortSignal.timeout?.(40000) }); j = await r.json(); } catch { throw Object.assign(new Error('เชื่อมต่อระบบไม่ได้ ลองใหม่อีกครั้ง'), { code: 'network' }); }
  if (!r.ok) { if (j.error === 'login') set('localStorage', 'hd_token', null); throw Object.assign(new Error('อ่านข้อมูลไม่ได้ ลองใหม่อีกครั้ง'), { code: j.error }); }
  return j;
}
export function login() {
  const n = Array.from(crypto.getRandomValues(new Uint8Array(16)), b => b.toString(16).padStart(2, '0')).join('');
  set('sessionStorage', 'dm_n', n); set('sessionStorage', 'dm_back', location.href); if (get('sessionStorage', 'dm_n') !== n) return alert('เบราว์เซอร์นี้ไม่ให้เว็บเก็บข้อมูล จึงเข้าสู่ระบบไม่ได้ เปิดคุกกี้ของเว็บนี้ในตั้งค่าเบราว์เซอร์ก่อน'); location.href = `${API}/auth/login?n=${n}&to=dm`;
}
/** ของที่กรอกค้างไว้ตอนล็อกอินหมดอายุ (DM ล็อกอินใหม่ทุกวัน) เก็บในแท็บนี้ กลับมาจาก Discord แล้วหยิบคืนครั้งเดียว */
export const stash = (k, v) => set('sessionStorage', 'dm_keep_' + k, JSON.stringify(v));
export function unstash(k) { const v = get('sessionStorage', 'dm_keep_' + k); set('sessionStorage', 'dm_keep_' + k, null); try { return JSON.parse(v); } catch { return null; } }
/** ข้อความล็อกอินหมดอายุพร้อมปุ่ม ใส่แทนข้อความใน el */
export function relogin(el, t = 'หมดเวลาเข้าสู่ระบบ ที่กรอกไว้ยังอยู่ เข้าสู่ระบบแล้วทำต่อได้') { const b = document.createElement('button'); b.type = 'button'; b.dataset.site = 'login'; b.textContent = 'เข้าสู่ระบบด้วย Discord'; el.replaceChildren(t + ' ', b); }
const logout = () => { set('localStorage', 'hd_token', null); location.reload(); };
let note = '';
/** Discord พากลับมาหน้าแรกพร้อม #token=…&n=… แล้วส่งต่อไปหน้าที่กดล็อกอิน */
function takeLogin() {
  const q = new URLSearchParams(location.hash.slice(1)), token = q.get('token'), err = q.get('err'); if (!token && !err) return false;
  const n = get('sessionStorage', 'dm_n'), back = get('sessionStorage', 'dm_back') || ''; set('sessionStorage', 'dm_n', null); set('sessionStorage', 'dm_back', null);
  history.replaceState(null, '', location.pathname);
  if (token && n && q.get('n') === n) set('localStorage', 'hd_token', token);
  else set('sessionStorage', 'dm_note', { not_member: 'บัญชี Discord นี้ยังไม่ได้อยู่ในเซิร์ฟเวอร์ Halcyon', cancel: 'ยกเลิกการเข้าสู่ระบบแล้ว' }[err] || 'เข้าสู่ระบบไม่สำเร็จ ลองอีกครั้ง');
  if (back.startsWith(ROOT)) { if (new URL(back).pathname !== location.pathname) { location.replace(back); return true; } history.replaceState(null, '', back); }
  return false;
}
const site = document.getElementById('site');
let me = null, count = 0, offline = false;
const now = () => (site.dataset.page === 'tools' ? (location.hash.length > 1 ? location.hash : '#enc') : site.dataset.page);
function draw() {
  if (!site) return; const here = now(), was = site.querySelector('.site-menu')?.scrollTop || 0;
  if ('dmOnly' in site.dataset) site.hidden = !me?.dm; // ปฏิทินมีผู้เล่นเปิดดูด้วย เมนูขึ้นเฉพาะ DM
  const link = ([k, t, u]) => `<a href="${esc(new URL(u ?? k, ROOT).href)}"${k === here ? ' aria-current="page"' : ''}${k === 'atlas' ? ' target="_blank" rel="noopener"' : ''}>${t}${k === 'rebuild' && count ? `<i aria-label="รอตรวจ ${count} คำขอ">${count}</i>` : ''}</a>`;
  site.innerHTML = `<div class="site-top"><a class="hub" href="https://paxbuked.github.io/halcyon/">← เว็บทั้งหมด</a><a class="site-mark" href="${ROOT}">Halcyon <b>DM</b></a><button class="site-btn" data-site="menu" aria-expanded="${site.classList.contains('open')}" aria-controls="site-menu">${count ? `<i>${count}</i>` : ''}เมนู</button></div>
  <nav class="site-menu" id="site-menu" aria-label="เมนูเว็บ DM">${MENU.map(([h, l]) => `<div class="site-g"><p>${h}</p>${l.map(link).join('')}</div>`).join('')}</nav>
  <div class="site-who">${me ? `${/^https:/.test(me.avatar || '') ? `<img src="${esc(me.avatar)}" alt="">` : ''}<span>${esc(me.name)}</span><button data-site="logout">ออก</button>` : '<button data-site="login">เข้าสู่ระบบด้วย Discord</button>'}</div>`;
  site.querySelector('.site-menu').scrollTop = was;
}
const openMenu = on => { site.classList.toggle('open', on); site.querySelector('.site-btn')?.setAttribute('aria-expanded', on); };
addEventListener('dm-view', draw); addEventListener('keydown', e => { if (e.key === 'Escape' && site?.classList.contains('open')) { openMenu(false); site.querySelector('.site-btn').focus(); } });
export async function recount() { if (!me?.dm) return; try { count = (await call('/rebuilds')).list.length; draw(); } catch { /* ไม่ใช่ส่วนสำคัญ */ } }
document.addEventListener('click', e => { const k = e.target.closest?.('[data-site]')?.dataset.site; if (k === 'menu') openMenu(!site.classList.contains('open')); else if (site?.classList.contains('open') && (e.target.closest?.('.site-menu a') || !e.target.closest?.('#site'))) openMenu(false); if (k === 'login') login(); if (k === 'logout') logout(); if (k === 'reload') location.reload(); });

const leaving = takeLogin(); note = get('sessionStorage', 'dm_note') || ''; if (!leaving) set('sessionStorage', 'dm_note', null);
draw();
/** ผู้ใช้ที่ล็อกอินอยู่ หรือ null */
export const ready = leaving ? new Promise(() => {}) : (async () => {
  if (get('localStorage', 'hd_token')) try { me = (await call('/me')).user; if (!me) set('localStorage', 'hd_token', null); } catch { offline = true; }
  draw(); recount(); return me;
})();
/** หน้าที่เป็นงานจริงของ DM: คืนข้อมูล DM หรือแสดงปุ่มล็อกอินแล้วคืน null (สิทธิ์จริงตรวจซ้ำที่ Worker) */
export async function gate(box, what) {
  const u = await ready; if (u?.dm) return u;
  box.innerHTML = offline ? '<div class="gate"><h1>เชื่อมต่อระบบไม่ได้</h1><p>ลองโหลดหน้าใหม่อีกครั้ง</p><button data-site="reload">โหลดหน้าใหม่</button></div>'
    : u ? `<div class="gate"><h1>หน้านี้ใช้ได้เฉพาะ DM</h1><p>บัญชี ${esc(u.name)} ไม่มี role Halcyon DM ถ้าเพิ่งได้ role ให้เข้าสู่ระบบใหม่</p><button data-site="login">เข้าสู่ระบบใหม่</button></div>`
      : `<div class="gate"><h1>${esc(what)}</h1><p>เข้าสู่ระบบด้วยบัญชี Discord ที่มี role Halcyon DM${note ? `<br><b role="alert">${esc(note)}</b>` : ''}</p><button data-site="login">เข้าสู่ระบบด้วย Discord</button></div>`;
  return null;
}
