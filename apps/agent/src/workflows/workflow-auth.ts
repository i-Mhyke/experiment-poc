import type { WorkflowRouteHandler, WorkflowRunsHandler } from '@flue/runtime'

import type { AgentBindings } from '../app'
import { requireInternalToken } from '../auth/internal'

export const createWorkflowAuth = (
  bindings: AgentBindings,
): {
  route: WorkflowRouteHandler
  runs: WorkflowRunsHandler
} => {
  const middleware = requireInternalToken(bindings.FLUE_INTERNAL_TOKEN)
  return {
    route: middleware,
    runs: middleware,
  }
}
