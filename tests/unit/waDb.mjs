// Small in-memory supabase stand-in for the texting code (webhook, wa-send, cron).
let seq = 0
export function makeDb(seed = {}) {
  const T = JSON.parse(JSON.stringify(seed))
  const from = (t) => {
    T[t] ||= []
    const q = { f: [], op: 'select', one: false, lim: null }
    const run = () => {
      let rows = T[t].filter((r) => q.f.every((fn) => fn(r)))
      if (q.op === 'insert') {
        const row = { id: `id${++seq}`, created_at: new Date().toISOString(), ...(t === 'wa_outbox' ? { status: 'queued' } : {}), ...q.patch }
        if (row.dedupe_key && T[t].some((r) => r.dedupe_key === row.dedupe_key)) return { data: null, error: { code: '23505', message: 'dup' } }
        T[t].push(row); rows = [row]
      } else if (q.op === 'update') rows.forEach((r) => Object.assign(r, q.patch))
      else if (q.op === 'delete') T[t] = T[t].filter((r) => !rows.includes(r))
      if (q.lim != null) rows = rows.slice(0, q.lim)
      const copy = JSON.parse(JSON.stringify(rows))
      return { data: q.one ? copy[0] ?? null : copy, error: null }
    }
    const api = {
      select: () => api, order: () => api, or: () => api,
      not: (c) => { q.f.push((r) => r[c] != null); return api },
      eq: (c, v) => { q.f.push((r) => r[c] === v); return api },
      gte: (c, v) => { q.f.push((r) => r[c] >= v); return api },
      lt: (c, v) => { q.f.push((r) => r[c] < v); return api },
      in: (c, v) => { q.f.push((r) => v.includes(r[c])); return api },
      limit: (n) => { q.lim = n; return api },
      insert: (p) => { q.op = 'insert'; q.patch = p; return api },
      update: (p) => { q.op = 'update'; q.patch = p; return api },
      delete: () => { q.op = 'delete'; return api },
      maybeSingle: () => { q.one = true; return Promise.resolve(run()) },
      then: (a, b) => Promise.resolve(run()).then(a, b),
    }
    return api
  }
  return { from, T }
}
