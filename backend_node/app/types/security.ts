export const USER_ROLES = [
  'SUPER_ADMIN',
  'ADMIN_FEDERATION',
  'ADMIN_SECTION',
  'ADMIN_SOUS_SECTION',
  'ADMIN_CELLULE',
  'MEMBRE',
] as const

export type UserRole = (typeof USER_ROLES)[number]

export const ACCOUNT_STATUSES = ['PENDING', 'ACTIVE', 'SUSPENDED', 'REJECTED'] as const

export type AccountStatus = (typeof ACCOUNT_STATUSES)[number]

export const STRUCTURE_TYPES = ['FEDERATION', 'SECTION', 'SOUS_SECTION', 'CELLULE'] as const

export type StructureType = (typeof STRUCTURE_TYPES)[number]
