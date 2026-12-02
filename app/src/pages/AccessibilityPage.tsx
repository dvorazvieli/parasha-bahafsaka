// הצהרת נגישות, at /accessibility. Opens without login. Built from the accessibility skill's template:
// only what was actually checked and built is written here. Contact details: not known yet, nothing invented.
import { useEffect } from 'react'
import { Link } from 'react-router-dom'
import { AccessibilityMenu, SkipLink } from '../components/AccessibilityMenu'

export function AccessibilityPage() {
  useEffect(() => { document.title = 'הצהרת נגישות · פרשה בהפסקה' }, [])
  return (
    <div className="a11y-page">
      <SkipLink />
      <AccessibilityMenu place="float" />
      <main id="main" tabIndex={-1} className="s-inner a11y-doc glass-card">
        <Link className="s-back" to="/">→ לדף הבית</Link>
        <h1 className="s-h1">הצהרת נגישות</h1>
        <p>"פרשה בהפסקה" פועלת להנגיש את האתר והמערכת לכל המשתמשות והמשתמשים, כולל אנשים עם מוגבלות.
          ההנגשה נעשית לפי התקן הישראלי 5568, ברמה AA.</p>

        <h2>מה נעשה</h2>
        <ul>
          <li>אפשר לעבור על כל המסכים עם המקלדת, בסדר הגיוני, ורואים בבירור איפה עומדים.</li>
          <li>בתחילת כל מסך יש קישור "דילוג לתוכן".</li>
          <li>הטקסטים בולטים על הרקע, בניגודיות של 4.5:1 לפחות. הניגודיות נמדדה, במצב כהה ובמצב בהיר.</li>
          <li>לכל שדה בטופס יש כותרת, ולכל כפתור יש שם. כפתורים שחוזרים בכל שורה אומרים לאיזו שורה הם שייכים.</li>
          <li>מצב (למשל "פעיל" או "חסר תוכן") כתוב גם במילה, ולא רק בצבע.</li>
          <li>הודעות שגיאה כתובות בעברית ומוקראות לקוראי מסך.</li>
          <li>המסכים מסתדרים בכל רוחב מסך, מטלפון ועד מסך גדול, וגם בהגדלה ל־200%, בלי גלילה לצדדים.</li>
          <li>למי שהגדירה במחשב "פחות תנועה", האנימציות נעצרות לבד.</li>
        </ul>

        <h2>רכיב הנגישות</h2>
        <p>בכל מסך יש כפתור נגישות (עיגול קטן עם סמל הנגישות). דרכו אפשר להגדיל טקסט, להחליף לניגודיות גבוהה, להדגיש קישורים, לעבור לגופן קריא,
          להגדיל את המרווח בין השורות ולעצור אנימציות. הבחירות נשמרות בדפדפן. הרכיב הוא כלי נוחות, והוא לא מחליף את ההנגשה של המסכים עצמם.</p>

        <h2>מה עוד לא נגיש</h2>
        <ul>
          <li>חלק ממסכי המערכת עוד בבנייה: מסך התוכן של השבוע לבתי הספר ומסך ההקרנה. הם יונגשו באותה רמה כשייבנו.</li>
          <li>לסרטונים על הפרשה עוד אין כתוביות או תיאור קולי. נבדוק איך להוסיף אותם.</li>
          <li>הסרטון לדוגמה בדף הבית עוד לא זמין.</li>
        </ul>

        <h2>פנייה בנושא נגישות</h2>
        <p>נתקלת בבעיה? נשמח לשמוע ולתקן.</p>
        <p className="a11y-todo">פרטי הקשר לנגישות (שם, טלפון ומייל) יפורסמו כאן בקרוב.</p>

        <p className="small">תאריך עדכון אחרון: 29.11.2026</p>
        <nav className="about-links" aria-label="דפים נוספים">
          <Link to="/">דף הבית</Link>
          <Link to="/about">אודות</Link>
          <Link to="/privacy">מדיניות פרטיות</Link>
          <Link to="/terms">תנאי שימוש</Link>
        </nav>
      </main>
    </div>
  )
}
