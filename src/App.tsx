import { useState, type ReactNode } from 'react'
import { Copy, Monitor, Radio } from 'lucide-react'
import { EventLog } from '@/components/EventLog'
import { FieldList } from '@/components/FieldList'
import { ScreenMap } from '@/components/ScreenMap'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { useWindowManagement } from '@/hooks/useWindowManagement'
import {
  SCREEN_FIELDS,
  formatValue,
  permissionLabel,
  screenTitle,
  type PermissionSnapshot,
  type ScreenSnapshot,
  type WindowSnapshot,
} from '@/lib/screen-snapshot'
import { cn } from '@/lib/utils'

const POLICY_VALUES = [
  {
    value: '1',
    title: 'Permitir',
    text: 'El sitio recibe el permiso sin aviso. getScreenDetails() resuelve de inmediato.',
  },
  {
    value: '2',
    title: 'Bloquear',
    text: 'No hay aviso. La promesa falla con NotAllowedError y el estado queda denied.',
  },
  {
    value: '3',
    title: 'Preguntar',
    text: 'Es el valor predeterminado. Chrome muestra el aviso al llamar a getScreenDetails().',
  },
]

const PERMISSION_CLASS: Record<PermissionSnapshot['state'], string> = {
  granted: 'bg-emerald-800 text-white',
  denied: 'bg-destructive text-white',
  prompt: 'bg-amber-800 text-white',
  unsupported: 'bg-muted text-muted-foreground',
  checking: 'bg-secondary text-secondary-foreground',
}

