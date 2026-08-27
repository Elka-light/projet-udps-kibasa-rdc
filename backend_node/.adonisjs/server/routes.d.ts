import '@adonisjs/core/types/http'

type ParamValue = string | number | bigint | boolean

export type ScannedRoutes = {
  ALL: {
    'auth.new_account.store': { paramsTuple?: []; params?: {} }
    'auth.access_tokens.store': { paramsTuple?: []; params?: {} }
    'profile.profile.show': { paramsTuple?: []; params?: {} }
    'profile.access_tokens.destroy': { paramsTuple?: []; params?: {} }
    'admin.admin_accounts.dashboard': { paramsTuple?: []; params?: {} }
    'admin.admin_accounts.pending': { paramsTuple?: []; params?: {} }
    'admin.structures.index': { paramsTuple?: []; params?: {} }
    'admin.admin_accounts.approve': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'admin.admin_accounts.reject': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'admin.structures.store': { paramsTuple?: []; params?: {} }
  }
  GET: {
    'profile.profile.show': { paramsTuple?: []; params?: {} }
    'admin.admin_accounts.dashboard': { paramsTuple?: []; params?: {} }
    'admin.admin_accounts.pending': { paramsTuple?: []; params?: {} }
    'admin.structures.index': { paramsTuple?: []; params?: {} }
  }
  HEAD: {
    'profile.profile.show': { paramsTuple?: []; params?: {} }
    'admin.admin_accounts.dashboard': { paramsTuple?: []; params?: {} }
    'admin.admin_accounts.pending': { paramsTuple?: []; params?: {} }
    'admin.structures.index': { paramsTuple?: []; params?: {} }
  }
  POST: {
    'auth.new_account.store': { paramsTuple?: []; params?: {} }
    'auth.access_tokens.store': { paramsTuple?: []; params?: {} }
    'profile.access_tokens.destroy': { paramsTuple?: []; params?: {} }
    'admin.admin_accounts.approve': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'admin.admin_accounts.reject': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'admin.structures.store': { paramsTuple?: []; params?: {} }
  }
}
declare module '@adonisjs/core/types/http' {
  export interface RoutesList extends ScannedRoutes {}
}