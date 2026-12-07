-- ===== Core catalogue =====
CREATE TABLE public.cohorts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  starts_on date NOT NULL,
  ends_on date NOT NULL
);
CREATE TABLE public.courses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  description text NOT NULL DEFAULT ''
);
CREATE TABLE public.videos (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  course_id uuid NOT NULL REFERENCES public.courses(id) ON DELETE CASCADE,
  position int NOT NULL CHECK (position > 0),
  title text NOT NULL,
  url text NOT NULL,
  duration_sec int NOT NULL,
  UNIQUE (course_id, position)
);
CREATE TABLE public.app_users (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  role text NOT NULL CHECK (role IN ('student','trainer')),
  preferred_language text NOT NULL DEFAULT 'en',
  headline text NOT NULL DEFAULT ''
);
-- A course as run by one cohort, with its trainer. Doubts hang off this, never off the shared course.
CREATE TABLE public.cohort_courses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  cohort_id uuid NOT NULL REFERENCES public.cohorts(id) ON DELETE CASCADE,
  course_id uuid NOT NULL REFERENCES public.courses(id) ON DELETE CASCADE,
  trainer_id uuid NOT NULL REFERENCES public.app_users(id),
  UNIQUE (cohort_id, course_id)
);
CREATE TABLE public.enrollments (
  student_id uuid PRIMARY KEY REFERENCES public.app_users(id) ON DELETE CASCADE,
  cohort_id uuid NOT NULL REFERENCES public.cohorts(id) ON DELETE CASCADE
);
CREATE TABLE public.video_progress (
  student_id uuid NOT NULL REFERENCES public.app_users(id) ON DELETE CASCADE,
  video_id uuid NOT NULL REFERENCES public.videos(id) ON DELETE CASCADE,
  completed_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (student_id, video_id)
);

-- ===== Peer learning =====
CREATE TABLE public.doubts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  cohort_course_id uuid NOT NULL REFERENCES public.cohort_courses(id) ON DELETE CASCADE,
  video_id uuid NOT NULL REFERENCES public.videos(id) ON DELETE CASCADE,
  author_id uuid NOT NULL REFERENCES public.app_users(id),
  timestamp_sec int NOT NULL CHECK (timestamp_sec >= 0),
  body text NOT NULL,
  language text NOT NULL DEFAULT 'en',
  accepted_answer_id uuid,
  deleted_at timestamptz,
  deleted_by uuid REFERENCES public.app_users(id),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE public.answers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  doubt_id uuid NOT NULL REFERENCES public.doubts(id) ON DELETE CASCADE,
  author_id uuid NOT NULL REFERENCES public.app_users(id),
  body text NOT NULL,
  language text NOT NULL DEFAULT 'en',
  verified_by uuid REFERENCES public.app_users(id),
  verified_at timestamptz,
  deleted_at timestamptz,
  deleted_by uuid REFERENCES public.app_users(id),
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.doubts ADD CONSTRAINT doubts_accepted_answer_fk
  FOREIGN KEY (accepted_answer_id) REFERENCES public.answers(id) ON DELETE SET NULL;
