// โหลดข้อมูลกฎตอนเปิดเว็บ + แคชใน IndexedDB 7 วัน
// ไม่มีข้อมูลจากหนังสือฝังอยู่ในเว็บ: ทุกอย่างดึงสดจาก GitHub ตอนใช้งาน

export const SRC = 'https://raw.githubusercontent.com/5etools-mirror-3/5etools-src/main/data/';
export const BREW = 'https://raw.githubusercontent.com/TheGiddyLimit/homebrew/master/';
export const ERA_2024 = '2024-09-17'; // วันวางขาย Player's Handbook (2024)
const CACHE_DAYS = 7;

/* ---------- แคช ---------- */
let dbp = null;
function idb() {
  if (!dbp) dbp = new Promise(res => {
    try {
      const r = indexedDB.open('halcyon-dmtools', 1);
      r.onupgradeneeded = () => r.result.createObjectStore('json');
      r.onsuccess = () => res(r.result);
      r.onerror = () => res(null);
    } catch { res(null); }
  });
  return dbp;
}
async function cacheGet(k) {
  const db = await idb(); if (!db) return null;
  return new Promise(res => {
    try {
      const q = db.transaction('json').objectStore('json').get(k);
      q.onsuccess = () => { const v = q.result; res(v && Date.now() - v.t < CACHE_DAYS * 864e5 ? v.d : null); };
      q.onerror = () => res(null);
    } catch { res(null); }
  });
}
async function cachePut(k, d) {
  const db = await idb(); if (!db) return;
  try { db.transaction('json', 'readwrite').objectStore('json').put({ t: Date.now(), d }, k); } catch {}
}
export async function clearCache() {
  const db = await idb(); if (!db) return;
  await new Promise(res => { const t = db.transaction('json', 'readwrite'); t.objectStore('json').clear(); t.oncomplete = res; t.onerror = res; });
}

export async function getJSON(url, onProgress) {
  const hit = await cacheGet(url);
  if (hit) return hit;
  // เน็ตสะดุดหรือค้างเกิน 30 วินาทีก่อนเริ่มตอบ: ลองอีก 1 ครั้ง ไฟล์ที่ไม่มีจริง (404) ไม่ต้องลองซ้ำ
  const ask = async () => { const c = new AbortController(), t = setTimeout(() => c.abort(), 30000); try { const r = await fetch(url, { signal: c.signal }); if (r.status >= 500 || r.status === 429) throw new Error(`${r.status} ${url}`); return r; } finally { clearTimeout(t); } };
  const r = await ask().catch(async () => { await new Promise(ok => setTimeout(ok, 700)); return ask(); });
  if (!r.ok) throw new Error(`${r.status} ${url}`);
  let d;
  if (onProgress && r.body && r.body.getReader) {
    const rd = r.body.getReader(); const parts = []; let n = 0;
    for (;;) { const { done, value } = await rd.read(); if (done) break; parts.push(value); n += value.length; onProgress(n); }
    const buf = new Uint8Array(n); let o = 0; for (const p of parts) { buf.set(p, o); o += p.length; }
    d = JSON.parse(new TextDecoder().decode(buf));
  } else d = await r.json();
  cachePut(url, d);
  return d;
}

/* ---------- รายชื่อแหล่งข้อมูล ---------- */
// เล่มทางการยุค 2024: วันวางขาย >= วันวางขาย PHB 2024 และมีไฟล์มอน
export async function officialSources() {
  const [idx, books, advs] = await Promise.all([
    getJSON(SRC + 'bestiary/index.json'), getJSON(SRC + 'books.json'), getJSON(SRC + 'adventures.json')]);
  const meta = {};
  for (const b of [...books.book, ...advs.adventure]) meta[b.id] = { name: b.name, published: b.published || '' };
  const out = [];
  for (const [src, file] of Object.entries(idx)) {
    const m = meta[src];
    if (m && m.published >= ERA_2024) out.push({ id: src, name: m.name, published: m.published, url: SRC + 'bestiary/' + file, kind: 'official' });
  }
  out.sort((a, b) => a.published.localeCompare(b.published));
  return { list: out, allIndex: idx };
}

