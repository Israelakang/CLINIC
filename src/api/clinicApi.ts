import type {
  Appointment,
  ClinicDatabase,
  ClinicSettings,
  Invoice,
  Patient,
  ServiceItem,
  StaffMember,
} from '../types/clinic';
import { isValidClinicDatabase } from '../data/clinicLogic';
import { localClinicStore } from '../data/localStore';

type BackendMode = 'unknown' | 'api' | 'local';
let backendMode: BackendMode = 'unknown';

async function requestApi<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  });

  const contentType = res.headers.get('content-type') || '';
  if (!contentType.includes('application/json')) {
    throw new Error('NON_JSON_RESPONSE');
  }

  const data = await res.json();
  if (!res.ok) {
    throw new Error((data as { error?: string }).error || `Request failed (${res.status})`);
  }
  return data as T;
}

async function runWithFallback<T>(
  apiCall: () => Promise<T>,
  localCall: () => T
): Promise<T> {
  if (backendMode === 'local') {
    return localCall();
  }
  try {
    const result = await apiCall();
    backendMode = 'api';
    return result;
  } catch (err) {
    // When deployed to static hosts (e.g. Cloudflare Workers/Pages SPA fallback),
    // /api/* returns HTML (NON_JSON_RESPONSE) or 404/network error.
    // Switch seamlessly to browser localStorage persistence so the app stays 100% functional.
    if (
      backendMode === 'unknown' ||
      (err instanceof Error &&
        (err.message === 'NON_JSON_RESPONSE' || err.name === 'TypeError'))
    ) {
      backendMode = 'local';
      return localCall();
    }
    throw err;
  }
}

export const clinicApi = {
  getDatabase: async (): Promise<ClinicDatabase> => {
    if (backendMode === 'local') {
      return localClinicStore.getDatabase();
    }
    try {
      const data = await requestApi<unknown>('/api/clinic');
      if (!isValidClinicDatabase(data)) {
        backendMode = 'local';
        return localClinicStore.getDatabase();
      }
      backendMode = 'api';
      return data;
    } catch {
      backendMode = 'local';
      return localClinicStore.getDatabase();
    }
  },

  createPatient: (payload: Omit<Patient, 'id'>) =>
    runWithFallback(
      () =>
        requestApi<Patient>('/api/patients', {
          method: 'POST',
          body: JSON.stringify(payload),
        }),
      () => localClinicStore.createPatient(payload)
    ),

  updatePatient: (id: number, payload: Omit<Patient, 'id'>) =>
    runWithFallback(
      () =>
        requestApi<Patient>(`/api/patients/${id}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        }),
      () => localClinicStore.updatePatient(id, payload)
    ),

  deletePatient: (id: number) =>
    runWithFallback(
      () => requestApi<{ ok: boolean }>(`/api/patients/${id}`, { method: 'DELETE' }),
      () => localClinicStore.deletePatient(id)
    ),

  createStaff: (payload: Omit<StaffMember, 'id'>) =>
    runWithFallback(
      () =>
        requestApi<StaffMember>('/api/staff', {
          method: 'POST',
          body: JSON.stringify(payload),
        }),
      () => localClinicStore.createStaff(payload)
    ),

  updateStaff: (id: number, payload: Omit<StaffMember, 'id'>) =>
    runWithFallback(
      () =>
        requestApi<StaffMember>(`/api/staff/${id}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        }),
      () => localClinicStore.updateStaff(id, payload)
    ),

  deleteStaff: (id: number) =>
    runWithFallback(
      () => requestApi<{ ok: boolean }>(`/api/staff/${id}`, { method: 'DELETE' }),
      () => localClinicStore.deleteStaff(id)
    ),

  createService: (payload: Omit<ServiceItem, 'id'>) =>
    runWithFallback(
      () =>
        requestApi<ServiceItem>('/api/services', {
          method: 'POST',
          body: JSON.stringify(payload),
        }),
      () => localClinicStore.createService(payload)
    ),

  updateService: (id: number, payload: Omit<ServiceItem, 'id'>) =>
    runWithFallback(
      () =>
        requestApi<ServiceItem>(`/api/services/${id}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        }),
      () => localClinicStore.updateService(id, payload)
    ),

  deleteService: (id: number) =>
    runWithFallback(
      () => requestApi<{ ok: boolean }>(`/api/services/${id}`, { method: 'DELETE' }),
      () => localClinicStore.deleteService(id)
    ),

  createAppointment: (payload: Omit<Appointment, 'id' | 'patientName'>) =>
    runWithFallback(
      () =>
        requestApi<Appointment>('/api/appointments', {
          method: 'POST',
          body: JSON.stringify(payload),
        }),
      () => localClinicStore.createAppointment(payload)
    ),

  updateAppointment: (id: number, payload: Omit<Appointment, 'id' | 'patientName'>) =>
    runWithFallback(
      () =>
        requestApi<Appointment>(`/api/appointments/${id}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        }),
      () => localClinicStore.updateAppointment(id, payload)
    ),

  deleteAppointment: (id: number) =>
    runWithFallback(
      () => requestApi<{ ok: boolean }>(`/api/appointments/${id}`, { method: 'DELETE' }),
      () => localClinicStore.deleteAppointment(id)
    ),

  createInvoice: (
    payload: Omit<Invoice, 'id' | 'patientName' | 'balance'> & { useItemsSum?: boolean }
  ) =>
    runWithFallback(
      () =>
        requestApi<Invoice>('/api/invoices', {
          method: 'POST',
          body: JSON.stringify(payload),
        }),
      () => localClinicStore.createInvoice(payload)
    ),

  updateInvoice: (
    id: number,
    payload: Omit<Invoice, 'id' | 'patientName' | 'balance'> & { useItemsSum?: boolean }
  ) =>
    runWithFallback(
      () =>
        requestApi<Invoice>(`/api/invoices/${id}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        }),
      () => localClinicStore.updateInvoice(id, payload)
    ),

  recordPayment: (id: number, amount: number) =>
    runWithFallback(
      () =>
        requestApi<Invoice>(`/api/invoices/${id}/payments`, {
          method: 'POST',
          body: JSON.stringify({ amount }),
        }),
      () => localClinicStore.recordPayment(id, amount)
    ),

  deleteInvoice: (id: number) =>
    runWithFallback(
      () => requestApi<{ ok: boolean }>(`/api/invoices/${id}`, { method: 'DELETE' }),
      () => localClinicStore.deleteInvoice(id)
    ),

  updateSettings: (payload: ClinicSettings) =>
    runWithFallback(
      () =>
        requestApi<ClinicSettings>('/api/settings', {
          method: 'PUT',
          body: JSON.stringify(payload),
        }),
      () => localClinicStore.updateSettings(payload)
    ),

  importBackup: (payload: unknown) =>
    runWithFallback(
      () =>
        requestApi<ClinicDatabase>('/api/import', {
          method: 'POST',
          body: JSON.stringify(payload),
        }),
      () => localClinicStore.importBackup(payload)
    ),

  resetWorkbook: () =>
    runWithFallback(
      () => requestApi<ClinicDatabase>('/api/reset', { method: 'POST' }),
      () => localClinicStore.resetWorkbook()
    ),
};