CREATE TABLE public.answer_votes (
  answer_id uuid NOT NULL REFERENCES public.answers(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES public.app_users(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (answer_id, user_id)
);
CREATE TABLE public.doubt_me_too (
  doubt_id uuid NOT NULL REFERENCES public.doubts(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES public.app_users(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (doubt_id, user_id)
);
CREATE TABLE public.notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.app_users(id) ON DELETE CASCADE,
  type text NOT NULL,
  doubt_id uuid REFERENCES public.doubts(id) ON DELETE CASCADE,
  actor_id uuid REFERENCES public.app_users(id),
  delivery_id uuid,
  read_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (delivery_id, user_id)
);
CREATE TABLE public.webhook_deliveries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  event text NOT NULL,
  payload jsonb NOT NULL,
  status text NOT NULL DEFAULT 'pending',
  response_code int,
  attempts int NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  processed_at timestamptz
);
CREATE TABLE public.translations (
  source_hash text NOT NULL,
  target_lang text NOT NULL,
  text text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (source_hash, target_lang)
);

CREATE INDEX ON public.videos (course_id);
CREATE INDEX ON public.cohort_courses (course_id);
CREATE INDEX ON public.cohort_courses (trainer_id);
CREATE INDEX ON public.enrollments (cohort_id);
CREATE INDEX ON public.video_progress (video_id);
CREATE INDEX ON public.doubts (cohort_course_id, video_id);
CREATE INDEX ON public.doubts (author_id);
CREATE INDEX ON public.doubts (video_id);
CREATE INDEX ON public.answers (doubt_id);
CREATE INDEX ON public.answers (author_id);
CREATE INDEX ON public.answer_votes (user_id);
CREATE INDEX ON public.doubt_me_too (user_id);
CREATE INDEX ON public.notifications (user_id, created_at DESC);
CREATE INDEX ON public.notifications (doubt_id);

-- The browser never talks to these tables: every read/write goes through the app's server,
-- which applies the cohort + progress visibility gate. RLS on with no policies locks out anon/authenticated.
GRANT ALL ON public.cohorts, public.courses, public.videos, public.app_users, public.cohort_courses,
  public.enrollments, public.video_progress, public.doubts, public.answers, public.answer_votes,
  public.doubt_me_too, public.notifications, public.webhook_deliveries, public.translations TO service_role;
ALTER TABLE public.cohorts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.courses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.videos ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.app_users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cohort_courses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.enrollments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.video_progress ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.doubts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.answers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.answer_votes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.doubt_me_too ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.webhook_deliveries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.translations ENABLE ROW LEVEL SECURITY;

-- ===== Seed data (mock only) =====
INSERT INTO public.cohorts (id, name, starts_on, ends_on) VALUES
 ('c0000000-0000-0000-0000-000000000001','Cohort Dec-2026 (Pune)','2026-11-15','2027-02-15'),
 ('c0000000-0000-0000-0000-000000000002','Cohort Jan-2027 (Delhi)','2027-01-05','2027-04-05');

INSERT INTO public.courses (id, title, description) VALUES
 ('a0000000-0000-0000-0000-000000000001','Vitals Monitoring','Measuring and recording BP, pulse, SpO2, temperature and respiration at home.'),
 ('a0000000-0000-0000-0000-000000000002','Wound Care','Cleaning, dressing and monitoring wounds safely in a home setting.'),
 ('a0000000-0000-0000-0000-000000000003','ICU Care','Supporting ICU-at-home patients: lines, ventilators and alarms.');

INSERT INTO public.videos (id, course_id, position, title, url, duration_sec) VALUES
 ('b0000000-0000-0000-0001-000000000001','a0000000-0000-0000-0000-000000000001',1,'Blood pressure basics','https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4',596),
 ('b0000000-0000-0000-0001-000000000002','a0000000-0000-0000-0000-000000000001',2,'Pulse and SpO2','https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ElephantsDream.mp4',653),
 ('b0000000-0000-0000-0001-000000000003','a0000000-0000-0000-0000-000000000001',3,'Recording and escalating','https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/Sintel.mp4',888),
 ('b0000000-0000-0000-0002-000000000001','a0000000-0000-0000-0000-000000000002',1,'Assessing a wound','https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/TearsOfSteel.mp4',734),
 ('b0000000-0000-0000-0002-000000000002','a0000000-0000-0000-0000-000000000002',2,'Cleaning and dressing','https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4',596),
 ('b0000000-0000-0000-0002-000000000003','a0000000-0000-0000-0000-000000000002',3,'Signs of infection','https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ElephantsDream.mp4',653),
 ('b0000000-0000-0000-0003-000000000001','a0000000-0000-0000-0000-000000000003',1,'The ICU-at-home setup','https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/Sintel.mp4',888),
 ('b0000000-0000-0000-0003-000000000002','a0000000-0000-0000-0000-000000000003',2,'Suctioning safely','https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/TearsOfSteel.mp4',734),
 ('b0000000-0000-0000-0003-000000000003','a0000000-0000-0000-0000-000000000003',3,'Ventilator alarms','https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4',596);

INSERT INTO public.app_users (id, name, role, preferred_language, headline) VALUES
 ('d0000000-0000-0000-0000-000000000101','Dr. Kavita Rao','trainer','en','Trainer · Vitals Monitoring, Wound Care'),
 ('d0000000-0000-0000-0000-000000000102','Rahul Menon','trainer','en','Trainer · ICU Care'),
 ('d0000000-0000-0000-0000-000000000001','Anita Sharma','student','hi','Nurse · Pune'),
 ('d0000000-0000-0000-0000-000000000002','Meera Iyer','student','en','Nurse · Pune'),
 ('d0000000-0000-0000-0000-000000000003','Suresh Patil','student','mr','Caregiver · Pune'),
 ('d0000000-0000-0000-0000-000000000004','Divya Nair','student','en','Physiotherapist · Pune'),
 ('d0000000-0000-0000-0000-000000000005','Imran Khan','student','hi','Caregiver · Pune'),
 ('d0000000-0000-0000-0000-000000000006','Priya Das','student','bn','Nurse · Pune'),
 ('d0000000-0000-0000-0000-000000000007','Arjun Reddy','student','te','Nurse · Pune'),
 ('d0000000-0000-0000-0000-000000000008','Fatima Shaikh','student','en','Caregiver · Pune'),
 ('d0000000-0000-0000-0000-000000000009','Lakshmi Pillai','student','ta','Nurse · Pune'),
 ('d0000000-0000-0000-0000-000000000010','Vikram Singh','student','hi','Caregiver · Pune'),
 ('d0000000-0000-0000-0000-000000000201','Neha Gupta','student','en','Nurse · Delhi (other cohort)');

INSERT INTO public.cohort_courses (id, cohort_id, course_id, trainer_id) VALUES
 ('e0000000-0000-0000-0000-000000000001','c0000000-0000-0000-0000-000000000001','a0000000-0000-0000-0000-000000000001','d0000000-0000-0000-0000-000000000101'),
 ('e0000000-0000-0000-0000-000000000002','c0000000-0000-0000-0000-000000000001','a0000000-0000-0000-0000-000000000002','d0000000-0000-0000-0000-000000000101'),
 ('e0000000-0000-0000-0000-000000000003','c0000000-0000-0000-0000-000000000001','a0000000-0000-0000-0000-000000000003','d0000000-0000-0000-0000-000000000102'),
 ('e0000000-0000-0000-0000-000000000004','c0000000-0000-0000-0000-000000000002','a0000000-0000-0000-0000-000000000002','d0000000-0000-0000-0000-000000000101');

INSERT INTO public.enrollments (student_id, cohort_id)
SELECT id, 'c0000000-0000-0000-0000-000000000001' FROM public.app_users WHERE role='student' AND id <> 'd0000000-0000-0000-0000-000000000201';
INSERT INTO public.enrollments VALUES ('d0000000-0000-0000-0000-000000000201','c0000000-0000-0000-0000-000000000002');

-- Progress: completed videos per course (vitals, wound, icu) per student.
WITH p(student, c1, c2, c3) AS (VALUES
 ('d0000000-0000-0000-0000-000000000001',3,1,0),
 ('d0000000-0000-0000-0000-000000000002',3,3,2),
 ('d0000000-0000-0000-0000-000000000003',2,2,1),
 ('d0000000-0000-0000-0000-000000000004',3,2,3),
 ('d0000000-0000-0000-0000-000000000005',1,0,0),
 ('d0000000-0000-0000-0000-000000000006',0,1,1),
 ('d0000000-0000-0000-0000-000000000007',2,3,0),
 ('d0000000-0000-0000-0000-000000000008',3,3,3),
 ('d0000000-0000-0000-0000-000000000009',1,2,2),
 ('d0000000-0000-0000-0000-000000000010',0,0,0),
 ('d0000000-0000-0000-0000-000000000201',3,3,3)
)
INSERT INTO public.video_progress (student_id, video_id, completed_at)
SELECT p.student::uuid, v.id, now() - interval '3 days'
FROM p JOIN public.videos v ON
  (v.course_id='a0000000-0000-0000-0000-000000000001' AND v.position <= p.c1) OR
  (v.course_id='a0000000-0000-0000-0000-000000000002' AND v.position <= p.c2) OR
  (v.course_id='a0000000-0000-0000-0000-000000000003' AND v.position <= p.c3);

INSERT INTO public.doubts (id, cohort_course_id, video_id, author_id, timestamp_sec, body, language, created_at) VALUES
 ('f0000000-0000-0000-0000-000000000001','e0000000-0000-0000-0000-000000000002','b0000000-0000-0000-0002-000000000002','d0000000-0000-0000-0000-000000000001',270,'Dressing badalte waqt pehle andar se bahar saaf kyun karte hain?','hi', now() - interval '2 hours'),
 ('f0000000-0000-0000-0000-000000000002','e0000000-0000-0000-0000-000000000002','b0000000-0000-0000-0002-000000000002','d0000000-0000-0000-0000-000000000004',290,'When should I change the dressing earlier than planned?','en', now() - interval '5 hours'),
 ('f0000000-0000-0000-0000-000000000003','e0000000-0000-0000-0000-000000000002','b0000000-0000-0000-0002-000000000001','d0000000-0000-0000-0000-000000000003',400,'Which dressing should I pick for a wound that is weeping a lot?','en', now() - interval '3 hours'),
 ('f0000000-0000-0000-0000-000000000004','e0000000-0000-0000-0000-000000000002','b0000000-0000-0000-0002-000000000002','d0000000-0000-0000-0000-000000000009',130,'Is saline always the right cleanser, or only for clean wounds?','en', now() - interval '1 day'),
 ('f0000000-0000-0000-0000-000000000005','e0000000-0000-0000-0000-000000000003','b0000000-0000-0000-0003-000000000003','d0000000-0000-0000-0000-000000000004',195,'What is the safe range for the ventilator alarm limits?','en', now() - interval '40 minutes'),
 ('f0000000-0000-0000-0000-000000000006','e0000000-0000-0000-0000-000000000001','b0000000-0000-0000-0001-000000000001','d0000000-0000-0000-0000-000000000005',95,'Should the patient sit for 5 minutes before I measure BP?','en', now() - interval '2 days'),
 ('f0000000-0000-0000-0000-000000000007','e0000000-0000-0000-0000-000000000001','b0000000-0000-0000-0001-000000000002','d0000000-0000-0000-0000-000000000007',560,'SpO2 reading jumps around when fingers are cold. What should I do?','en', now() - interval '1 day'),
 ('f0000000-0000-0000-0000-000000000008','e0000000-0000-0000-0000-000000000003','b0000000-0000-0000-0003-000000000001','d0000000-0000-0000-0000-000000000006',300,'How often should I check the oxygen cylinder pressure?','en', now() - interval '6 hours'),
 -- Other cohort, same Wound Care course: must never leak into Cohort Dec-2026.
 ('f0000000-0000-0000-0000-000000000099','e0000000-0000-0000-0000-000000000004','b0000000-0000-0000-0002-000000000002','d0000000-0000-0000-0000-000000000201',272,'[Delhi cohort] Do we need sterile gloves for every dressing change?','en', now() - interval '1 hour');

INSERT INTO public.answers (id, doubt_id, author_id, body, created_at) VALUES
 ('aa000000-0000-0000-0000-000000000001','f0000000-0000-0000-0000-000000000001','d0000000-0000-0000-0000-000000000002','You move from the cleanest area to the dirtiest, so you do not drag bacteria from the edge back into the wound bed.', now() - interval '90 minutes'),
 ('aa000000-0000-0000-0000-000000000002','f0000000-0000-0000-0000-000000000001','d0000000-0000-0000-0000-000000000003','I was taught the same in clinic: it keeps the cleaner area clean.', now() - interval '80 minutes'),
 ('aa000000-0000-0000-0000-000000000003','f0000000-0000-0000-0000-000000000001','d0000000-0000-0000-0000-000000000004','It depends on the wound type, so check your protocol first.', now() - interval '70 minutes'),
 ('aa000000-0000-0000-0000-000000000004','f0000000-0000-0000-0000-000000000003','d0000000-0000-0000-0000-000000000008','Use an absorbent foam dressing and change it when it is about two thirds full.', now() - interval '2 hours'),
 ('aa000000-0000-0000-0000-000000000005','f0000000-0000-0000-0000-000000000003','d0000000-0000-0000-0000-000000000002','Alginate also works well for heavy exudate.', now() - interval '100 minutes'),
 ('aa000000-0000-0000-0000-000000000006','f0000000-0000-0000-0000-000000000006','d0000000-0000-0000-0000-000000000008','Yes, 5 minutes seated, back supported, feet flat, arm at heart level.', now() - interval '1 day'),
 ('aa000000-0000-0000-0000-000000000007','f0000000-0000-0000-0000-000000000007','d0000000-0000-0000-0000-000000000002','Warm the hand first, or try the earlobe probe if you have one.', now() - interval '20 hours');

UPDATE public.answers SET verified_by='d0000000-0000-0000-0000-000000000101', verified_at=now()-interval '60 minutes' WHERE id IN ('aa000000-0000-0000-0000-000000000001','aa000000-0000-0000-0000-000000000006');
UPDATE public.doubts SET accepted_answer_id='aa000000-0000-0000-0000-000000000001' WHERE id='f0000000-0000-0000-0000-000000000001';
UPDATE public.doubts SET accepted_answer_id='aa000000-0000-0000-0000-000000000006' WHERE id='f0000000-0000-0000-0000-000000000006';

INSERT INTO public.answer_votes (answer_id, user_id) VALUES
 ('aa000000-0000-0000-0000-000000000001','d0000000-0000-0000-0000-000000000001'),
 ('aa000000-0000-0000-0000-000000000001','d0000000-0000-0000-0000-000000000004'),
 ('aa000000-0000-0000-0000-000000000001','d0000000-0000-0000-0000-000000000007'),
 ('aa000000-0000-0000-0000-000000000001','d0000000-0000-0000-0000-000000000008'),
 ('aa000000-0000-0000-0000-000000000002','d0000000-0000-0000-0000-000000000001'),
 ('aa000000-0000-0000-0000-000000000004','d0000000-0000-0000-0000-000000000002'),
 ('aa000000-0000-0000-0000-000000000004','d0000000-0000-0000-0000-000000000003'),
 ('aa000000-0000-0000-0000-000000000004','d0000000-0000-0000-0000-000000000004');

INSERT INTO public.doubt_me_too (doubt_id, user_id) VALUES
 ('f0000000-0000-0000-0000-000000000001','d0000000-0000-0000-0000-000000000003'),
 ('f0000000-0000-0000-0000-000000000001','d0000000-0000-0000-0000-000000000007'),
 ('f0000000-0000-0000-0000-000000000001','d0000000-0000-0000-0000-000000000008'),
 ('f0000000-0000-0000-0000-000000000003','d0000000-0000-0000-0000-000000000002'),
 ('f0000000-0000-0000-0000-000000000004','d0000000-0000-0000-0000-000000000002'),
 ('f0000000-0000-0000-0000-000000000004','d0000000-0000-0000-0000-000000000004');

INSERT INTO public.notifications (user_id, type, doubt_id, actor_id, created_at) VALUES
 ('d0000000-0000-0000-0000-000000000001','doubt.answered','f0000000-0000-0000-0000-000000000001','d0000000-0000-0000-0000-000000000002', now() - interval '90 minutes'),
 ('d0000000-0000-0000-0000-000000000002','doubt.created_on_completed','f0000000-0000-0000-0000-000000000003','d0000000-0000-0000-0000-000000000003', now() - interval '3 hours');