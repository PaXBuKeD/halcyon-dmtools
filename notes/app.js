// สมุดบันทึก DM: โพสต์พร้อม Tag และรูป เจ้าของแก้เอง DM คนอื่นเพิ่มต่อท้ายได้ / ข้อมูลทั้งหมดมาจาก Worker ของ halcyon-desk (worker/codex.js) หลังตรวจ role แล้ว
// ห้ามใส่เนื้อหาของโพสต์ลงใน repo นี้ เพราะ repo เปิดสาธารณะ
import { call, gate, relogin, esc, API } from '../js/shell.js?v=10';
import { ICON } from '../js/icons.js?v=5';

const ATLAS = new URL('../../Halcyon-Chronicle-Atlas/', location.href).href, NOTION = 'https://www.notion.so/';
const MAIN = ['NPC', 'Faction', 'Organization', 'Location', 'Item', 'Creature', 'Event', 'Lore', 'Session'], WORLD = ['Deity', 'Land'];
const PIC = { NPC: 'hood', Faction: 'checked-shield', Organization: 'shaking-hands', Location: 'mountaintop', Item: 'open-treasure-chest', Creature: 'spiked-dragon-head', Event: 'calendar', Lore: 'open-book', Session: 'dice-twenty-faces-twenty', Deity: 'sun-radiations', Land: 'crown' };
const MSG = {
  no_title: 'ใส่ชื่อโพสต์ก่อน', no_tag: 'เลือก Tag หลักอย่างน้อย 1 อัน', bad_tag: 'Tag ใช้ได้เฉพาะภาษาอังกฤษ ตัวเลข และเว้นวรรค ไม่เกิน 30 ตัวอักษร', too_long: 'ข้อความยาวเกินไป ลองแบ่งเป็นหลายโพสต์', no_body: 'พิมพ์ข้อความหรือใส่รูปก่อน',
  bad_img: 'ลิงก์รูปใช้ไม่ได้ ต้องขึ้นต้นด้วย https://', img_discord: 'ลิงก์รูปจาก Discord หมดอายุเอง ให้บันทึกรูปลงเครื่องแล้วอัปโหลดแทน', img_big: 'รูปนี้ใหญ่เกินไป', img_gone: 'รูปที่อัปไว้หมดอายุแล้ว ให้ลบออกแล้วอัปใหม่', many_img: 'ใส่รูปได้ไม่เกิน 6 รูป', many_link: 'เชื่อมได้ไม่เกิน 30 เรื่อง',
  changed: 'มีการแก้จากอีกแท็บหรืออีกเครื่องไปแล้ว คัดลอกข้อความนี้ไว้ แล้วโหลดหน้าใหม่ก่อนแก้อีกครั้ง', not_owner: 'แก้ได้เฉพาะคนที่เขียน', gone: 'รายการนี้ถูกลบไปแล้ว', login: 'หมดเวลาเข้าสู่ระบบ ข้อความที่พิมพ์ไว้ยังอยู่ เข้าสู่ระบบแล้วทำต่อได้', forbidden: 'บัญชีนี้ไม่มี role Halcyon DM', codex_db: 'ต่อกับที่เก็บสมุดบันทึกไม่ได้ ลองใหม่อีกครั้ง'
};
const say = e => MSG[e.code] || (e.code ? 'บันทึกไม่สำเร็จ ลองใหม่อีกครั้ง' : e.message);
const app = document.getElementById('app'), $ = i => document.getElementById(i);
const store = { get: k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } }, set: (k, v) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)); } catch { /* เบราว์เซอร์ไม่ให้เก็บ */ } } };
const when = t => new Date(t).toLocaleDateString('th-TH', { day: 'numeric', month: 'short', year: 'numeric' });
const norm = s => String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f'’-]/g, '');

