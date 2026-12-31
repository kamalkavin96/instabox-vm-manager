export interface ConnectionField {
  key: string;
  label: string;
  value: string | null;
  sensitive: boolean;
  available: boolean;
}

export interface ConnectionSection {
  title: string;
  fields: ConnectionField[];
}

export interface ConnectionDetails {
  serviceId: string;
  serviceType: string;
  syncedAt: string | null;
  connectionDetailsAvailable: boolean;
  sections: ConnectionSection[];
}
