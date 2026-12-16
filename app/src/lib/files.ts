// Files in Cloudflare R2 (private bucket). The browser never holds the R2 keys:
// the server functions check who asks and hand out short-lived signed links.
// Flow: files-upload-url -> PUT straight to R2 -> files-finalize.
import { supabase } from './supabase'

const TABLE = 'contents_files'
/** contents.file_path of a file in R2 is "r2:<file id>". Older files are a path in Supabase Storage. */
export const R2_PREFIX = 'r2:'
export const isR2 = (path: string | null | undefined) => !!path?.startsWith(R2_PREFIX)

/** Calls a server function; its Hebrew message ({ error }) becomes the error text. */
async function call<T>(name: string, body: Record<string, unknown>): Promise<T> {
  const { data, error } = await supabase.functions.invoke(name, { body })
  if (error) {
    const res = (error as { context?: Response }).context
    const msg = res && typeof res.json === 'function' ? await res.json().then((j) => j?.error).catch(() => '') : ''
    if (!msg) throw error
    // A Hebrew message the server wrote on purpose (e.g. "the storage is full"): shown as is,
    // like a Hebrew raise from the database (friendlyErrorText keeps those, by the P0001 code).
    throw Object.assign(new Error(msg), { code: 'P0001', status: res?.status })
  }
  return data as T
}

/** PUT with progress (fetch has no upload progress). */
function put(url: string, file: File, onProgress?: (pct: number) => void) {
  return new Promise<void>((resolve, reject) => {
    const x = new XMLHttpRequest()
    x.open('PUT', url)
    x.setRequestHeader('Content-Type', file.type)
    x.upload.onprogress = (e) => { if (e.lengthComputable) onProgress?.(Math.round((e.loaded / e.total) * 100)) }
    x.onload = () => (x.status >= 200 && x.status < 300 ? resolve() : reject(new Error(`R2 upload failed: ${x.status}`)))
    x.onerror = () => reject(new Error('R2 upload failed: network'))
    x.send(file)
  })
}

/** Uploads a file for a contents row. Returns the file id. On failure, nothing is left behind. */
export async function uploadFile(contentId: number, file: File, onProgress?: (pct: number) => void): Promise<string> {
  const { fileId, uploadUrl } = await call<{ fileId: string; uploadUrl: string }>('files-upload-url', {
    table: TABLE, parentId: contentId, filename: file.name, mimeType: file.type, byteSize: file.size,
  })
  try {
    await put(uploadUrl, file, onProgress)
    await call('files-finalize', { table: TABLE, fileId })
  } catch (e) {
    await deleteFile(fileId).catch(() => {}) // the row (and a half upload) go away
    throw e
  }
  return fileId
}

export async function fileUrl(fileId: string, seconds = 300): Promise<string> {
  const { url } = await call<{ url: string }>('files-download-url', { table: TABLE, fileId, seconds })
  return url
}

export async function deleteFile(fileId: string) {
  await call('files-delete', { table: TABLE, fileId })
}

/** How much of the R2 limit is used (owner only). */
export async function storageStatus(): Promise<{ used: number; limit: number } | null> {
  const { data, error } = await supabase.rpc('files_storage_status')
  if (error) throw error
  const row = Array.isArray(data) ? data[0] : data
  return row ? { used: Number(row.used_bytes), limit: Number(row.limit_bytes) } : null
}

export const gb = (bytes: number) => (bytes / 1e9).toLocaleString('he-IL', { maximumFractionDigits: 1, minimumFractionDigits: bytes && bytes < 1e8 ? 2 : 1 })
