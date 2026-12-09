export interface OrientationSnapshot {
  type: string
  angle: number
}

export interface ScreenSnapshot {
  key: string
  label: string | null
  isPrimary: boolean | null
  isInternal: boolean | null
  isExtended: boolean | null
  devicePixelRatio: number | null
  left: number | null
  top: number | null
  width: number | null
  height: number | null
  availLeft: number | null
  availTop: number | null
  availWidth: number | null
  availHeight: number | null
  colorDepth: number | null
  pixelDepth: number | null
  orientation: OrientationSnapshot | null
  isCurrent: boolean
}

export interface WindowSnapshot {
  screenX: number
  screenY: number
  screenLeft: number
  screenTop: number
  outerWidth: number
  outerHeight: number
  innerWidth: number
  innerHeight: number
  devicePixelRatio: number
  fullscreen: boolean
}

export type PermissionState =
  | 'granted'
  | 'denied'
  | 'prompt'
  | 'unsupported'
  | 'checking'

export interface PermissionSnapshot {
  name: string
  state: PermissionState
  detail: string | null
}

export interface LogEntry {
  id: number
  time: string
  source: string
  message: string
}

export interface FieldGuide {
  key: keyof ScreenSnapshot
  title: string
  hint: string
  /** True when the field is the reason the permission exists. */
  detailed: boolean
}

export const SCREEN_FIELDS: FieldGuide[] = [
  {
    key: 'label',
    title: 'label',
    hint: 'Nombre que el sistema operativo le da a la pantalla para distinguirla.',
    detailed: true,
  },
  {
    key: 'isPrimary',
    title: 'isPrimary',
    hint: 'Sí si el sistema la marcó como pantalla principal (barra de tareas o Dock).',
    detailed: true,
  },
  {
    key: 'isInternal',
    title: 'isInternal',
    hint: 'Sí si es un panel integrado, como la pantalla de un portátil. No si es un monitor externo.',
    detailed: true,
  },
  {
    key: 'devicePixelRatio',
    title: 'devicePixelRatio',
    hint: 'Cuántos píxeles físicos entran en un píxel CSS de esta pantalla.',
    detailed: true,
  },
  {
    key: 'left',
    title: 'left',
    hint: 'Distancia del origen del escritorio virtual al borde izquierdo. Puede ser negativa.',
    detailed: true,
  },
  {
    key: 'top',
    title: 'top',
    hint: 'Distancia del origen del escritorio virtual al borde superior. Puede ser negativa.',
    detailed: true,
  },
  {
    key: 'isExtended',
    title: 'isExtended',
    hint: 'Sí si hay más de una pantalla. Este bit no abre un aviso, pero una Permissions-Policy puede forzarlo a no.',
    detailed: false,
  },
  {
    key: 'width',
    title: 'width',
    hint: 'Ancho total de la pantalla, en píxeles CSS.',
    detailed: false,
  },
  {
    key: 'height',
    title: 'height',
    hint: 'Alto total de la pantalla, en píxeles CSS.',
    detailed: false,
  },
  {
    key: 'availLeft',
    title: 'availLeft',
    hint: 'Borde izquierdo del área útil, ya sin la barra de tareas o el Dock.',
    detailed: false,
  },
  {
    key: 'availTop',
    title: 'availTop',
    hint: 'Borde superior del área útil.',
    detailed: false,
  },
  {
    key: 'availWidth',
    title: 'availWidth',
    hint: 'Ancho disponible para ventanas.',
    detailed: false,
  },
  {
    key: 'availHeight',
    title: 'availHeight',
    hint: 'Alto disponible para ventanas.',
    detailed: false,
  },
  {
    key: 'colorDepth',
    title: 'colorDepth',
    hint: 'Profundidad de color, en bits por píxel.',
    detailed: false,
  },
  {
    key: 'pixelDepth',
    title: 'pixelDepth',
    hint: 'Profundidad de píxel. En la práctica suele coincidir con colorDepth.',
    detailed: false,
  },
  {
    key: 'orientation',
    title: 'orientation',
    hint: 'Tipo y ángulo: landscape-primary, portrait-primary y sus variantes secondary.',
    detailed: false,
  },
]

const DIFF_KEYS: Array<keyof ScreenSnapshot> = [
  'label',
  'isPrimary',
  'isInternal',
  'isExtended',
  'devicePixelRatio',
  'left',
  'top',
  'width',
  'height',
  'availLeft',
  'availTop',
  'availWidth',
  'availHeight',
  'colorDepth',
  'pixelDepth',
  'orientation',
]

function isNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value)
}

function readNumber(target: object, key: string): number | null {
  if (!(key in target)) return null
  const value = (target as Record<string, unknown>)[key]
  return isNumber(value) ? value : null
}

function readBoolean(target: object, key: string): boolean | null {
  if (!(key in target)) return null
  const value = (target as Record<string, unknown>)[key]
  return typeof value === 'boolean' ? value : null
}

function readString(target: object, key: string): string | null {
  if (!(key in target)) return null
  const value = (target as Record<string, unknown>)[key]
  return typeof value === 'string' ? value : null
}

function readOrientation(target: object): OrientationSnapshot | null {
  if (!('orientation' in target)) return null
  const orientation = (target as { orientation?: { type?: unknown; angle?: unknown } })
    .orientation
  if (!orientation || typeof orientation.type !== 'string' || !isNumber(orientation.angle)) {
    return null
  }
  return { type: orientation.type, angle: orientation.angle }
}

