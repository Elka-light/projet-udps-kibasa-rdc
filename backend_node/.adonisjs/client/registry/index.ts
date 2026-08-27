/* eslint-disable prettier/prettier */
import type { AdonisEndpoint } from '@tuyau/core/types'
import type { Registry } from './schema.d.ts'
import type { ApiDefinition } from './tree.d.ts'

const placeholder: any = {}

const routes = {
  'auth.new_account.store': {
    methods: ["POST"],
    pattern: '/api/v1/auth/signup',
    tokens: [{"old":"/api/v1/auth/signup","type":0,"val":"api","end":""},{"old":"/api/v1/auth/signup","type":0,"val":"v1","end":""},{"old":"/api/v1/auth/signup","type":0,"val":"auth","end":""},{"old":"/api/v1/auth/signup","type":0,"val":"signup","end":""}],
    types: placeholder as Registry['auth.new_account.store']['types'],
  },
  'auth.access_tokens.store': {
    methods: ["POST"],
    pattern: '/api/v1/auth/login',
    tokens: [{"old":"/api/v1/auth/login","type":0,"val":"api","end":""},{"old":"/api/v1/auth/login","type":0,"val":"v1","end":""},{"old":"/api/v1/auth/login","type":0,"val":"auth","end":""},{"old":"/api/v1/auth/login","type":0,"val":"login","end":""}],
    types: placeholder as Registry['auth.access_tokens.store']['types'],
  },
  'profile.profile.show': {
    methods: ["GET","HEAD"],
    pattern: '/api/v1/account/profile',
    tokens: [{"old":"/api/v1/account/profile","type":0,"val":"api","end":""},{"old":"/api/v1/account/profile","type":0,"val":"v1","end":""},{"old":"/api/v1/account/profile","type":0,"val":"account","end":""},{"old":"/api/v1/account/profile","type":0,"val":"profile","end":""}],
    types: placeholder as Registry['profile.profile.show']['types'],
  },
  'profile.access_tokens.destroy': {
    methods: ["POST"],
    pattern: '/api/v1/account/logout',
    tokens: [{"old":"/api/v1/account/logout","type":0,"val":"api","end":""},{"old":"/api/v1/account/logout","type":0,"val":"v1","end":""},{"old":"/api/v1/account/logout","type":0,"val":"account","end":""},{"old":"/api/v1/account/logout","type":0,"val":"logout","end":""}],
    types: placeholder as Registry['profile.access_tokens.destroy']['types'],
  },
  'admin.admin_accounts.dashboard': {
    methods: ["GET","HEAD"],
    pattern: '/api/v1/admin/dashboard',
    tokens: [{"old":"/api/v1/admin/dashboard","type":0,"val":"api","end":""},{"old":"/api/v1/admin/dashboard","type":0,"val":"v1","end":""},{"old":"/api/v1/admin/dashboard","type":0,"val":"admin","end":""},{"old":"/api/v1/admin/dashboard","type":0,"val":"dashboard","end":""}],
    types: placeholder as Registry['admin.admin_accounts.dashboard']['types'],
  },
  'admin.admin_accounts.pending': {
    methods: ["GET","HEAD"],
    pattern: '/api/v1/admin/pending',
    tokens: [{"old":"/api/v1/admin/pending","type":0,"val":"api","end":""},{"old":"/api/v1/admin/pending","type":0,"val":"v1","end":""},{"old":"/api/v1/admin/pending","type":0,"val":"admin","end":""},{"old":"/api/v1/admin/pending","type":0,"val":"pending","end":""}],
    types: placeholder as Registry['admin.admin_accounts.pending']['types'],
  },
  'admin.structures.index': {
    methods: ["GET","HEAD"],
    pattern: '/api/v1/admin/structures',
    tokens: [{"old":"/api/v1/admin/structures","type":0,"val":"api","end":""},{"old":"/api/v1/admin/structures","type":0,"val":"v1","end":""},{"old":"/api/v1/admin/structures","type":0,"val":"admin","end":""},{"old":"/api/v1/admin/structures","type":0,"val":"structures","end":""}],
    types: placeholder as Registry['admin.structures.index']['types'],
  },
  'admin.admin_accounts.approve': {
    methods: ["POST"],
    pattern: '/api/v1/admin/accounts/:id/approve',
    tokens: [{"old":"/api/v1/admin/accounts/:id/approve","type":0,"val":"api","end":""},{"old":"/api/v1/admin/accounts/:id/approve","type":0,"val":"v1","end":""},{"old":"/api/v1/admin/accounts/:id/approve","type":0,"val":"admin","end":""},{"old":"/api/v1/admin/accounts/:id/approve","type":0,"val":"accounts","end":""},{"old":"/api/v1/admin/accounts/:id/approve","type":1,"val":"id","end":""},{"old":"/api/v1/admin/accounts/:id/approve","type":0,"val":"approve","end":""}],
    types: placeholder as Registry['admin.admin_accounts.approve']['types'],
  },
  'admin.admin_accounts.reject': {
    methods: ["POST"],
    pattern: '/api/v1/admin/accounts/:id/reject',
    tokens: [{"old":"/api/v1/admin/accounts/:id/reject","type":0,"val":"api","end":""},{"old":"/api/v1/admin/accounts/:id/reject","type":0,"val":"v1","end":""},{"old":"/api/v1/admin/accounts/:id/reject","type":0,"val":"admin","end":""},{"old":"/api/v1/admin/accounts/:id/reject","type":0,"val":"accounts","end":""},{"old":"/api/v1/admin/accounts/:id/reject","type":1,"val":"id","end":""},{"old":"/api/v1/admin/accounts/:id/reject","type":0,"val":"reject","end":""}],
    types: placeholder as Registry['admin.admin_accounts.reject']['types'],
  },
  'admin.structures.store': {
    methods: ["POST"],
    pattern: '/api/v1/admin/structures',
    tokens: [{"old":"/api/v1/admin/structures","type":0,"val":"api","end":""},{"old":"/api/v1/admin/structures","type":0,"val":"v1","end":""},{"old":"/api/v1/admin/structures","type":0,"val":"admin","end":""},{"old":"/api/v1/admin/structures","type":0,"val":"structures","end":""}],
    types: placeholder as Registry['admin.structures.store']['types'],
  },
} as const satisfies Record<string, AdonisEndpoint>

export { routes }

export const registry = {
  routes,
  $tree: {} as ApiDefinition,
}

declare module '@tuyau/core/types' {
  export interface UserRegistry {
    routes: typeof routes
    $tree: ApiDefinition
  }
}
