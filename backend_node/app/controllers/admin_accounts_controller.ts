import type { HttpContext } from '@adonisjs/core/http'
import db from '@adonisjs/lucid/services/db'
import User from '#models/user'
import UserTransformer from '#transformers/user_transformer'
import AuthorizationService from '#services/authorization_service'
import ApiException from '#exceptions/api_exception'
import { approveAccountValidator, rejectAccountValidator } from '#validators/administration'
import SecurityAuditService from '#services/security_audit_service'
import { DateTime } from 'luxon'

export default class AdminAccountsController {
  async dashboard({ auth }: HttpContext) {
    const actor = auth.getUserOrFail()
    new AuthorizationService().ensureAdministrator(actor)

    const users = await User.query().orderBy('created_at', 'desc')
    const pending = users.filter((user) => user.status === 'PENDING')
    const active = users.filter((user) => user.status === 'ACTIVE')
    const rejected = users.filter((user) => user.status === 'REJECTED')
    const structures = await db
      .from('structures')
      .select('id', 'nom', 'type', 'parent_id')
      .orderBy('created_at', 'desc')

    return {
      data: {
        summary: {
          total: users.length,
          pending: pending.length,
          active: active.length,
          rejected: rejected.length,
        },
        pending: pending.map((user) => UserTransformer.transform(user)),
        structures,
      },
    }
  }

  async pending({ auth, serialize }: HttpContext) {
    const actor = auth.getUserOrFail()
    new AuthorizationService().ensureAdministrator(actor)

    const users = await User.query().where('status', 'PENDING').orderBy('created_at', 'desc')

    return serialize(users.map((user) => UserTransformer.transform(user)))
  }

  async approve({ auth, params, request, serialize }: HttpContext) {
    const actor = auth.getUserOrFail()
    const targetId = this.parseId(params.id)
    const input = await request.validateUsing(approveAccountValidator)
    const structureId = input.structureId ?? null
    const authorization = new AuthorizationService()
    await authorization.ensureCanAssignRole(actor, input.role, structureId)

    const target = await User.find(targetId)
    if (!target) {
      throw new ApiException('USER_NOT_FOUND', 'Utilisateur introuvable.', 404)
    }
    if (target.status !== 'PENDING') {
      throw new ApiException('INVALID_ACCOUNT_STATUS', "Ce compte n'est plus en attente.", 409)
    }

    await db.transaction(async (trx) => {
      target.useTransaction(trx)
      target.merge({
        role: input.role,
        status: 'ACTIVE',
        structureId,
        carteMembreNumero: input.carteMembreNumero.toUpperCase(),
        approvedBy: actor.id,
      })
      target.approvedAt = DateTime.now()
      await target.save()
    })
    await new SecurityAuditService().record({
      actorId: actor.id,
      action: 'ACCOUNT_APPROVED',
      targetType: 'user',
      targetId: target.id,
      metadata: { role: target.role, structureId: target.structureId },
    })

    return serialize(UserTransformer.transform(target))
  }

  async reject({ auth, params, request }: HttpContext) {
    const actor = auth.getUserOrFail()
    new AuthorizationService().ensureAdministrator(actor)
    const { reason } = await request.validateUsing(rejectAccountValidator)

    const target = await User.find(this.parseId(params.id))
    if (!target) {
      throw new ApiException('USER_NOT_FOUND', 'Utilisateur introuvable.', 404)
    }
    if (target.status !== 'PENDING') {
      throw new ApiException('INVALID_ACCOUNT_STATUS', "Ce compte n'est plus en attente.", 409)
    }

    target.status = 'REJECTED'
    target.approvedBy = actor.id
    await target.save()
    await User.accessTokens.deleteAll(target)
    await new SecurityAuditService().record({
      actorId: actor.id,
      action: 'ACCOUNT_REJECTED',
      targetType: 'user',
      targetId: target.id,
      metadata: { reason },
    })

    return { data: { message: 'Demande rejetée.' } }
  }

  private parseId(value: unknown) {
    const id = Number(value)
    if (!Number.isSafeInteger(id) || id <= 0) {
      throw new ApiException('INVALID_IDENTIFIER', 'Identifiant invalide.', 400)
    }
    return id
  }
}
