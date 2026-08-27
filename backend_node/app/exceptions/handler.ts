import app from '@adonisjs/core/services/app'
import { type HttpContext, ExceptionHandler } from '@adonisjs/core/http'
import ApiException from '#exceptions/api_exception'

export default class HttpExceptionHandler extends ExceptionHandler {
  /**
   * In debug mode, the exception handler will display verbose errors
   * with pretty printed stack traces.
   */
  protected debug = !app.inProduction

  /**
   * The method is used for handling errors and returning
   * response to the client
   */
  async handle(error: unknown, ctx: HttpContext) {
    if (error instanceof ApiException) {
      return ctx.response.status(error.status).send({
        error: {
          code: error.errorCode,
          message: error.message,
        },
      })
    }

    const databaseCode =
      typeof error === 'object' && error !== null && 'code' in error
        ? String((error as { code?: unknown }).code)
        : null
    if (databaseCode === 'E_INVALID_CREDENTIALS') {
      return ctx.response.status(400).send({
        error: {
          code: 'INVALID_CREDENTIALS',
          message: 'Identifiants invalides.',
        },
      })
    }
    if (databaseCode === 'E_UNAUTHORIZED_ACCESS') {
      return ctx.response.status(401).send({
        error: {
          code: 'UNAUTHENTICATED',
          message: 'Authentification requise.',
        },
      })
    }
    if (databaseCode === '23505') {
      return ctx.response.status(409).send({
        error: {
          code: 'RESOURCE_ALREADY_EXISTS',
          message: 'Une ressource avec ces informations existe déjà.',
        },
      })
    }
    if (databaseCode === '23503' || databaseCode === '23514') {
      return ctx.response.status(422).send({
        error: {
          code: 'INVALID_REFERENCE',
          message: 'Une référence ou une règle métier est invalide.',
        },
      })
    }

    return super.handle(error, ctx)
  }

  /**
   * The method is used to report error to the logging service or
   * the a third party error monitoring service.
   *
   * @note You should not attempt to send a response from this method.
   */
  async report(error: unknown, ctx: HttpContext) {
    return super.report(error, ctx)
  }
}
