import * as v from 'valibot'
import { Link, useLocation, useNavigate } from '@tanstack/react-router'
import { useState, type FormEvent, type ReactNode } from 'react'

import { createAgencyFn } from '../../server/functions'
import { CreateAgencyFormSchema } from './agency.schemas'

type AgencyOption = { id: string; name: string; slug: string }

export function AgencySwitcher({
  agencies,
  currentAgencyId,
}: {
  agencies: AgencyOption[]
  currentAgencyId: string
}) {
  const navigate = useNavigate()
  const location = useLocation()

  return (
    <label className="agency-switcher">
      <span className="visually-hidden">Switch agency</span>
      <select
        aria-label="Switch agency"
        value={currentAgencyId}
        onChange={(event) => {
          const nextAgencyId = event.target.value
          const suffix = location.pathname.replace(/^\/agencies\/[^/]+/, '')
          const target =
            suffix && suffix !== ''
              ? `/agencies/${nextAgencyId}${suffix}`
              : `/agencies/${nextAgencyId}/memory`
          void navigate({ to: target })
        }}
      >
        {agencies.map((agency) => (
          <option key={agency.id} value={agency.id}>
            {agency.name}
          </option>
        ))}
      </select>
    </label>
  )
}

export function AgencyCreateDialog({
  onCreated,
}: {
  onCreated: (agencyId: string) => void
}) {
  const [open, setOpen] = useState(false)
  const [name, setName] = useState('')
  const [slug, setSlug] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [pending, setPending] = useState(false)

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setError(null)
    const parsed = v.safeParse(CreateAgencyFormSchema, { name, slug })
    if (!parsed.success) {
      setError('Enter a valid name and slug using lowercase letters, numbers, and hyphens.')
      return
    }

    setPending(true)
    try {
      const result = await createAgencyFn({ data: parsed.output })
      onCreated(result.id)
      setOpen(false)
      setName('')
      setSlug('')
    } catch (submitError) {
      setError(
        submitError instanceof Error ? submitError.message : 'Could not create agency',
      )
    } finally {
      setPending(false)
    }
  }

  return (
    <div className="agency-create">
      <button type="button" className="button-secondary" onClick={() => setOpen(true)}>
        New agency
      </button>
      {open ? (
        <div className="dialog-backdrop" role="presentation" onClick={() => setOpen(false)}>
          <div
            className="dialog-panel"
            role="dialog"
            aria-labelledby="create-agency-title"
            onClick={(event) => event.stopPropagation()}
          >
            <h2 id="create-agency-title">Create agency</h2>
            <form onSubmit={handleSubmit}>
              <label>
                Name
                <input value={name} onChange={(event) => setName(event.target.value)} />
              </label>
              <label>
                Slug
                <input value={slug} onChange={(event) => setSlug(event.target.value)} />
              </label>
              {error ? <p className="form-error">{error}</p> : null}
              <div className="dialog-actions">
                <button type="button" className="button-secondary" onClick={() => setOpen(false)}>
                  Cancel
                </button>
                <button type="submit" disabled={pending}>
                  Create
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}
    </div>
  )
}

export function AgencyShell({
  agency,
  agencies,
  children,
}: {
  agency: AgencyOption
  agencies: AgencyOption[]
  children: ReactNode
}) {
  const navigate = useNavigate()

  return (
    <div className="agency-shell">
      <header className="app-header">
        <div className="brand-block">
          <p className="eyebrow">Experiment Memory</p>
          <h1>{agency.name}</h1>
        </div>
        <div className="header-controls">
          <AgencySwitcher agencies={agencies} currentAgencyId={agency.id} />
          <AgencyCreateDialog
            onCreated={(agencyId) => {
              void navigate({
                to: '/agencies/$agencyId/memory',
                params: { agencyId },
                search: { page: 1, pageSize: 25 as const },
              })
            }}
          />
        </div>
        <nav className="app-nav" aria-label="Primary">
          <Link
            to="/agencies/$agencyId/memory"
            params={{ agencyId: agency.id }}
            search={{ page: 1, pageSize: 25 as const }}
          >
            Memory
          </Link>
          <Link to="/agencies/$agencyId/ask" params={{ agencyId: agency.id }}>
            Ask
          </Link>
          <Link to="/agencies/$agencyId/patterns" params={{ agencyId: agency.id }}>
            Patterns
          </Link>
        </nav>
      </header>
      <main className="page-main">{children}</main>
    </div>
  )
}
