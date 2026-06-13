const AUTH_ROUTES = {
  login: "/login",
  signup: "/signup"
} as const;

const APP_ROUTES = {
  onboarding: "/onboarding",
  appointments: {
    index: "/appointments"
  },
  inbox: "/inbox",
  vocabulary: {
    index: "/vocabulary"
  },
  upgrade: "/upgrade",
  clients: "/clients/$id",
  groups: "/groups/$id",
  staff: {
    index: "/staff",
    detail: "/staff/$id"
  },
  settings: {
    index: "/settings",
    general: "/settings/general",
    profile: "/settings/profile",
    subscription: "/settings/subscription",
    services: "/settings/services",
    archivedClients: "/settings/archived-clients"
  }
} as const;

const PUBLIC_ROUTES = {
  landing: "/",
  pricing: "/pricing",
  privacy: "/privacy",
  terms: "/terms",
  blog: {
    index: "/blog",
    article: "/blog/$slug"
  },
  profile: {
    index: "/me/$publicSlug",
    checkout: "/me/$publicSlug/$offeringId/checkout"
  },
  clientPage: "/c/$clientToken",
  clientVocabulary: "/c/$clientToken/vocabulary",
  clientBalanceHistory: "/c/$clientToken/balance-history",
  clientSettings: "/c/$clientToken/settings",
  staffPage: "/s/$staffToken",
  staffInbox: "/s/$staffToken/inbox",
  staffPayroll: "/s/$staffToken/payroll",
  staffClient: "/s/$staffToken/clients/$clientId",
  staffGroup: "/s/$staffToken/groups/$groupId",
  staffSettings: "/s/$staffToken/settings"
} as const;

const ROUTES = {
  ...AUTH_ROUTES,
  ...APP_ROUTES,
  ...PUBLIC_ROUTES
} as const;

export const DEFAULT_APP_ROUTE = ROUTES.appointments.index;

export const LOCALIZED_ROUTES = {
  login: ROUTES.login,
  signup: ROUTES.signup,
  landing: ROUTES.landing,
  pricing: ROUTES.pricing,
  privacy: ROUTES.privacy,
  terms: ROUTES.terms,
  blogIndex: ROUTES.blog.index,
  blogArticle: ROUTES.blog.article
} as const;

export default ROUTES;
