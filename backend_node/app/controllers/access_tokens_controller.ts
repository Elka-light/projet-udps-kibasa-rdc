import User from '#models/user'
import { loginValidator } from '#validators/user'
import type { HttpContext } from '@adonisjs/core/http'
import UserTransformer from '#transformers/user_transformer'
import AuthRateLimiter from '#services/auth_rate_limiter'
import ApiException from '#exceptions/api_exception'

export default class AccessTokensController {
  async store({ request, serialize }: HttpContext) {
    const { email, password } = await request.validateUsing(loginValidator)
    const limiter = new AuthRateLimiter()
    await limiter.consume({
      action: 'login',
      identifier: `${request.ip()}:${email}`,
      maximumAttempts: 5,
      windowInSeconds: 900,
    })

    const normalizedEmail = email.toLowerCase()
    const user = await User.verifyCredentials(normalizedEmail, password)
    if (user.status !== 'ACTIVE') {
      throw new ApiException('ACCOUNT_NOT_ACTIVE', "Ce compte n'est pas actif.", 403)
    }

    const token = await User.accessTokens.create(user, ['*'], {
      name: request.header('user-agent')?.slice(0, 255) ?? 'API',
      expiresIn: '12h',
    })
    await limiter.clear('login', `${request.ip()}:${normalizedEmail}`)

    return serialize({
      user: UserTransformer.transform(user),
      token: token.value!.release(),
    })
  }

  async destroy({ auth }: HttpContext) {
    const user = auth.getUserOrFail()
    if (user.currentAccessToken) {
      await User.accessTokens.delete(user, user.currentAccessToken.identifier)
    }

    return {
      message: 'Logged out successfully',
    }
  }
}
