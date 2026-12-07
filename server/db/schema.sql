-- Jopana Academy peer learning: PostgreSQL schema.

DROP TABLE IF EXISTS translations, webhook_deliveries, notifications, doubt_me_too, answer_votes, answers, doubts,
  video_progress, enrollments, cohort_courses, videos, courses, cohorts, app_users CASCADE;

CREATE TABLE app_users (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  role text NOT NULL CHECK (role IN ('student', 'trainer')),
  preferred_language text NOT NULL DEFAULT 'en',
  headline text NOT NULL DEFAULT ''
);

CREATE TABLE cohorts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  starts_on date NOT NULL,
  ends_on date NOT NULL
);

CREATE TABLE courses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  description text NOT NULL DEFAULT ''
);

CREATE TABLE videos (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  course_id uuid NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
  position int NOT NULL,
  title text NOT NULL,
  url text NOT NULL,
  duration_sec int NOT NULL,
  UNIQUE (course_id, position)
);

-- A course as taught to one cohort by one trainer.
CREATE TABLE cohort_courses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  cohort_id uuid NOT NULL REFERENCES cohorts(id) ON DELETE CASCADE,
  course_id uuid NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
  trainer_id uuid NOT NULL REFERENCES app_users(id),
  UNIQUE (cohort_id, course_id)
);

CREATE TABLE enrollments (
  student_id uuid PRIMARY KEY REFERENCES app_users(id) ON DELETE CASCADE,
  cohort_id uuid NOT NULL REFERENCES cohorts(id) ON DELETE CASCADE
);

CREATE TABLE video_progress (
  student_id uuid NOT NULL REFERENCES app_users(id) ON DELETE CASCADE,
  video_id uuid NOT NULL REFERENCES videos(id) ON DELETE CASCADE,
  completed_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (student_id, video_id)
);

CREATE TABLE doubts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  cohort_course_id uuid NOT NULL REFERENCES cohort_courses(id) ON DELETE CASCADE,
  video_id uuid NOT NULL REFERENCES videos(id) ON DELETE CASCADE,
  author_id uuid NOT NULL REFERENCES app_users(id),
  timestamp_sec int NOT NULL CHECK (timestamp_sec >= 0),
  body text NOT NULL,
  language text NOT NULL DEFAULT 'en',
  accepted_answer_id uuid,
  deleted_at timestamptz,
  deleted_by uuid REFERENCES app_users(id),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX doubts_cc_idx ON doubts (cohort_course_id, video_id) WHERE deleted_at IS NULL;

CREATE TABLE answers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  doubt_id uuid NOT NULL REFERENCES doubts(id) ON DELETE CASCADE,
  author_id uuid NOT NULL REFERENCES app_users(id),
  body text NOT NULL,
  language text NOT NULL DEFAULT 'en',
  verified_by uuid REFERENCES app_users(id),
  verified_at timestamptz,
  deleted_at timestamptz,
  deleted_by uuid REFERENCES app_users(id),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX answers_doubt_idx ON answers (doubt_id);

ALTER TABLE doubts ADD CONSTRAINT doubts_accepted_answer_fk
  FOREIGN KEY (accepted_answer_id) REFERENCES answers(id) ON DELETE SET NULL DEFERRABLE INITIALLY DEFERRED;

CREATE TABLE answer_votes (
  answer_id uuid NOT NULL REFERENCES answers(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES app_users(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (answer_id, user_id)
);

CREATE TABLE doubt_me_too (
  doubt_id uuid NOT NULL REFERENCES doubts(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES app_users(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (doubt_id, user_id)
);

CREATE TABLE webhook_deliveries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  event text NOT NULL,
  payload jsonb NOT NULL,
  status text NOT NULL DEFAULT 'pending',
  response_code int,
  attempts int NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  processed_at timestamptz
);

CREATE TABLE notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES app_users(id) ON DELETE CASCADE,
  type text NOT NULL,
  doubt_id uuid REFERENCES doubts(id) ON DELETE CASCADE,
  actor_id uuid REFERENCES app_users(id),
  delivery_id uuid REFERENCES webhook_deliveries(id),
  read_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (delivery_id, user_id)
);
CREATE INDEX notifications_user_idx ON notifications (user_id, created_at DESC);

CREATE TABLE translations (
  source_hash text NOT NULL,
  target_lang text NOT NULL,
  text text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (source_hash, target_lang)
);
