import { useState, type FormEvent } from 'react'

export type ImportMode = 'html' | 'url'

const MAX_HTML_BYTES = 2 * 1024 * 1024

export function ImportSourceForm({
  disabled,
  onSubmit,
}: {
  disabled?: boolean
  onSubmit: (input:
    | { mode: 'html'; file: File }
    | { mode: 'url'; url: string }) => Promise<void>
}) {
  const [mode, setMode] = useState<ImportMode>('html')
  const [url, setUrl] = useState('')
  const [file, setFile] = useState<File | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [pending, setPending] = useState(false)

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setError(null)
    setPending(true)
    try {
      if (mode === 'html') {
        if (!file) {
          throw new Error('Choose an HTML file to import.')
        }
        if (!file.name.toLowerCase().endsWith('.html')) {
          throw new Error('Only .html files are supported.')
        }
        if (file.size === 0) {
          throw new Error('The selected file is empty.')
        }
        if (file.size > MAX_HTML_BYTES) {
          throw new Error('HTML files must be 2 MB or smaller.')
        }
        await onSubmit({ mode: 'html', file })
      } else {
        let parsed: URL
        try {
          parsed = new URL(url)
        } catch {
          throw new Error('Enter a valid absolute http or https URL.')
        }
        if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
          throw new Error('Enter a valid absolute http or https URL.')
        }
        parsed.hostname = parsed.hostname.toLowerCase()
        await onSubmit({ mode: 'url', url: parsed.toString() })
      }
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : 'Import failed')
    } finally {
      setPending(false)
    }
  }

  return (
    <form className="import-form" onSubmit={handleSubmit}>
      <div className="mode-toggle" role="tablist" aria-label="Import mode">
        <button
          type="button"
          role="tab"
          aria-selected={mode === 'html'}
          disabled={disabled}
          onClick={() => setMode('html')}
        >
          HTML file
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={mode === 'url'}
          disabled={disabled}
          onClick={() => setMode('url')}
        >
          Live URL
        </button>
      </div>

      {mode === 'html' ? (
        <label>
          HTML file
          <input
            type="file"
            accept=".html,text/html"
            disabled={disabled || pending}
            onChange={(event) => setFile(event.target.files?.[0] ?? null)}
          />
        </label>
      ) : (
        <label>
          URL
          <input
            type="url"
            value={url}
            disabled={disabled || pending}
            onChange={(event) => setUrl(event.target.value)}
            placeholder="https://example.com/case-study"
          />
        </label>
      )}

      {error ? <p className="form-error">{error}</p> : null}
      <button type="submit" disabled={disabled || pending}>
        {pending ? 'Importing…' : 'Start import'}
      </button>
    </form>
  )
}