/* ---------- ข้อมูล ---------- */
let posts = [], adds = [], world = [], people = [], missing = [], worldOn = false, peopleOn = false, all = new Map(), pins = new Map();
const F = { q: '', tags: new Set(), src: 'all', sort: 'new', n: 48 };
/** หมุดของ Atlas ที่ยังไม่มีแถวใน Notion ใช้ ref "s:<ชื่อในลิงก์>" พอมีแถวแล้วของที่เขียนไว้ย้ายไปอยู่กับแถวนั้นเอง */
function index() {
  const row = new Map(world.filter(w => w.tag === 'Location' && !w.pin).map(w => ['s:' + slug(w.title), 'n:' + w.id])), to = r => row.get(r) || r;
  for (const a of adds) a.ref = to(a.ref); for (const p of posts) p.links = [...new Set(p.links.map(to))];
  const by = new Map(); for (const a of adds) by.set(a.ref, [...(by.get(a.ref) || []), a]);
  const item = (ref, x, more) => { const l = by.get(ref) || [], o = { ref, ...x, ...more, adds: l }; o.name = norm(`${x.title} ${x.th}`); o.find = norm([x.title, x.th, o.tags.join(' '), x.sub, x.body, ...(x.facts || []).flat(), ...l.map(a => a.body)].join(' ')); return [ref, o]; };
  all = new Map([...posts.map(p => item('p:' + p.id, p, {})), ...[...world, ...people].map(w => item(w.pin || w.ref || 'n:' + w.id, w, { world: true, tags: [w.tag], imgs: w.img ? [w.img] : [], links: w.links || (w.land ? ['n:' + w.land] : []), w: w.w === false ? null : w.w || pins.get(w.id) || null }))]);
}
const linkOf = ref => '#' + ref.replace(':', '-');
let raw = '';
async function load() {
  const j = await call('/codex'); raw = JSON.stringify(j); posts = j.posts; adds = j.adds; index();
}
/** ดึงของใหม่จาก DM คนอื่น ถ้ากำลังพิมพ์หรือเปิดฟอร์มอยู่ รอรอบหน้า ไม่แทรก */
const typing = () => !!$('fm') || !!$('add-t')?.value || !!document.querySelector('.add form') || !!$('add-p')?.querySelector('figure') || /TEXTAREA|INPUT/.test(document.activeElement?.tagName) && !$('list');
let syncing = false;
async function sync() {
  if (syncing || document.hidden || typing()) return; syncing = true; const p = posts, a = adds;
  try {
    const j = await call('/codex'), t = JSON.stringify(j); if (t === raw || typing() || posts !== p || adds !== a) return;
    raw = t; posts = j.posts; adds = j.adds; index(); const y = scrollY;
    if ($('list')) list(); else if (here) { const x = all.get(here.ref); if (x) page(x); else { toast('โพสต์นี้ถูกลบไปแล้ว'); location.hash = ''; return; } } scrollTo(0, y);
  } catch { /* เน็ตหลุดชั่วคราว ลองใหม่รอบหน้า */ } finally { syncing = false; }
}
const lost = m => { missing = [...new Set([...missing, ...m])]; };
/** NPC และองค์กรที่อยู่ในเนื้อหน้า Notion / หน้าที่เพิ่งถูกแก้ให้ Worker อ่านใหม่ทีละหน้าแล้วดึงรายการอีกครั้ง */
async function loadPeople(again) {
  try {
    let j = await call('/codex/who'); if (!Array.isArray(j.list)) throw new Error('who'); people = j.list; lost(j.missing || []); if (!j.stale?.length) return;
    if (people.length) { index(); again(); } // แสดงของเดิมไปก่อน
    const left = [...j.stale]; let bad = 0; await Promise.all([1, 2, 3].map(async () => { while (left.length) try { await call('/codex/who', { id: left.shift() }); } catch { bad++; } }));
    j = await call('/codex/who'); if (Array.isArray(j.list)) people = j.list; if (bad) lost(['NPC และองค์กรบางส่วน']);
  } catch { lost(['NPC และองค์กร']); } finally { peopleOn = true; index(); again(); }
}
async function loadWorld() {
  const map = new Promise(ok => { const s = document.createElement('script'); s.src = ATLAS + 'data/places.js?v=5'; s.onload = s.onerror = ok; document.head.append(s); });
  try { const j = await call('/codex/setting'); world = j.list; lost(j.missing); } catch { lost(['Deity', 'Land', 'Location']); }
  await map; pins = new Map((window.ATLAS?.places || []).filter(p => p.id && p.w).map(p => [p.id, p.w])); const have = new Set(world.map(w => slug(w.title)));
  world.push(...(window.ATLAS?.places || []).filter(p => !p.id && !have.has(slug(p.n))).map(p => ({ pin: 's:' + slug(p.n), id: '', title: p.n, th: p.th, tag: 'Location', sub: p.c, body: p.d, facts: [], w: p.w })));
  worldOn = true; index();
}

