import User from '#models/user'
import { signupValidator } from '#validators/user'
import type { HttpContext } from '@adonisjs/core/http'
import UserTransformer from '#transformers/user_transformer'
import AuthRateLimiter from '#services/auth_rate_limiter'

export default class NewAccountController {
  async store({ request, response, serialize }: HttpContext) {
    const { fullName, email, password, telephone } = await request.validateUsing(signupValidator)
    const limiter = new AuthRateLimiter()
    await limiter.consume({
      action: 'signup',
      identifier: request.ip(),
      maximumAttempts: 5,
      windowInSeconds: 3600,
    })

    const user = await User.create({
      fullName,
      email: email.toLowerCase(),
      password,
      telephone,
      role: 'MEMBRE',
      status: 'PENDING',
    })

    return response.created(
      await serialize({
        user: UserTransformer.transform(user),
        message: "Votre demande d'adhésion est en attente de validation.",
      })
    )
  }
}