export default function App() {
  const model = useWindowManagement()
  const [copied, setCopied] = useState(false)
  const mapScreens = model.detailed?.screens ?? [model.basicScreen]
  const payload = {
    permission: model.permission,
    legacyPermission: model.legacyPermission,
    support: model.support,
    window: model.windowBox,
    screen: model.basicScreen,
    screenDetails: model.detailed,
    listeners: model.watching,
  }

  async function copyPayload() {
    try {
      await navigator.clipboard.writeText(JSON.stringify(payload, null, 2))
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1600)
    } catch {
      setCopied(false)
    }
  }

  return (
    <main className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-4 py-6 sm:px-6 sm:py-10">
      <header className="flex flex-col gap-5">
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="outline" className="gap-1">
            <Monitor className="size-3" />
            window-management
          </Badge>
          <Badge className={cn('border-transparent', PERMISSION_CLASS[model.permission.state])}>
            {permissionLabel(model.permission.state)}
          </Badge>
          <Badge variant="outline">
            window-placement: {permissionLabel(model.legacyPermission.state)}
          </Badge>
        </div>
        <div className="flex flex-col gap-3">
          <h1 className="max-w-3xl text-3xl font-medium tracking-tight text-balance sm:text-4xl">
            Administración de ventanas
          </h1>
          <p className="max-w-3xl text-base leading-relaxed text-muted-foreground">
            Esta página pide el permiso que controla la política{' '}
            <span className="font-medium text-foreground">DefaultWindowManagementSetting</span> y
            muestra, en vivo, cada dato y cada listener que Chrome entrega cuando el sitio puede
            ver todas las pantallas.
          </p>
        </div>
        <div className="flex flex-col items-start gap-3 sm:flex-row sm:items-center">
          <Button
            size="lg"
            className="h-10 px-4"
            disabled={!model.support.api || !model.support.secure || model.busy}
            onClick={() => void model.requestAccess()}
          >
            {model.busy
              ? 'Leyendo pantallas…'
              : model.permission.state === 'granted'
                ? 'Volver a leer pantallas'
                : 'Pedir permiso y leer pantallas'}
          </Button>
          <p className="max-w-xl text-sm text-muted-foreground">
            El aviso del navegador solo aparece con un clic. Consultar el estado no lo abre.
            Escritorio extendido ahora:{' '}
            <span className="font-medium text-foreground">
              {formatValue(model.basicScreen.isExtended)}
            </span>
            .
          </p>
        </div>
        {model.permission.detail ? (
          <p className="text-sm text-muted-foreground">
            Consulta de <span className="font-mono">{model.permission.name}</span>:{' '}
            {model.permission.detail}
          </p>
        ) : null}
        {model.legacyPermission.state === 'unsupported' ? (
          <p className="max-w-3xl text-sm text-muted-foreground">
            El nombre anterior <span className="font-mono">window-placement</span> ya no existe en
            este navegador. El permiso vigente es <span className="font-mono">window-management</span>.
          </p>
        ) : null}
      </header>

      {!model.support.secure ? (
        <Notice>
          Esta página no está en un contexto seguro. Chrome solo concede el permiso en HTTPS o en
          localhost.
        </Notice>
      ) : null}
      {!model.support.api ? (
        <Notice>
          Este navegador no expone <span className="font-mono">getScreenDetails()</span>. Ábrelo en
          Chrome o Edge. Firefox y Safari no implementan Window Management.
        </Notice>
      ) : null}
      {model.support.embedded ? (
        <Notice>
          Esta página está dentro de un iframe. La política de permisos deja{' '}
          <span className="font-mono">window-management</span> en el documento de origen, así que un
          marco de otro sitio no recibe el detalle. Ábrela en su propia pestaña.
        </Notice>
      ) : null}
      {model.error ? (
        <Notice onDismiss={model.dismissError}>{model.error}</Notice>
      ) : null}
      {model.detailed && model.permission.state !== 'granted' ? (
        <Notice>
          El permiso ya no está concedido. Los datos de abajo pueden ser la última lectura, no el
          escritorio actual.
        </Notice>
      ) : null}

      <section className="grid gap-3 sm:grid-cols-3" aria-label="Política de empresa">
        {POLICY_VALUES.map((item) => (
          <Card key={item.value} size="sm">
            <CardHeader>
              <CardTitle>
                {item.value}. {item.title}
              </CardTitle>
              <CardDescription>{item.text}</CardDescription>
            </CardHeader>
          </Card>
        ))}
      </section>
      <p className="text-sm text-muted-foreground">
        La página no puede leer el valor que fijó el administrador. Se reconoce por el
        comportamiento: sin aviso y ya permitido suele ser 1; fallo sin aviso suele ser 2; el
        diálogo de Chrome es 3, o que no haya política.
      </p>

      <Card>
        <CardHeader>
          <CardTitle>Escritorio virtual</CardTitle>
          <CardDescription>
            {model.detailed
              ? `${model.detailed.screens.length === 1 ? '1 pantalla' : `${model.detailed.screens.length} pantallas`}, ordenadas de izquierda a derecha y de arriba abajo.`
              : 'Sin el permiso solo se dibuja la pantalla de esta ventana.'}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <ScreenMap
            screens={mapScreens}
            windowBox={model.windowBox}
            approximate={model.detailed === null}
          />
        </CardContent>
      </Card>

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="order-2 flex min-w-0 flex-col gap-6 lg:order-1">
          {model.detailed ? (
            model.detailed.screens.map((screen, index) => (
              <ScreenCard
                key={screen.key}
                screen={screen}
                index={index}
                onOpen={() => model.openOnScreen(index)}
                onFullscreen={() => void model.fullscreenOnScreen(index)}
              />
            ))
          ) : (
            <Card>
              <CardHeader>
                <CardTitle>ScreenDetails</CardTitle>
                <CardDescription>
                  Al conceder el permiso aparece el arreglo screens, la currentScreen y, en cada
                  una, label, isPrimary, isInternal, devicePixelRatio, left y top.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <FieldList snapshot={model.basicScreen} fields={SCREEN_FIELDS} />
              </CardContent>
            </Card>
          )}

          <WindowCard
            windowBox={model.windowBox}
            fullscreen={model.windowBox.fullscreen}
            onExit={() => void model.exitFullscreen()}
          />

          <Card>
            <CardHeader>
              <CardTitle>window.screen</CardTitle>
              <CardDescription>
                Este objeto existe sin el permiso y solo describe la pantalla actual. No enumera
                las demás ni trae label, isPrimary ni isInternal.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <FieldList snapshot={model.basicScreen} fields={SCREEN_FIELDS} />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>JSON de esta lectura</CardTitle>
              <CardDescription>
                El mismo panorama, listo para copiar. Se actualiza con la ventana y con cada
                evento.
              </CardDescription>
              <CardAction>
                <Button variant="outline" size="sm" onClick={() => void copyPayload()}>
                  <Copy />
                  {copied ? 'Copiado' : 'Copiar'}
                </Button>
              </CardAction>
            </CardHeader>
            <CardContent>
              <pre className="max-h-80 overflow-auto rounded-lg bg-muted p-3 font-mono text-xs leading-relaxed">
                {JSON.stringify(payload, null, 2)}
              </pre>
            </CardContent>
          </Card>
        </div>

        <aside className="order-1 flex flex-col gap-6 lg:sticky lg:top-4 lg:order-2">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Radio className="size-4" />
                Listeners
              </CardTitle>
              <CardDescription>
                Un punto activo significa que esta página ya está suscrita a ese evento.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <ul className="flex flex-col gap-3">
                <ListenerRow
                  active={model.watching.permission}
                  name="change"
                  target="PermissionStatus · window-management"
                  note="Cambia cuando el usuario, el candado del sitio o la política modifican el permiso."
                />
                <ListenerRow
                  active={model.watching.legacy}
                  name="change"
                  target="PermissionStatus · window-placement"
                  note="Nombre anterior. Si la consulta falla, Chrome ya no lo reconoce."
                />
                <ListenerRow
                  active={model.watching.screen}
                  name="change"
                  target="window.screen"
                  note="Cambia una propiedad básica de la pantalla actual. No exige el permiso."
                />
                <ListenerRow
                  active={model.watching.orientation}
                  name="change"
                  target="screen.orientation"
                  note="Cambia el tipo o el ángulo de orientación."
                />
                <ListenerRow
                  active={model.watching.details}
                  name="screenschange"
                  target="ScreenDetails"
                  note="Entra o sale una pantalla del arreglo screens."
                />
                <ListenerRow
                  active={model.watching.details}
                  name="currentscreenchange"
                  target="ScreenDetails"
                  note="La ventana pasa a otra pantalla, o cambia cualquier propiedad de la actual."
                />
                <ListenerRow
                  active={model.watching.perScreen > 0}
                  name="change"
                  target={`ScreenDetailed × ${model.watching.perScreen}`}
                  note="Cada pantalla avisa sus propios cambios de geometría, escala, etiqueta u orientación."
                />
              </ul>
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>Qué más habilita</CardTitle>
              <CardDescription>
                Además de leer, el permiso deja colocar contenido en una pantalla concreta.
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-2 text-sm leading-relaxed text-muted-foreground">
              <p>
                <span className="font-mono text-foreground">left</span> y{' '}
                <span className="font-mono text-foreground">top</span> son las coordenadas que
                aceptan <span className="font-mono">window.open</span> y{' '}
                <span className="font-mono">moveTo</span>, medidas desde el origen del escritorio.
              </p>
              <p>
                <span className="font-mono text-foreground">requestFullscreen({'{ screen }'})</span>{' '}
                pide pantalla completa en un <span className="font-mono">ScreenDetailed</span>. El
                sistema puede ignorarlo si el usuario prefiere otra pantalla.
              </p>
              <p>Sin el permiso, Chrome recorta esas coordenadas a la pantalla actual.</p>
            </CardContent>
          </Card>
          <EventLog entries={model.log} onClear={model.clearLog} />
        </aside>
      </div>
    </main>
  )
}

