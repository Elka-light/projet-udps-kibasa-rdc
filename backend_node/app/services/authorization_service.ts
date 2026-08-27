import db from '@adonisjs/lucid/services/db'
import type User from '#models/user'
import type { StructureType, UserRole } from '#types/security'
import ApiException from '#exceptions/api_exception'

const ROLE_LEVEL: Record<UserRole, number> = {
  SUPER_ADMIN: 0,
  ADMIN_FEDERATION: 1,
  ADMIN_SECTION: 2,
  ADMIN_SOUS_SECTION: 3,
  ADMIN_CELLULE: 4,
  MEMBRE: 5,
}

const ROLE_STRUCTURE_TYPE: Partial<Record<UserRole, StructureType>> = {
  ADMIN_FEDERATION: 'FEDERATION',
  ADMIN_SECTION: 'SECTION',
  ADMIN_SOUS_SECTION: 'SOUS_SECTION',
  ADMIN_CELLULE: 'CELLULE',
}

export default class AuthorizationService {
  ensureAdministrator(user: User) {
    if (user.status !== 'ACTIVE' || user.role === 'MEMBRE') {
      throw new ApiException('FORBIDDEN', "Vous n'êtes pas autorisé à effectuer cette action.", 403)
    }
  }

  async ensureStructureInScope(user: User, structureId: number) {
    this.ensureAdministrator(user)
    if (user.role === 'SUPER_ADMIN') {
      return
    }
    if (!user.structureId) {
      throw new ApiException('FORBIDDEN', "Votre compte n'a pas de périmètre territorial.", 403)
    }

    const result = await db.rawQuery<{ rows: Array<{ id: number }> }>(
      `
        WITH RECURSIVE ancestors AS (
          SELECT id, parent_id FROM structures WHERE id = ?
          UNION ALL
          SELECT parent.id, parent.parent_id
          FROM structures parent
          INNER JOIN ancestors child ON child.parent_id = parent.id
        )
        SELECT id FROM ancestors WHERE id = ? LIMIT 1
      `,
      [structureId, user.structureId]
    )

    if (result.rows.length === 0) {
      throw new ApiException('FORBIDDEN', 'Cette structure est hors de votre périmètre.', 403)
    }
  }

  async ensureCanAssignRole(user: User, role: UserRole, structureId: number | null) {
    this.ensureAdministrator(user)

    if (user.role !== 'SUPER_ADMIN' && ROLE_LEVEL[role] <= ROLE_LEVEL[user.role]) {
      throw new ApiException(
        'FORBIDDEN_ROLE_ASSIGNMENT',
        "Vous ne pouvez pas attribuer ce niveau d'accès.",
        403
      )
    }

    if (role !== 'MEMBRE') {
      if (!structureId) {
        throw new ApiException(
          'STRUCTURE_REQUIRED',
          'Une structure est obligatoire pour un administrateur territorial.',
          422
        )
      }
      const structure = await db.from('structures').select('type').where('id', structureId).first()
      if (!structure) {
        throw new ApiException('STRUCTURE_NOT_FOUND', 'Structure introuvable.', 422)
      }
      if (structure.type !== ROLE_STRUCTURE_TYPE[role]) {
        throw new ApiException(
          'ROLE_STRUCTURE_MISMATCH',
          'Le rôle ne correspond pas au type de la structure.',
          422
        )
      }
    }

    if (structureId) {
      await this.ensureStructureInScope(user, structureId)
    }
  }
}
