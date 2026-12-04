import fs from 'fs';
import path from 'path';
import type {
  Appointment,
  ClinicDatabase,
  ClinicSettings,
  Invoice,
  Patient,
  ServiceItem,
  StaffMember,
} from '../src/types/clinic.ts';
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
} from '../src/data/clinicLogic.ts';
import { createSeedDatabase } from '../src/data/seedData.ts';

const DATA_DIR = path.resolve(process.cwd(), 'data');
const DB_FILE = path.join(DATA_DIR, 'clinic-db.json');

function ensureDataDir(): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

function writeDb(db: ClinicDatabase): void {
  ensureDataDir();
  const tmpPath = path.join(DATA_DIR, `clinic-db.${process.pid}.tmp`);
  fs.writeFileSync(tmpPath, JSON.stringify(db, null, 2), 'utf8');
  fs.renameSync(tmpPath, DB_FILE);
}

export function loadDb(): ClinicDatabase {
  ensureDataDir();
  if (!fs.existsSync(DB_FILE)) {
    const seed = createSeedDatabase();
    writeDb(seed);
    return seed;
  }
  try {
    const raw = fs.readFileSync(DB_FILE, 'utf8');
    const parsed = JSON.parse(raw);
    if (!isValidClinicDatabase(parsed)) {
      const seed = createSeedDatabase();
      writeDb(seed);
      return seed;
    }
    return normalizeClinicDatabase(parsed);
  } catch {
    const seed = createSeedDatabase();
    writeDb(seed);
    return seed;
  }
}

export function resetDb(): ClinicDatabase {
  const seed = createSeedDatabase();
  writeDb(seed);
  return seed;
}

export function importDb(payload: unknown): ClinicDatabase {
  const nextDb = normalizeClinicDatabase(payload);
  writeDb(nextDb);
  return nextDb;
}

export function upsertPatient(input: Record<string, unknown>, id?: number): Patient {
  const { db, record } = applyUpsertPatient(loadDb(), input, id);
  writeDb(db);
  return record;
}

export function deletePatient(id: number): void {
  writeDb(applyDeletePatient(loadDb(), id));
}

export function upsertStaff(input: Record<string, unknown>, id?: number): StaffMember {
  const { db, record } = applyUpsertStaff(loadDb(), input, id);
  writeDb(db);
  return record;
}

export function deleteStaff(id: number): void {
  writeDb(applyDeleteStaff(loadDb(), id));
}

export function upsertService(input: Record<string, unknown>, id?: number): ServiceItem {
  const { db, record } = applyUpsertService(loadDb(), input, id);
  writeDb(db);
  return record;
}

export function deleteService(id: number): void {
  writeDb(applyDeleteService(loadDb(), id));
}

export function upsertAppointment(input: Record<string, unknown>, id?: number): Appointment {
  const { db, record } = applyUpsertAppointment(loadDb(), input, id);
  writeDb(db);
  return record;
}

export function deleteAppointment(id: number): void {
  writeDb(applyDeleteAppointment(loadDb(), id));
}

export function upsertInvoice(input: Record<string, unknown>, id?: number): Invoice {
  const { db, record } = applyUpsertInvoice(loadDb(), input, id);
  writeDb(db);
  return record;
}

export function recordInvoicePayment(id: number, amount: number): Invoice {
  const { db, record } = applyRecordPayment(loadDb(), id, amount);
  writeDb(db);
  return record;
}

export function deleteInvoice(id: number): void {
  writeDb(applyDeleteInvoice(loadDb(), id));
}

export function updateSettings(input: Record<string, unknown>): ClinicSettings {
  const { db, settings } = applyUpdateSettings(loadDb(), input);
  writeDb(db);
  return settings;
}
