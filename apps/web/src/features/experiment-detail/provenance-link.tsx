export function ProvenanceLink({
  url,
  filename,
  locator,
}: {
  url: string | null
  filename: string | null
  locator: string | null
}) {
  if (url) {
    return (
      <a href={url} target="_blank" rel="noreferrer">
        {filename ?? url}
        {locator ? ` · ${locator}` : ''}
      </a>
    )
  }

  return (
    <span>
      {filename ?? 'Stored source'}
      {locator ? ` · ${locator}` : ''}
    </span>
  )
}
