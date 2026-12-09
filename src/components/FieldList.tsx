import { formatField, type FieldGuide, type ScreenSnapshot } from '@/lib/screen-snapshot'

export function FieldList({
  snapshot,
  fields,
}: {
  snapshot: ScreenSnapshot
  fields: FieldGuide[]
}) {
  return (
    <dl className="grid grid-cols-1 gap-2 sm:grid-cols-2">
      {fields.map((field) => {
        const missing = formatField(snapshot, field.key) === '—'
        return (
          <div key={field.key} className="rounded-lg bg-muted/70 px-3 py-2">
            <dt className="flex items-center justify-between gap-2 font-mono text-[11px] text-muted-foreground">
              <span>{field.title}</span>
              <span className="normal-case tracking-normal">
                {field.detailed ? 'solo con permiso' : missing ? 'no expuesto' : 'visible'}
              </span>
            </dt>
            <dd className="mt-1 text-sm font-medium tabular-nums">
              {formatField(snapshot, field.key)}
            </dd>
            <p className="mt-1 text-xs leading-snug text-muted-foreground">{field.hint}</p>
          </div>
        )
      })}
    </dl>
  )
}