export function readScreen(target: object, isCurrent: boolean, key: string): ScreenSnapshot {
  return {
    key,
    label: readString(target, 'label'),
    isPrimary: readBoolean(target, 'isPrimary'),
    isInternal: readBoolean(target, 'isInternal'),
    isExtended: readBoolean(target, 'isExtended'),
    devicePixelRatio: readNumber(target, 'devicePixelRatio'),
    left: readNumber(target, 'left'),
    top: readNumber(target, 'top'),
    width: readNumber(target, 'width'),
    height: readNumber(target, 'height'),
    availLeft: readNumber(target, 'availLeft'),
    availTop: readNumber(target, 'availTop'),
    availWidth: readNumber(target, 'availWidth'),
    availHeight: readNumber(target, 'availHeight'),
    colorDepth: readNumber(target, 'colorDepth'),
    pixelDepth: readNumber(target, 'pixelDepth'),
    orientation: readOrientation(target),
    isCurrent,
  }
}

export function readWindow(): WindowSnapshot {
  return {
    screenX: window.screenX,
    screenY: window.screenY,
    screenLeft: window.screenLeft,
    screenTop: window.screenTop,
    outerWidth: window.outerWidth,
    outerHeight: window.outerHeight,
    innerWidth: window.innerWidth,
    innerHeight: window.innerHeight,
    devicePixelRatio: window.devicePixelRatio,
    fullscreen: document.fullscreenElement !== null,
  }
}

export function sameWindow(left: WindowSnapshot, right: WindowSnapshot): boolean {
  return (
    left.screenX === right.screenX &&
    left.screenY === right.screenY &&
    left.screenLeft === right.screenLeft &&
    left.screenTop === right.screenTop &&
    left.outerWidth === right.outerWidth &&
    left.outerHeight === right.outerHeight &&
    left.innerWidth === right.innerWidth &&
    left.innerHeight === right.innerHeight &&
    left.devicePixelRatio === right.devicePixelRatio &&
    left.fullscreen === right.fullscreen
  )
}

export function formatValue(value: unknown): string {
  if (value === null || value === undefined) return '—'
  if (typeof value === 'boolean') return value ? 'sí' : 'no'
  if (typeof value === 'number') {
    return Number.isInteger(value) ? String(value) : value.toFixed(2)
  }
  if (typeof value === 'string') return value.length === 0 ? '«vacío»' : value
  return JSON.stringify(value)
}

export function formatField(snapshot: ScreenSnapshot, key: keyof ScreenSnapshot): string {
  if (key === 'orientation') {
    const orientation = snapshot.orientation
    if (!orientation) return '—'
    return `${orientation.type} · ${orientation.angle}°`
  }
  return formatValue(snapshot[key])
}

export function describeDiff(
  previous: ScreenSnapshot | undefined,
  next: ScreenSnapshot,
): string {
  const name = next.label && next.label.length > 0 ? next.label : next.key
  if (!previous) return `${name}: primera lectura`
  const changes = DIFF_KEYS.flatMap((key) => {
    const before = formatField(previous, key)
    const after = formatField(next, key)
    return before === after ? [] : [`${key}: ${before} → ${after}`]
  })
  if (changes.length === 0) {
    return `${name}: el evento llegó, pero los campos visibles no cambiaron`
  }
  return `${name}: ${changes.join(' · ')}`
}

export function screenTitle(snapshot: ScreenSnapshot, index: number): string {
  if (snapshot.label && snapshot.label.length > 0) return snapshot.label
  return `Pantalla ${index + 1}`
}

export function permissionLabel(state: PermissionState): string {
  switch (state) {
    case 'granted':
      return 'permitido'
    case 'denied':
      return 'bloqueado'
    case 'prompt':
      return 'preguntará'
    case 'unsupported':
      return 'no disponible'
    case 'checking':
      return 'consultando'
  }
}

export function explainRequestError(error: unknown): string {
  if (error instanceof DOMException && error.name === 'NotAllowedError') {
    return 'Chrome rechazó el permiso (NotAllowedError). Si lo bloqueaste en el candado de la barra de direcciones, cámbialo a Permitir y vuelve a pedirlo. Si la política DefaultWindowManagementSetting está en 2, o el documento trae una Permissions-Policy que bloquea window-management, el aviso no aparece y esta llamada falla igual.'
  }
  if (error instanceof DOMException && error.name === 'SecurityError') {
    return 'La página no está en un contexto seguro. Este permiso solo vive en HTTPS o en localhost.'
  }
  if (error instanceof Error) return `${error.name}: ${error.message}`
  return 'No se pudo leer el detalle de las pantallas.'
}

export function isEmbeddedFrame(): boolean {
  try {
    return window.top !== window
  } catch {
    return true
  }
}

export function canListen(target: object | null | undefined): boolean {
  return (
    !!target &&
    'addEventListener' in target &&
    typeof target.addEventListener === 'function'
  )
}

export function listen(
  target: object | null | undefined,
  type: string,
  handler: EventListener,
): () => void {
  if (!canListen(target)) return () => {}
  const evented = target as EventTarget
  evented.addEventListener(type, handler)
  return () => evented.removeEventListener(type, handler)
}

export async function queryPermission(name: string): Promise<PermissionSnapshot> {
  if (!navigator.permissions?.query) {
    return {
      name,
      state: 'unsupported',
      detail: 'Este navegador no expone navigator.permissions.',
    }
  }
  try {
    const status = await navigator.permissions.query({
      name: name as PermissionName,
    })
    return { name, state: status.state, detail: null }
  } catch (error) {
    const message = error instanceof Error ? error.message : 'consulta rechazada'
    const detail = message.includes('not a valid enum')
      ? 'Este navegador no reconoce ese nombre de permiso.'
      : message
    return { name, state: 'unsupported', detail }
  }
}