function ScreenCard({
  screen,
  index,
  onOpen,
  onFullscreen,
}: {
  screen: ScreenSnapshot
  index: number
  onOpen: () => void
  onFullscreen: () => void
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>{screenTitle(screen, index)}</CardTitle>
        <CardDescription>
          screens[{index}]
          {screen.isCurrent ? ' · es currentScreen, la misma que window.screen' : ''}
        </CardDescription>
        <CardAction className="flex flex-wrap justify-end gap-1">
          {screen.isCurrent ? <Badge className="bg-copper text-white">actual</Badge> : null}
          {screen.isPrimary ? <Badge variant="secondary">principal</Badge> : null}
          {screen.isInternal === true ? <Badge variant="outline">integrada</Badge> : null}
          {screen.isInternal === false ? <Badge variant="outline">externa</Badge> : null}
        </CardAction>
      </CardHeader>
      <CardContent>
        <FieldList snapshot={screen} fields={SCREEN_FIELDS} />
      </CardContent>
      <CardFooter className="flex flex-wrap gap-2">
        <Button variant="outline" size="sm" onClick={onOpen}>
          Abrir ventana aquí
        </Button>
        <Button variant="outline" size="sm" onClick={onFullscreen}>
          Pantalla completa aquí
        </Button>
      </CardFooter>
    </Card>
  )
}

