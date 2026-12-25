const BASE = import.meta.env.VITE_API_BASE || 'api'

async function req(path, opts = {}) {
  const r = await fetch(`${BASE}/${path}`, {
    credentials: 'same-origin',
    headers: opts.body instanceof FormData ? {} : { 'Content-Type': 'application/json' },
    ...opts,
  })
  let data = null
  try { data = await r.json() } catch { /* bukan JSON */ }
  if (!r.ok) throw new Error(data?.error || `Error ${r.status}`)
  return data
}
const post = (path, body) => req(path, { method: 'POST', body: JSON.stringify(body) })

export const api = {
  me: () => req('auth.php?action=me'),
  login: (username, password) => post('auth.php?action=login', { username, password }),
  register: (username, password) => post('auth.php?action=register', { username, password }),
  logout: () => post('auth.php?action=logout', {}),

  keys: () => req('keys.php'),
  addKey: (provider, label, api_key) => post('keys.php?action=add', { provider, label, api_key }),
  toggleKey: (id, enabled) => post('keys.php?action=toggle', { id, enabled }),
  deleteKey: (id) => post('keys.php?action=delete', { id }),
  syncBalances: () => post('keys.php?action=sync', {}),

  upload: (file) => {
    const fd = new FormData(); fd.append('file', file)
    return req('upload.php', { method: 'POST', body: fd })
  },
  generate: (payload) => post('jobs.php?action=create', payload),
  jobStatus: (id) => req(`jobs.php?action=status&id=${id}`),
  library: (mode = '') => req(`jobs.php?action=list${mode ? `&mode=${mode}` : ''}`),
  deleteJob: (id) => post('jobs.php?action=delete', { id }),

  notifications: () => req('notifications.php'),
  markRead: () => post('notifications.php?action=read', {}),

  chatList: () => req('chat.php'),
  chatSend: (message) => post('chat.php?action=send', { message }),
}
