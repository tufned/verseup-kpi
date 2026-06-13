export interface ClientFormValues {
  avatar: string | null;
  name: string;
  email: string | null;
  timeZone: string;
  telegram: string | null;
  instagram: string | null;
  whatsapp: string | null;
  offerings: number[];
}

export interface ClientGroupSelection {
  offeringId: number;
  groupId: number | null;
}
