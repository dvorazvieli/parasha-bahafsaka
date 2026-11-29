-- Dummy data (course version: everything here is made up). Same examples as system-plan.md and screens-spec.html.
-- Safe to run again: it empties the dummy tables first. parashot is a fixed list and is filled only if empty.

truncate public.contents, public.school_emails, public.leads, public.schools restart identity cascade;

insert into public.parashot (id, name, book)
select * from (values
  (1,'בראשית','בראשית'),(2,'נח','בראשית'),(3,'לך לך','בראשית'),(4,'וירא','בראשית'),(5,'חיי שרה','בראשית'),(6,'תולדות','בראשית'),
  (7,'ויצא','בראשית'),(8,'וישלח','בראשית'),(9,'וישב','בראשית'),(10,'מקץ','בראשית'),(11,'ויגש','בראשית'),(12,'ויחי','בראשית'),
  (13,'שמות','שמות'),(14,'וארא','שמות'),(15,'בא','שמות'),(16,'בשלח','שמות'),(17,'יתרו','שמות'),(18,'משפטים','שמות'),
  (19,'תרומה','שמות'),(20,'תצוה','שמות'),(21,'כי תשא','שמות'),(22,'ויקהל','שמות'),(23,'פקודי','שמות'),
  (24,'ויקרא','ויקרא'),(25,'צו','ויקרא'),(26,'שמיני','ויקרא'),(27,'תזריע','ויקרא'),(28,'מצורע','ויקרא'),(29,'אחרי מות','ויקרא'),
  (30,'קדושים','ויקרא'),(31,'אמור','ויקרא'),(32,'בהר','ויקרא'),(33,'בחוקותי','ויקרא'),
  (34,'במדבר','במדבר'),(35,'נשא','במדבר'),(36,'בהעלותך','במדבר'),(37,'שלח','במדבר'),(38,'קרח','במדבר'),(39,'חוקת','במדבר'),
  (40,'בלק','במדבר'),(41,'פינחס','במדבר'),(42,'מטות','במדבר'),(43,'מסעי','במדבר'),
  (44,'דברים','דברים'),(45,'ואתחנן','דברים'),(46,'עקב','דברים'),(47,'ראה','דברים'),(48,'שופטים','דברים'),(49,'כי תצא','דברים'),
  (50,'כי תבוא','דברים'),(51,'נצבים','דברים'),(52,'וילך','דברים'),(53,'האזינו','דברים'),(54,'וזאת הברכה','דברים')
) v(id, name, book)
where not exists (select 1 from public.parashot);

-- parashot that are sometimes read together
update public.parashot p set joined_with = j.next
from (values (22,23),(27,28),(29,30),(32,33),(39,40),(42,43),(51,52)) j(first, next)
where p.id = j.first and p.joined_with is null;

-- five schools (status is computed from the dates; "today" in the spec is 29.11.2026)
insert into public.schools (name, city, contact_name, phone, start_date, end_date, is_trial, notes) values
  ('בית ספר נווה אורה',          'ירושלים',      'רחל כהן',    '052-0000101', '2026-09-01', '2027-08-31', false, 'מקרינים בשני מסדרונות.'),
  ('סמינר בית שרה',              'בני ברק',      'מרים לוי',   '052-0000102', '2026-09-01', '2027-08-31', false, ''),
  ('תלמוד תורה לבנות אור החיים', 'אלעד',         'חנה פרידמן', '052-0000103', '2026-11-01', '2026-11-30', true,  'חודש ניסיון. לחזור אליה לפני הסיום.'),
  ('בית ספר מעיין',              'בית שמש',      'שרה גולד',   '052-0000104', '2025-09-01', '2026-08-31', false, ''),
  ('סמינר אמונה',                'מודיעין עילית','לאה שטרן',   '052-0000105', '2026-09-01', '2027-08-31', false, '');

insert into public.school_emails (school_id, email, label) values
  (1, 'rachel@neve-ora.example', 'רחל, המנהלת'),
  (1, 'office@neve-ora.example', 'המזכירות'),
  (2, 'miriam@beit-sara.example', ''),
  (3, 'hana@or-hachaim.example', ''),
  (4, 'sara@maayan.example', ''),
  (5, 'lea@emuna.example', '');

-- contents: every parasha except 4 (מקץ, next week, is missing on purpose), uploaded at the start of the year
insert into public.contents (parasha_id, kind, description, duration, uploaded_at)
select p.id,
       case when p.id % 4 = 3 then 'image' else 'video' end,
       case when p.id % 4 = 3 then 'תמונה לפרשת ' else 'סרטון לפרשת ' end || p.name,
       case when p.id % 4 = 3 then '' else '3:00' end,
       '2026-08-25 10:00+03'
from public.parashot p
where p.id not in (10, 20, 29, 42);

-- the first weeks of the year have real-looking descriptions
update public.contents c set kind = v.kind, description = v.description, duration = v.duration
from (values
  (1,'video','שבעת ימי הבריאה, אנימציה','3:05'), (2,'video','התיבה והקשת בענן','2:40'), (3,'image','לך לך: המסע של אברהם',''),
  (4,'video','הכנסת אורחים באוהל אברהם','3:20'), (5,'video','רבקה ליד הבאר: חסד בלי שמבקשים','2:55'), (6,'image','יעקב ועשו: שתי דרכים',''),
  (7,'video','הסולם והמלאכים','3:05'), (8,'video','יעקב נפגש עם עשו','3:10'), (9,'video','יוסף והכתונת','3:00')
) v(parasha_id, kind, description, duration)
where c.parasha_id = v.parasha_id;

-- ויצא was replaced on 15.11: the old version stays, inactive, so it can come back
update public.contents set uploaded_at = '2026-11-15 12:00+02' where parasha_id = 7;
insert into public.contents (parasha_id, kind, description, duration, uploaded_at, is_active)
values (7, 'video', 'הסולם, גרסה ראשונה', '2:30', '2026-08-25 10:00+03', false);

insert into public.leads (full_name, school_name, phone, email, message, status, created_at) values
  ('מירב אדלר',  'בית ספר בית יעקב רמות', '050-0000201', 'merav@example.com',   'נשמח לשמוע על המחיר לשנה הבאה.',      'new',    '2026-11-27 09:30+02'),
  ('יהודית ברגר','סמינר הדסה',            '050-0000202', 'yehudit@example.com', 'אפשר לראות סרטון מלא לפני שמחליטים?', 'new',    '2026-11-24 14:10+02'),
  ('אסתר קליין', 'בית ספר זכרון מאיר',    '050-0000203', 'esther@example.com',  '',                                     'back',   '2026-11-20 11:00+02'),
  ('נחמה רוזן',  'בית ספר אהבת חסד',      '050-0000204', 'nechama@example.com', 'כרגע לא מתאים לנו, אולי בשנה הבאה.',  'closed', '2026-11-10 16:45+02');

insert into public.admins (email) values ('owner@parasha.example') on conflict do nothing;
