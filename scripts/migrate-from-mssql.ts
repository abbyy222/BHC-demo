/**
 * Step 2 of 2: Read the JSON exported by export-from-localdb.ps1
 * and seed Railway PostgreSQL with sections, questions, and answer options.
 *
 * HOW TO RUN:
 *   1. Run PowerShell export first:
 *        powershell -ExecutionPolicy Bypass -File scripts/export-from-localdb.ps1
 *   2. Fill DATABASE_URL in .env
 *   3. Run migrations/001_init.sql on Railway PG
 *   4. Run: npx ts-node scripts/migrate-from-mssql.ts
 */

import { Pool } from 'pg'
import * as dotenv from 'dotenv'
import * as path from 'path'
import * as fs from 'fs'

dotenv.config({ path: path.resolve(__dirname, '../.env') })

// assessment_type_id → section IDs (canonical, not duplicates)
const CANONICAL: Record<number, number[]> = {
  8:  [14, 15, 16, 17, 18, 19, 20],
  13: [34, 35, 36, 37, 52, 53, 54, 55],
}

interface RawSection {
  id: number
  name: string
  slug: string
}

interface RawQuestion {
  id: number
  guid: string
  section_id: number | null
  parent_question_id: number | null
  question_text: string
  question_type: string
  max_selections: number | null
}

interface RawOption {
  id: number
  question_id: number
  option_text: string
  score: number
  triggers_followup: boolean
}

interface Export {
  sections: RawSection[]
  questions: RawQuestion[]
  options: RawOption[]
}

async function run() {
  const exportPath = path.resolve(__dirname, 'mssql-export.json')
  if (!fs.existsSync(exportPath)) {
    console.error('❌  mssql-export.json not found.')
    console.error('    Run first: powershell -ExecutionPolicy Bypass -File scripts/export-from-localdb.ps1')
    process.exit(1)
  }

  const raw: Export = JSON.parse(fs.readFileSync(exportPath, 'utf8').replace(/^﻿/, ''))
  console.log(`Loaded export: ${raw.sections.length} sections, ${raw.questions.length} questions, ${raw.options.length} options`)

  // Index for fast lookup
  const optionsByQuestion = new Map<number, RawOption[]>()
  for (const o of raw.options) {
    const list = optionsByQuestion.get(o.question_id) ?? []
    list.push(o)
    optionsByQuestion.set(o.question_id, list)
  }

  const childQuestions = new Map<number, RawQuestion[]>()
  for (const q of raw.questions) {
    if (q.parent_question_id != null) {
      const list = childQuestions.get(q.parent_question_id) ?? []
      list.push(q)
      childQuestions.set(q.parent_question_id, list)
    }
  }

  const pg = new Pool({ connectionString: process.env.DATABASE_URL, ssl: { rejectUnauthorized: false } })
  const client = await pg.connect()
  console.log('✓ Connected to PostgreSQL')

  try {
    await client.query('BEGIN')

    for (const [typeIdStr, sectionIds] of Object.entries(CANONICAL)) {
      const typeId = Number(typeIdStr)
      console.log(`\n── Assessment type ${typeId} ──`)

      const sections = raw.sections
        .filter(s => sectionIds.includes(s.id))
        .sort((a, b) => sectionIds.indexOf(a.id) - sectionIds.indexOf(b.id))

      for (let i = 0; i < sections.length; i++) {
        const s = sections[i]
        await client.query(
          `INSERT INTO sections (id, assessment_type_id, name, slug, sort_order)
           VALUES ($1,$2,$3,$4,$5)
           ON CONFLICT (id) DO UPDATE SET name=EXCLUDED.name`,
          [s.id, typeId, s.name, s.slug ?? s.name.toLowerCase().replace(/\s+/g, '-'), i]
        )
        console.log(`  [section ${s.id}] ${s.name}`)

        const topLevel = raw.questions.filter(
          q => q.section_id === s.id && q.parent_question_id == null
        )
        for (const q of topLevel) {
          await migrateQuestion(q)
        }
      }
    }

    await client.query('COMMIT')
    console.log('\n✅ Migration complete!')
  } catch (err) {
    await client.query('ROLLBACK')
    console.error('❌ Migration failed — rolled back:', err)
    throw err
  } finally {
    client.release()
    await pg.end()
  }

  async function migrateQuestion(q: RawQuestion) {
    await client.query(
      `INSERT INTO questions
         (id, guid, section_id, parent_question_id, question_text, question_type, max_selections)
       VALUES ($1,$2::uuid,$3,$4,$5,$6,$7)
       ON CONFLICT (id) DO UPDATE SET question_text=EXCLUDED.question_text`,
      [q.id, q.guid, q.section_id, q.parent_question_id, q.question_text, q.question_type, q.max_selections]
    )
    console.log(`    [q ${q.id}] ${q.question_text.slice(0, 70)}`)

    const opts = optionsByQuestion.get(q.id) ?? []
    for (let i = 0; i < opts.length; i++) {
      const o = opts[i]
      await client.query(
        `INSERT INTO answer_options
           (id, question_id, option_text, score, triggers_followup, sort_order)
         VALUES ($1,$2,$3,$4,$5,$6)
         ON CONFLICT (id) DO UPDATE
           SET option_text=EXCLUDED.option_text, score=EXCLUDED.score`,
        [o.id, o.question_id, o.option_text, o.score, !!o.triggers_followup, i]
      )
    }

    for (const child of childQuestions.get(q.id) ?? []) {
      await migrateQuestion(child)
    }
  }
}

run().catch((e) => { console.error(e); process.exit(1) })
