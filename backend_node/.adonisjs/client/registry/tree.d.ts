/* eslint-disable prettier/prettier */
import type { routes } from './index.ts'

export interface ApiDefinition {
  auth: {
    newAccount: {
      store: typeof routes['auth.new_account.store']
    }
    accessTokens: {
      store: typeof routes['auth.access_tokens.store']
    }
  }
  profile: {
    profile: {
      show: typeof routes['profile.profile.show']
    }
    accessTokens: {
      destroy: typeof routes['profile.access_tokens.destroy']
    }
  }
  admin: {
    adminAccounts: {
      dashboard: typeof routes['admin.admin_accounts.dashboard']
      pending: typeof routes['admin.admin_accounts.pending']
      approve: typeof routes['admin.admin_accounts.approve']
      reject: typeof routes['admin.admin_accounts.reject']
    }
    structures: {
      index: typeof routes['admin.structures.index']
      store: typeof routes['admin.structures.store']
    }
  }
}
