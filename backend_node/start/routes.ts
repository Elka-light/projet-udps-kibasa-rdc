/*
|--------------------------------------------------------------------------
| Routes file
|--------------------------------------------------------------------------
|
| The routes file is used for defining the HTTP routes.
|
*/

import { readFile } from 'node:fs/promises'
import { middleware } from '#start/kernel'
import router from '@adonisjs/core/services/router'
import { controllers } from '#generated/controllers'

const AdminAccountsController = () => import('#controllers/admin_accounts_controller')
const StructuresController = () => import('#controllers/structures_controller')

async function servePublicFile(filename: string, response: any) {
  const file = await readFile(new URL(`../public/${filename}`, import.meta.url))

  if (filename.endsWith('.css')) {
    return response.type('text/css').send(file)
  }

  if (filename.endsWith('.js')) {
    return response.type('application/javascript').send(file)
  }

  return response.type('text/html').send(file)
}

router.get('/', async ({ response }) => {
  return servePublicFile('index.html', response)
})

router.get('/styles.css', async ({ response }) => {
  return servePublicFile('styles.css', response)
})

router.get('/app.js', async ({ response }) => {
  return servePublicFile('app.js', response)
})

router
  .group(() => {
    router
      .group(() => {
        router.post('signup', [controllers.NewAccount, 'store'])
        router.post('login', [controllers.AccessTokens, 'store'])
      })
      .prefix('auth')
      .as('auth')

    router
      .group(() => {
        router.get('profile', [controllers.Profile, 'show'])
        router.post('logout', [controllers.AccessTokens, 'destroy'])
      })
      .prefix('account')
      .as('profile')
      .use(middleware.auth())

    router
      .group(() => {
        router.get('dashboard', [AdminAccountsController, 'dashboard'])
        router.get('pending', [AdminAccountsController, 'pending'])
        router.get('structures', [StructuresController, 'index'])
        router.post('accounts/:id/approve', [AdminAccountsController, 'approve'])
        router.post('accounts/:id/reject', [AdminAccountsController, 'reject'])
        router.post('structures', [StructuresController, 'store'])
      })
      .prefix('admin')
      .as('admin')
      .use(middleware.auth())
  })
  .prefix('/api/v1')
