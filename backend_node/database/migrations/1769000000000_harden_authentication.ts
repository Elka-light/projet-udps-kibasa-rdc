import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  async up() {
    this.schema.alterTable('users', (table) => {
      table
        .enum('status', ['PENDING', 'ACTIVE', 'SUSPENDED', 'REJECTED'])
        .notNullable()
        .defaultTo('ACTIVE')
      table.timestamp('approved_at').nullable()
      table.integer('approved_by').unsigned().nullable().references('id').inTable('users')
      table.index(['structure_id'])
      table.index(['role', 'status'])
    })
    this.schema.raw(`ALTER TABLE users ALTER COLUMN status SET DEFAULT 'PENDING'`)
    this.schema.raw('CREATE UNIQUE INDEX users_email_normalized_unique ON users (LOWER(email))')

    this.schema.alterTable('auth_access_tokens', (table) => {
      table.unique(['hash'])
      table.index(['tokenable_id', 'type'])
      table.index(['expires_at'])
    })

    this.schema.createTable('auth_rate_limits', (table) => {
      table.string('key', 64).primary()
      table.string('action', 32).notNullable()
      table.integer('attempts').unsigned().notNullable()
      table.timestamp('window_started_at').notNullable()
      table.timestamp('created_at').notNullable()
      table.timestamp('updated_at').notNullable()
      table.index(['updated_at'])
    })

    this.schema.createTable('security_audit_events', (table) => {
      table.bigIncrements('id').primary()
      table.integer('actor_id').unsigned().nullable().references('id').inTable('users')
      table.string('action', 100).notNullable()
      table.string('target_type', 100).notNullable()
      table.integer('target_id').unsigned().nullable()
      table.jsonb('metadata').notNullable().defaultTo('{}')
      table.timestamp('created_at').notNullable()
      table.index(['actor_id', 'created_at'])
      table.index(['target_type', 'target_id'])
    })
  }

  async down() {
    this.schema.dropTable('security_audit_events')
    this.schema.dropTable('auth_rate_limits')

    this.schema.alterTable('auth_access_tokens', (table) => {
      table.dropIndex(['expires_at'])
      table.dropIndex(['tokenable_id', 'type'])
      table.dropUnique(['hash'])
    })

    this.schema.alterTable('users', (table) => {
      table.dropIndex(['role', 'status'])
      table.dropIndex(['structure_id'])
      table.dropColumn('approved_by')
      table.dropColumn('approved_at')
      table.dropColumn('status')
    })
    this.schema.raw('DROP INDEX IF EXISTS users_email_normalized_unique')
  }
}
