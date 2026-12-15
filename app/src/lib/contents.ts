// Uploading and replacing content. The file goes to the private bucket "contents";
// the old content becomes inactive (not deleted), so it can come back.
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

/** Upload a file and make it the active content of the parasha. */
export async function replaceContent(parashaId: number, file: File, description: string, current: Content | undefined) {
  const kind = kindOf(file)
  if (!kind) throw new Error('אפשר להעלות רק סרטון או תמונה.')
  const ext = (file.name.match(/\.[a-z0-9]+$/i)?.[0] ?? '').toLowerCase()
  const path = `${parashaId}/${Date.now()}${ext}`
  const up = await supabase.storage.from(BUCKET).upload(path, file, { contentType: file.type })
  if (up.error) throw new Error('הקובץ לא עלה: ' + up.error.message)
  const duration = kind === 'video' ? await videoDuration(file) : ''

  if (current) {
    const off = await supabase.from('contents').update({ is_active: false }).eq('id', current.id)
    if (off.error) throw new Error(off.error.message)
  }
  const ins = await supabase.from('contents').insert({ parasha_id: parashaId, kind, file_path: path, description, duration }).select('id').single()
  if (ins.error) {
    if (current) await supabase.from('contents').update({ is_active: true }).eq('id', current.id) // put the old one back
    throw new Error(ins.error.message)
  }
  void logEvent('record_created', { table: 'contents', record_id: ins.data.id, what: `תוכן ${current ? 'הוחלף' : 'הועלה'} לפרשה ${parashaId}: ${description}`, parasha_id: parashaId })
}

/** Bring back the most recent previous content. */
export async function restorePrevious(current: Content, previous: Content) {
  const off = await supabase.from('contents').update({ is_active: false }).eq('id', current.id)
  if (off.error) throw new Error(off.error.message)
  const on = await supabase.from('contents').update({ is_active: true }).eq('id', previous.id)
  if (on.error) {
    await supabase.from('contents').update({ is_active: true }).eq('id', current.id)
    throw new Error(on.error.message)
  }
  void logEvent('record_updated', { table: 'contents', record_id: previous.id, what: `חזרה לתוכן הקודם בפרשה ${current.parasha_id}`, fields: ['is_active'] })
}

/** A short-lived link to watch a file (the bucket is private). */
export async function signedUrl(path: string, seconds = 300): Promise<string> {
  const { data, error } = await supabase.storage.from(BUCKET).createSignedUrl(path, seconds)
  if (error) throw new Error(error.message)
  return data.signedUrl
}

/** "וישב.mp4", "פרשת וישב.jpg" -> the parasha וישב. */
export function matchParasha(fileName: string, parashot: Parasha[]): Parasha | undefined {
  const base = fileName.replace(/\.[^.]+$/, '').replace(/^פרשת\s+/, '').replace(/[_-]+/g, ' ').trim()
  return parashot.find((p) => p.name === base)
}