/* ---------- รูป: รูปที่อัปโหลดต้องส่ง token จึงดึงผ่าน call แล้วค่อยใส่ใน img ---------- */
// "i:" = รูปที่ DM อัป, "w:" = ภาพในหน้าเทพ ดินแดน หรือ NPC ของ Notion (Worker เก็บสำเนาที่ย่อแล้ว), อย่างอื่นคือลิงก์
const got = new Map(), pic = (v, small) => { if (!/^[iw]:/.test(v)) return Promise.resolve(v); const k = (v[0] === 'i' ? 'image/' : 'world/') + v.slice(2) + (small ? '?small' : ''); if (!got.has(k)) got.set(k, fresh(v).then(() => call('/codex/' + k)).then(x => x.data).catch(e => { got.delete(k); throw e; })); return got.get(k); };
/** ภาพจาก Notion ที่ยังไม่เคยเก็บหรือหน้าถูกแก้: ขอไฟล์จริงมาย่อในเครื่องแล้วเก็บให้ทุกคนใช้ ทำทีละ 3 ภาพ ถ้าพลาดใช้ภาพที่เก็บไว้เดิม */
const line = [null, null, null].map(() => Promise.resolve()); let turn = 0;
const checked = new Map();
function fresh(v) {
  const id = v.slice(2), x = v[0] === 'w' && all.get(id.startsWith('e-') ? 'e:' + id.slice(2) : 'n:' + id); if (!x || !x.old) return Promise.resolve();
  if (!checked.has(v)) { const i = turn++ % line.length; checked.set(v, line[i] = line[i].then(async () => { try { const f = await file(`/codex/world/${id}/source`); if (f) await call('/codex/world', { id, ...await shrink(f) }); } catch { /* ลองใหม่ตอนโหลดหน้าครั้งหน้า */ } })); }
  return checked.get(v);
}
async function file(path) { const r = await fetch(API + path, { headers: { Authorization: 'Bearer ' + localStorage.getItem('hd_token') } }); if (!r.ok) throw new Error(path); return /^image\//.test(r.headers.get('Content-Type')) ? r.blob() : null; }
const seen = new IntersectionObserver(l => { for (const x of l) if (x.isIntersecting) { seen.unobserve(x.target); fillPic(x.target); } }, { rootMargin: '300px' });
const noPic = i => { const f = i.closest('.cv'); const b = i.closest('.shots button'); i.remove(); f?.classList.remove('pic'); if (b) b.outerHTML = '<p class="muted lost">โหลดรูปไม่ได้</p>'; }; // ภาพเสีย: กลับไปใช้ไอคอน
const fillPic = async i => { const { pic: v, big } = i.dataset; try { i.src = await pic(v, !big); } catch { noPic(i); } };
/** กรอบภาพมาตรฐานเดียวทุกการ์ด 2:3 / ภาพคนแนวตั้งเห็นครบทั้งตัว, ภาพแนวนอนของคนย่อให้เห็นครบบนพื้นเบลอของภาพเดียวกัน, ภาพวิวเติมเต็มกรอบ */
const fit = i => { const f = i.closest('.cv'); if (!f || f.dataset.fit === 'view' || !i.naturalWidth) return; const r = i.naturalWidth / i.naturalHeight; if (r > .85) { f.style.setProperty('--bg', `url("${i.src}")`); f.classList.add('whole'); } };
const img = (v, big, alt = '') => `<img alt="${esc(alt)}" referrerpolicy="no-referrer" data-pic="${esc(v)}"${big ? ' data-big="1"' : ''}>`;
const wake = box => box.querySelectorAll('img[data-pic]').forEach(i => { i.onerror = () => noPic(i); i.onload = () => { fit(i); i.closest('.shots button')?.classList.toggle('wide', i.naturalWidth > i.naturalHeight * 1.1); }; seen.observe(i); });
const icon = t => `<svg viewBox="0 0 512 512" aria-hidden="true"><path fill="currentColor" d="${ICON[PIC[t]] || ICON['open-book']}"/></svg>`;
const kind = x => x.tags.find(t => PIC[t]) || 'Lore';
/** ภาพของการ์ด: รูปแรก / สถานที่ที่ไม่มีรูปใช้แผนที่ของ Atlas ตรงหมุด / อย่างอื่นใช้ไอคอนตาม Tag */
function cover(x, plain) {
  const t = kind(x), w = x.w;
  if (x.imgs[0]) return `<div class="cv pic t-${t}"${['Land', 'Location', 'Event'].includes(t) ? ' data-fit="view"' : ''}>${icon(t)}${img(x.imgs[0])}</div>`;
  if (!w || plain) return `<div class="cv t-${t}">${icon(t)}</div>`;
  // หน้าต่าง 100 x 56.25 หน่วย(การ์ดแสดงช่วงกลาง) รอบหมุด ปูด้วยภาพแผนที่ชั้น 4_ ที่ทับกันอยู่ (ภาพละ 400 x 225 หน่วย)
  const x0 = Math.min(1500, Math.max(0, w[0] - 50)), y0 = Math.min(843.75, Math.max(0, w[1] - 28.125)), url = [], pos = [];
  for (let c = Math.floor(x0 / 400); c <= Math.min(3, Math.floor((x0 + 99.9) / 400)); c++) for (let r = Math.floor(y0 / 225); r <= Math.min(3, Math.floor((y0 + 56.2) / 225)); r++) { url.push(`url('${ATLAS}img/world/4_${c}_${r}.webp')`); pos.push(`${(x0 - c * 400) / 3.006}% ${(y0 - r * 225) / 56.25 / 3.006 * 100}%`); }
  return `<div class="cv map"><div class="mp" style="background-image:${url};background-position:${pos};--s:${-Math.min(81, Math.max(19, w[0] - x0))}%"><i class="pin" style="left:${w[0] - x0}%;top:${(w[1] - y0) / .5625}%"></i></div></div>`;
}
const label = t => `<span class="lb ${PIC[t] ? 't-' + t : 'free'}">${esc(t)}</span>`;

/* ---------- ข้อความ: ย่อหน้า, ## หัวข้อ, - รายการ, **ตัวหนา**, ลิงก์ ---------- */
const inline = s => esc(s).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/https?:\/\/[^\s<]+?(?=(?:[.,)]|&quot;|&#39;)*(?:\s|<|$))/g, u => `<a href="${u}" target="_blank" rel="noopener noreferrer">${u}</a>`);
const prose = s => `<div class="prose">${s.split(/\n{2,}/).map(b => {
  const out = []; let ul = [], p = []; const end = () => { if (p.length) out.push(`<p>${p.join('<br>')}</p>`); if (ul.length) out.push(`<ul>${ul.map(x => `<li>${x}</li>`).join('')}</ul>`); p = []; ul = []; };
  for (const l of b.split('\n')) { const h = /^#{1,3}\s+(.+)/.exec(l), li = /^\s*[-•]\s+(.+)/.exec(l); if (h) { end(); out.push(`<h3>${inline(h[1])}</h3>`); } else if (li) { if (p.length) end(); ul.push(inline(li[1])); } else { if (ul.length) end(); p.push(inline(l)); } }
  end(); return out.join('');
}).join('')}</div>`;

/* ---------- บอร์ด ---------- */
const gist = x => x.body.replace(/\*\*|^\s*(#{1,3}|[-•])\s+/gm, '').replace(/\s+/g, ' ');
const card = x => { const t = kind(x), more = x.tags.filter(y => y !== t); return `<a class="nb" href="${linkOf(x.ref)}">${cover(x)}<div class="nb-in"><p class="k t-${t}"><b>${esc(t)}</b>${x.sub ? esc(x.sub) : more.length ? esc(more.join(', ')) : ''}</p><h3>${esc(x.title)}</h3>${x.th ? `<p class="th">${esc(x.th)}</p>` : ''}<p class="g">${esc(gist(x))}</p>${x.world && !x.adds.length ? '' : `<p class="f">${[x.world ? '' : `${esc(x.who)} ${when(x.edited)}`, x.adds.length ? `DM เพิ่มเติม ${x.adds.length}` : ''].filter(Boolean).join(' · ')}</p>`}</div></a>`; };
const inSrc = x => F.src === 'all' || (F.src === 'dm' ? !x.world : x.world);
function board() {
  document.title = 'สมุดบันทึก DM · Halcyon DM';
  app.innerHTML = `<div class="nb-top"><h1>สมุดบันทึก DM</h1><button class="pri" data-do="new">เขียนโพสต์ใหม่</button></div>
  <input class="nb-q" id="q" type="search" placeholder="ค้นหาชื่อ เนื้อหา หรือ Tag" aria-label="ค้นหา" value="${esc(F.q)}">
  <div class="tags nb-tags" id="tags" role="group" aria-label="กรองตาม Tag"></div>
  <div class="nb-bar"><div class="seg" id="src" role="group" aria-label="ที่มา">${[['all', 'ทั้งหมด'], ['dm', 'DM เขียน'], ['world', 'จาก Notion']].map(([k, t]) => `<button data-src="${k}" aria-pressed="${F.src === k}">${t}</button>`).join('')}</div>
  <label>เรียงตาม <select id="sort"><option value="new">แก้ล่าสุด</option><option value="az">ชื่อ A–Z</option></select></label></div><div id="list"></div>`;
  $('sort').value = F.sort; $('q').oninput = e => { F.q = e.target.value; F.n = 48; list(); }; $('sort').onchange = e => { F.sort = e.target.value; list(); };
  list();
}
function list() {
  if (!$('list')) return; const q = norm(F.q).split(/\s+/).filter(Boolean), base = [...all.values()].filter(x => inSrc(x) && q.every(w => x.find.includes(w))), n = {};
  for (const x of base) for (const t of x.tags) n[t] = (n[t] || 0) + 1;
  const free = Object.keys(n).filter(t => !PIC[t]).sort((a, b) => n[b] - n[a] || a.localeCompare(b)), tags = [...new Set([...[...MAIN, ...WORLD].filter(t => n[t]), ...free, ...F.tags])];
  const keep = $('tags').scrollLeft; $('tags').innerHTML = tags.map(t => `<button class="tg ${PIC[t] ? 't-' + t : 'free'}" data-tag="${esc(t)}" aria-pressed="${F.tags.has(t)}">${esc(t)} <small>${n[t] || 0}</small></button>`).join(''); $('tags').scrollLeft = keep;
  const hit = x => (q.length && q.every(w => x.name.includes(w)) ? 0 : 1);
  const l = base.filter(x => [...F.tags].every(t => x.tags.includes(t))).sort((a, b) => hit(a) - hit(b) || (F.sort === 'az' ? 0 : !!a.world - !!b.world || (b.edited || 0) - (a.edited || 0) || !!b.imgs.length - !!a.imgs.length) || a.title.localeCompare(b.title));
  const gone = worldOn && F.src !== 'dm' && missing.length ? `<p class="warn">ดึงข้อมูลจาก Notion มาไม่ครบ ขาด ${missing.map(esc).join(', ')} ลองโหลดหน้าใหม่ ถ้ายังไม่ขึ้น ให้เปิดหน้านั้นใน Notion แล้วเพิ่ม Connection ของ Tally</p>` : '';
  const none = !(worldOn && peopleOn) && F.src === 'world' ? 'กำลังดึงข้อมูลจาก Notion…' : F.q || F.tags.size ? 'ไม่เจอโพสต์ที่ตรงกับคำค้นหรือ Tag นี้' : 'ยังไม่มีโพสต์ กด "เขียนโพสต์ใหม่" เพื่อเริ่มจดเรื่องแรก';
  // ยังไม่ได้กรอง: แบ่งเป็นหมวด หมวดละไม่เกิน 6 ใบ กดดูทั้งหมดเพื่อกรองหมวดนั้น / ชุดที่มีแต่สถานที่ใช้กรอบแนวนอน 16:9 เห็นวิวและแผนที่กว้าง
  const plain = !q.length && !F.tags.size && F.sort === 'new', grid = y => `<div class="nb-grid${y.every(x => ['Land', 'Location'].includes(kind(x))) ? ' wide' : ''}">${y.map(card).join('')}</div>`;
  const secs = plain ? [['DM เขียน', '', l.filter(x => !x.world)], ...[...MAIN, ...WORLD].map(t => [t, t, l.filter(x => x.world && kind(x) === t)])].filter(([, , y]) => y.length) : [];
  $('list').innerHTML = gone + (!l.length ? `<p class="muted">${none}</p>` : plain ? secs.map(([h, t, y]) => `<section><div class="nb-sec"><h2>${h} <small>${y.length}</small></h2>${y.length > 6 && (t || F.src !== 'dm') ? `<button class="lnk" ${t ? `data-tag="${t}"` : 'data-src="dm"'}>ดูทั้งหมด</button>` : ''}</div>${grid(t || F.src !== 'dm' ? y.slice(0, 6) : y)}</section>`).join('') : grid(l.slice(0, F.n)) + (l.length > F.n ? `<button class="nb-more" data-do="more">แสดงเพิ่ม (เหลือ ${l.length - F.n})</button>` : ''));
  wake($('list'));
}

/* ---------- หน้าโพสต์ ---------- */
const shots = (l, name) => (l.length ? `<div class="shots">${l.map((v, i) => `<button data-zoom="${esc(v)}" aria-label="ดูรูปที่ ${i + 1} ของ ${esc(name)} ขนาดเต็ม">${img(v, i === 0, '')}</button>`).join('')}</div>` : '');
const row = x => `<a href="${linkOf(x.ref)}">${cover(x, true)}<span><b>${esc(x.title)}</b><small>${esc(x.tags.join(', '))}${x.sub ? ' · ' + esc(x.sub) : ''}</small></span></a>`;
const addBox = a => `<article class="add" id="a-${a.id}"><p class="by"><span><b>${esc(a.who)}</b> เพิ่มเมื่อ ${when(a.at)}${a.edited > a.at ? ` แก้ ${when(a.edited)}` : ''}</span>${a.mine ? `<span><button class="lnk" data-do="edit-add" data-id="${a.id}">แก้</button> <button class="lnk bad" data-do="drop-add" data-id="${a.id}">ลบ</button></span>` : ''}</p>${a.body ? prose(a.body) : ''}${shots(a.imgs, 'ส่วนที่ ' + a.who + ' เพิ่ม')}</article>`;
const editAdd = (a, x) => addForm($('a-' + a.id), { key: 'nb-edit-' + a.id, was: a, done: () => page(x) });
let here = null;
function page(x) {
  here = x; document.title = `${x.title} · สมุดบันทึก DM`;
  const out = x.links.map(r => all.get(r)).filter(Boolean), back = [...all.values()].filter(y => y !== x && !x.links.includes(y.ref) && y.links.includes(x.ref)), rel = [...out, ...back].sort((a, b) => !!a.world - !!b.world), RMAX = 12;
  app.innerHTML = `<a class="back" href="#">◀ กลับไปที่บอร์ด</a><div class="pg"><article>
    <h1>${esc(x.title)}${x.th ? ` <span class="th">(${esc(x.th)})</span>` : ''}</h1><div class="tags">${x.tags.map(label).join('')}</div>
    <p class="by">${x.pin ? 'ข้อมูลจาก Atlas ผู้เล่นเห็นส่วนนี้ได้' : x.world ? `ข้อมูลจาก Notion ผู้เล่นเห็นส่วนนี้ได้ <a href="${NOTION}${x.id}" target="_blank" rel="noopener">เปิดใน Notion ↗</a>` : `เขียนโดย ${esc(x.who)} ${when(x.at)}${x.edited > x.at ? ` แก้ล่าสุด ${when(x.edited)}` : ''}`}</p>
    <div class="bd">${shots(x.imgs, x.title)}<div>${x.body ? prose(x.body) : x.world ? '' : '<p class="muted">ยังไม่มีเนื้อหา</p>'}
    ${x.facts?.length ? `<dl class="fx">${x.facts.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>` : ''}</div></div>
    ${x.mine ? '<div class="act-row"><button data-do="edit">แก้โพสต์</button><button class="lnk bad" data-do="drop">ลบโพสต์</button></div>' : ''}
    <div id="note"></div>
    <h2>DM เพิ่มเติม</h2>${x.tag === 'Location' ? '<p class="muted">ส่วนนี้และโพสต์ที่เชื่อมกับที่นี่ แสดงใน Atlas ให้ DM เห็นด้วย</p>' : ''}<div id="adds">${x.adds.map(addBox).join('')}</div><div id="addf"></div></article>
    <aside>${x.w && !x.imgs.length ? cover(x) : ''}${x.tag === 'Location' ? `<p><a href="${ATLAS}#${esc(slug(x.title))}" target="_blank" rel="noopener">เปิดใน Atlas ↗</a></p>` : ''}
    <h2>เชื่อมกับ</h2>${rel.length ? `<div class="rel">${rel.slice(0, RMAX).map(row).join('')}</div>${rel.length > RMAX ? '<button data-do="all-rel">ดูทั้งหมด ' + rel.length + ' เรื่อง</button>' : ''}` : '<p class="muted">ยังไม่ได้เชื่อมกับเรื่องอื่น</p>'}
    ${x.world ? '<div class="act-row"><button data-do="new-here">เขียนโพสต์ที่เชื่อมกับเรื่องนี้</button></div>' : ''}</aside></div>`;
  app.querySelector('[data-do="all-rel"]')?.addEventListener('click', e => { const b = e.target.previousElementSibling; b.innerHTML = rel.map(row).join(''); e.target.remove(); wake(b); });
  addForm($('addf'), { key: 'nb-add-' + x.ref, ref: x.ref }); for (const a of x.adds) if (a.mine && store.get('nb-edit-' + a.id)) editAdd(a, x); wake(app); // แก้ค้างไว้: เปิดฟอร์มให้ต่อ
  if (x.tag === 'Location') call('/atlas/dm?key=' + (x.pin || x.id)).then(n => { if (here === x && n.note && $('note')) $('note').innerHTML = `<h2>โน้ตเดิมจาก Atlas</h2><p class="secret">${esc(n.note)}</p>`; }).catch(() => {});
}
const slug = n => n.toLowerCase().normalize('NFD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''); // ต้องตรงกับ slug ใน js/app.js ของ Atlas

/* ---------- อัปโหลดรูป: ย่อในเครื่องก่อนส่ง ---------- */
async function shrink(file) {
  let bmp; try { bmp = await createImageBitmap(file); } catch { throw new Error('เปิดไฟล์นี้เป็นรูปไม่ได้ ใช้ไฟล์ JPG, PNG หรือ WebP'); }
  const draw = (max, q) => { const s = Math.min(1, max / Math.max(bmp.width, bmp.height)), c = document.createElement('canvas'); c.width = Math.max(1, Math.round(bmp.width * s)); c.height = Math.max(1, Math.round(bmp.height * s)); const g = c.getContext('2d'); let u = (g.drawImage(bmp, 0, 0, c.width, c.height), c.toDataURL('image/webp', q)); if (!u.startsWith('data:image/webp')) { g.globalCompositeOperation = 'destination-over'; g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); u = c.toDataURL('image/jpeg', q); } return u; }; // Safari ย่อเป็น WebP ไม่ได้ จึงใช้ JPEG พื้นขาว
  const fit = (steps, max) => { for (const [s, q] of steps) { const u = draw(s, q); if (u.length <= max) return u; } throw new Error('รูปนี้ใหญ่เกินไป ลองย่อก่อน'); };
  return { big: fit([[1600, .85], [1600, .7], [1280, .7], [1000, .6], [800, .5]], 600000), small: fit([[480, .75], [400, .6], [300, .5]], 110000) };
}
/** ช่องรูปที่ใช้ทั้งในโพสต์และส่วนที่เพิ่ม v.imgs ถูกแก้ตรง ๆ */
function pics(box, v, changed, busy) {
  const id = box.id, draw = () => { box.querySelector('.pics').innerHTML = v.imgs.map((p, i) => `<figure>${img(p)}<figcaption>${i ? `<button type="button" class="lnk" data-top="${i}">ใช้เป็นปก</button>` : '<span style="padding-left:10px">ภาพปก</span>'}<button type="button" class="lnk bad" data-cut="${i}" aria-label="เอารูปที่ ${i + 1} ออก">เอาออก</button></figcaption></figure>`).join(''); wake(box); changed(); };
  box.innerHTML = `<div class="pics"></div><div class="drop"><label class="btn" style="margin:0">อัปโหลดรูป<input type="file" accept="image/*" multiple></label><input type="url" id="${id}-url" placeholder="หรือวางลิงก์รูป https://" aria-label="ลิงก์รูป"><button type="button" data-url>ใส่ลิงก์</button></div><p class="err" role="alert"></p>`;
  const err = t => { box.querySelector('.err').textContent = t || ''; };
  const take = async files => {
    err(); files = [...files].filter(f => f.type.startsWith('image/')); if (!files.length) return; busy(1);
    for (const f of files) { if (v.imgs.length >= 6) { err(MSG.many_img); break; } err('กำลังอัปโหลด ' + f.name + '…'); try { const s = await shrink(f), r = await call('/codex/image', s); got.set('image/' + r.img.slice(2), Promise.resolve(s.big)); got.set('image/' + r.img.slice(2) + '?small', Promise.resolve(s.small)); if (v.imgs.length < 6) v.imgs.push(r.img); err(); draw(); } catch (e) { fail(box.querySelector('.err'), e); break; } }
    busy(-1);
  };
  const link = () => { const i = box.querySelector('[type=url]'), t = i.value.trim(); err(); if (!t) return; let u; try { u = new URL(t); } catch { return err(MSG.bad_img); } if (u.protocol !== 'https:') return err(MSG.bad_img); if (/(^|\.)discordapp\.(com|net)$/.test(u.hostname)) return err(MSG.img_discord); if (v.imgs.length >= 6) return err(MSG.many_img); if (!v.imgs.includes(u.href)) v.imgs.push(u.href); i.value = ''; draw(); };
  box.querySelector('[type=file]').onchange = e => { take(e.target.files); e.target.value = ''; };
  box.querySelector('[data-url]').onclick = link; box.querySelector('[type=url]').onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); link(); } };
  const d = box.querySelector('.drop'); d.ondragover = e => { e.preventDefault(); d.classList.add('over'); }; d.ondragleave = () => d.classList.remove('over'); d.ondrop = e => { e.preventDefault(); d.classList.remove('over'); take(e.dataTransfer.files); };
  box.querySelector('.pics').onclick = e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.cut) v.imgs.splice(+b.dataset.cut, 1); else v.imgs.unshift(...v.imgs.splice(+b.dataset.top, 1)); draw(); };
  draw(); return take;
}
const paste = (el, take) => el.addEventListener('paste', e => { const f = [...(e.clipboardData?.files || [])]; if (f.length) { e.preventDefault(); take(f); } });

