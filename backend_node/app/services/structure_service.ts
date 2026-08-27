import db from '@adonisjs/lucid/services/db'
import type User from '#models/user'
import type { StructureType } from '#types/security'
import AuthorizationService from '#services/authorization_service'
import ApiException from '#exceptions/api_exception'
import SecurityAuditService from '#services/security_audit_service'

const EXPECTED_PARENT: Record<StructureType, StructureType | null> = {
  FEDERATION: null,
  SECTION: 'FEDERATION',
  SOUS_SECTION: 'SECTION',
  CELLULE: 'SOUS_SECTION',
}

export default class StructureService {
  async create(actor: User, input: { nom: string; type: StructureType; parentId?: number | null }) {
    const authorization = new AuthorizationService()
    authorization.ensureAdministrator(actor)

    const expectedParentType = EXPECTED_PARENT[input.type]
    if (expectedParentType === null) {
      if (input.parentId) {
        throw new ApiException('INVALID_STRUCTURE_HIERARCHY', 'Une fédération est une racine.', 422)
      }
      if (actor.role !== 'SUPER_ADMIN') {
        throw new ApiException(
          'FORBIDDEN',
          'Seul le super administrateur crée une fédération.',
          403
        )
      }
    } else {
      if (!input.parentId) {
        throw new ApiException('PARENT_REQUIRED', 'La structure parente est obligatoire.', 422)
      }
      const parent = await db
        .from('structures')
        .select('id', 'type')
        .where('id', input.parentId)
        .first()
      if (!parent) {
        throw new ApiException('PARENT_NOT_FOUND', 'Structure parente introuvable.', 422)
      }
      if (parent.type !== expectedParentType) {
        throw new ApiException(
          'INVALID_STRUCTURE_HIERARCHY',
          `Une structure ${input.type} doit dépendre de ${expectedParentType}.`,
          422
        )
      }
      await authorization.ensureStructureInScope(actor, parent.id)
    }

    const duplicate = await db
      .from('structures')
      .whereRaw('LOWER(nom) = LOWER(?)', [input.nom])
      .where('type', input.type)
      .where((query) =>
        input.parentId ? query.where('parent_id', input.parentId) : query.whereNull('parent_id')
      )
      .first()
    if (duplicate) {
      throw new ApiException('STRUCTURE_ALREADY_EXISTS', 'Cette structure existe déjà.', 409)
    }

    const [structure] = await db
      .table('structures')
      .insert({
        nom: input.nom,
        type: input.type,
        parent_id: input.parentId ?? null,
      })
      .returning(['id', 'nom', 'type', 'parent_id', 'created_at', 'updated_at'])

    await new SecurityAuditService().record({
      actorId: actor.id,
      action: 'STRUCTURE_CREATED',
      targetType: 'structure',
      targetId: structure.id,
      metadata: { type: structure.type, parentId: structure.parent_id },
    })

    return structure
  }
}
