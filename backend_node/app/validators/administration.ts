import vine from '@vinejs/vine'
import { STRUCTURE_TYPES, USER_ROLES } from '#types/security'

export const approveAccountValidator = vine.create({
  role: vine.enum(USER_ROLES),
  structureId: vine.number().positive().nullable().optional(),
  carteMembreNumero: vine.string().trim().minLength(1).maxLength(50),
})

export const rejectAccountValidator = vine.create({
  reason: vine.string().trim().minLength(3).maxLength(500),
})

export const createStructureValidator = vine.create({
  nom: vine.string().trim().minLength(2).maxLength(150),
  type: vine.enum(STRUCTURE_TYPES),
  parentId: vine.number().positive().nullable().optional(),
})
