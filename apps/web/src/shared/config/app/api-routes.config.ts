export const API_ROUTES = {
  auth: {
    google: "/auth/google",
    clientGoogle: (clientToken: string, locale: string, returnTo: string) => {
      const search = new URLSearchParams({
        clientToken,
        locale,
        returnTo
      });

      return `/auth/client/google?${search.toString()}`;
    },
    staffGoogle: (staffToken: string, locale: string, returnTo: string) => {
      const search = new URLSearchParams({
        staffToken,
        locale,
        returnTo
      });

      return `/auth/staff/google?${search.toString()}`;
    },
    refresh: "/auth/refresh",
    me: "/auth/me",
    logout: "/auth/logout"
  },
  appAccess: {
    request: "/app-access/request"
  },
  feedback: {
    root: "/feedback"
  },
  user: {
    myProfile: "/user/me/profile",
    completeOnboarding: "/user/me/onboarding/complete",
    setupChecklist: "/user/me/setup-checklist",
    myTestimonials: "/user/me/testimonials",
    testimonialById: (testimonialId: number) => `/user/me/testimonials/${testimonialId}`,
    publicProfile: (publicSlug: string) => `/user/public/${encodeURIComponent(publicSlug)}`
  },
  offering: {
    my: "/offering/me",
    root: "/offering",
    byId: (offeringId: number) => `/offering/${offeringId}`
  },
  client: {
    root: "/clients",
    archived: "/clients/archived",
    byId: (id: number) => `/clients/${id}`,
    archive: (id: number) => `/clients/${id}/archive`,
    restore: (id: number) => `/clients/${id}/restore`,
    unlinkGoogle: (id: number) => `/clients/${id}/unlink-google`,
    balanceTransactions: (id: number) => `/clients/${id}/balance-transactions`,
    publicByToken: (token: string) => `/clients/public/${encodeURIComponent(token)}`,
    publicAccess: (token: string) => `/clients/public/${encodeURIComponent(token)}/access`,
    publicProfileRequest: (publicSlug: string) =>
      `/clients/public-profile/${encodeURIComponent(publicSlug)}/requests`,
    publicProfileOfferingRequest: (publicSlug: string, offeringId: number) =>
      `/clients/public-profile/${encodeURIComponent(publicSlug)}/offerings/${offeringId}/requests`,
    publicCheckout: (token: string) => `/clients/public/${encodeURIComponent(token)}/checkout`,
    publicUnlinkGoogle: (token: string) =>
      `/clients/public/${encodeURIComponent(token)}/unlink-google`,
    publicBalanceTransactions: (token: string) =>
      `/clients/public/${encodeURIComponent(token)}/balance-transactions`,
    publicAppointments: (token: string) =>
      `/clients/public/${encodeURIComponent(token)}/appointments`,
    publicAppointmentById: (token: string, appointmentId: number) =>
      `/clients/public/${encodeURIComponent(token)}/appointments/${appointmentId}`,
    publicClientOfferingAppointments: (token: string, clientOfferingId: number) =>
      `/clients/public/${encodeURIComponent(token)}/client-offerings/${clientOfferingId}/appointments`,
    publicClientOfferingAppointmentAvailability: (token: string, clientOfferingId: number) =>
      `/clients/public/${encodeURIComponent(token)}/client-offerings/${clientOfferingId}/availability`,
    publicAppointmentCancel: (token: string, appointmentId: number) =>
      `/clients/public/${encodeURIComponent(token)}/appointments/${appointmentId}/cancel`,
    publicAppointmentAvailability: (token: string, appointmentId: number) =>
      `/clients/public/${encodeURIComponent(token)}/appointments/${appointmentId}/availability`,
    publicAppointmentReschedule: (token: string, appointmentId: number) =>
      `/clients/public/${encodeURIComponent(token)}/appointments/${appointmentId}/reschedule`,
    publicVocabulary: (token: string) => `/clients/public/${encodeURIComponent(token)}/vocabulary`,
    publicAppointmentVocabulary: (token: string, appointmentId: number) =>
      `/clients/public/${encodeURIComponent(token)}/appointments/${appointmentId}/vocabulary`,
    publicVocabularyProgress: (token: string) =>
      `/clients/public/${encodeURIComponent(token)}/vocabulary/progress`,
    publicVocabularyQuiz: (token: string) =>
      `/clients/public/${encodeURIComponent(token)}/vocabulary/quiz`
  },
  clientOffering: {
    byId: (id: number) => `/client-offerings/${id}`,
    extraUnits: (id: number) => `/client-offerings/${id}/extra-units`,
    extraAppointments: (id: number) => `/client-offerings/${id}/extra-appointments`
  },
  payment: {
    inbox: "/payments/inbox",
    publicConfirm: (clientToken: string, offeringId: number) =>
      `/payments/public/${encodeURIComponent(clientToken)}/offerings/${offeringId}/confirm`,
    approve: (paymentTransactionId: number) => `/payments/${paymentTransactionId}/approve`,
    decline: (paymentTransactionId: number) => `/payments/${paymentTransactionId}/decline`
  },
  notification: {
    inbox: "/notifications/inbox",
    markRead: (notificationId: number) => `/notifications/${notificationId}/read`
  },
  staff: {
    root: "/staff",
    assignable: "/staff/assignable",
    byId: (id: number) => `/staff/${id}`,
    assignments: (id: number) => `/staff/${id}/assignments`,
    earnings: (id: number) => `/staff/${id}/earnings`,
    markEarningsPaid: (id: number) => `/staff/${id}/earnings/mark-paid`,
    offeringRate: (id: number, offeringId: number) => `/staff/${id}/offerings/${offeringId}/rate`,
    publicByToken: (token: string) => `/staff/public/${encodeURIComponent(token)}`,
    publicPayroll: (token: string) => `/staff/public/${encodeURIComponent(token)}/payroll`,
    publicInbox: (token: string) => `/staff/public/${encodeURIComponent(token)}/inbox`,
    publicNotificationRead: (token: string, notificationId: number) =>
      `/staff/public/${encodeURIComponent(token)}/notifications/${notificationId}/read`,
    publicAccess: (token: string) => `/staff/public/${encodeURIComponent(token)}/access`,
    publicUnlinkGoogle: (token: string) =>
      `/staff/public/${encodeURIComponent(token)}/unlink-google`,
    publicAppointments: (token: string) =>
      `/staff/public/${encodeURIComponent(token)}/appointments`,
    publicAppointmentById: (token: string, appointmentId: number) =>
      `/staff/public/${encodeURIComponent(token)}/appointments/${appointmentId}`,
    publicAppointmentSeries: (token: string) =>
      `/staff/public/${encodeURIComponent(token)}/appointments/series`,
    publicAppointmentComplete: (token: string, appointmentId: number) =>
      `/staff/public/${encodeURIComponent(token)}/appointments/${appointmentId}/complete`,
    publicAppointmentUncomplete: (token: string, appointmentId: number) =>
      `/staff/public/${encodeURIComponent(token)}/appointments/${appointmentId}/uncomplete`,
    publicAppointmentCancel: (token: string, appointmentId: number) =>
      `/staff/public/${encodeURIComponent(token)}/appointments/${appointmentId}/cancel`,
    publicAppointmentUncancel: (token: string, appointmentId: number) =>
      `/staff/public/${encodeURIComponent(token)}/appointments/${appointmentId}/uncancel`,
    publicAppointmentReschedule: (token: string, appointmentId: number) =>
      `/staff/public/${encodeURIComponent(token)}/appointments/${appointmentId}/reschedule`,
    publicAppointmentUndoCharge: (token: string, appointmentId: number) =>
      `/staff/public/${encodeURIComponent(token)}/appointments/${appointmentId}/undo-charge`,
    publicAppointmentAvailability: (token: string, appointmentId: number) =>
      `/staff/public/${encodeURIComponent(token)}/appointments/${appointmentId}/availability`,
    publicCreateAvailability: (token: string) =>
      `/staff/public/${encodeURIComponent(token)}/availability`,
    publicAppointmentCreateContext: (token: string) =>
      `/staff/public/${encodeURIComponent(token)}/appointment-create-context`,
    publicClients: (token: string) => `/staff/public/${encodeURIComponent(token)}/clients`,
    publicClientById: (token: string, clientId: number) =>
      `/staff/public/${encodeURIComponent(token)}/clients/${clientId}`,
    publicClientArchive: (token: string, clientId: number) =>
      `/staff/public/${encodeURIComponent(token)}/clients/${clientId}/archive`,
    publicGroups: (token: string) => `/staff/public/${encodeURIComponent(token)}/groups`,
    publicGroupById: (token: string, groupId: number) =>
      `/staff/public/${encodeURIComponent(token)}/groups/${groupId}`,
    publicClientOfferings: (token: string, clientId: number) =>
      `/staff/public/${encodeURIComponent(token)}/clients/${clientId}/offerings`
  },
  clientGroup: {
    root: "/client-groups",
    byId: (id: number) => `/client-groups/${id}`,
    members: (id: number) => `/client-groups/${id}/members`,
    removeMember: (groupId: number, clientId: number) =>
      `/client-groups/${groupId}/members/${clientId}`
  },
  appointment: {
    root: "/appointments",
    series: "/appointments/series",
    availability: "/appointments/availability",
    byId: (id: number) => `/appointments/${id}`,
    complete: (id: number) => `/appointments/${id}/complete`,
    uncomplete: (id: number) => `/appointments/${id}/uncomplete`,
    cancel: (id: number) => `/appointments/${id}/cancel`,
    uncancel: (id: number) => `/appointments/${id}/uncancel`,
    reschedule: (id: number) => `/appointments/${id}/reschedule`,
    undoCharge: (id: number) => `/appointments/${id}/undo-charge`
  },
  vocabulary: {
    sets: "/vocabulary/sets",
    generate: "/vocabulary/sets/generate",
    setById: (id: number) => `/vocabulary/sets/${id}`,
    cards: (setId: number) => `/vocabulary/sets/${setId}/cards`,
    cardById: (cardId: number) => `/vocabulary/cards/${cardId}`,
    links: (setId: number) => `/vocabulary/sets/${setId}/links`,
    linkById: (setId: number, appointmentId: number) =>
      `/vocabulary/sets/${setId}/links/${appointmentId}`
  }
} as const;
