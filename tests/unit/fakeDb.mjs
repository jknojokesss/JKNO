// In-memory stand-in for the supabase-js client, enough for the Jerky connector
// libs. jm_apply_entry is re-implemented here line-for-line from
// supabase-jerky-connector.sql so the optimistic-lock behaviour is exercised.
let seq = 0
const uuid = () => { seq++; return `00000000-0000-4000-8000-${String(seq).padStart(12, '0')}` }
const PK = { connector_prefs: 'key', store_profiles: 'partner_id' }
const DEFAULTS = {
  store_checks: () => ({ status: 'held', notes: '', received_date: '2026-12-15' }),
  consignment_log: () => ({ at: new Date().toLocaleDateString('en-CA', { timeZone: 'America/New_York' }) }),
  direct_sales: () => ({ sale_date: new Date().toLocaleDateString('en-CA', { timeZone: 'America/New_York' }) }),
  expenses: () => ({ exp_date: new Date().toLocaleDateString('en-CA', { timeZone: 'America/New_York' }) }),
  consignment_partners: () => ({ type: 'consignment', delivery_mode: 'drop_off' }),
}
export function makeDb(seed = {}, { failAll = false } = {}) {
  const T = JSON.parse(JSON.stringify(seed))
  const calls = { rpc: 0, writes: 0 }
  const from = (t) => {
    T[t] = T[t] || []
    const q = { f: [], ord: [], op: 'select', one: null, range: null }
    const run = () => {
      if (failAll) return { data: null, error: { message: 'down' } }
      let rows = T[t].filter((r) => q.f.every((fn) => fn(r)))
      if (q.op === 'insert') {
        const list = Array.isArray(q.patch) ? q.patch : [q.patch]
        const pk = PK[t]
        if (pk && list.some((r) => T[t].some((x) => x[pk] === r[pk]))) return { data: null, error: { message: 'duplicate key value violates unique constraint' } }
        rows = list.map((r) => ({ id: uuid(), created_at: new Date().toISOString(), ...(DEFAULTS[t] ? DEFAULTS[t]() : {}), ...r }))
        T[t].push(...rows); calls.writes++
      } else if (q.op === 'update') { rows.forEach((r) => Object.assign(r, q.patch)); calls.writes++ }
      else if (q.op === 'delete') { T[t] = T[t].filter((r) => !rows.includes(r)); calls.writes++ }
      else if (q.op === 'upsert') {
        const key = q.conflict || PK[t]
        rows = (Array.isArray(q.patch) ? q.patch : [q.patch]).map((p) => {
          let r = T[t].find((x) => x[key] === p[key])
          if (r) Object.assign(r, p); else { r = { id: uuid(), ...p }; T[t].push(r) }
          return r
        })
        calls.writes++
      }
      for (const [c, asc] of [...q.ord].reverse()) rows = [...rows].sort((a, b) => String(a[c] ?? '').localeCompare(String(b[c] ?? '')) * (asc ? 1 : -1))
      if (q.range) rows = rows.slice(q.range[0], q.range[1] + 1)
      if (q.one === 'single') return rows.length === 1 ? { data: rows[0], error: null } : { data: null, error: { message: 'not exactly one row' } }
      if (q.one === 'maybe') return rows.length > 1 ? { data: null, error: { message: 'multiple rows' } } : { data: rows[0] || null, error: null }
      return { data: rows, error: null }
    }
    const api = {
      select() { return api },
      order(c, o) { q.ord.push([c, !(o && o.ascending === false)]); return api },
      range(a, b) { q.range = [a, b]; return api },
      eq(c, v) { q.f.push((r) => (typeof v === 'number' ? Number(r[c]) === v : r[c] === v)); return api },
      in(c, vs) { q.f.push((r) => vs.includes(r[c])); return api },
      lte(c, v) { q.f.push((r) => r[c] <= v); return api },
      lt(c, v) { q.f.push((r) => r[c] < v); return api },
      gte(c, v) { q.f.push((r) => r[c] >= v); return api },
      like(c, pat) { const p = pat.replace(/%$/, ''); q.f.push((r) => String(r[c]).startsWith(p)); return api },
      ilike(c, v) { q.f.push((r) => String(r[c] || '').toLowerCase() === String(v).toLowerCase()); return api },
      not(c) { q.f.push((r) => r[c] != null); return api },
      insert(p) { q.op = 'insert'; q.patch = p; return api },
      update(p) { q.op = 'update'; q.patch = p; return api },
      upsert(p, o) { q.op = 'upsert'; q.patch = p; q.conflict = o && o.onConflict; return api },
      delete() { q.op = 'delete'; return api },
      single() { q.one = 'single'; return Promise.resolve(run()) },
      maybeSingle() { q.one = 'maybe'; return Promise.resolve(run()) },
      then(a, b) { return Promise.resolve(run()).then(a, b) },
    }
    return api
  }
  const rpc = async (name, a) => {
    calls.rpc++
    if (failAll) return { error: { message: 'down' } }
    if (name !== 'jm_apply_entry') return { error: { message: 'no such function' } }
    const cur = T.consignment_partners.find((x) => x.id === a.p_partner)
    if (!cur) return { error: { message: 'store not found' } }
    const e = a.p_expect, n = (T.consignment_log || []).filter((l) => l.partner_id === a.p_partner).length
    const changed = { message: 'store changed since the plan; plan again' }
    if (Number(cur.sent || 0) !== Number(e.sent || 0) || Number(cur.paid || 0) !== Number(e.paid || 0) || Number(cur.returned || 0) !== Number(e.returned || 0)
      || (cur.counted ?? null) !== (e.counted ?? null) || Number(cur.price || 0) !== Number(e.price || 0) || n !== e.log_count) return { error: changed }
    if (a.p_delete_log) {
      const i = T.consignment_log.findIndex((l) => l.id === a.p_delete_log && l.partner_id === a.p_partner)
      if (i < 0) return { error: changed }
      T.consignment_log.splice(i, 1)
    }
    for (const k of ['sent', 'paid', 'returned', 'counted', 'counted_date', 'price', 'restock', 'delivery_mode']) if (k in a.p_patch) cur[k] = a.p_patch[k]
    for (const l of a.p_logs || []) T.consignment_log.push({ id: uuid(), partner_id: a.p_partner, at: l.at, note: l.note, created_at: new Date().toISOString() })
    return { error: null }
  }
  return { from, rpc, T, calls }
}
