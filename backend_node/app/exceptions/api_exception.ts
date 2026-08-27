import { Exception } from '@adonisjs/core/exceptions'

export default class ApiException extends Exception {
  constructor(
    public readonly errorCode: string,
    message: string,
    status: number
  ) {
    super(message, { status, code: errorCode })
  }
}
