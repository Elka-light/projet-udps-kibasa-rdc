import db from '@adonisjs/lucid/services/db'

export default class SecurityAuditService {
  async record(input: {
    actorId?: number | null
    action: string
    targetType: string
    targetId?: number | null
    metadata?: Record<string, string | number | boolean | null>
  }) {
    await db.table('security_audit_events').insert({
      actor_id: input.actorId ?? null,
      action: input.action,
      target_type: input.targetType,
      target_id: input.targetId ?? null,
      metadata: JSON.stringify(input.metadata ?? {}),
      created_at: new Date(),
    })
  }
}
