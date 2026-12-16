// Uploading and replacing content. New files go to Cloudflare R2 (lib/files.ts);
// older ones stay in the private Supabase bucket "contents" and still play.
// The old content becomes inactive (not deleted), so it can come back.
import { deleteFile, fileUrl, isR2, R2_PREFIX, uploadFile } from './files'
import { logEvent } from './log-event'
import { supabase } from './supabase'
import type { Content, Parasha } from './types'

const BUCKET = 'contents'

/** Video length as 3:05, read from the file in the browser. Empty if it can't be read. */
export function videoDuration(file: File): Promise<string> {
  return new Promise((resolve) => {
    const v = document.createElement('video')
    const url = URL.createObjectURL(file)
    const done = (s: string) => { URL.revokeObjectURL(url); resolve(s) }
    v.preload = 'metadata'
    v.onloadedmetadata = () => {
      const t = Math.round(v.duration)
      done(Number.isFinite(t) ? `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}` : '')
    }
    v.onerror = () => done('')
    setTimeout(() => done(''), 5000)
    v.src = url
  })
}

export function kindOf(file: File): 'video' | 'image' | null {
  if (file.type.startsWith('video/')) return 'video'
  if (file.type.startsWith('image/')) return 'image'
  return null
}

/**
 * Upload a file to R2 and make it the active content of the parasha.
 * The new row starts inactive and empty; it becomes active only after the file is really in R2.
 * Any failure leaves things as they were.
 */
export async function replaceContent(parashaId: number, file: File, description: string, current: Content | undefined, onProgress?: (pct: number) => void) {
  const kind = kindOf(file)
  if (!kind) throw new Error('only video or image') // the dialogs check this before calling
  const duration = kind === 'video' ? await videoDuration(file) : ''

  const ins = await supabase.from('contents').insert({ parasha_id: parashaId, kind, file_path: null, description, duration, is_active: false }).select('id').single()
  if (ins.error) throw ins.error // the dialog turns it into a clear message, and logs it
  const id = ins.data.id as number
  const dropRow = () => supabase.from('contents').delete().eq('id', id)

  let fileId: string
  try { fileId = await uploadFile(id, file, onProgress) }
  catch (e) { await dropRow(); throw e }

  const set = await supabase.from('contents').update({ file_path: R2_PREFIX + fileId }).eq('id', id)
  if (set.error) { await deleteFile(fileId).catch(() => {}); await dropRow(); throw set.error }

  if (current) {
    const off = await supabase.from('contents').update({ is_active: false }).eq('id', current.id)
    if (off.error) throw off.error // the new one stays as an inactive version
  }
  const on = await supabase.from('contents').update({ is_active: true }).eq('id', id)
  if (on.error) {
    if (current) await supabase.from('contents').update({ is_active: true }).eq('id', current.id) // put the old one back
    throw on.error
  }
  void logEvent('record_created', { table: 'contents', record_id: id, what: `תוכן ${current ? 'הוחלף' : 'הועלה'} לפרשה ${parashaId}: ${description}`, parasha_id: parashaId })
}

/** Old versions (replaced, not active) whose file is in R2: these are what "ניקוי גרסאות ישנות" deletes. */
export const oldVersions = (contents: Content[]) => contents.filter((c) => !c.is_active && isR2(c.file_path))

/** Deletes the files of old versions from R2, and their rows. Active content is never touched. */
export async function cleanOldVersions(contents: Content[]): Promise<number> {
  let n = 0
  for (const c of oldVersions(contents)) {
    await deleteFile(c.file_path!.slice(R2_PREFIX.length))
    const del = await supabase.from('contents').delete().eq('id', c.id).eq('is_active', false)
    if (del.error) throw del.error
    n++
  }
  if (n) void logEvent('record_deleted', { table: 'contents', what: `ניקוי גרסאות ישנות: ${n} קבצים נמחקו` })
  return n
}

/** Bring back the most recent previous content. */
export async function restorePrevious(current: Content, previous: Content) {
  const off = await supabase.from('contents').update({ is_active: false }).eq('id', current.id)
  if (off.error) throw off.error
  const on = await supabase.from('contents').update({ is_active: true }).eq('id', previous.id)
  if (on.error) {
    await supabase.from('contents').update({ is_active: true }).eq('id', current.id)
    throw on.error
  }
  void logEvent('record_updated', { table: 'contents', record_id: previous.id, what: `חזרה לתוכן הקודם בפרשה ${current.parasha_id}`, fields: ['is_active'] })
}

/** A short-lived link to watch a file (the bucket is private). */
export async function signedUrl(path: string, seconds = 300): Promise<string> {
  if (isR2(path)) return fileUrl(path.slice(R2_PREFIX.length), seconds)
  const { data, error } = await supabase.storage.from(BUCKET).createSignedUrl(path, seconds)
  if (error) throw error
  return data.signedUrl
}

/** "וישב.mp4", "פרשת וישב.jpg" -> the parasha וישב. */
export function matchParasha(fileName: string, parashot: Parasha[]): Parasha | undefined {
  const base = fileName.replace(/\.[^.]+$/, '').replace(/^פרשת\s+/, '').replace(/[_-]+/g, ' ').trim()
  return parashot.find((p) => p.name === base)
}
