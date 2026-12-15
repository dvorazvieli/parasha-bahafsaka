// The public home page, as approved in home.html. "כניסה למערכת" leads into the system (the login screen,
// or straight in when already signed in: then it reads "למערכת"). The form saves a real lead.
import { logError } from '../lib/error-logging/log-error'
import { useEffect, useState, type CSSProperties, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { AccessibilityMenu, SkipLink } from '../components/AccessibilityMenu'
import { Icon } from '../components/Icon'
import { FieldError, focusFirst, invalid } from '../components/FieldError'
import { hasErrors, validateLead, type Errors } from '../lib/validation'
import { useSession } from '../lib/session'
import { logEvent } from '../lib/log-event'
import { supabase } from '../lib/supabase'
import './home.css'

export function Home() {
  const [thanks, setThanks] = useState('')
  const [errs, setErrs] = useState<Errors<'fullname' | 'school' | 'phone' | 'email'>>({})
  const session = useSession()
  useEffect(() => { document.title = 'פרשה בהפסקה: פרשת השבוע על המסכים בהפסקה' }, [])

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const form = e.currentTarget
    const v = (n: string) => (form.elements.namedItem(n) as HTMLInputElement).value.trim()
    const bad = validateLead({ fullname: v('fullname'), school: v('school'), phone: v('phone'), email: v('email') })
    setErrs(bad)
    setThanks('')
    if (hasErrors(bad)) {
      focusFirst(form, bad)
      return
    }
    // insert only: a visitor may add a lead, never read leads (RLS)
    const { error } = await supabase.from('leads').insert({ full_name: v('fullname'), school_name: v('school'), phone: v('phone'), email: v('email').toLowerCase() })
    if (error) {
      void logError({ source: 'home_lead_form', error })
      setThanks('ההרשמה לא נשלחה, אפשר לנסות שוב או לכתוב למייל.')
      return
    }
    void logEvent('record_created', { table: 'leads', what: `פנייה חדשה מהאתר: ${v('school')}` })
    setThanks('תודה רבה! ההרשמה התקבלה, וניצור קשר בהקדם להשלמת הפרטים.')
    form.reset()
  }

  return (
    <div className="home">
      <SkipLink to="#hero-title" />
      <svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden="true"><filter id="lacquer"><feMorphology operator="erode" radius="2"/><feGaussianBlur stdDeviation=".7"/></filter></svg>
      <section className="hero" id="top">
        <div className="floor" aria-hidden="true"></div>
        <div className="stage">
          <div className="tv" id="tv">
            <div className="bezel">
              <div className="glass">
                <div className="light" aria-hidden="true"></div>
                <div className="bar">
                  <p className="week"><small>השבוע על המסכים</small><b>פרשת ויצא</b></p>
                  <div className="menu">
                    <nav aria-label="ראשי">
                      <a className="in" href="#top">בהפסקה</a>
                      <a href="#how">איך זה עובד</a>
                      <a href="#why">למה אנחנו</a>
                      <a href="#contact">יצירת קשר</a>
                    </nav>
                    <AccessibilityMenu place="bar" />
                  </div>
                </div>
                <div className="mid">
                  <div className="logo-wrap"><img src="/brand/logo-transparent.png?v=3" alt="פרשה בהפסקה" /></div>
                  <h1 id="hero-title" tabIndex={-1}>פרשת השבוע,<br />על המסכים <em data-t="בהפסקה">בהפסקה</em></h1>
                  <a className="play" href="#"><i aria-hidden="true"><b></b></i><span>לצפייה בסרטון לדוגמה<span className="sub">שלוש דקות, פרשת ויצא</span></span></a>
                </div>
                <div className="foot">
                  <span className="t">1:12</span><span className="prog" aria-hidden="true"></span><span className="t">3:05</span>
                  <Link className="login" to="/contents">{session ? 'למערכת' : 'כניסה למערכת'}</Link>
                </div>
              </div>
              <div className="chin" aria-hidden="true">
                <span className="keys"><span>⏻</span><span>+</span><span>−</span><span>≡</span></span>
                <span className="brand">פרשה בהפסקה</span>
                <span className="led"></span>
              </div>
            </div>
          </div>
          <div className="girl-spot"><img id="girl" src="/brand/girl/reading.png?v=2" alt="" /></div>
          <div className="girl-spot left"><img src="/brand/girl/proud.png?v=2" alt="" /></div>
        </div>
        <a className="cue" href="#how">גלילה למטה</a>
      </section>
      
      <main>
      <section className="sec soft how" id="how" aria-labelledby="how-h">
        <div className="wrap">
          <div className="sec-head">
            <h2 id="how-h">איך זה עובד?</h2>
            <p>שלושה צעדים פשוטים, והשאר קורה מעצמו.</p>
          </div>
          <div className="how-row">
          <div className="steps">
            <div className="step glass-card"><span className="lq" aria-hidden="true">1</span><h3>הצטרפות</h3><p>בית הספר מקבל מנוי, והנציגה נכנסת עם חשבון גוגל.</p></div>
            <div className="step glass-card"><span className="lq" aria-hidden="true">2</span><h3>מייל בתחילת השבוע</h3><p>ביום ראשון בבוקר מגיע קישור לתוכן של השבוע.</p></div>
            <div className="step glass-card"><span className="lq" aria-hidden="true">3</span><h3>הקרנה בהפסקה</h3><p>לחיצה אחת, ושם בית הספר מופיע בפינה.</p></div>
          </div>
          <span className="doll"><img src="/brand/girl/thinking.png?v=5" alt="" /></span>
          </div>
        </div>
      </section>
      
      <section className="sec plain" id="why" aria-labelledby="why-h">
        <div className="wrap benefits">
          <div>
            <div className="sec-head"><h2 id="why-h">למה מנהלות בוחרות בנו</h2></div>
            <ul>
              <li><span className="lq" aria-hidden="true">✓</span><span><b>תוכן מקורי בכל שבוע</b>, מותאם לבנות ולרוח בית הספר.</span></li>
              <li><span className="lq" aria-hidden="true">✓</span><span><b>מגיע מוכן</b>: אף אחת לא מחפשת, מורידה או ממירה קבצים.</span></li>
              <li><span className="lq" aria-hidden="true">✓</span><span><b>מוגן</b>: התוכן מוקרן רק מהאתר, ולא מסתובב בקבצים.</span></li>
              <li><span className="lq" aria-hidden="true">✓</span><span><b>גם לראש חודש ולמועדים</b>, כשיש.</span></li>
            </ul>
          </div>
          <figure className="quote">
            <span className="doll" style={{ '--lx': '-8px' } as CSSProperties}><img src="/brand/girl/cheering.png?v=2" alt="" /></span>
            <blockquote>"התלמידות מחכות להפסקה של יום ראשון. מאז שהתחלנו, הפרשה מדוברת במסדרונות כל השבוע."</blockquote>
            <cite>מנהלת בית ספר לבנות (המלצה בדויה)</cite>
          </figure>
        </div>
      </section>
      
      <section className="sec soft" id="contact" aria-labelledby="contact-h">
        <div className="wrap contact">
          <div className="contact-side">
            <h2 id="contact-h">נשמח להכיר</h2>
            <p>לשאלות ולפרטים נוספים:</p>
            <a className="mail" href="mailto:shalom@parasha-bahafsaka.co.il"><Icon name="mail" />shalom@parasha-bahafsaka.co.il</a>
            <span className="doll"><img src="/brand/girl/notebook.png?v=1" alt="" /></span>
          </div>
          <form id="lead" className="lead-form glass-card" noValidate onSubmit={submit}>
            <div className="form-head"><h3>הרשמת בית הספר</h3><span>יש למלא את כל השדות</span></div>
            <div className="fields">
              <label className="f" htmlFor="f-name">שם מלא<input id="f-name" name="fullname" autoComplete="name" required {...invalid('f-name', errs.fullname)} /><FieldError id="f-name" msg={errs.fullname} /></label>
              <label className="f" htmlFor="f-school">שם בית הספר<input id="f-school" name="school" autoComplete="organization" required {...invalid('f-school', errs.school)} /><FieldError id="f-school" msg={errs.school} /></label>
              <label className="f" htmlFor="f-phone">טלפון<input id="f-phone" name="phone" type="tel" inputMode="tel" autoComplete="tel" dir="ltr" required {...invalid('f-phone', errs.phone)} /><FieldError id="f-phone" msg={errs.phone} /></label>
              <label className="f" htmlFor="f-email">מייל<input id="f-email" name="email" type="email" inputMode="email" autoComplete="email" dir="ltr" required {...invalid('f-email', errs.email)} /><FieldError id="f-email" msg={errs.email} /></label>
            </div>
            <div className="form-foot">
              <button className="send" type="submit">שליחת ההרשמה</button>
              <p className="small">גרסת קורס: נתונים בדויים בלבד.</p>
            </div>
            <p className="thanks" id="thanks" role="status" hidden={!thanks}>{thanks}</p>
          </form>
        </div>
      </section>
      </main>
      
      <footer className="site-foot">
        <div className="wrap">
          <span>פרשה בהפסקה · תוכן בדוי לדוגמה</span>
          <span className="foot-links"><Link to="/privacy">מדיניות פרטיות</Link><Link to="/terms">תנאי שימוש</Link><Link to="/accessibility">הצהרת נגישות</Link></span>
        </div>
      </footer>
    </div>
  )
}