/* ---------- ฟอร์มส่วนที่เพิ่ม ---------- */
/** ครั้งก่อนไม่ได้รับคำตอบ อาจบันทึกไปแล้ว: อ่านของจริงก่อนส่งซ้ำ กันได้โพสต์ซ้ำสองอัน */
const same = (a, b) => ['title', 'th', 'body'].every(k => (a[k] || '').trim() === (b[k] || '').trim()) && a.imgs.length === b.imgs.length && String(a.tags || '') === String(b.tags || '');
const arrived = async (find, k) => { await load(); const x = find(); return x && { [k]: x }; };
function addForm(box, { key, ref, was, done }) {
  const v = { body: was?.body || '', imgs: [...(was?.imgs || [])], ...store.get(key) }; let up = 0, lost = false;
  const id = was ? 'e' + was.id : 'add', keep = () => store.set(key, v.body.trim() || v.imgs.length ? v : null), idle = () => { const b = box.querySelector('.pri'); if (b) b.disabled = up > 0; };
  box.innerHTML = `<form class="addf fm"><label for="${id}-t">${was ? 'แก้ส่วนที่เพิ่ม' : 'เพิ่มข้อมูลต่อท้าย'}<small>แสดงต่อท้ายพร้อมชื่อคุณ ข้อความเดิมไม่เปลี่ยน</small></label><textarea id="${id}-t" maxlength="6000"></textarea><div id="${id}-p" style="margin-top:10px"></div><div class="act-row"><button class="pri">${was ? 'บันทึก' : 'เพิ่ม'}</button>${was ? '<button type="button" data-no>ยกเลิก</button>' : ''}<span class="err" role="alert"></span></div></form>`;
  const t = box.querySelector('textarea'), f = box.querySelector('form'), err = f.querySelector('.act-row .err'); t.value = v.body; t.oninput = () => { v.body = t.value; keep(); };
  paste(t, pics($(id + '-p'), v, keep, n => { up += n; idle(); }));
  f.querySelector('[data-no]')?.addEventListener('click', () => { store.set(key, null); done(); });
  f.onsubmit = async e => {
    e.preventDefault(); if (up) return; const b = f.querySelector('.pri'); b.disabled = true; err.textContent = '';
    try { const { add } = lost && await arrived(() => adds.find(a => a.mine && (was ? a.id === was.id && a.edited !== was.edited : a.ref === ref) && same(a, v)), 'add') || await call('/codex/add', { ...(was ? { id: was.id, seen: was.edited } : { ref }), ...v }); store.set(key, null); adds = [...adds.filter(a => a.id !== add.id), add].sort((a, c) => a.at - c.at); index(); if (here?.ref === add.ref) page(all.get(add.ref)); toast(was ? 'บันทึกแล้ว' : 'เพิ่มแล้ว'); } catch (x) { b.disabled = false; lost ||= x.code === 'network'; fail(err, x); }
  };
}
const fail = (el, e) => { if (e.code === 'login') relogin(el, MSG.login); else el.textContent = e.code === 'network' ? e.message : say(e); };

