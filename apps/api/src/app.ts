import { Hono } from 'hono'
import { cors } from 'hono/cors'
import { env } from 'hono/adapter'
import { HTTPException } from 'hono/http-exception'
import { logger } from 'hono/logger'
import { dbMiddleware } from './middleware/db.js'
import { postingsRouter } from './routes/postings.js'
import { studentRouter } from './routes/student.js'
import { usersRouter } from './routes/users.js'
import { notificationsRouter } from './routes/notifications.js'
import { clubMembersRouter } from './routes/club-members.js'
import { verificationRouter } from './routes/verification.js'

import { recruitersRouter } from './routes/recruiters.js'
import { talentsRouter } from './routes/talents.js'

import { studentDataRouter } from './routes/student-data.js'

import { adminRouter } from './routes/admin.js'
import { applicationsRouter } from './routes/applications.js'

const app = new Hono<{
  Bindings: {
    DATABASE_URL: string
    NEON_AUTH_BASE_URL: string
    WEB_ORIGIN: string
    INTERNAL_SERVICE_KEY?: string
    RESEND_API_KEY?: string
    RESEND_FROM_EMAIL?: string
  }
}>()

app.use('*', logger())

/**
 * The web app authenticates with a bearer token rather than a cookie, so no
 * credentialed requests are allowed. Registered before `dbMiddleware` so a
 * preflight never opens a database connection.
 */
app.use(
  '*',
  cors({
    origin: (_origin, c) => env<{ WEB_ORIGIN?: string }>(c).WEB_ORIGIN ?? 'http://localhost:3000',
    allowMethods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowHeaders: ['authorization', 'content-type'],
    maxAge: 86400,
  }),
)

app.use('*', dbMiddleware)

app.get('/health', (c) => c.json({ status: 'ok' }))

app.get('/api/hello', (c) => c.json({ message: 'Hello from Hono' }))

// Student job discovery
app.route('/api/postings', postingsRouter)
// Automatic DK24 student verification flow
app.route('/api/student/verification', verificationRouter)
app.route('/api/student', studentRouter)

// Student applications and the recruiter status pipeline
app.route('/api/applications', applicationsRouter)
app.route('/api/student/applications', applicationsRouter)

// Authenticated user record and role selection
app.route('/api/users', usersRouter)

// Notifications
app.route('/api/notifications', notificationsRouter)
// Club admin: membership management for appointed volunteers
app.route('/api/clubs/members', clubMembersRouter)

// Authenticated student-owned profile data
app.route('/api/student-data', studentDataRouter)
// Recruiter onboarding and company profile management
app.route('/api/recruiters', recruitersRouter)

// Recruiter talent search
app.route('/api/talents', talentsRouter)

// Core-admin role administration
app.route('/api/admin', adminRouter)

app.route('/api/verifications', verificationRouter)

app.notFound((c) => c.json({ error: 'Not found' }, 404))

app.onError((err, c) => {
  if (err instanceof HTTPException && err.status < 500) {
    const status = err.status
    console.warn(`[HTTP ${status}] ${c.req.method} ${c.req.path}:`, err.message)
    const error =
      status === 400
        ? 'Invalid request.'
        : status === 401
          ? 'Unauthorized'
          : status === 403
            ? 'Forbidden'
            : status === 404
              ? 'Not found'
              : 'Request could not be processed.'
    return c.json({ error }, status)
  }

  console.error(`[UNHANDLED] ${c.req.method} ${c.req.path}:`, err)
  return c.json({ error: 'Something went wrong. Please try again.' }, 500)
})

export { app }
export type AppType = typeof app
