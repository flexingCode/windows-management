import { Button } from '@/components/ui/button'
import { ScrollArea } from '@/components/ui/scroll-area'
import type { LogEntry } from '@/lib/screen-snapshot'

export function EventLog({
  entries,
  onClear,
}: {
  entries: LogEntry[]
  onClear: () => void
}) {
  const latest = entries[0]

  return (
    <section className="flex flex-col gap-3" aria-labelledby="event-log-title">
      <div className="flex items-center justify-between gap-3">
        <h2 id="event-log-title" className="text-base font-medium">
          Registro en vivo
        </h2>
        <Button variant="outline" size="sm" onClick={onClear} disabled={entries.length === 0}>
          Vaciar
        </Button>
      </div>
      <div className="sr-only" aria-live="polite">
        {latest ? `${latest.source}. ${latest.message}` : ''}
      </div>
      {entries.length === 0 ? (
        <p className="rounded-lg bg-muted/70 px-3 py-4 text-sm text-muted-foreground">
          Aún no llegó ningún evento. Mueve esta ventana a otro monitor, conecta o desconecta una
          pantalla, rota el dispositivo o cambia el permiso en el candado del sitio.
        </p>
      ) : (
        <ScrollArea className="h-80 rounded-lg border bg-card">
          <ol className="flex flex-col">
            {entries.map((entry) => (
              <li key={entry.id} className="border-b px-3 py-2 last:border-b-0">
                <p className="flex items-baseline justify-between gap-3 font-mono text-[11px] text-muted-foreground">
                  <span>{entry.source}</span>
                  <span>{entry.time}</span>
                </p>
                <p className="mt-1 text-sm leading-snug">{entry.message}</p>
              </li>
            ))}
          </ol>
        </ScrollArea>
      )}
    </section>
  )
}
