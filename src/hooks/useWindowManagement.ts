import { useCallback, useEffect, useRef, useState } from 'react'
import {
  describeDiff,
  canListen,
  explainRequestError,
  isEmbeddedFrame,
  listen,
  queryPermission,
  readScreen,
  readWindow,
  sameWindow,
  type LogEntry,
  type PermissionSnapshot,
  type ScreenSnapshot,
  type WindowSnapshot,
} from '@/lib/screen-snapshot'

export interface DetailedSnapshot {
  current: ScreenSnapshot
  screens: ScreenSnapshot[]
}

export interface SupportSnapshot {
  secure: boolean
  api: boolean
  embedded: boolean
}

const checkingPermission = (name: string): PermissionSnapshot => ({
  name,
  state: 'checking',
  detail: null,
})

function stamp(): string {
  return new Date().toLocaleTimeString('es-419', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  })
}

export function useWindowManagement() {
  const [permission, setPermission] = useState<PermissionSnapshot>(
    checkingPermission('window-management'),
  )
  const [legacyPermission, setLegacyPermission] = useState<PermissionSnapshot>(
    checkingPermission('window-placement'),
  )
  const [basicScreen, setBasicScreen] = useState<ScreenSnapshot>(() =>
    readScreen(window.screen, true, 'window.screen'),
  )
  const [windowBox, setWindowBox] = useState<WindowSnapshot>(() => readWindow())
  const [detailed, setDetailed] = useState<DetailedSnapshot | null>(null)
  const [log, setLog] = useState<LogEntry[]>([])
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [watching, setWatching] = useState({
    permission: false,
    legacy: false,
    screen: false,
    orientation: false,
    details: false,
    perScreen: 0,
  })
  const [support] = useState<SupportSnapshot>(() => ({
    secure: window.isSecureContext,
    api: typeof window.getScreenDetails === 'function',
    embedded: isEmbeddedFrame(),
  }))

  const detailsRef = useRef<ScreenDetails | null>(null)
  const logId = useRef(0)
  const detachDetails = useRef<() => void>(() => {})
  const lastScreens = useRef(new WeakMap<object, ScreenSnapshot>())
  const screenCount = useRef(0)

  const pushLog = useCallback((source: string, message: string) => {
    const entry: LogEntry = {
      id: ++logId.current,
      time: stamp(),
      source,
      message,
    }
    setLog((current) => [entry, ...current].slice(0, 60))
  }, [])

  const publishDetails = useCallback((details: ScreenDetails | null) => {
    if (!details) {
      setDetailed(null)
      return
    }
    setDetailed({
      current: readScreen(details.currentScreen, true, 'currentScreen'),
      screens: details.screens.map((screen, index) =>
        readScreen(screen, screen === details.currentScreen, `screens[${index}]`),
      ),
    })
    setBasicScreen(readScreen(window.screen, true, 'window.screen'))
    setWindowBox(readWindow())
  }, [])

  const attachDetails = useCallback(
    (details: ScreenDetails) => {
      detachDetails.current()
      detailsRef.current = details

      const perScreenStops: Array<() => void> = []
      const unbindScreens = () => {
        while (perScreenStops.length > 0) perScreenStops.pop()?.()
      }

      const bindScreens = () => {
        unbindScreens()
        details.screens.forEach((screen, index) => {
          const snapshot = readScreen(
            screen,
            screen === details.currentScreen,
            screen.label || `screens[${index}]`,
          )
          lastScreens.current.set(screen, snapshot)
          perScreenStops.push(
            listen(screen, 'change', () => {
              const next = readScreen(
                screen,
                screen === details.currentScreen,
                screen.label || `screens[${index}]`,
              )
              const previous = lastScreens.current.get(screen)
              lastScreens.current.set(screen, next)
              pushLog('change · ScreenDetailed', describeDiff(previous, next))
              publishDetails(details)
            }),
          )
        })
        setWatching((current) => ({
          ...current,
          details: true,
          perScreen: details.screens.length,
        }))
      }

      const onScreensChange = () => {
        const labels = details.screens
          .map((screen) => (screen.label.length > 0 ? screen.label : 'sin etiqueta'))
          .join(', ')
        pushLog(
          'screenschange',
          `Antes ${screenCount.current}, ahora ${details.screens.length}. Pantallas: ${labels || 'ninguna'}.`,
        )
        screenCount.current = details.screens.length
        bindScreens()
        publishDetails(details)
      }

      const onCurrentChange = () => {
        const current = details.currentScreen
        const next = readScreen(current, true, current.label || 'currentScreen')
        const previous = lastScreens.current.get(current)
        lastScreens.current.set(current, next)
        pushLog('currentscreenchange', describeDiff(previous, next))
        publishDetails(details)
      }

      screenCount.current = details.screens.length
      bindScreens()
      const stopScreens = listen(details, 'screenschange', onScreensChange)
      const stopCurrent = listen(details, 'currentscreenchange', onCurrentChange)
      publishDetails(details)
      pushLog(
        'getScreenDetails',
        `Llegaron ${details.screens.length} pantalla(s). currentScreen: ${
          details.currentScreen.label || 'sin etiqueta'
        }.`,
      )

      detachDetails.current = () => {
        stopScreens()
        stopCurrent()
        unbindScreens()
        if (detailsRef.current === details) detailsRef.current = null
      }
    },
    [publishDetails, pushLog],
  )

  const requestAccess = useCallback(async () => {
    if (!window.getScreenDetails) {
      setError(
        'Este navegador no tiene getScreenDetails(). Ábrelo en Chrome o Edge, en la pestaña principal, no dentro de un iframe.',
      )
      return
    }
    setBusy(true)
    setError(null)
    try {
      const details = await window.getScreenDetails()
      const nextPermission = await queryPermission('window-management')
      setPermission(nextPermission)
      attachDetails(details)
    } catch (caught) {
      setError(explainRequestError(caught))
      const nextPermission = await queryPermission('window-management')
      setPermission(nextPermission)
    } finally {
      setBusy(false)
    }
  }, [attachDetails])

  useEffect(() => {
    let cancelled = false
    const stops: Array<() => void> = []

    const refreshBasic = () => {
      setBasicScreen(readScreen(window.screen, true, 'window.screen'))
      setWindowBox(readWindow())
    }

    let lastBasic = readScreen(window.screen, true, 'window.screen')
    const onBasicChange = (source: string) => {
      const next = readScreen(window.screen, true, 'window.screen')
      pushLog(source, describeDiff(lastBasic, next))
      lastBasic = next
      refreshBasic()
    }

    const stopScreen = listen(window.screen, 'change', () => onBasicChange('change · window.screen'))
    const stopOrientation = listen(window.screen.orientation, 'change', () =>
      onBasicChange('change · orientation'),
    )

    const onResize = () => setWindowBox(readWindow())
    window.addEventListener('resize', onResize)
    document.addEventListener('fullscreenchange', onResize)

    void (async () => {
      const [nextPermission, nextLegacy] = await Promise.all([
        queryPermission('window-management'),
        queryPermission('window-placement'),
      ])
      if (cancelled) return
      setPermission(nextPermission)
      setLegacyPermission(nextLegacy)

      if (nextPermission.state !== 'unsupported') {
        try {
          const status = await navigator.permissions.query({
            name: 'window-management' as PermissionName,
          })
          if (cancelled) return
          const stop = listen(status, 'change', () => {
            setPermission({
              name: 'window-management',
              state: status.state,
              detail: null,
            })
            pushLog('change · PermissionStatus', `window-management pasó a ${status.state}.`)
            if (status.state !== 'granted') {
              detachDetails.current()
              setWatching((current) => ({ ...current, details: false, perScreen: 0 }))
              return
            }
            if (window.getScreenDetails && !detailsRef.current) {
              void window.getScreenDetails().then(
                (details) => {
                  if (!cancelled) attachDetails(details)
                },
                (caught: unknown) => {
                  if (!cancelled) setError(explainRequestError(caught))
                },
              )
            }
          })
          stops.push(stop)
          setWatching((current) => ({ ...current, permission: true }))
        } catch {
          setWatching((current) => ({ ...current, permission: false }))
        }
      }

      if (nextLegacy.state !== 'unsupported') {
        try {
          const status = await navigator.permissions.query({
            name: 'window-placement' as PermissionName,
          })
          if (cancelled) return
          const stop = listen(status, 'change', () => {
            setLegacyPermission({
              name: 'window-placement',
              state: status.state,
              detail: null,
            })
            pushLog('change · PermissionStatus', `window-placement pasó a ${status.state}.`)
          })
          stops.push(stop)
          setWatching((current) => ({ ...current, legacy: true }))
        } catch {
          setWatching((current) => ({ ...current, legacy: false }))
        }
      }

      if (nextPermission.state === 'granted' && window.getScreenDetails) {
        try {
          const details = await window.getScreenDetails()
          if (!cancelled) attachDetails(details)
        } catch (caught) {
          if (!cancelled) setError(explainRequestError(caught))
        }
      }
    })()

    return () => {
      cancelled = true
      stopScreen()
      stopOrientation()
      window.removeEventListener('resize', onResize)
      document.removeEventListener('fullscreenchange', onResize)
      stops.forEach((stop) => stop())
      detachDetails.current()
    }
  }, [attachDetails, pushLog])

  useEffect(() => {
    const id = window.setInterval(() => {
      setWindowBox((current) => {
        const next = readWindow()
        return sameWindow(current, next) ? current : next
      })
    }, 300)
    return () => window.clearInterval(id)
  }, [])

  const openOnScreen = useCallback(
    (index: number) => {
      const screen = detailsRef.current?.screens[index]
      if (!screen) return
      const popup = window.open(
        window.location.href,
        '_blank',
        `popup=yes,left=${screen.left},top=${screen.top},width=480,height=360`,
      )
      if (!popup) {
        setError(
          'El navegador bloqueó la ventana emergente. Permítela para este sitio y vuelve a pulsar el botón.',
        )
        return
      }
      pushLog(
        'window.open',
        `Pedí una ventana en ${screen.label || `screens[${index}]`} con left=${screen.left}, top=${screen.top}.`,
      )
    },
    [pushLog],
  )

  const fullscreenOnScreen = useCallback(
    async (index: number) => {
      const screen = detailsRef.current?.screens[index]
      if (!screen) return
      try {
        await document.documentElement.requestFullscreen({ screen })
        setWindowBox(readWindow())
        pushLog(
          'requestFullscreen',
          `Pedí pantalla completa en ${screen.label || `screens[${index}]`}.`,
        )
      } catch (caught) {
        setError(explainRequestError(caught))
      }
    },
    [pushLog],
  )

  const exitFullscreen = useCallback(async () => {
    if (!document.fullscreenElement) return
    await document.exitFullscreen()
    setWindowBox(readWindow())
  }, [])

  const clearLog = useCallback(() => setLog([]), [])

  return {
    permission,
    legacyPermission,
    basicScreen,
    windowBox,
    detailed,
    log,
    error,
    busy,
    watching: {
      ...watching,
      screen: canListen(window.screen),
      orientation: canListen(window.screen.orientation),
    },
    support,
    requestAccess,
    openOnScreen,
    fullscreenOnScreen,
    exitFullscreen,
    clearLog,
    dismissError: () => setError(null),
  }
}
