import db from '@adonisjs/lucid/services/db'
import { createHash } from 'node:crypto'
import ApiException from '#exceptions/api_exception'

type RateLimitOptions = {
  action: 'login' | 'signup'
  identifier: string
  maximumAttempts: number
  windowInSeconds: number
}

export default class AuthRateLimiter {
  private key(action: string, identifier: string) {
    return createHash('sha256').update(`${action}:${identifier.trim().toLowerCase()}`).digest('hex')
  }

  async consume(options: RateLimitOptions) {
    const key = this.key(options.action, options.identifier)
    const windowStartedAt = new Date(Date.now() - options.windowInSeconds * 1000)

    const result = await db.rawQuery<{ rows: Array<{ attempts: number }> }>(
      `
        INSERT INTO auth_rate_limits ("key", action, attempts, window_started_at, created_at, updated_at)
        VALUES (?, ?, 1, NOW(), NOW(), NOW())
        ON CONFLICT ("key") DO UPDATE SET
          attempts = CASE
            WHEN auth_rate_limits.window_started_at < ? THEN 1
            ELSE auth_rate_limits.attempts + 1
          END,
          window_started_at = CASE
            WHEN auth_rate_limits.window_started_at < ? THEN NOW()
            ELSE auth_rate_limits.window_started_at
          END,
          updated_at = NOW()
        RETURNING attempts
      `,
      [key, options.action, windowStartedAt, windowStartedAt]
    )

    if (result.rows[0].attempts > options.maximumAttempts) {
      throw new ApiException(
        'RATE_LIMIT_EXCEEDED',
        'Trop de tentatives. Veuillez réessayer plus tard.',
        429
      )
    }
  }

  async clear(action: RateLimitOptions['action'], identifier: string) {
    await db.from('auth_rate_limits').where('key', this.key(action, identifier)).delete()
  }
}