/* ---------- ฟอร์มโพสต์ ---------- */
let from = null; // เรื่องที่กด "เขียนโพสต์ที่เชื่อมกับเรื่องนี้"
function form(was) {
  here = null; const key = 'nb-post-' + (was ? was.id : 'new'), start = was ? { title: was.title, th: was.th, tags: was.tags, body: was.body, imgs: was.imgs, links: was.links } : { title: '', th: '', tags: [], body: '', imgs: [], links: from ? [from] : [] };
  const old = store.get(key), v = structuredClone(old?.v && (!was || old.seen === was.edited) ? { ...start, ...old.v } : start); if (from && !v.links.includes(from)) v.links.push(from); from = null; let up = 0, lost = false;
  const keep = () => store.set(key, JSON.stringify(v) === JSON.stringify(start) ? null : { v, seen: was?.edited });
  document.title = `${was ? 'แก้โพสต์' : 'เขียนโพสต์ใหม่'} · สมุดบันทึก DM`;
  app.innerHTML = `<a class="back" href="${was ? linkOf('p:' + was.id) : '#'}">◀ กลับ</a><form class="fm" id="fm"><h1>${was ? 'แก้โพสต์' : 'เขียนโพสต์ใหม่'}</h1>
    <div class="two"><div><label for="f-title">ชื่อ</label><input type="text" id="f-title" maxlength="100" autocomplete="off"></div><div><label for="f-th">คำอ่านไทย (ไม่บังคับ)</label><input type="text" id="f-th" maxlength="100" autocomplete="off"></div></div>
    <p class="lab">Tag หลัก<small>เลือกได้มากกว่า 1 อัน อันแรกที่เลือกกำหนดสีและไอคอนของการ์ด</small></p><div class="tags" id="f-main" role="group" aria-label="Tag หลัก"></div>
    <label for="f-tag">Tag อื่น ๆ (ไม่บังคับ)<small>ภาษาอังกฤษ เช่น ชื่อเมืองหรือชื่อเนื้อเรื่อง พิมพ์แล้วกด Enter</small></label><div class="picked" id="f-free"></div><input type="text" id="f-tag" maxlength="30" list="f-known" autocomplete="off"><datalist id="f-known"></datalist>
    <label for="f-body">เนื้อหา<small>ขึ้นต้นบรรทัดด้วย ## เป็นหัวข้อ, - เป็นรายการ และ **ตัวหนา**</small></label><textarea id="f-body" maxlength="12000"></textarea>
    <p class="lab">รูป<small>ไม่เกิน 6 รูป ลากไฟล์มาวาง หรือวางรูปในช่องเนื้อหาก็ได้</small></p><div id="f-pics"></div>
    <label for="f-link">เชื่อมกับเรื่องอื่น<small>ค้นได้ทั้งโพสต์ของ DM และเทพ ดินแดน สถานที่จาก Notion ถ้าเชื่อมกับสถานที่ โพสต์นี้จะขึ้นใน Atlas ให้ DM เห็นด้วย</small></label><div class="picked" id="f-links"></div><input type="text" id="f-link" autocomplete="off" placeholder="พิมพ์ชื่อเพื่อค้นหา"><div class="found" id="f-found"></div>
    <div class="act-row"><button class="pri" id="f-go">${was ? 'บันทึก' : 'โพสต์'}</button><button type="button" id="f-no">ยกเลิก</button><span class="err" role="alert" id="f-err"></span></div></form>`;
  const err = t => { $('f-err').textContent = t || ''; };
  for (const [i, k] of [['f-title', 'title'], ['f-th', 'th'], ['f-body', 'body']]) { $(i).value = v[k]; $(i).oninput = e => { v[k] = e.target.value; keep(); }; }
  const tags = () => { $('f-main').innerHTML = MAIN.map(t => `<button type="button" class="tg t-${t}" data-t="${t}" aria-pressed="${v.tags.includes(t)}">${t}</button>`).join(''); $('f-free').innerHTML = v.tags.filter(t => !MAIN.includes(t)).map(t => `<button type="button" data-t="${esc(t)}" aria-label="เอา Tag ${esc(t)} ออก">${esc(t)} ✕</button>`).join(''); keep(); };
  $('f-known').innerHTML = [...new Set(posts.flatMap(p => p.tags))].filter(t => !MAIN.includes(t)).map(t => `<option value="${esc(t)}">`).join('');
  $('f-main').onclick = $('f-free').onclick = e => { const t = e.target.closest('[data-t]')?.dataset.t; if (!t) return; v.tags = v.tags.includes(t) ? v.tags.filter(x => x !== t) : [...v.tags, t]; tags(); [...$('f-main').children].find(b => b.dataset.t === t)?.focus(); };
  const free = () => { const s = $('f-tag').value.trim().replace(/[’‘]/g, "'").replace(/\s+/g, ' '); err(); if (!s) return true; if (!/^[A-Za-z0-9][A-Za-z0-9 '&-]{0,29}$/.test(s)) { err(MSG.bad_tag); return false; } const t = MAIN.find(m => m.toLowerCase() === s.toLowerCase()) || s; if (!v.tags.some(x => x.toLowerCase() === t.toLowerCase())) v.tags.push(t); $('f-tag').value = ''; tags(); return true; };
  $('f-tag').onkeydown = e => { if (e.key === 'Enter' || e.key === ',') { e.preventDefault(); free(); } };
  const links = () => { $('f-links').innerHTML = v.links.map(r => `<button type="button" data-r="${r}">${esc(all.get(r)?.title || (worldOn && peopleOn ? 'เรื่องที่ถูกลบแล้ว' : 'กำลังโหลด…'))} ✕</button>`).join(''); keep(); };
  form.world = links;
  $('f-links').onclick = e => { const r = e.target.closest('[data-r]')?.dataset.r; if (r) { v.links = v.links.filter(x => x !== r); links(); } };
  const find = () => { const q = norm($('f-link').value).split(/\s+/).filter(Boolean), l = q.length ? [...all.values()].filter(x => x.ref !== 'p:' + was?.id && !v.links.includes(x.ref) && q.every(w => x.name.includes(w))).slice(0, 8) : []; $('f-found').innerHTML = l.map(x => `<button type="button" data-r="${x.ref}">${cover(x, true)}<span><b>${esc(x.title)}</b><small>${esc(x.tags.join(', '))}${x.sub ? ' · ' + esc(x.sub) : ''}</small></span></button>`).join('') || (q.length ? '<p class="muted">ไม่เจอเรื่องที่ชื่อตรงกัน</p>' : ''); wake($('f-found')); };
  $('f-link').oninput = find; $('f-link').onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); $('f-found').querySelector('button')?.click(); } };
  $('f-found').onclick = e => { const r = e.target.closest('[data-r]')?.dataset.r; if (!r) return; v.links.push(r); $('f-link').value = ''; find(); links(); $('f-link').focus(); };
  const take = pics($('f-pics'), v, keep, n => { up += n; $('f-go').disabled = up > 0; }); paste($('f-body'), take); tags(); links();
  $('f-no').onclick = () => { store.set(key, null); location.hash = was ? 'p-' + was.id : ''; };
  $('fm').onsubmit = async e => {
    e.preventDefault(); if (up || !free()) return; if (!v.title.trim()) { err(MSG.no_title); return $('f-title').focus(); } if (!v.tags.some(t => MAIN.includes(t))) return err(MSG.no_tag);
    $('f-go').disabled = true; err();
    try { const { post } = lost && await arrived(() => posts.find(p => p.mine && (was ? p.id === was.id && p.edited !== was.edited : true) && same(p, v)), 'post') || await call('/codex/post', { ...v, ...(was ? { id: was.id, seen: was.edited } : {}) }); store.set(key, null); posts = [post, ...posts.filter(p => p.id !== post.id)]; index(); location.hash = 'p-' + post.id; toast(was ? 'บันทึกแล้ว' : 'โพสต์แล้ว'); } catch (x) { lost ||= x.code === 'network'; if ($('f-go')) { $('f-go').disabled = false; fail($('f-err'), x); } }
  };
  if (!was && !v.title) $('f-title').focus();
}

