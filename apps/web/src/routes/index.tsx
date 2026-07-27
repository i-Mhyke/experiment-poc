import { createFileRoute } from '@tanstack/react-router'

export const Route = createFileRoute('/')({
  component: IndexPage,
})

function IndexPage() {
  return (
    <main>
      <h1>Experiment Memory</h1>
      <p>Select or create an agency</p>
    </main>
  )
}
