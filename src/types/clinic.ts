export type InvoiceStatus = 'Pending' | 'Unpaid' | 'Part. Paid' | 'Fully Paid';

export interface Patient {
  id: number;
  firstName: string;
  lastName: string;
  type: string;
  phone: string;
  email: string;
  address: string;
  city: string;
  state: string;
  zip: string;
  startDate: string;
  birthDate: string;
  notes: string;
}

export interface StaffMember {
  id: number;
  name: string;
  phone: string;
  email: string;
  address: string;
  city: string;
  state: string;
  zip: string;
  notes: string;
}

export interface ServiceItem {
  id: number;
  name: string;
  description: string;
  duration: string;
  cost: number;
  price: number;
}

export interface Appointment {
  id: number;
  patientId: number;
  patientName: string;
  date: string;
  startTime: string;
  duration: string;
  staffName: string;
  serviceName: string;
  visitReason: string;
  doctorNotes: string;
}

export interface InvoiceLineItem {
  id: string;
  itemName: string;
  description: string;
  qty: number;
  unitPrice: number;
}

export interface Invoice {
  id: number;
  appointmentId: number | null;
  date: string;
  patientId: number;
  patientName: string;
  staffName: string;
  terms: string;
  dueDate: string;
  payments: number;
  status: InvoiceStatus;
  footer: string;
  total: number;
  balance: number;
  items: InvoiceLineItem[];
}

export interface ClinicSettings {
  clinicName: string;
  clinicPhone: string;
  clinicEmail: string;
  clinicAddress: string;
  currencySymbol: string;
  defaultTerms: string;
}

export interface ClinicDatabase {
  patients: Patient[];
  staff: StaffMember[];
  services: ServiceItem[];
  appointments: Appointment[];
  invoices: Invoice[];
  settings: ClinicSettings;
}

export type NavigationSection =
  | 'dashboard'
  | 'patients'
  | 'appointments'
  | 'invoices'
  | 'staff'
  | 'services'
  | 'settings';