function WindowCard({
  windowBox,
  fullscreen,
  onExit,
}: {
  windowBox: WindowSnapshot
  fullscreen: boolean
  onExit: () => void
}) {
  const metrics: Array<{ label: string; value: string; hint: string }> = [
    {
      label: 'screenX / screenLeft',
      value: `${windowBox.screenX} / ${windowBox.screenLeft}`,
      hint: 'Posición horizontal de esta ventana respecto al origen del escritorio.',
    },
    {
      label: 'screenY / screenTop',
      value: `${windowBox.screenY} / ${windowBox.screenTop}`,
      hint: 'Posición vertical. screenLeft y screenTop son alias de screenX y screenY.',
    },
    {
      label: 'outerWidth × outerHeight',
      value: `${windowBox.outerWidth} × ${windowBox.outerHeight}`,
      hint: 'Tamaño exterior de la ventana del navegador, en píxeles CSS.',
    },
    {
      label: 'innerWidth × innerHeight',
      value: `${windowBox.innerWidth} × ${windowBox.innerHeight}`,
      hint: 'Viewport de esta página, sin la barra del navegador.',
    },
    {
      label: 'devicePixelRatio',
      value: formatValue(windowBox.devicePixelRatio),
      hint: 'Escala de la ventana. Cada pantalla puede tener la suya en ScreenDetailed.',
    },
    {
      label: 'fullscreen',
      value: fullscreen ? 'sí' : 'no',
      hint: 'Sí cuando algún elemento de esta página está en pantalla completa.',
    },
  ]

  return (
    <Card>
      <CardHeader>
        <CardTitle>Esta ventana</CardTitle>
        <CardDescription>
          La posición se refresca al moverla. Arrástrala a otro monitor para ver currentscreenchange.
        </CardDescription>
        {fullscreen ? (
          <CardAction>
            <Button variant="outline" size="sm" onClick={onExit}>
              Salir de pantalla completa
            </Button>
          </CardAction>
        ) : null}
      </CardHeader>
      <CardContent>
        <dl className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          {metrics.map((metric) => (
            <div key={metric.label} className="rounded-lg bg-muted/70 px-3 py-2">
              <dt className="font-mono text-[11px] text-muted-foreground">
                {metric.label}
              </dt>
              <dd className="mt-1 text-sm font-medium tabular-nums">{metric.value}</dd>
              <p className="mt-1 text-xs leading-snug text-muted-foreground">{metric.hint}</p>
            </div>
          ))}
        </dl>
      </CardContent>
    </Card>
  )
}

function ListenerRow({
  active,
  name,
  target,
  note,
}: {
  active: boolean
  name: string
  target: string
  note: string
}) {
  return (
    <li className="flex gap-3">
      <span
        className={cn(
          'mt-1 size-2 shrink-0 rounded-full',
          active ? 'bg-emerald-700' : 'bg-border',
        )}
        aria-hidden
      />
      <div className="min-w-0">
        <p className="text-sm">
          <span className="font-mono">{name}</span>
          <span className="text-muted-foreground"> · {target}</span>
        </p>
        <p className="text-xs leading-snug text-muted-foreground">{note}</p>
        <p className="sr-only">{active ? 'Suscrito' : 'Sin suscribir'}</p>
      </div>
    </li>
  )
}

function Notice({
  children,
  onDismiss,
}: {
  children: ReactNode
  onDismiss?: () => void
}) {
  return (
    <div
      role="alert"
      className="flex items-start justify-between gap-3 rounded-lg border border-amber-800/20 bg-amber-100/80 px-3 py-2 text-sm text-amber-950"
    >
      <p>{children}</p>
      {onDismiss ? (
        <Button variant="ghost" size="xs" onClick={onDismiss}>
          Cerrar
        </Button>
      ) : null}
    </div>
  )
}
