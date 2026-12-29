// หน้านี้ใช้โค้ดตรวจ Rebuild และกฎชุดเดียวกับ Halcyon Desk (อยู่โดเมนเดียวกัน) จึงไม่มีสำเนากฎให้ซิงก์
// อ่านรายชื่อไฟล์และเลขรุ่นจากหน้าแรกของ Desk ก่อนโหลดโมดูลใด ๆ กันไฟล์เก่าปนไฟล์ใหม่
(async () => {
  const DESK = new URL('../../halcyon-desk/', location.href).href;
  try {
    const r = await fetch(DESK, { cache: 'no-cache' }); if (!r.ok) throw new Error('desk ' + r.status);
    const d = new DOMParser().parseFromString(await r.text(), 'text/html'), abs = u => new URL(u, DESK).href;
    const map = JSON.parse(d.querySelector('script[type=importmap]').textContent).imports, s = document.createElement('script');
    document.getElementById('desk-css').href = abs(d.querySelector('link[rel=stylesheet][href^=css]').getAttribute('href'));
    s.type = 'importmap'; s.textContent = JSON.stringify({ imports: Object.fromEntries(Object.entries(map).map(([k, v]) => [abs(k), abs(v)])) }); document.head.append(s);
    const m = document.createElement('script'); m.type = 'module'; m.src = 'app.js?v=10'; document.body.append(m);
  } catch (e) { console.error(e); document.getElementById('app').innerHTML = '<h1>เปิดหน้าตรวจ Rebuild ไม่ได้</h1><p>โหลดไฟล์จาก Halcyon Desk ไม่สำเร็จ ลองโหลดหน้าใหม่</p>'; }
})();
