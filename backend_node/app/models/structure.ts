import { StructureSchema } from '#database/schema'
import type { StructureType } from '#types/security'

export default class Structure extends StructureSchema {
  declare type: StructureType
}
