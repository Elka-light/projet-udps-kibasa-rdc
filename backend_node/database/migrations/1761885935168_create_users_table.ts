import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  protected tableName = 'users'

  async up() {
    this.schema.createTable(this.tableName, (table) => {
      table.increments('id').primary()
      table.string('nom_complet', 255).notNullable()
      table.string('email', 254).notNullable().unique()
      table.string('password', 180).notNullable()
      table.string('telephone', 20).nullable()
      table.string('carte_membre_numero', 50).nullable().unique()
      
      // Rôles et niveaux d'accès administratifs au sein du parti
      table
        .enum('role', [
          'SUPER_ADMIN', 
          'ADMIN_FEDERATION', 
          'ADMIN_SECTION', 
          'ADMIN_SOUS_SECTION', 
          'ADMIN_CELLULE', 
          'MEMBRE'
        ])
        .defaultTo('MEMBRE')
        .notNullable()
      
      // Liaison du compte utilisateur à sa structure d'attachement
      table
        .integer('structure_id')
        .unsigned()
        .references('id')
        .inTable('structures')
        .onDelete('SET NULL')
        .nullable()

      table.timestamps(true, true)
    })
  }

  async down() {
    this.schema.dropTable(this.tableName)
  }
}
