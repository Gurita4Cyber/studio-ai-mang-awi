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
  testKey: (id) => post('keys.php?action=test', { id }),

  upload: (file, onProgress) => new Promise((resolve, reject) => {
    const fd = new FormData(); fd.append('file', file)
    const xhr = new XMLHttpRequest()
    xhr.open('POST', `${BASE}/upload.php`)
    xhr.withCredentials = true
    xhr.upload.onprogress = (e) => {
      if (onProgress && e.lengthComputable) onProgress(Math.round((e.loaded / e.total) * 100))
    }
    xhr.onload = () => {
      let data = null
      try { data = JSON.parse(xhr.responseText) } catch { /* bukan JSON */ }
      if (xhr.status >= 200 && xhr.status < 300) { onProgress && onProgress(100); resolve(data) }
      else reject(new Error(data?.error || `Error ${xhr.status}`))
    }
    xhr.onerror = () => reject(new Error('Upload gagal — koneksi terputus.'))
    xhr.send(fd)
  }),
  generate: (payload) => post('jobs.php?action=create', payload),
  jobStatus: (id) => req(`jobs.php?action=status&id=${id}`),
  fetchResultBlob: async (id) => {
    const r = await fetch(`${BASE}/jobs.php?action=fetch_result&id=${id}`, { credentials: 'same-origin' })
    if (!r.ok) { let d = null; try { d = await r.json() } catch { /* bukan JSON */ } throw new Error(d?.error || `Gagal mengambil hasil bagian (Error ${r.status}).`) }
    return r.blob()
  },
  saveConcat: (file, meta, onProgress) => new Promise((resolve, reject) => {
    const fd = new FormData(); fd.append('file', file); fd.append('meta', JSON.stringify(meta))
    const xhr = new XMLHttpRequest()
    xhr.open('POST', `${BASE}/jobs.php?action=save_concat`)
    xhr.withCredentials = true
    xhr.upload.onprogress = (e) => {
      if (onProgress && e.lengthComputable) onProgress(Math.round((e.loaded / e.total) * 100))
    }
    xhr.onload = () => {
      let data = null
      try { data = JSON.parse(xhr.responseText) } catch { /* bukan JSON */ }
      if (xhr.status >= 200 && xhr.status < 300) resolve(data)
      else reject(new Error(data?.error || `Error ${xhr.status}`))
    }
    xhr.onerror = () => reject(new Error('Upload hasil sambungan gagal — koneksi terputus.'))
    xhr.send(fd)
  }),
  library: (mode = '') => req(`jobs.php?action=list${mode ? `&mode=${mode}` : ''}`),
  deleteJob: (id) => post('jobs.php?action=delete', { id }),

  notifications: () => req('notifications.php'),
  markRead: () => post('notifications.php?action=read', {}),

  chatList: () => req('chat.php'),
  chatSend: (message) => post('chat.php?action=send', { message }),

  content: () => req('content.php'),
  adminOverview: () => req('admin.php?action=overview'),
  adminSaveContent: (content) => post('admin.php?action=save_content', { content }),
  adminSetAdmin: (id, is_admin) => post('admin.php?action=set_admin', { id, is_admin }),
  adminUpload: (file, field, onProgress) => new Promise((resolve, reject) => {
    const fd = new FormData(); fd.append('file', file); fd.append('field', field)
    const xhr = new XMLHttpRequest()
    xhr.open('POST', `${BASE}/admin.php?action=upload`)
    xhr.withCredentials = true
    xhr.upload.onprogress = (e) => {
      if (onProgress && e.lengthComputable) onProgress(Math.round((e.loaded / e.total) * 100))
    }
    xhr.onload = () => {
      let data = null
      try { data = JSON.parse(xhr.responseText) } catch { /* bukan JSON */ }
      if (xhr.status >= 200 && xhr.status < 300) { onProgress && onProgress(100); resolve(data) }
      else reject(new Error(data?.error || `Error ${xhr.status}`))
    }
    xhr.onerror = () => reject(new Error('Upload gagal — koneksi terputus.'))
    xhr.send(fd)
  }),
}
