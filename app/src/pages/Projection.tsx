// The projection (screens-spec.html "play"): full screen, the school's name in the corner, a video loops until stopped.
// The controls hide after a moment without the mouse; Esc (outside full screen) ends the projection.
import { logError } from '../lib/error-logging/log-error'
import { useEffect, useRef, useState } from 'react'
import { Poster } from '../components/Poster'
import type { Content } from '../lib/types'

type Props = { content: Content; name: string; pid: number; school: string; getUrl: (path: string) => Promise<string>; onClose: () => void }

const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`

export function Projection({ content, name, pid, school, getUrl, onClose }: Props) {
  const box = useRef<HTMLDivElement>(null)
  const video = useRef<HTMLVideoElement>(null)
  const [url, setUrl] = useState<string | null>(null)
  const [missing, setMissing] = useState(false)
  const [loop, setLoop] = useState(true)
  const [idle, setIdle] = useState(false)
  const [full, setFull] = useState(!!document.fullscreenElement)
  const [state, setState] = useState('')
  const [pos, setPos] = useState(0)
  const isVideo = content.kind === 'video'

  // the file: a long-lived signed link, opened only now (the bucket is private)
  useEffect(() => {
    if (!content.file_path) { setMissing(true); return }
    getUrl(content.file_path).then(setUrl).catch((e) => { void logError({ source: 'projection', error: e, context: { content_id: content.id } }); setMissing(true) })
  }, [content.file_path, getUrl])

  // full screen on start, and back out on close
  useEffect(() => {
    document.documentElement.requestFullscreen?.().catch(() => {})
    const onFs = () => setFull(!!document.fullscreenElement)
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape' && !document.fullscreenElement) onClose() }
    document.addEventListener('fullscreenchange', onFs)
    document.addEventListener('keydown', onKey)
    box.current?.querySelector<HTMLElement>('.s-ctrl button')?.focus()
    return () => {
      document.removeEventListener('fullscreenchange', onFs)
      document.removeEventListener('keydown', onKey)
      if (document.fullscreenElement) document.exitFullscreen().catch(() => {})
    }
  }, [onClose])

  // the controls hide after 2.5 seconds without the mouse
  useEffect(() => {
    if (idle) return
    const t = setTimeout(() => { if (!box.current?.contains(document.activeElement) || document.activeElement === document.body) setIdle(true) }, 2500)
    return () => clearTimeout(t)
  }, [idle])

  const onTime = () => {
    const v = video.current
    if (!v || !v.duration) return
    setPos(v.currentTime / v.duration)
    setState(`${clock(v.currentTime)} / ${clock(v.duration)}${loop ? '' : ' · בלי חזרה'}`)
  }

  return (
    <div ref={box} className={`s-proj${idle ? ' idle' : ''}`} role="region" aria-label="הקרנה"
      onMouseMove={() => setIdle(false)} onFocus={() => setIdle(false)}>
      {url && isVideo ? (
        <video ref={video} src={url} autoPlay loop={loop} playsInline onTimeUpdate={onTime}
          onEnded={() => setState('הסרטון נגמר')} onError={() => setMissing(true)}
          style={{ width: 'min(100vw, calc(100vh * 16 / 9))', maxHeight: '100vh' }}
          aria-label={`סרטון: פרשת ${name}${content.description ? `, ${content.description}` : ''}`} />
      ) : url ? (
        <img src={url} alt={`תמונה: פרשת ${name}${content.description ? `, ${content.description}` : ''}`} onError={() => setMissing(true)}
          style={{ maxWidth: '100vw', maxHeight: '100vh', objectFit: 'contain' }} />
      ) : (
        <Poster id={pid} name={name} content={content} big />
      )}
      <div className="tag"><bdi>{school}</bdi></div>
      {url && isVideo && <div className="pbar" aria-hidden="true"><i style={{ width: `${pos * 100}%` }} /></div>}
      <div className="s-ctrl" role="toolbar" aria-label="שליטה בהקרנה">
        <span className="state" role="status">{missing ? 'הקובץ לא נמצא' : !url ? 'טוענת…' : isVideo ? state : 'תמונה: מוצגת עד שעוצרים'}</span>
        {isVideo && url && (
          <>
            <button className="s-btn small" type="button" aria-pressed={loop} onClick={() => setLoop(!loop)}>חזרה ללא הפסקה</button>
            <button className="s-btn small" type="button" onClick={() => { const v = video.current; if (v) { v.currentTime = 0; v.play() } }}>לנגן שוב</button>
          </>
        )}
        <button className="s-btn small" type="button"
          onClick={() => (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()).catch(() => {})}>
          {full ? 'יציאה ממסך מלא' : 'מסך מלא'}
        </button>
        <button className="s-btn small" type="button" onClick={onClose}>סיום ההקרנה</button>
      </div>
    </div>
  )
}