/* ---------- ลบ เลิกลบ ข้อความแจ้ง ---------- */
let timer; function toast(t, undo) { const b = $('toast'); b.textContent = t; if (undo) { const u = document.createElement('button'); u.textContent = 'เลิกลบ'; u.onclick = () => { b.textContent = ''; undo(); }; b.append(u); } clearTimeout(timer); timer = setTimeout(() => { b.textContent = ''; }, undo ? 12000 : 3000); }
const oops = e => { if (e.code !== 'login') return toast(say(e)); clearTimeout(timer); relogin($('toast'), 'หมดเวลาเข้าสู่ระบบ เข้าสู่ระบบแล้วกดอีกครั้ง'); };
async function drop(kind, id) {
  const send = undo => call('/codex/drop', { kind, id, undo }), at = here?.ref;
  try { await send(false); } catch (e) { return oops(e); }
  const list0 = kind === 'post' ? posts : adds, x = list0.find(y => y.id === id), put = on => { if (kind === 'post') posts = on ? [x, ...posts] : posts.filter(y => y.id !== id); else adds = on ? [...adds, x].sort((a, b) => a.at - b.at) : adds.filter(y => y.id !== id); index(); };
  put(false); if (kind === 'post') location.hash = ''; else page(all.get(at));
  toast(kind === 'post' ? 'ลบโพสต์แล้ว' : 'ลบแล้ว', async () => { try { await send(true); put(true); route(); } catch (e) { oops(e); } });
}
function zoom(v) { let d = $('zoom'); if (!d) { d = document.createElement('dialog'); d.id = 'zoom'; d.onclick = () => d.close(); document.body.append(d); } d.innerHTML = '<img alt="">'; pic(v).then(u => { d.firstChild.src = u; }).catch(() => d.close()); d.showModal(); }

