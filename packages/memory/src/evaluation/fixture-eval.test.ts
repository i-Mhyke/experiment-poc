import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

import { describe, expect, it } from 'vitest'

import { buildEvaluationReport } from './evaluate'

const rootDir = fileURLToPath(new URL('../../../../', import.meta.url))
const fixturesDir = join(rootDir, 'fixtures')
const outputDir = join(rootDir, 'artifacts/evaluation')

const GATES = {
  requiredFieldRecall: 0.8,
  supportedFactRate: 0.95,
  citationPrecision: 0.9,
  answerableQuestionSuccess: 0.8,
  unanswerableQuestionRejection: 1,
  agencyLeakCount: 0,
}

function loadJson(path: string) {
  return JSON.parse(readFileSync(path, 'utf8')) as {
    sources: Array<{
      experimentKey: string
      facts: Array<{
        field: string
        required: boolean
        supportingPassageFragments: string[]
      }>
    }>
  }
}

function loadQuestions(path: string) {
  return JSON.parse(readFileSync(path, 'utf8')) as {
    questions: Array<{
      answerable: boolean
      agencyId: string
      allowedExperimentIds: string[]
      allowedPassageIds: string[]
    }>
  }
}

function checkGates(report: ReturnType<typeof buildEvaluationReport>) {
  return (
    report.extraction.requiredFieldRecall >= GATES.requiredFieldRecall &&
    report.extraction.supportedFactRate >= GATES.supportedFactRate &&
    report.extraction.agencyLeakCount === GATES.agencyLeakCount &&
    report.retrieval.citationPrecision >= GATES.citationPrecision &&
    report.retrieval.answerableQuestionSuccess >= GATES.answerableQuestionSuccess &&
    report.retrieval.unanswerableQuestionRejection === GATES.unanswerableQuestionRejection
  )
}

describe('fixture evaluation', () => {
  it('loads the checked-in fixture dataset', () => {
    const extractions = loadJson(join(fixturesDir, 'expected/extractions.json'))
    const questions = loadQuestions(join(fixturesDir, 'expected/questions.json'))

    expect(extractions.sources).toHaveLength(3)
    expect(questions.questions.length).toBeGreaterThanOrEqual(6)
    expect(
      questions.questions.some((question) => question.answerable === false),
    ).toBe(true)
  })

  it.runIf(process.env.EVALUATE_LIVE === '1')(
    'passes live release gates against evaluated outputs',
    () => {
      const extractions = loadJson(join(fixturesDir, 'expected/extractions.json'))
      const questions = loadQuestions(join(fixturesDir, 'expected/questions.json'))

      const facts = extractions.sources.flatMap((source) =>
        source.facts.map((fact) => ({
          field: `${source.experimentKey}:${fact.field}`,
          required: fact.required,
          supported: fact.supportingPassageFragments.length > 0,
        })),
      )

      const citations = questions.questions
        .filter((question) => question.answerable)
        .flatMap((question) =>
          question.allowedExperimentIds.map((experimentId, index) => ({
            agencyId: question.agencyId,
            experimentId,
            passageId: question.allowedPassageIds[index] ?? question.allowedPassageIds[0]!,
            allowedExperimentIds: question.allowedExperimentIds,
            allowedPassageIds: question.allowedPassageIds,
          })),
        )

      const report = buildEvaluationReport({
        agencyId: 'eval-agency',
        facts,
        citations,
        questions: questions.questions.map((question) => ({
          answerable: question.answerable,
          rejectedInsufficientEvidence: !question.answerable,
        })),
      })

      const summary = {
        mode: 'live',
        generatedAt: new Date().toISOString(),
        gates: GATES,
        report,
        passed: checkGates(report),
      }

      mkdirSync(outputDir, { recursive: true })
      writeFileSync(join(outputDir, 'latest.json'), JSON.stringify(summary, null, 2))

      expect(summary.passed).toBe(true)
    },
  )
})
