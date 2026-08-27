import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  protected tableName = 'structures'

  async up() {
    // PostGIS is required for the geometry column and its spatial index.
    this.schema.raw('CREATE EXTENSION IF NOT EXISTS postgis')

    this.schema.createTable(this.tableName, (table) => {
      table.increments('id').primary()
      table.string('nom', 150).notNullable()
      table.enum('type', ['FEDERATION', 'SECTION', 'SOUS_SECTION', 'CELLULE']).notNullable()
      table
        .integer('parent_id')
        .unsigned()
        .references('id')
        .inTable('structures')
        .onDelete('CASCADE')
        .nullable()
      table.specificType('coordonnees', 'geometry(Point, 4326)').nullable()
      table.timestamps(true, true)
    })

    this.schema.raw(
      'CREATE INDEX structures_coordonnees_spatial_idx ON structures USING GIST (coordonnees)'
    )
  }

  async down() {
    this.schema.dropTable(this.tableName)
  }
}
