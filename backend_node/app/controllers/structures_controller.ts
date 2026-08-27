import type { HttpContext } from '@adonisjs/core/http'
import db from '@adonisjs/lucid/services/db'
import StructureService from '#services/structure_service'
import AuthorizationService from '#services/authorization_service'
import { createStructureValidator } from '#validators/administration'

export default class StructuresController {
  async index({ auth }: HttpContext) {
    const actor = auth.getUserOrFail()
    new AuthorizationService().ensureAdministrator(actor)

    const structures = await db
      .from('structures')
      .select('id', 'nom', 'type', 'parent_id', 'created_at', 'updated_at')
      .orderBy('created_at', 'desc')

    return { data: structures }
  }

  async store({ auth, request, response }: HttpContext) {
    const input = await request.validateUsing(createStructureValidator)
    const structure = await new StructureService().create(auth.getUserOrFail(), input)
    return response.created({ data: structure })
  }
}
