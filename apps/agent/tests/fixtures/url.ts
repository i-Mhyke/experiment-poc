import type { FetchImplementation } from '@experiment-memory/memory'

export function createFixtureFetch(html: string, contentType = 'text/html'): FetchImplementation {
  return async () =>
    new Response(html, {
      status: 200,
      headers: { 'content-type': contentType },
    })
}
