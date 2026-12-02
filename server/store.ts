import fs from 'fs';
import path from 'path';
import type {
  Appointment,
  ClinicDatabase,
  ClinicSettings,
  Invoice,
  InvoiceLineItem,
  InvoiceStatus,
  Patient,
  ServiceItem,
  StaffMember,
} from '../src/types/clinic.ts';
import { createSeedDatabase, defaultSettings } from './seedData.ts';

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
    const parsed = JSON.parse(raw) as Partial<ClinicDatabase>;
    if (
      !Array.isArray(parsed.patients) ||
      !Array.isArray(parsed.staff) ||
      !Array.isArray(parsed.services) ||
      !Array.isArray(parsed.appointments) ||
      !Array.isArray(parsed.invoices)
    ) {
      const seed = createSeedDatabase();
      writeDb(seed);
      return seed;
    }
    return {
      patients: parsed.patients,
      staff: parsed.staff,
      services: parsed.services,
      appointments: parsed.appointments,
      invoices: parsed.invoices,
      settings: { ...defaultSettings, ...(parsed.settings ?? {}) },
    };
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
  if (!payload || typeof payload !== 'object') {
    throw new Error('Invalid backup payload.');
  }
  const obj = payload as Record<string, unknown>;
  if (
    !Array.isArray(obj.patients) ||
    !Array.isArray(obj.staff) ||
    !Array.isArray(obj.services) ||
    !Array.isArray(obj.appointments) ||
    !Array.isArray(obj.invoices)
  ) {
    throw new Error('Backup must contain patients, staff, services, appointments, and invoices arrays.');
  }
  const nextDb: ClinicDatabase = {
    patients: obj.patients as Patient[],
    staff: obj.staff as StaffMember[],
    services: obj.services as ServiceItem[],
    appointments: obj.appointments as Appointment[],
    invoices: obj.invoices as Invoice[],
    settings: {
      ...defaultSettings,
      ...(typeof obj.settings === 'object' && obj.settings !== null
        ? (obj.settings as Partial<ClinicSettings>)
        : {}),
    },
  };
  writeDb(nextDb);
  return nextDb;
}

function nextId<T extends { id: number }>(items: T[]): number {
  return items.reduce((max, item) => (item.id > max ? item.id : max), 0) + 1;
}

function cleanStr(v: unknown, maxLen = 500): string {
  if (typeof v !== 'string') return v == null ? '' : String(v).slice(0, maxLen);
  return v.trim().slice(0, maxLen);
}

function cleanNum(v: unknown, fallback = 0): number {
  const n = Number(v);
  if (!Number.isFinite(n) || n < 0) return fallback;
  return Number(n.toFixed(2));
}

export function computeInvoiceStatus(
  total: number,
  payments: number,
  requestedStatus?: InvoiceStatus
): InvoiceStatus {
  if (total > 0 && payments >= total) return 'Fully Paid';
  if (total === 0 && payments > 0) return 'Fully Paid';
  if (payments > 0 && payments < total) return 'Part. Paid';
  if (requestedStatus === 'Pending') return 'Pending';
  return 'Unpaid';
}

// Patients
export function upsertPatient(input: Record<string, unknown>, id?: number): Patient {
  const db = loadDb();
  const firstName = cleanStr(input.firstName, 100);
  const lastName = cleanStr(input.lastName, 100);
  if (!firstName || !lastName) {
    throw new Error('First name and last name are required.');
  }
  const record: Patient = {
    id: id ?? nextId(db.patients),
    firstName,
    lastName,
    type: cleanStr(input.type, 50),
    phone: cleanStr(input.phone, 40),
    email: cleanStr(input.email, 150),
    address: cleanStr(input.address, 200),
    city: cleanStr(input.city, 100),
    state: cleanStr(input.state, 100),
    zip: cleanStr(input.zip, 20),
    startDate: cleanStr(input.startDate, 20),
    birthDate: cleanStr(input.birthDate, 20),
    notes: cleanStr(input.notes, 2000),
  };

  if (id !== undefined) {
    const idx = db.patients.findIndex((p) => p.id === id);
    if (idx === -1) throw new Error('Patient not found.');
    db.patients[idx] = record;
  } else {
    db.patients.push(record);
  }
  writeDb(db);
  return record;
}

