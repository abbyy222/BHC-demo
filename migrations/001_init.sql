-- Run this once in your Railway PostgreSQL database
-- Railway dashboard → your DB service → Data tab → SQL editor

CREATE TABLE IF NOT EXISTS assessment_types (
  id          INTEGER PRIMARY KEY,
  name        VARCHAR(255) NOT NULL,
  description TEXT,
  slug        VARCHAR(255) UNIQUE NOT NULL
);

INSERT INTO assessment_types (id, name, description, slug) VALUES
  (8,  'SME Business Health Check',
       'A comprehensive assessment across 7 pillars: Legal, Finance & Accounting, HR, Marketing & Branding, Business Advisory, and Technology.',
       'sme-health-check'),
  (13, 'Investor Readiness Assessment',
       'Evaluate your startup readiness to raise investment — covering Corporate Structure, Governance, Financial Readiness, Fundraising Materials, Team, Contracts, Compliance, and Exit Strategy.',
       'investor-readiness')
ON CONFLICT (id) DO NOTHING;

CREATE TABLE IF NOT EXISTS sections (
  id                 INTEGER PRIMARY KEY,
  assessment_type_id INTEGER NOT NULL REFERENCES assessment_types(id),
  name               VARCHAR(255) NOT NULL,
  slug               VARCHAR(255) NOT NULL,
  sort_order         INTEGER DEFAULT 0
);

CREATE TABLE IF NOT EXISTS questions (
  id                 INTEGER PRIMARY KEY,
  guid               UUID NOT NULL,
  section_id         INTEGER REFERENCES sections(id),
  parent_question_id INTEGER REFERENCES questions(id),
  question_text      TEXT NOT NULL,
  question_type      VARCHAR(50) NOT NULL,
  max_selections     INTEGER,
  sort_order         INTEGER DEFAULT 0
);

CREATE TABLE IF NOT EXISTS answer_options (
  id                SERIAL PRIMARY KEY,
  question_id       INTEGER NOT NULL REFERENCES questions(id),
  option_text       TEXT NOT NULL,
  score             INTEGER NOT NULL DEFAULT 0,
  triggers_followup BOOLEAN NOT NULL DEFAULT FALSE,
  sort_order        INTEGER DEFAULT 0
);

CREATE TABLE IF NOT EXISTS assessments (
  id                 UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  full_name          VARCHAR(255) NOT NULL,
  business_name      VARCHAR(255) NOT NULL,
  email              VARCHAR(255) NOT NULL,
  phone              VARCHAR(50),
  industry           VARCHAR(255),
  years_in_business  VARCHAR(100),
  employee_count     VARCHAR(100),
  state              VARCHAR(100),
  assessment_type_id INTEGER NOT NULL REFERENCES assessment_types(id),
  payment_reference  VARCHAR(255) UNIQUE,
  payment_status     VARCHAR(50) NOT NULL DEFAULT 'pending',
  amount_paid        INTEGER,
  status             VARCHAR(50) NOT NULL DEFAULT 'not_started',
  created_at         TIMESTAMPTZ DEFAULT NOW(),
  updated_at         TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_assessments_email   ON assessments(email);
CREATE INDEX IF NOT EXISTS idx_assessments_pay_ref ON assessments(payment_reference);

CREATE TABLE IF NOT EXISTS submissions (
  id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  assessment_id    UUID NOT NULL REFERENCES assessments(id) ON DELETE CASCADE,
  question_id      INTEGER NOT NULL REFERENCES questions(id),
  answer_option_id INTEGER REFERENCES answer_options(id),
  text_answer      TEXT,
  created_at       TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_submissions_assessment ON submissions(assessment_id);

CREATE TABLE IF NOT EXISTS results (
  id                 UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  assessment_id      UUID NOT NULL UNIQUE REFERENCES assessments(id) ON DELETE CASCADE,
  overall_score      INTEGER NOT NULL DEFAULT 0,
  overall_max        INTEGER NOT NULL DEFAULT 0,
  overall_percentage INTEGER NOT NULL DEFAULT 0,
  overall_status     VARCHAR(50) NOT NULL DEFAULT 'Critical',
  section_scores     JSONB NOT NULL DEFAULT '[]',
  created_at         TIMESTAMPTZ DEFAULT NOW(),
  updated_at         TIMESTAMPTZ DEFAULT NOW()
);