// Homebrew ฉบับ 2024 (e=1) ที่มีมอน
export async function brewSources() {
  const [props, meta] = await Promise.all([getJSON(BREW + '_generated/index-props.json'), getJSON(BREW + '_generated/index-meta.json')]);
  const out = [];
  for (const path of Object.keys(props.monster || {})) {
    const fn = path.split('/').slice(1).join('/');
    const m = meta[fn];
    if (!m || m.e !== 1) continue;
    if (/adventurers league/i.test(path)) continue;
    const author = fn.split(';')[0];
    out.push({ id: path, name: (m.n || [fn])[0].trim(), author, partner: !!m.p, wip: m.s === 'wip', abbr: m.a || [],
      url: BREW + path.split('/').map(encodeURIComponent).join('/'), kind: 'brew' });
  }
  out.sort((a, b) => a.name.localeCompare(b.name));
  return out;
}

/* ---------- _copy / _mod ---------- */
const low = s => String(s ?? '').toLowerCase(), key = (name, source) => `${String(name).toLowerCase()}|${String(source).toLowerCase()}`;

function applyTxt(obj, rep, flags, props) {
  const re = new RegExp(rep.replace, flags || 'g');
  const walk = v => typeof v === 'string' ? v.replace(re, rep.with)
    : Array.isArray(v) ? v.map(walk)
    : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, k === 'name' && !props ? x : walk(x)])) : v;
  const targets = props || ['action', 'bonus', 'reaction', 'trait', 'legendary', 'mythic', 'spellcasting', 'variant'];
  for (const p of targets) if (obj[p]) obj[p] = walk(obj[p]);
}
const asArr = x => x == null ? [] : Array.isArray(x) ? x : [x];
const named = (arr, n) => arr.findIndex(e => e && (e === n || (e.name && e.name.toLowerCase() === String(n).toLowerCase())));

