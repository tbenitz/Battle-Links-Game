// Scores and preferences stay in this origin. An OPFS copy of the last
// configuration can restore settings if the browser blocks IndexedDB.
const db = new Promise((resolve) => {
  try {
    const request = indexedDB.open('battle-links-v1', 1)
    request.onupgradeneeded = () => {
      const d = request.result
      d.createObjectStore('profile')
      d.createObjectStore('rounds', { keyPath: 'date' })
    }
    request.onsuccess = () => resolve(request.result)
    request.onblocked = request.onerror = () => resolve(null)
  } catch {
    resolve(null)
  }
})
async function request(store, write, run) {
  const d = await db
  if (!d) return null
  return new Promise((resolve, reject) => {
    const tx = d.transaction(store, write ? 'readwrite' : 'readonly'),
      r = run(tx.objectStore(store))
    tx.oncomplete = () => resolve(r.result)
    tx.onabort = tx.onerror = () => reject(tx.error)
  })
}
async function file(create) {
  return (await navigator.storage.getDirectory()).getFileHandle('battle-links-preferences.json', { create })
}
export async function restore() {
  try {
    const p = await request('profile', false, (s) => s.get('prefs'))
    if (p) return p
  } catch {}
  try {
    return JSON.parse(await (await (await file(false)).getFile()).text())
  } catch {
    return {}
  }
}
let queue = Promise.resolve()
export function save(prefs) {
  const snapshot = structuredClone(prefs)
  return (queue = queue.then(async () => {
    let ok = false
    try {
      ok = !!(await request('profile', true, (s) => s.put(snapshot, 'prefs')))
    } catch {}
    try {
      const w = await (await file(true)).createWritable()
      await w.write(JSON.stringify(snapshot))
      await w.close()
      ok = true
    } catch {}
    return ok
  }))
}
export const record = (round) => request('rounds', true, (s) => s.put(round)).catch(() => null)
export const history = async () =>
  ((await request('rounds', false, (s) => s.getAll()).catch(() => null)) || []).reverse()
