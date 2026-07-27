export type EvaluationReport = {
  extraction: {
    requiredFieldRecall: number
    supportedFactRate: number
    agencyLeakCount: number
  }
  retrieval: {
    citationPrecision: number
    answerableQuestionSuccess: number
    unanswerableQuestionRejection: number
  }
}

export type ExpectedFact = {
  field: string
  required: boolean
  supported: boolean
}

export type CitationPrediction = {
  experimentId: string
  passageId: string
  agencyId: string
  allowedExperimentIds: string[]
  allowedPassageIds: string[]
}

export type QuestionEvaluation = {
  answerable: boolean
  rejectedInsufficientEvidence: boolean
}

export function calculateRequiredFieldRecall(facts: ExpectedFact[]): number {
  const required = facts.filter((fact) => fact.required)
  if (required.length === 0) {
    return 1
  }

  const supportedRequired = required.filter((fact) => fact.supported)
  return supportedRequired.length / required.length
}

export function calculateSupportedFactRate(facts: ExpectedFact[]): number {
  if (facts.length === 0) {
    return 1
  }

  const supported = facts.filter((fact) => fact.supported)
  return supported.length / facts.length
}

export function calculateAgencyLeakCount(
  citations: CitationPrediction[],
  agencyId: string,
): number {
  return citations.filter((citation) => citation.agencyId !== agencyId).length
}

export function calculateCitationPrecision(citations: CitationPrediction[]): number {
  if (citations.length === 0) {
    return 1
  }

  const valid = citations.filter(
    (citation) =>
      citation.allowedExperimentIds.includes(citation.experimentId) &&
      citation.allowedPassageIds.includes(citation.passageId),
  )

  return valid.length / citations.length
}

export function calculateAnswerableQuestionSuccess(
  evaluations: QuestionEvaluation[],
): number {
  const answerable = evaluations.filter((evaluation) => evaluation.answerable)
  if (answerable.length === 0) {
    return 1
  }

  const successful = answerable.filter(
    (evaluation) => !evaluation.rejectedInsufficientEvidence,
  )
  return successful.length / answerable.length
}

export function calculateUnanswerableQuestionRejection(
  evaluations: QuestionEvaluation[],
): number {
  const unanswerable = evaluations.filter((evaluation) => !evaluation.answerable)
  if (unanswerable.length === 0) {
    return 1
  }

  const rejected = unanswerable.filter(
    (evaluation) => evaluation.rejectedInsufficientEvidence,
  )
  return rejected.length / unanswerable.length
}

export function buildEvaluationReport(input: {
  facts: ExpectedFact[]
  citations: CitationPrediction[]
  agencyId: string
  questions: QuestionEvaluation[]
}): EvaluationReport {
  return {
    extraction: {
      requiredFieldRecall: calculateRequiredFieldRecall(input.facts),
      supportedFactRate: calculateSupportedFactRate(input.facts),
      agencyLeakCount: calculateAgencyLeakCount(input.citations, input.agencyId),
    },
    retrieval: {
      citationPrecision: calculateCitationPrecision(input.citations),
      answerableQuestionSuccess: calculateAnswerableQuestionSuccess(input.questions),
      unanswerableQuestionRejection: calculateUnanswerableQuestionRejection(
        input.questions,
      ),
    },
  }
}