export function deletePatient(id: number): void {
  const db = loadDb();
  const idx = db.patients.findIndex((p) => p.id === id);
  if (idx === -1) throw new Error('Patient not found.');
  db.patients.splice(idx, 1);
  writeDb(db);
}

// Staff
export function upsertStaff(input: Record<string, unknown>, id?: number): StaffMember {
  const db = loadDb();
  const name = cleanStr(input.name, 120);
  if (!name) throw new Error('Staff name is required.');

  const record: StaffMember = {
    id: id ?? nextId(db.staff),
    name,
    phone: cleanStr(input.phone, 40),
    email: cleanStr(input.email, 150),
    address: cleanStr(input.address, 200),
    city: cleanStr(input.city, 100),
    state: cleanStr(input.state, 100),
    zip: cleanStr(input.zip, 20),
    notes: cleanStr(input.notes, 2000),
  };

  if (id !== undefined) {
    const idx = db.staff.findIndex((s) => s.id === id);
    if (idx === -1) throw new Error('Staff member not found.');
    db.staff[idx] = record;
  } else {
    db.staff.push(record);
  }
  writeDb(db);
  return record;
}

export function deleteStaff(id: number): void {
  const db = loadDb();
  const idx = db.staff.findIndex((s) => s.id === id);
  if (idx === -1) throw new Error('Staff member not found.');
  db.staff.splice(idx, 1);
  writeDb(db);
}

// Services
export function upsertService(input: Record<string, unknown>, id?: number): ServiceItem {
  const db = loadDb();
  const name = cleanStr(input.name, 120);
  if (!name) throw new Error('Service name is required.');

  const record: ServiceItem = {
    id: id ?? nextId(db.services),
    name,
    description: cleanStr(input.description, 500),
    duration: cleanStr(input.duration, 20) || '00:30',
    cost: cleanNum(input.cost, 0),
    price: cleanNum(input.price, 0),
  };

  if (id !== undefined) {
    const idx = db.services.findIndex((s) => s.id === id);
    if (idx === -1) throw new Error('Service not found.');
    db.services[idx] = record;
  } else {
    db.services.push(record);
  }
  writeDb(db);
  return record;
}

export function deleteService(id: number): void {
  const db = loadDb();
  const idx = db.services.findIndex((s) => s.id === id);
  if (idx === -1) throw new Error('Service not found.');
  db.services.splice(idx, 1);
  writeDb(db);
}

// Appointments
export function upsertAppointment(input: Record<string, unknown>, id?: number): Appointment {
  const db = loadDb();
  const patientId = Number(input.patientId);
  const date = cleanStr(input.date, 20);
  const startTime = cleanStr(input.startTime, 20);
  const staffName = cleanStr(input.staffName, 120);

  if (!Number.isInteger(patientId) || patientId <= 0) {
    throw new Error('Valid patient selection is required.');
  }
  if (!date || !startTime || !staffName) {
    throw new Error('Date, start time, and clinician are required.');
  }

  const patient = db.patients.find((p) => p.id === patientId);
  const patientName = patient
    ? `${patient.lastName}, ${patient.firstName}`
    : cleanStr(input.patientName, 120) || 'Unknown Patient';

  const record: Appointment = {
    id: id ?? nextId(db.appointments),
    patientId,
    patientName,
    date,
    startTime,
    duration: cleanStr(input.duration, 20) || '01:00',
    staffName,
    serviceName: cleanStr(input.serviceName, 120),
    visitReason: cleanStr(input.visitReason, 200),
    doctorNotes: cleanStr(input.doctorNotes, 2000),
  };

  if (id !== undefined) {
    const idx = db.appointments.findIndex((a) => a.id === id);
    if (idx === -1) throw new Error('Appointment not found.');
    db.appointments[idx] = record;
  } else {
    db.appointments.push(record);
  }
  writeDb(db);
  return record;
}

export function deleteAppointment(id: number): void {
  const db = loadDb();
  const idx = db.appointments.findIndex((a) => a.id === id);
  if (idx === -1) throw new Error('Appointment not found.');
  db.appointments.splice(idx, 1);
  writeDb(db);
}

// Invoices
function sanitizeLineItems(raw: unknown): InvoiceLineItem[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((row): row is Record<string, unknown> => Boolean(row && typeof row === 'object'))
    .map((row, idx) => ({
      id: cleanStr(row.id, 60) || `item-${Date.now()}-${idx + 1}`,
      itemName: cleanStr(row.itemName, 120) || 'Service',
      description: cleanStr(row.description, 300),
      qty: Math.max(1, Math.round(cleanNum(row.qty, 1))),
      unitPrice: cleanNum(row.unitPrice, 0),
    }));
}

