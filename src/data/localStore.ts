import type {
  Appointment,
  ClinicDatabase,
  ClinicSettings,
  Invoice,
  Patient,
  ServiceItem,
  StaffMember,
} from '../types/clinic';
import {
  applyDeleteAppointment,
  applyDeleteInvoice,
  applyDeletePatient,
  applyDeleteService,
  applyDeleteStaff,
  applyRecordPayment,
  applyUpdateSettings,
  applyUpsertAppointment,
  applyUpsertInvoice,
  applyUpsertPatient,
  applyUpsertService,
  applyUpsertStaff,
  isValidClinicDatabase,
  normalizeClinicDatabase,
} from './clinicLogic';
import { createSeedDatabase } from './seedData';

const STORAGE_KEY = 'clinic_manager_db_v1';
let memoryFallback: ClinicDatabase | null = null;

function readStorage(): ClinicDatabase {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (isValidClinicDatabase(parsed)) {
        return normalizeClinicDatabase(parsed);
      }
    }
  } catch {
    // Ignore restricted storage environments and fall back to memory
  }
  if (memoryFallback) return memoryFallback;
  const seed = createSeedDatabase();
  writeStorage(seed);
  return seed;
}

function writeStorage(db: ClinicDatabase): void {
  memoryFallback = db;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
  } catch {
    // Ignore quota/private-mode storage errors
  }
}

export const localClinicStore = {
  getDatabase: (): ClinicDatabase => readStorage(),

  createPatient: (payload: Omit<Patient, 'id'>): Patient => {
    const { db, record } = applyUpsertPatient(readStorage(), payload as unknown as Record<string, unknown>);
    writeStorage(db);
    return record;
  },

  updatePatient: (id: number, payload: Omit<Patient, 'id'>): Patient => {
    const { db, record } = applyUpsertPatient(readStorage(), payload as unknown as Record<string, unknown>, id);
    writeStorage(db);
    return record;
  },

  deletePatient: (id: number): { ok: boolean } => {
    writeStorage(applyDeletePatient(readStorage(), id));
    return { ok: true };
  },

  createStaff: (payload: Omit<StaffMember, 'id'>): StaffMember => {
    const { db, record } = applyUpsertStaff(readStorage(), payload as unknown as Record<string, unknown>);
    writeStorage(db);
    return record;
  },

  updateStaff: (id: number, payload: Omit<StaffMember, 'id'>): StaffMember => {
    const { db, record } = applyUpsertStaff(readStorage(), payload as unknown as Record<string, unknown>, id);
    writeStorage(db);
    return record;
  },

  deleteStaff: (id: number): { ok: boolean } => {
    writeStorage(applyDeleteStaff(readStorage(), id));
    return { ok: true };
  },

  createService: (payload: Omit<ServiceItem, 'id'>): ServiceItem => {
    const { db, record } = applyUpsertService(readStorage(), payload as unknown as Record<string, unknown>);
    writeStorage(db);
    return record;
  },

  updateService: (id: number, payload: Omit<ServiceItem, 'id'>): ServiceItem => {
    const { db, record } = applyUpsertService(readStorage(), payload as unknown as Record<string, unknown>, id);
    writeStorage(db);
    return record;
  },

  deleteService: (id: number): { ok: boolean } => {
    writeStorage(applyDeleteService(readStorage(), id));
    return { ok: true };
  },

  createAppointment: (payload: Omit<Appointment, 'id' | 'patientName'>): Appointment => {
    const { db, record } = applyUpsertAppointment(readStorage(), payload as unknown as Record<string, unknown>);
    writeStorage(db);
    return record;
  },

  updateAppointment: (id: number, payload: Omit<Appointment, 'id' | 'patientName'>): Appointment => {
    const { db, record } = applyUpsertAppointment(readStorage(), payload as unknown as Record<string, unknown>, id);
    writeStorage(db);
    return record;
  },

  deleteAppointment: (id: number): { ok: boolean } => {
    writeStorage(applyDeleteAppointment(readStorage(), id));
    return { ok: true };
  },

  createInvoice: (
    payload: Omit<Invoice, 'id' | 'patientName' | 'balance'> & { useItemsSum?: boolean }
  ): Invoice => {
    const { db, record } = applyUpsertInvoice(readStorage(), payload as unknown as Record<string, unknown>);
    writeStorage(db);
    return record;
  },

  updateInvoice: (
    id: number,
    payload: Omit<Invoice, 'id' | 'patientName' | 'balance'> & { useItemsSum?: boolean }
  ): Invoice => {
    const { db, record } = applyUpsertInvoice(readStorage(), payload as unknown as Record<string, unknown>, id);
    writeStorage(db);
    return record;
  },

  recordPayment: (id: number, amount: number): Invoice => {
    const { db, record } = applyRecordPayment(readStorage(), id, amount);
    writeStorage(db);
    return record;
  },

  deleteInvoice: (id: number): { ok: boolean } => {
    writeStorage(applyDeleteInvoice(readStorage(), id));
    return { ok: true };
  },

  updateSettings: (payload: ClinicSettings): ClinicSettings => {
    const { db, settings } = applyUpdateSettings(readStorage(), payload as unknown as Record<string, unknown>);
    writeStorage(db);
    return settings;
  },

  importBackup: (payload: unknown): ClinicDatabase => {
    const next = normalizeClinicDatabase(payload);
    writeStorage(next);
    return next;
  },

  resetWorkbook: (): ClinicDatabase => {
    const seed = createSeedDatabase();
    writeStorage(seed);
    return seed;
  },
};
