export interface DiagnosticErrorEntry {
  source: 'api' | 'runtime' | 'promise'
  message: string
  detail?: string
  timestamp: string
}

export interface ClientDiagnostics {
  pathname: string
  search: string
  pageUrl: string
  viewport: string
  screen: string
  userAgent: string
  language: string
  timezone: string
  online: boolean
  timestamp: string
  recentErrors: DiagnosticErrorEntry[]
}

const MAX_RECENT_ERRORS = 10
const recentErrorsBuffer: DiagnosticErrorEntry[] = []
let listenersInstalled = false

/**
 * Records a lightweight, non-sensitive error entry into an in-memory ring buffer
 * so user-submitted bug reports include recent client or API failures.
 */
export function recordDiagnosticError(
  source: DiagnosticErrorEntry['source'],
  message: string,
  detail?: string,
): void {
  const entry: DiagnosticErrorEntry = {
    source,
    message: message.slice(0, 300),
    ...(detail ? { detail: detail.slice(0, 200) } : {}),
    timestamp: new Date().toISOString(),
  }

  recentErrorsBuffer.push(entry)
  if (recentErrorsBuffer.length > MAX_RECENT_ERRORS) {
    recentErrorsBuffer.shift()
  }
}

export function getRecentDiagnosticErrors(): DiagnosticErrorEntry[] {
  return [...recentErrorsBuffer]
}

export function clearDiagnosticErrors(): void {
  recentErrorsBuffer.length = 0
}

/**
 * Installs idempotent global `error` and `unhandledrejection` listeners in the browser
 * to capture uncaught runtime issues for issue diagnosis.
 */
export function installDiagnosticErrorListeners(): void {
  if (typeof window === 'undefined' || listenersInstalled) {
    return
  }

  listenersInstalled = true

  window.addEventListener('error', (event) => {
    const message = event.message || 'Uncaught window error'
    const detail = event.filename ? `${event.filename}:${event.lineno}:${event.colno}` : undefined
    recordDiagnosticError('runtime', message, detail)
  })

  window.addEventListener('unhandledrejection', (event) => {
    const reason = event.reason
    const message =
      reason instanceof Error
        ? reason.message
        : typeof reason === 'string'
          ? reason
          : 'Unhandled promise rejection'
    recordDiagnosticError('promise', message)
  })
}

/**
 * Captures current browser, route, and recent error context to attach to a feedback report.
 */
export function collectClientDiagnostics(): ClientDiagnostics {
  if (typeof window === 'undefined') {
    return {
      pathname: '',
      search: '',
      pageUrl: '',
      viewport: 'unknown',
      screen: 'unknown',
      userAgent: 'server',
      language: 'en',
      timezone: 'UTC',
      online: true,
      timestamp: new Date().toISOString(),
      recentErrors: getRecentDiagnosticErrors(),
    }
  }

  let timezone: string
  try {
    timezone = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC'
  } catch {
    timezone = 'UTC'
  }

  return {
    pathname: window.location.pathname,
    search: window.location.search,
    pageUrl: window.location.href,
    viewport: `${window.innerWidth}x${window.innerHeight}`,
    screen: `${window.screen?.width ?? 0}x${window.screen?.height ?? 0}`,
    userAgent: navigator.userAgent,
    language: navigator.language || 'en',
    timezone,
    online: navigator.onLine,
    timestamp: new Date().toISOString(),
    recentErrors: getRecentDiagnosticErrors(),
  }
}