export function upsertInvoice(input: Record<string, unknown>, id?: number): Invoice {
  const db = loadDb();
  const patientId = Number(input.patientId);
  const date = cleanStr(input.date, 20);
  if (!Number.isInteger(patientId) || patientId <= 0 || !date) {
    throw new Error('Patient and invoice date are required.');
  }

  const patient = db.patients.find((p) => p.id === patientId);
  const patientName = patient
    ? `${patient.lastName}, ${patient.firstName}`
    : cleanStr(input.patientName, 120) || 'Unknown Patient';

  const items = sanitizeLineItems(input.items);
  const itemsSum = items.reduce((acc, item) => acc + item.qty * item.unitPrice, 0);
  const providedTotal = cleanNum(input.total, 0);
  const total =
    items.length > 0 && input.useItemsSum !== false
      ? Number(itemsSum.toFixed(2))
      : providedTotal > 0
        ? providedTotal
        : Number(itemsSum.toFixed(2));

  const payments = cleanNum(input.payments, 0);
  const balance = Math.max(0, Number((total - payments).toFixed(2)));
  const requestedStatus = cleanStr(input.status, 30) as InvoiceStatus;
  const status = computeInvoiceStatus(total, payments, requestedStatus);

  const apptRaw = input.appointmentId;
  const appointmentId =
    apptRaw !== null && apptRaw !== undefined && apptRaw !== '' && Number(apptRaw) > 0
      ? Number(apptRaw)
      : null;

  const record: Invoice = {
    id: id ?? nextId(db.invoices),
    appointmentId,
    date,
    patientId,
    patientName,
    staffName: cleanStr(input.staffName, 120),
    terms: cleanStr(input.terms, 50) || db.settings.defaultTerms,
    dueDate: cleanStr(input.dueDate, 20),
    payments,
    status,
    footer: cleanStr(input.footer, 300) || 'Thank You',
    total,
    balance,
    items,
  };

  if (id !== undefined) {
    const idx = db.invoices.findIndex((inv) => inv.id === id);
    if (idx === -1) throw new Error('Invoice not found.');
    db.invoices[idx] = record;
  } else {
    db.invoices.push(record);
  }
  writeDb(db);
  return record;
}

export function recordInvoicePayment(id: number, amount: number): Invoice {
  const db = loadDb();
  const idx = db.invoices.findIndex((inv) => inv.id === id);
  if (idx === -1) throw new Error('Invoice not found.');
  if (!Number.isFinite(amount) || amount <= 0) {
    throw new Error('Payment amount must be greater than zero.');
  }

  const current = db.invoices[idx];
  const payments = Number((current.payments + amount).toFixed(2));
  const balance = Math.max(0, Number((current.total - payments).toFixed(2)));
  const status = computeInvoiceStatus(current.total, payments, current.status);

  const updated: Invoice = {
    ...current,
    payments,
    balance,
    status,
  };
  db.invoices[idx] = updated;
  writeDb(db);
  return updated;
}

export function deleteInvoice(id: number): void {
  const db = loadDb();
  const idx = db.invoices.findIndex((inv) => inv.id === id);
  if (idx === -1) throw new Error('Invoice not found.');
  db.invoices.splice(idx, 1);
  writeDb(db);
}

// Settings
export function updateSettings(input: Record<string, unknown>): ClinicSettings {
  const db = loadDb();
  const allowedCurrencies = ['₦', '$', '£', '€'];
  const currency = cleanStr(input.currencySymbol, 5);
  const next: ClinicSettings = {
    clinicName: cleanStr(input.clinicName, 120) || defaultSettings.clinicName,
    clinicPhone: cleanStr(input.clinicPhone, 40),
    clinicEmail: cleanStr(input.clinicEmail, 150),
    clinicAddress: cleanStr(input.clinicAddress, 250),
    currencySymbol: allowedCurrencies.includes(currency) ? currency : db.settings.currencySymbol,
    defaultTerms: cleanStr(input.defaultTerms, 50) || defaultSettings.defaultTerms,
  };
  db.settings = next;
  writeDb(db);
  return next;
}
