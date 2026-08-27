import { test } from '@japa/runner'
import User from '#models/user'

async function activeUser(
  suffix: string,
  attributes: Partial<User> = {}
): Promise<{ user: User; token: string }> {
  const user = await User.create({
    fullName: `Utilisateur ${suffix}`,
    email: `${suffix}@example.test`,
    password: 'password-securise',
    role: 'MEMBRE',
    status: 'ACTIVE',
    ...attributes,
  })
  const token = await User.accessTokens.create(user, ['*'], { expiresIn: '12h' })
  return { user, token: token.value!.release() }
}

test.group('Sécurité de l’authentification', () => {
  test('crée uniquement une demande en attente sans accepter les privilèges', async ({
    client,
    assert,
  }) => {
    const response = await client.post('/api/v1/auth/signup').json({
      fullName: 'Amina Kalonji',
      email: 'amina@example.test',
      password: 'password-securise',
      passwordConfirmation: 'password-securise',
      // @ts-expect-error Security test: a malicious client sends fields outside the contract.
      role: 'SUPER_ADMIN',
      structureId: 999,
      carteMembreNumero: 'AUTO-ADMIN',
    })

    response.assertStatus(201)
    assert.equal(response.body().data.user.status, 'PENDING')
    assert.equal(response.body().data.user.role, 'MEMBRE')
    assert.isNull(response.body().data.user.structureId)
    assert.isNull(response.body().data.user.carteMembreNumero)
    assert.notProperty(response.body().data, 'token')
  })

  test('refuse la connexion d’un compte en attente', async ({ client }) => {
    await User.create({
      fullName: 'Compte attente',
      email: 'pending@example.test',
      password: 'password-securise',
      role: 'MEMBRE',
      status: 'PENDING',
    })

    const response = await client.post('/api/v1/auth/login').json({
      email: 'pending@example.test',
      password: 'password-securise',
    })

    response.assertStatus(403)
    response.assertBodyContains({ error: { code: 'ACCOUNT_NOT_ACTIVE' } })
  })

  test('authentifie un compte actif et protège le profil', async ({ client, assert }) => {
    const { token } = await activeUser('active-login')

    const login = await client.post('/api/v1/auth/login').json({
      email: 'active-login@example.test',
      password: 'password-securise',
    })
    login.assertStatus(200)
    assert.isString(login.body().data.token)

    const unauthenticated = await client.get('/api/v1/account/profile')
    unauthenticated.assertStatus(401)

    const authenticated = await client
      .get('/api/v1/account/profile')
      .header('Authorization', `Bearer ${token}`)
    authenticated.assertStatus(200)
  })

  test('bloque les tentatives répétées de connexion', async ({ client }) => {
    for (let attempt = 0; attempt < 5; attempt++) {
      await client.post('/api/v1/auth/login').json({
        email: 'bruteforce@example.test',
        password: 'incorrect',
      })
    }

    const blocked = await client.post('/api/v1/auth/login').json({
      email: 'bruteforce@example.test',
      password: 'incorrect',
    })
    blocked.assertStatus(429)
    blocked.assertBodyContains({ error: { code: 'RATE_LIMIT_EXCEEDED' } })
  })
})

test.group('Sécurité des autorisations', () => {
  test('interdit les routes administratives à un membre', async ({ client }) => {
    const { token } = await activeUser('simple-member')
    const response = await client
      .post('/api/v1/admin/structures')
      .header('Authorization', `Bearer ${token}`)
      .json({ nom: 'Fédération interdite', type: 'FEDERATION' })

    response.assertStatus(403)
    response.assertBodyContains({ error: { code: 'FORBIDDEN' } })
  })

  test('empêche un administrateur territorial de créer une fédération', async ({ client }) => {
    const { token } = await activeUser('federation-admin', {
      role: 'ADMIN_FEDERATION',
    })
    const response = await client
      .post('/api/v1/admin/structures')
      .header('Authorization', `Bearer ${token}`)
      .json({ nom: 'Fédération non autorisée', type: 'FEDERATION' })

    response.assertStatus(403)
  })
})
