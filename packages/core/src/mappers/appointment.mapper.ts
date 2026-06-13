import clientGroupMapper from "./client-group.mapper.js";
import clientMapper from "./client.mapper.js";
import clientOfferingMapper from "./client-offering.mapper.js";
import offeringMapper from "./offering.mapper.js";
import type { AppointmentParticipantDto } from "../validation/appointment-participant.schema.js";
import type { AppointmentDto } from "../validation/appointment.schema.js";

function toParticipantDTO(data: AppointmentParticipantDto): AppointmentParticipantDto {
  return {
    id: data.id,
    appointmentId: data.appointmentId,
    clientOfferingId: data.clientOfferingId,
    client: clientMapper.toDTO(data.client),
    clientOffering: clientOfferingMapper.toDetailsDTO(data.clientOffering)
  };
}

const appointmentMapper = {
  toDTO(data: AppointmentDto): AppointmentDto {
    return {
      id: data.id,
      userId: data.userId,
      groupId: data.groupId,
      offeringId: data.offeringId,
      seriesId: data.seriesId,
      seriesOccurrenceDateKey: data.seriesOccurrenceDateKey,
      series: data.series,
      isSeriesOverride: data.isSeriesOverride,
      type: data.type,
      startsAt: data.startsAt,
      endsAt: data.endsAt,
      cancelledAt: data.cancelledAt,
      cancellationPolicyApplied: data.cancellationPolicyApplied,
      completionManuallyUnmarked: data.completionManuallyUnmarked,
      topic: data.topic,
      status: data.status,
      note: data.note,
      publicNote: data.publicNote,
      clientRescheduleComment: data.clientRescheduleComment,
      createdAt: data.createdAt,
      updatedAt: data.updatedAt,
      offering: offeringMapper.toDTO(data.offering),
      group: data.group === null ? null : clientGroupMapper.toDTO(data.group),
      staff: data.staff,
      staffCompensation: data.staffCompensation,
      participants: data.participants.map((participant) => toParticipantDTO(participant))
    };
  }
};

export default appointmentMapper;
