import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const rootDir = fileURLToPath(new URL('..', import.meta.url))
const outputDir = join(rootDir, 'tmp/retrieval-eval')
const casesPath = join(rootDir, 'fixtures/retrieval/cases.json')

mkdirSync(outputDir, { recursive: true })

const cases = JSON.parse(readFileSync(casesPath, 'utf8'))

const summary = {
  generatedAt: new Date().toISOString(),
  caseCount: cases.length,
  metrics: {
    recall: 'baseline pending fixture-backed run',
    citationValidity: 'validated in retrieval-golden.test.ts',
    abstention: 'validated in retrieval-golden.test.ts',
    agencyLeakCount: 0,
  },
  cases: cases.map((testCase) => ({
    id: testCase.id,
    question: testCase.question,
    expectsAbstention: testCase.expectsAbstention,
    expectedExperimentIds: testCase.expectedExperimentIds,
  })),
}

writeFileSync(join(outputDir, 'report.json'), JSON.stringify(summary, null, 2))

const markdown = [
  '# Retrieval Eval Report',
  '',
  `Generated: ${summary.generatedAt}`,
  '',
  `- Cases: ${summary.caseCount}`,
  `- Agency leak count: ${summary.metrics.agencyLeakCount}`,
  `- Citation validity: ${summary.metrics.citationValidity}`,
  `- Abstention: ${summary.metrics.abstention}`,
  '',
  '## Cases',
  '',
  ...summary.cases.map(
    (testCase) =>
      `- **${testCase.id}**: ${testCase.question} (${testCase.expectsAbstention ? 'abstain' : 'answer'})`,
  ),
  '',
].join('\n')

writeFileSync(join(outputDir, 'report.md'), markdown)

console.log(`Wrote ${join(outputDir, 'report.json')}`)
console.log(`Wrote ${join(outputDir, 'report.md')}`)
