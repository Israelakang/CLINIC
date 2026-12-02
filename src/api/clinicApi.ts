import type {
  Appointment,
  ClinicDatabase,
  ClinicSettings,
  Invoice,
  Patient,
  ServiceItem,
  StaffMember,
} from '../types/clinic';

async function request<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error((data as { error?: string }).error || `Request failed (${res.status})`);
  }
  return data as T;
}

export const clinicApi = {
  getDatabase: () => request<ClinicDatabase>('/api/clinic'),

  createPatient: (payload: Omit<Patient, 'id'>) =>
    request<Patient>('/api/patients', { method: 'POST', body: JSON.stringify(payload) }),
  updatePatient: (id: number, payload: Omit<Patient, 'id'>) =>
    request<Patient>(`/api/patients/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),
  deletePatient: (id: number) =>
    request<{ ok: boolean }>(`/api/patients/${id}`, { method: 'DELETE' }),

  createStaff: (payload: Omit<StaffMember, 'id'>) =>
    request<StaffMember>('/api/staff', { method: 'POST', body: JSON.stringify(payload) }),
  updateStaff: (id: number, payload: Omit<StaffMember, 'id'>) =>
    request<StaffMember>(`/api/staff/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),
  deleteStaff: (id: number) =>
    request<{ ok: boolean }>(`/api/staff/${id}`, { method: 'DELETE' }),

  createService: (payload: Omit<ServiceItem, 'id'>) =>
    request<ServiceItem>('/api/services', { method: 'POST', body: JSON.stringify(payload) }),
  updateService: (id: number, payload: Omit<ServiceItem, 'id'>) =>
    request<ServiceItem>(`/api/services/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),
  deleteService: (id: number) =>
    request<{ ok: boolean }>(`/api/services/${id}`, { method: 'DELETE' }),

  createAppointment: (payload: Omit<Appointment, 'id' | 'patientName'>) =>
    request<Appointment>('/api/appointments', { method: 'POST', body: JSON.stringify(payload) }),
  updateAppointment: (id: number, payload: Omit<Appointment, 'id' | 'patientName'>) =>
    request<Appointment>(`/api/appointments/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),
  deleteAppointment: (id: number) =>
    request<{ ok: boolean }>(`/api/appointments/${id}`, { method: 'DELETE' }),

  createInvoice: (payload: Omit<Invoice, 'id' | 'patientName' | 'balance'> & { useItemsSum?: boolean }) =>
    request<Invoice>('/api/invoices', { method: 'POST', body: JSON.stringify(payload) }),
  updateInvoice: (id: number, payload: Omit<Invoice, 'id' | 'patientName' | 'balance'> & { useItemsSum?: boolean }) =>
    request<Invoice>(`/api/invoices/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),
  recordPayment: (id: number, amount: number) =>
    request<Invoice>(`/api/invoices/${id}/payments`, { method: 'POST', body: JSON.stringify({ amount }) }),
  deleteInvoice: (id: number) =>
    request<{ ok: boolean }>(`/api/invoices/${id}`, { method: 'DELETE' }),

  updateSettings: (payload: ClinicSettings) =>
    request<ClinicSettings>('/api/settings', { method: 'PUT', body: JSON.stringify(payload) }),
  importBackup: (payload: unknown) =>
    request<ClinicDatabase>('/api/import', { method: 'POST', body: JSON.stringify(payload) }),
  resetWorkbook: () =>
    request<ClinicDatabase>('/api/reset', { method: 'POST' }),
};
