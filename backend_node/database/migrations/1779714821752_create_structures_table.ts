import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  protected tableName = 'structures'

  async up() {
    this.schema.createTable(this.tableName, (table) => {
      table.increments('id').primary()
      table.string('nom', 150).notNullable()
      
      // Organisation pyramidale du parti en RDC
      table.enum('type', ['FEDERATION', 'SECTION', 'SOUS_SECTION', 'CELLULE']).notNullable()
      
      // Relation d'auto-référencement pour la hiérarchie (Ex: Une cellule dépend d'une section)
      table
        .integer('parent_id')
        .unsigned()
        .references('id')
        .inTable('structures')
        .onDelete('CASCADE')
        .nullable()
      
      table.timestamps(true, true)
    })

    // SQL brut pour lier la colonne géospatiale PostGIS (Coordonnées du bureau ou centre de la structure)
    this.schema.raw('SELECT AddGeometryColumn(\'structures\', \'coordonnees\', 4326, \'POINT\', 2);')
    
    // Index spatial GiST pour optimiser les calculs géographiques et cartographiques
    this.schema.raw('CREATE INDEX structures_coordonnees_spatial_idx ON structures USING GIST (coordonnees);')
  }

  async down() {
    this.schema.dropTable(this.tableName)
  }
}
