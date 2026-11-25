---
name: brand-parasha-bahafsaka
description: המותג "פרשה בהפסקה": קהל, טון, צבעים עם קודים, גופנים, לוגו, הבובות, וברק הלק. להפעיל בכל פעם שמעצבים משהו לעסק: מסך במערכת, דף, מייל, מסמך או כל דבר עם מראה.
---

# מותג: פרשה בהפסקה

> גרסת הקורס: נתונים בדויים בלבד.

## העסק
מורה למולטימדיה מכינה בכל שבוע סרטון או תמונה על פרשת השבוע. בתי ספר וסמינרים חרדיים לבנות מקרינים אותם על המסכים במסדרונות ובכיתות, בהפסקה. המערכת יודעת לבד מה הפרשה, ומקרינה רק לבתי ספר עם מנוי בתוקף, עם שם בית הספר בפינה.

## קהל
- **מנהלות** של בתי ספר וסמינרים: מחליטות ומשלמות. דף הבית צריך לשכנע אותן.
- **נציגה בבית הספר** (מנהלת, מזכירה או מורה): נכנסת עם גוגל ומקרינה.
- **בעלת העסק:** מעלה תוכן ומנהלת מנויים.
- **התלמידות** צופות, אבל לא משתמשות במערכת.

## טון
חינוכי, חווייתי ושמח. תורה שמגיעה לתלמידות בצורה מסקרנת, ושהמנהלת גאה להציג. פונים בלשון נקבה. ניסוח ספציפי ("פרשת ויצא, שלוש דקות"), לא שיווקי כללי.

## הרעיון המרכזי: האתר הוא המסך
הפתיחה של דף הבית היא מסך טלוויזיה אמיתי, כמו זה שבמסדרון, והאתר מוקרן עליו (`docs/directions/9-screen-hero.html`, אושר 25.11.2026). פרטים קטנים ומציאותיים עושים את התמונה: כפתורי חומרה עגולים, נורית כחולה, השתקפות על הזכוכית, פס התקדמות של סרטון, שם בית הספר בפינה.

## צבעים
מהלוגו: כחול כהה וורוד־פטל, ופעמון זהב.

| שימוש | משתנה | קוד |
|---|---|---|
| קיר (רקע הדף) | `--wall` | `#070c22` |
| רצפה | `--floor` | `#0a1130` |
| כחול ראשי (המסך) | `--navy` | `#0b1d66` |
| כחול בהיר (אור על המסך) | `--navy-hi` | `#1d3fb0` |
| כחול עמוק (צל) | `--navy-lo` | `#050d38` |
| פוקסיה (הדגשה, כפתור ראשי) | `--fuchsia` | `#e3117a` |
| פוקסיה בהירה (ברק) | `--fuchsia-hi` | `#ff7ab8` |
| פוקסיה עמוקה (צל) | `--fuchsia-lo` | `#9e0650` |
| זהב (הפעמון, נגיעות קטנות) | `--gold` | `#ffb81c` |

**מתחת לפתיחה: המבנה של כיוון 4 (`docs/directions/4-girl-guide.html`), בכהה.** שלושה כרטיסים ממוספרים, רשימה עם וי לצד ציטוט על "זכוכית" של מסך, וטופס בכרטיס. הכרטיסים מזכוכית כהה (`#ffffff0d`, מסגרת `#ffffff17`, קו אור דק בקצה העליון), המספרים והווי בלק מבריק. חלקים לבנים נוסו ולא עבדו.

טקסט לבן על הכחול. הפוקסיה רק למה שהכי חשוב: מילה אחת בכותרת, כפתור הפעולה, פס ההתקדמות.

