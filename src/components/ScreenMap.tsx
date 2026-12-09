import { screenTitle, type ScreenSnapshot, type WindowSnapshot } from '@/lib/screen-snapshot'
import { cn } from '@/lib/utils'

interface PlacedScreen {
  snapshot: ScreenSnapshot
  index: number
  left: number
  top: number
  width: number
  height: number
  positioned: boolean
}

function placeScreens(screens: ScreenSnapshot[]): PlacedScreen[] {
  return screens.flatMap((snapshot, index) => {
    const width = snapshot.width
    const height = snapshot.height
    if (width === null || height === null || width <= 0 || height <= 0) return []
    const positioned = snapshot.left !== null && snapshot.top !== null
    const left = snapshot.left ?? snapshot.availLeft ?? 0
    const top = snapshot.top ?? snapshot.availTop ?? 0
    return [{ snapshot, index, left, top, width, height, positioned }]
  })
}

export function ScreenMap({
  screens,
  windowBox,
  approximate,
}: {
  screens: ScreenSnapshot[]
  windowBox: WindowSnapshot
  approximate: boolean
}) {
  const placed = placeScreens(screens)
  if (placed.length === 0) {
    return (
      <p className="text-sm text-muted-foreground">
        Todavía no hay medidas de pantalla para dibujar el escritorio.
      </p>
    )
  }

  const includeWindow = windowBox.outerWidth > 0 && windowBox.outerHeight > 0
  const minX = Math.min(
    ...placed.map((screen) => screen.left),
    ...(includeWindow ? [windowBox.screenX] : []),
  )
  const minY = Math.min(
    ...placed.map((screen) => screen.top),
    ...(includeWindow ? [windowBox.screenY] : []),
  )
  const maxX = Math.max(
    ...placed.map((screen) => screen.left + screen.width),
    ...(includeWindow ? [windowBox.screenX + windowBox.outerWidth] : []),
  )
  const maxY = Math.max(
    ...placed.map((screen) => screen.top + screen.height),
    ...(includeWindow ? [windowBox.screenY + windowBox.outerHeight] : []),
  )
  const spanX = Math.max(maxX - minX, 1)
  const spanY = Math.max(maxY - minY, 1)

  return (
    <div className="flex flex-col gap-3">
      <div className="desk overflow-hidden rounded-xl border p-3">
        <div
          className="relative mx-auto w-full max-w-full"
          style={{ aspectRatio: `${spanX} / ${spanY}`, maxHeight: 420 }}
        >
          {placed.map((screen) => {
            const avail =
              screen.snapshot.availLeft !== null &&
              screen.snapshot.availTop !== null &&
              screen.snapshot.availWidth !== null &&
              screen.snapshot.availHeight !== null
                ? {
                    left: ((screen.snapshot.availLeft - screen.left) / screen.width) * 100,
                    top: ((screen.snapshot.availTop - screen.top) / screen.height) * 100,
                    width: (screen.snapshot.availWidth / screen.width) * 100,
                    height: (screen.snapshot.availHeight / screen.height) * 100,
                  }
                : null
            return (
              <div
                key={screen.snapshot.key}
                className={cn(
                  'absolute overflow-hidden rounded-md border bg-card/95 shadow-sm',
                  screen.snapshot.isCurrent
                    ? 'z-10 border-copper ring-2 ring-copper/70'
                    : 'border-foreground/15',
                )}
                style={{
                  left: `${((screen.left - minX) / spanX) * 100}%`,
                  top: `${((screen.top - minY) / spanY) * 100}%`,
                  width: `${(screen.width / spanX) * 100}%`,
                  height: `${(screen.height / spanY) * 100}%`,
                }}
              >
                {avail ? (
                  <div
                    className="absolute rounded-sm border border-dashed border-primary/50 bg-primary/5"
                    style={{
                      left: `${avail.left}%`,
                      top: `${avail.top}%`,
                      width: `${avail.width}%`,
                      height: `${avail.height}%`,
                    }}
                  />
                ) : null}
                <div className="relative z-10 flex h-full flex-col justify-between p-2">
                  <p className="truncate text-xs font-medium">
                    {screenTitle(screen.snapshot, screen.index)}
                  </p>
                  <p className="truncate font-mono text-[11px] text-muted-foreground">
                    {screen.width}×{screen.height}
                    {screen.snapshot.isCurrent ? ' · actual' : ''}
                  </p>
                </div>
              </div>
            )
          })}
          {includeWindow ? (
            <div
              className="pointer-events-none absolute z-20 rounded-sm border-2 border-dashed border-copper bg-copper/15"
              style={{
                left: `${((windowBox.screenX - minX) / spanX) * 100}%`,
                top: `${((windowBox.screenY - minY) / spanY) * 100}%`,
                width: `${(windowBox.outerWidth / spanX) * 100}%`,
                height: `${(windowBox.outerHeight / spanY) * 100}%`,
              }}
            >
              <span className="absolute bottom-1 left-1 rounded bg-copper px-1 py-0.5 text-[10px] font-medium text-white">
                esta ventana
              </span>
            </div>
          ) : null}
        </div>
      </div>
      <ul className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
        <li>Borde cobre: pantalla donde está esta ventana.</li>
        <li>Punteado interior: área útil, sin barra de tareas.</li>
        <li>Recuadro punteado: esta ventana (screenX, screenY, outerWidth, outerHeight).</li>
        {approximate ? (
          <li>Sin el permiso no hay left y top: el recuadro usa la pantalla actual.</li>
        ) : placed.some((screen) => !screen.positioned) ? (
          <li>Alguna pantalla no trae left y top, así que el mapa la apoya en availLeft y availTop.</li>
        ) : null}
      </ul>
    </div>
  )
}