/** ตัวแปรใน _mod เช่น <$title_short_name$> หรือ <$to_hit__str$> คิดจากค่าของมอนตัวนั้น */
const ABM = (m, a) => Math.floor(((typeof m[a] === 'number' ? m[a] : 10) - 10) / 2);
function pbNow(m) { const c = String(m.cr?.cr ?? m.cr ?? 0), n = c.includes('/') ? 0 : +c || 0; return n < 5 ? 2 : 2 + Math.ceil((n - 4) / 4); }
function fillVars(v, m) {
  if (typeof v === 'string') return v.replace(/<\$([^$]+)\$>/g, (_, t) => {
    const [k, a] = t.split('__'), short = m.shortName && m.shortName !== true ? m.shortName : m.isNamedCreature ? m.name.split(/[ ,]/)[0] : m.name.toLowerCase();
    if (k === 'name') return m.name; if (k === 'short_name') return m.isNamedCreature ? short : 'the ' + short; if (k === 'title_short_name') return m.isNamedCreature ? short : 'The ' + short;
    if (k === 'dc' || k === 'spell_dc') return 8 + pbNow(m) + ABM(m, a); if (k === 'to_hit') { const n = pbNow(m) + ABM(m, a); return (n >= 0 ? '+' : '') + n; }
    if (k === 'damage_mod') { const n = ABM(m, a); return n ? (n > 0 ? ' + ' : ' - ') + Math.abs(n) : ''; }
    if (k === 'damage_avg') { const x = a.replace(/\b(str|dex|con|int|wis|cha)\b/g, z => ABM(m, z)); return /^[\d\s.+*-]+$/.test(x) ? Math.floor(x.split('+').reduce((n, y) => n + y.split('*').reduce((q, z) => q * z, 1), 0)) : ''; }
    return '';
  });
  return Array.isArray(v) ? v.map(x => fillVars(x, m)) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, fillVars(x, m)])) : v;
}
function applyMod(m, prop, mod) {
  if (prop.includes('.')) { const path = prop.split('.'), last = path.pop(); let o = m; for (const k of path) o = o?.[k]; if (o) applyMod(o, last, mod); return; } // เช่น spellcasting.0.daily.1e
  mod = fillVars(mod, m);
  for (const md of asArr(mod)) {
    if (typeof md === 'string') { if (md === 'remove') delete m[prop]; continue; }
    const arr = () => (m[prop] = Array.isArray(m[prop]) ? m[prop] : []);
    switch (md.mode) {
      case 'replaceTxt': applyTxt(m, md, md.flags, prop === '*' ? null : [prop]); break;
      case 'appendArr': arr().push(...asArr(md.items)); break;
      case 'prependArr': arr().unshift(...asArr(md.items)); break;
      case 'insertArr': arr().splice(md.index, 0, ...asArr(md.items)); break;
      case 'appendIfNotExistsArr': for (const it of asArr(md.items)) if (named(arr(), it.name ?? it) < 0) arr().push(it); break;
      case 'replaceArr': case 'replaceOrAppendArr': {
        const a = arr(); const i = typeof md.replace === 'object' && md.replace.index != null ? md.replace.index : named(a, md.replace);
        if (i >= 0) a.splice(i, 1, ...asArr(md.items)); else if (md.mode === 'replaceOrAppendArr') a.push(...asArr(md.items));
        break; }
      case 'removeArr': { const a = arr(); for (const n of asArr(md.names || md.items)) { const i = named(a, n.name ?? n); if (i >= 0) a.splice(i, 1); } break; }
      case 'setProp': { const path = md.prop.split('.'); let o = m; while (path.length > 1) { const p = path.shift(); o = o[p] = o[p] || {}; } o[path[0]] = md.value; break; }
      case 'renameArr': for (const x of asArr(md.renames)) { const i = named(arr(), x.rename); if (i >= 0) m[prop][i] = { ...m[prop][i], name: x.with }; } break;
      case 'addSaves': m.save = { ...(m.save || {}), ...md.saves }; break;
      case 'addSkills': m.skill = { ...(m.skill || {}), ...Object.fromEntries(Object.entries(md.skills).map(([k, v]) => [k, `+${v}`])) }; break;
      case 'addSenses': m.senses = [...asArr(m.senses), ...asArr(md.senses).map(s => `${s.type} ${s.range} ft.`)]; break;
      case 'scalarAddProp': for (const [k, v] of Object.entries(md.prop === '*' ? {} : { [md.prop]: md.scalar })) if (typeof m[k] === 'number') m[k] += v; break;
      case 'scalarAddHit': case 'scalarAddDc': {
        const tag = md.mode === 'scalarAddHit' ? 'hit' : 'dc';
        const re = new RegExp(`\\{@${tag} ([-+]?\\d+)\\}`, 'g');
        const walk = v => typeof v === 'string' ? v.replace(re, (_, n) => `{@${tag} ${+n + md.scalar}}`)
          : Array.isArray(v) ? v.map(walk) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([a, b]) => [a, walk(b)])) : v;
        for (const p of /^[*_]$/.test(prop) ? ['action', 'bonus', 'reaction', 'trait', 'legendary', 'mythic', 'spellcasting'] : [prop]) if (m[p]) m[p] = walk(m[p]);
        break; }
      case 'addSpells': case 'replaceSpells': case 'removeSpells': {
        const sc = asArr(m.spellcasting)[0]; if (!sc) break;
        const edit = (old, x) => md.mode === 'addSpells' ? [...asArr(old), ...asArr(x)] : md.mode === 'removeSpells' ? asArr(old).filter(y => !asArr(x).includes(y)) : asArr(old).flatMap(y => { const z = asArr(x).find(w => w.replace === y); return z ? asArr(z.with) : [y]; });
        for (const [k, v] of Object.entries(md)) { if (k === 'mode') continue;
          if (k === 'spells') for (const [lv, x] of Object.entries(v)) { const o = (sc.spells ||= {})[lv] ||= { spells: [] }; if (x.slots) o.slots = x.slots; o.spells = edit(o.spells, x.spells ?? x); }
          else if (Array.isArray(v)) sc[k] = edit(sc[k], v); else for (const [n, x] of Object.entries(v)) (sc[k] ||= {})[n] = edit(sc[k][n], x); }
        break; }
      default: break;
    }
  }
}

