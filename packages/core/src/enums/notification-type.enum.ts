export enum NotificationType {
  PaymentReceived = "payment_received",
  PaymentConfirmationRequested = "payment_confirmation_requested",
  LateCancellationApplied = "late_cancellation_applied",
  AppointmentScheduledByClient = "appointment_scheduled_by_client",
  AppointmentCancelledByClient = "appointment_cancelled_by_client",
  AppointmentRescheduledByClient = "appointment_rescheduled_by_client",
  ClientJoinedFromPublicProfile = "client_joined_from_public_profile",
  AppointmentCancelledByUser = "appointment_cancelled_by_user",
  AppointmentRescheduledByUser = "appointment_rescheduled_by_user",
  AppointmentUpcomingReminder = "appointment_upcoming_reminder"
}
