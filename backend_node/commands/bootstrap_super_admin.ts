import { BaseCommand } from '@adonisjs/core/ace'
import type { CommandOptions } from '@adonisjs/core/types/ace'
import User from '#models/user'
import SecurityAuditService from '#services/security_audit_service'

export default class BootstrapSuperAdmin extends BaseCommand {
  static commandName = 'security:bootstrap-admin'
  static description = 'Crée le premier super administrateur depuis des variables temporaires'
  static options: CommandOptions = { startApp: true }

  async run() {
    const existingAdministrator = await User.query().where('role', 'SUPER_ADMIN').first()
    if (existingAdministrator) {
      this.logger.error('Un super administrateur existe déjà. Opération refusée.')
      this.exitCode = 1
      return
    }

    const email = process.env.BOOTSTRAP_ADMIN_EMAIL?.trim().toLowerCase()
    const password = process.env.BOOTSTRAP_ADMIN_PASSWORD
    const fullName = process.env.BOOTSTRAP_ADMIN_NAME?.trim() || 'Super administrateur'

    if (!email || !email.includes('@') || !password || password.length < 12) {
      this.logger.error(
        'Définissez BOOTSTRAP_ADMIN_EMAIL et BOOTSTRAP_ADMIN_PASSWORD (12 caractères minimum).'
      )
      this.exitCode = 1
      return
    }

    const user = await User.create({
      fullName,
      email,
      password,
      role: 'SUPER_ADMIN',
      status: 'ACTIVE',
    })
    await new SecurityAuditService().record({
      actorId: user.id,
      action: 'SUPER_ADMIN_BOOTSTRAPPED',
      targetType: 'user',
      targetId: user.id,
    })

    this.logger.success(
      'Super administrateur créé. Supprimez immédiatement les variables BOOTSTRAP_ADMIN_* de votre environnement.'
    )
  }
}