export async function resolveCopies(monsters, lookup, fetchSource, templates) {
  // lookup: Map key -> monster (ข้อมูลดิบ) ; fetchSource(src) => โหลดไฟล์เล่มนั้นเพิ่มเมื่อหาต้นแบบไม่เจอ
  const done = new Map();
  async function resolve(m, depth = 0) {
    if (!m._copy) return m;
    const k = key(m.name, m.source);
    if (done.has(k)) return done.get(k);
    let base = lookup.get(key(m._copy.name, m._copy.source));
    if (!base && fetchSource) { await fetchSource(m._copy.source); base = lookup.get(key(m._copy.name, m._copy.source)); }
    if (!base || depth > 5) { const o = { ...m, _broken: true }; done.set(k, o); return o; }
    base = await resolve(base, depth + 1);
    const out = structuredClone(base), tps = m._copy._templates ? (await templates?.() || []) : [], tp = asArr(m._copy._templates).map(t => tps.find(x => low(x.name) === low(t.name) && low(x.source) === low(t.source))).filter(Boolean);
    out._from = m._from; out._kind = m._kind; // สำเนาของมอนจากเล่มอื่นอยู่ในเล่มที่เขียนมัน ไม่ใช่เล่มต้นฉบับ
    for (const t of tp) for (const [k2, v] of Object.entries(t.apply?._root || {})) out[k2] = structuredClone(v);
    for (const [k2, v] of Object.entries(m)) if (!k2.startsWith('_')) out[k2] = structuredClone(v);
    delete out._copy; delete out.reprintedAs; delete out._isCopy;
    const mods = m._copy._mod || {};
    for (const t of tp) for (const [p, md] of Object.entries(t.apply?._mod || {})) applyMod(out, p, md);
    for (const [p, md] of Object.entries(mods)) applyMod(out, p, md);
    done.set(k, out);
    return out;
  }
  const res = [];
  for (const m of monsters) res.push(await resolve(m));
  return res;
}