/* ---------- เส้นทาง ---------- */
let top0 = 0, was0 = '';
function route() {
  const h = location.hash.slice(1), m = /^([pnse])-([a-z0-9-]+?)(-edit)?$/.exec(h), x = m && all.get(`${m[1]}:${m[2]}`), to = h === 'new' ? 'new' : m ? 'page' : 'board';
  if (was0 === 'board' && to !== 'board') top0 = scrollY; was0 = to; here = null;
  if (h === 'new') form(null);
  else if (m && x) { if (m[3] && x.mine) form(x); else page(x); }
  else if (m && m[1] !== 'p' && !(m[1] === 'e' ? peopleOn : worldOn)) { app.innerHTML = '<p class="muted">กำลังดึงข้อมูลจาก Notion…</p>'; }
  else if (m) app.innerHTML = '<a class="back" href="#">◀ กลับไปที่บอร์ด</a><p>ไม่เจอเรื่องนี้ อาจถูกลบไปแล้ว</p>';
  else return board(), scrollTo(0, top0);
  scrollTo(0, 0);
}
document.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
  if (d.tag) { F.tags.has(d.tag) ? F.tags.delete(d.tag) : F.tags.add(d.tag); F.n = 48; list(); if (d.tag && b.closest(".nb-sec")) scrollTo(0, 0); [...$('tags').children].find(x => x.dataset.tag === d.tag)?.focus({ preventScroll: true }); }
  if (d.src) { F.src = d.src; F.n = 48; for (const x of $('src').children) x.setAttribute('aria-pressed', x.dataset.src === d.src); list(); if (!b.isConnected) { scrollTo(0, 0); $('src').querySelector(`[data-src="${d.src}"]`)?.focus({ preventScroll: true }); } }
  if (d.zoom) zoom(d.zoom);
  if (d.do === 'more') { F.n += 48; list(); } if (d.do === 'new') location.hash = 'new'; if (d.do === 'new-here') { from = here.ref; location.hash = 'new'; }
  if (d.do === 'edit') location.hash = `p-${here.id}-edit`; if (d.do === 'drop') drop('post', here.id); if (d.do === 'drop-add') drop('add', d.id);
  if (d.do === 'edit-add') editAdd(adds.find(y => y.id === d.id), here);
});

if (await gate(app, 'สมุดบันทึก DM')) {
  try {
    await load(); addEventListener('hashchange', () => { document.querySelectorAll('dialog[open]').forEach(d => d.close()); route(); }); route(); setInterval(sync, 45000); document.addEventListener('visibilitychange', sync);
    const show = () => { if ($('fm')) form.world(); else if ($('list')) list(); else if (!here) route(); else if (!$('add-t')?.value && document.activeElement?.tagName !== 'TEXTAREA') { const y = scrollY; page(all.get(here.ref) || here); scrollTo(0, y); } };
    loadWorld().then(show); loadPeople(show);
  } catch (e) { app.innerHTML = '<h1>สมุดบันทึก DM</h1><p class="err" role="alert"></p><button data-site="reload">โหลดหน้าใหม่</button>'; app.querySelector('.err').textContent = e.code === 'network' ? e.message : say(e); }
}