## גופנים
- **כותרות:** [Fredoka](https://fonts.google.com/specimen/Fredoka), 600–700. עגול ושובב כמו האותיות בלוגו. חלופה: Varela Round.
- **טקסט:** [Assistant](https://fonts.google.com/specimen/Assistant), 400–700.

```html
<link href="https://fonts.googleapis.com/css2?family=Fredoka:wght@500;600;700&family=Assistant:wght@400;600;700&display=swap" rel="stylesheet">
```

## לוגו
[`logo.png`](./logo.png) בתיקיית הסקיל (עותק של `brand/logo-transparent.png`). גרסה לרקע כהה, בלי רקע: פעמון זהב, ענן תכלת, "פרשה" בכחול ו"בהפסקה" בוורוד, על ספר פתוח.
- מוצג ישר על הכחול, **בלי הילה** מאחוריו.
- לא קטן מ־100px גובה, כי אז הוא נראה לא חד.
- `brand/logo.png` הוא אותו לוגו עם רקע כחול כהה, למקומות שלא תומכים בשקיפות.

## ברק של לק
המראה של הוורוד והכפתורים: כמו משהו צבוע בלק. **השתקפות לבנה בחלק העליון של הצורה, קצת פנימה מהקצוות.** בלי הילה, בלי קו חיתוך חד, ובלי ניצוץ שזז.

כפתור מבריק:
```css
.play i{width:62px;height:62px;border-radius:50%;position:relative;
  background:radial-gradient(circle at 50% 120%,#ff4fa0 0%,transparent 45%),radial-gradient(circle at 50% 35%,#f0207f 0%,var(--fuchsia) 45%,var(--fuchsia-lo) 100%);
  box-shadow:0 10px 26px #e3117a70,0 2px 0 #5a0030,inset 0 -3px 6px #6a0036}
.play i::before{content:"";position:absolute;top:6px;left:14px;right:14px;height:22px;border-radius:50%;background:linear-gradient(#ffffffcc,#ffffff00)}
```

מילה מבריקה בכותרת (צריך `data-t` עם אותה מילה, ומסנן SVG אחד בדף):
```html
<svg width="0" height="0" style="position:absolute" aria-hidden="true"><filter id="lacquer"><feMorphology operator="erode" radius="2"/><feGaussianBlur stdDeviation=".7"/></filter></svg>
<h1>על המסכים <em data-t="בהפסקה">בהפסקה</em></h1>
```
```css
h1 em{position:relative;font-style:normal;background:linear-gradient(180deg,var(--fuchsia-hi) 0%,#ff3d96 30%,var(--fuchsia) 52%,var(--fuchsia-lo) 78%,#c80c68 100%);-webkit-background-clip:text;background-clip:text;color:transparent;filter:drop-shadow(0 2px 0 #4a0026) drop-shadow(0 6px 14px #e3117a55)}
h1 em::after{content:attr(data-t);position:absolute;inset:0;background:linear-gradient(180deg,#ffffff00 34%,#fffffff0 42%,#ffffffa0 52%,#ffffff00 62%);-webkit-background-clip:text;background-clip:text;color:transparent;filter:url(#lacquer)}
```

## הבובות
ילדה בתלבושת בית ספר (סוודר כחול, חצאית קפלים, סרט אדום), צילום בלי רקע, ב־`brand/girl/`:
`proud` (ידיים על המותניים), `reading` (יושבת וקוראת), `cheering`, `holding-book`, `thinking`, `shy`, `late-note`.
- כל בובה מתאימה למה שהחלק אומר (חושבת ליד הסבר, קוראת ליד תוכן). לא לפזר בלי קשר.
- עומדות על הרצפה, עם צל רך מתחת.
- תמונה חדשה: לבדוק על רקע ורוד בולט שאין לבן, כולל בין הידיים לגוף. כשמחליפים קובץ, להוסיף `?v=` לכתובת כדי שהדפדפן לא יציג את הישן.

## תנועה
- תנועה איטית ועדינה בסדר: אור כחול שזז בתוך המסך, ברק שעובר על הזכוכית, טבעת סביב כפתור ההפעלה.
- **בלי תנועה שעוקבת אחרי העכבר** (הטיה, פרלקסה). עושה כאב ראש.
- הכול נעצר ב־`prefers-reduced-motion`.