/** มอนอัญเชิญที่มีหลายแบบ เช่น Bestial Spirit (Air / Land / Water): แยกเป็นตัวละรายการ HP และท่าจะตรงแบบนั้น */
function versions(m) {
  const vs = m._versions; if (!vs?.length) return [m];
  const all = vs.flatMap(v => !v._abstract ? [v] : (v._implementations || []).map(i => { const { _variables: x = {}, ...own } = i; return { ...JSON.parse(JSON.stringify(v._abstract).replace(/\{\{(\w+)\}\}/g, (_, k) => x[k] ?? '')), ...own }; }));
  const out = all.map(({ _mod = {}, ...v }) => {
    const o = structuredClone(m); delete o._versions; for (const [p, md] of Object.entries(_mod)) applyMod(o, p, structuredClone(md));
    for (const [k, x] of Object.entries(v)) if (x === null) delete o[k]; else o[k] = structuredClone(x);
    o.source = m.source; if (!low(o.name).startsWith(low(m.name.replace(/ \(.*/, '')))) o.name = `${m.name}: ${o.name}`; return o; });
  return all.length > 1 ? out : [m, ...out];
}

/* ---------- ตัวโหลดหลัก ---------- */
export class Bestiary {
  constructor() { this.raw = new Map(); this.list = []; this.loaded = new Set(); this.done = new Map(); this.failed = []; this.allIndex = {}; this.defs = new Map(); this.lairs = new Map(); }
  async loadFile(src, onProgress) {
    if (src.kind === 'base' && this.loaded.has(src.url)) return [];
    const d = await getJSON(src.url, onProgress);
    this.loaded.add(src.url);
    // คำที่เล่มนั้นนิยามเอง เช่น Condition หรือ Spell ของ Homebrew ใช้ตอนกดชื่อใน Stat Block
    if (src.kind === 'brew') for (const [k, l] of Object.entries({ rule: ['condition', 'status', 'disease', 'variantrule', 'hazard', 'action'], spell: ['spell'], item: ['item', 'baseitem'] })) for (const p of l) for (const x of d[p] || []) { const n = `${k}:${String(x.name).toLowerCase()}`; if (!x._copy && !this.defs.has(n)) this.defs.set(n, { raw: x, book: src.name }); }
    for (const g of d.legendaryGroup || []) this.lairs.set(key(g.name, g.source), g);
    const ms = (d.monster || []).map(m => ({ ...m, _from: src.id, _kind: src.kind }));
    for (const m of ms) this.raw.set(key(m.name, m.source), m);
    return ms;
  }
  /** Lair Actions และ Regional Effects ของมอนตัวนี้ (ถ้ามี) */
  lairOf(m, depth = 0) {
    const r = m.legendaryGroup, g = r && this.lairs.get(key(r.name, r.source)); if (!g?._copy || depth > 3) return g || null;
    const out = { ...this.lairOf({ legendaryGroup: g._copy }, depth + 1), ...g };
    for (const [k, l] of Object.entries(g._copy._mod || {})) for (const x of asArr(l)) { const it = asArr(x.items || []), old = out[k] || []; if (x.mode === 'appendArr') out[k] = [...old, ...it]; else if (x.mode === 'prependArr') out[k] = [...it, ...old]; }
    return out;
  }
  async fetchSourceById(id) {
    const f = Object.entries(this.allIndex).find(([s]) => s.toLowerCase() === String(id).toLowerCase());
    if (!f) { // ต้นฉบับอยู่ใน Homebrew อีกเล่ม
      try { const x = Object.entries(await getJSON(BREW + '_generated/index-sources.json')).find(([s]) => low(s) === low(id)); if (x) await this.loadFile({ id, url: BREW + x[1].split('/').map(encodeURIComponent).join('/'), kind: 'base' }); } catch {}
      return;
    }
    try { await this.loadFile({ id: f[0], url: SRC + 'bestiary/' + f[1], kind: 'base' }); } catch {}
  }
  async add(sources, onStep) {
    const fresh = []; this.failed = [];
    if (!this.lairOk) await getJSON(SRC + 'bestiary/legendarygroups.json').then(d => { this.lairOk = true; for (const g of d.legendaryGroup || []) this.lairs.set(key(g.name, g.source), g); }).catch(() => {}); // ไม่มีก็ยังใช้มอนได้ แค่ไม่มี Lair
    for (const [i, s] of sources.entries()) {
      if (this.done.has(s.id)) continue; // เคยโหลดแล้ว ปิดแล้วเปิดใหม่ใช้ชุดเดิม
      onStep?.(i, sources.length, s);
      try { fresh.push(...await this.loadFile(s)); this.done.set(s.id, []); } catch (e) { this.failed.push(s.name); console.warn('โหลดไม่ได้', s.url, e); }
    }
    const resolved = await resolveCopies(fresh, this.raw, id => this.fetchSourceById(id), () => this.tpl ||= getJSON(SRC + 'bestiary/template.json').then(d => d.monsterTemplate).catch(() => { this.tpl = null; return []; }));
    for (const m of resolved) if (m._kind !== 'base' && !m._broken) this.done.get(m._from)?.push(...m.cr == null ? versions(m) : [m]);
    this.list = [...this.done.values()].flat();
    this.list.sort((a, b) => a.name.localeCompare(b.name));
    return resolved.length;
  }
}
