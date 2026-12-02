import React, { useMemo, useState } from 'react';
import { CalendarPlus, Eye, FilePlus, Pencil, Plus, Search, Trash2 } from 'lucide-react';
import type { Appointment, Invoice, Patient } from '../types/clinic';
import { formatDate, formatMoney, formatPhone, patientDisplayName } from '../utils/format';
import { Modal } from './Modal';
import { ConfirmModal } from './ConfirmModal';

interface PatientsViewProps {
  patients: Patient[];
  appointments: Appointment[];
  invoices: Invoice[];
  currencySymbol: string;
  onSave: (payload: Omit<Patient, 'id'>, editId?: number) => Promise<void>;
  onDelete: (id: number) => Promise<void>;
  onBookForPatient: (patientId: number) => void;
  onCreateInvoiceForPatient: (patientId: number) => void;
  externalCreateTrigger?: number;
  onConsumeCreateTrigger?: () => void;
}

const emptyPatient = (): Omit<Patient, 'id'> => ({
  firstName: '',
  lastName: '',
  type: '',
  phone: '',
  email: '',
  address: '',
  city: '',
  state: '',
  zip: '',
  startDate: new Date().toISOString().slice(0, 10),
  birthDate: '',
  notes: '',
});

export function PatientsView({
  patients,
  appointments,
  invoices,
  currencySymbol,
  onSave,
  onDelete,
  onBookForPatient,
  onCreateInvoiceForPatient,
  externalCreateTrigger,
  onConsumeCreateTrigger,
}: PatientsViewProps) {
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<string>('all');
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Patient | null>(null);
  const [form, setForm] = useState<Omit<Patient, 'id'>>(emptyPatient());
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const [detailPatient, setDetailPatient] = useState<Patient | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Patient | null>(null);
  const [deleting, setDeleting] = useState(false);

  const patientTypes = useMemo(() => {
    const set = new Set<string>();
    patients.forEach((p) => {
      if (p.type) set.add(p.type);
    });
    return Array.from(set);
  }, [patients]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return patients.filter((p) => {
      if (typeFilter !== 'all' && (p.type || 'Standard') !== typeFilter) return false;
      if (!q) return true;
      return [
        p.id,
        p.firstName,
        p.lastName,
        p.email,
        p.phone,
        p.city,
        p.state,
        p.type,
      ]
        .join(' ')
        .toLowerCase()
        .includes(q);
    });
  }, [patients, search, typeFilter]);

  const openCreate = () => {
    setEditing(null);
    setForm(emptyPatient());
    setError('');
    setFormOpen(true);
  };

  React.useEffect(() => {
    if (externalCreateTrigger && externalCreateTrigger > 0) {
      openCreate();
      onConsumeCreateTrigger?.();
    }
  }, [externalCreateTrigger]);

  const openEdit = (p: Patient) => {
    setEditing(p);
    setForm({
      firstName: p.firstName,
      lastName: p.lastName,
      type: p.type,
      phone: p.phone,
      email: p.email,
      address: p.address,
      city: p.city,
      state: p.state,
      zip: p.zip,
      startDate: p.startDate,
      birthDate: p.birthDate,
      notes: p.notes,
    });
    setError('');
    setFormOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    try {
      await onSave(form, editing?.id);
      setFormOpen(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save patient.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await onDelete(deleteTarget.id);
      if (detailPatient?.id === deleteTarget.id) setDetailPatient(null);
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  };

  const detailAppointments = useMemo(() => {
    if (!detailPatient) return [];
    return appointments
      .filter((a) => a.patientId === detailPatient.id)
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [detailPatient, appointments]);

  const detailInvoices = useMemo(() => {
    if (!detailPatient) return [];
    return invoices
      .filter((inv) => inv.patientId === detailPatient.id)
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [detailPatient, invoices]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Patients</h1>
          <p className="mt-1 text-sm text-slate-500">
            Maintain patient demographics, clinical notes, visit history, and billing records.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-2 rounded-lg bg-blue-700 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-blue-800 whitespace-nowrap shrink-0"
        >
          <Plus className="h-4 w-4" />
          <span>Add Patient</span>
        </button>
      </div>

      {/* Filter Toolbar */}
      <section className="rounded-xl border border-slate-200 bg-white">
        <div className="flex flex-col gap-3 border-b border-slate-200 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative flex-1 max-w-md">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by name, phone, email, or city..."
              className="w-full rounded-lg border border-slate-200 bg-white py-2 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none"
            />
          </div>

          <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1">
            <button
              type="button"
              onClick={() => setTypeFilter('all')}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                typeFilter === 'all'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              All ({patients.length})
            </button>
            {patientTypes.map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setTypeFilter(t)}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                  typeFilter === t
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {t}
              </button>
            ))}
          </div>
        </div>

        {/* Patients Table */}
        <div className="overflow-x-auto">
          <table className="w-full min-w-[780px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-500">
                <th className="px-5 py-3">ID</th>
                <th className="px-4 py-3">Patient Name</th>
                <th className="px-4 py-3">Type</th>
                <th className="px-4 py-3">Phone</th>
                <th className="px-4 py-3">Email</th>
                <th className="px-4 py-3">Location</th>
                <th className="px-4 py-3 text-right">Visits</th>
                <th className="px-5 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-5 py-12 text-center text-sm text-slate-500">
                    No matching patients found.
                  </td>
                </tr>
              ) : (
                filtered.map((p) => {
                  const visitCount = appointments.filter((a) => a.patientId === p.id).length;
                  return (
                    <tr key={p.id} className="transition-colors hover:bg-slate-50">
                      <td className="px-5 py-3 font-mono text-xs tabular-nums text-slate-500">
                        #{p.id}
                      </td>
                      <td className="px-4 py-3">
                        <button
                          type="button"
                          onClick={() => setDetailPatient(p)}
                          className="font-semibold text-slate-900 hover:text-blue-700 text-left"
                        >
                          {patientDisplayName(p)}
                        </button>
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-600">{p.type || 'Standard'}</td>
                      <td className="px-4 py-3 font-mono text-xs tabular-nums text-slate-600">
                        {formatPhone(p.phone)}
                      </td>
                      <td className="px-4 py-3 text-slate-600">{p.email || '—'}</td>
                      <td className="px-4 py-3 text-slate-600">
                        {[p.city, p.state].filter(Boolean).join(', ') || '—'}
                      </td>
                      <td className="px-4 py-3 text-right font-mono text-xs tabular-nums text-slate-700">
                        {visitCount}
                      </td>
                      <td className="px-5 py-3">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => setDetailPatient(p)}
                            title="View patient record"
                            className="inline-flex h-8 items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                          >
                            <Eye className="h-3.5 w-3.5" />
                            <span>Profile</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => openEdit(p)}
                            title="Edit patient"
                            className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(p)}
                            title="Delete patient"
                            className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-slate-200 bg-white text-red-600 hover:bg-red-50"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Patient Profile Modal */}
      <Modal
        open={Boolean(detailPatient)}
        onClose={() => setDetailPatient(null)}
        title={detailPatient ? patientDisplayName(detailPatient) : 'Patient Profile'}
        subtitle={
          detailPatient
            ? `Patient #${detailPatient.id} · ${detailPatient.type || 'Standard Patient'}`
            : undefined
        }
        maxWidth="max-w-3xl"
      >
        {detailPatient && (
          <div className="space-y-6">
            {/* Quick Profile Actions */}
            <div className="flex flex-wrap items-center gap-2.5 border-b border-slate-200 pb-4">
              <button
                type="button"
                onClick={() => {
                  const pid = detailPatient.id;
                  setDetailPatient(null);
                  onBookForPatient(pid);
                }}
                className="inline-flex items-center gap-2 rounded-lg bg-blue-700 px-3.5 py-2 text-sm font-semibold text-white hover:bg-blue-800"
              >
                <CalendarPlus className="h-4 w-4" />
                <span>Book Appointment</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  const pid = detailPatient.id;
                  setDetailPatient(null);
                  onCreateInvoiceForPatient(pid);
                }}
                className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                <FilePlus className="h-4 w-4" />
                <span>Create Invoice</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  const target = detailPatient;
                  setDetailPatient(null);
                  openEdit(target);
                }}
                className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                <Pencil className="h-4 w-4" />
                <span>Edit Details</span>
              </button>
            </div>

            {/* Demographics Grid */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 text-sm">
              <div>
                <div className="text-xs font-medium text-slate-500">Phone</div>
                <div className="mt-0.5 font-mono text-slate-900">
                  {formatPhone(detailPatient.phone)}
                </div>
              </div>
              <div>
                <div className="text-xs font-medium text-slate-500">Email</div>
                <div className="mt-0.5 text-slate-900">{detailPatient.email || '—'}</div>
              </div>
              <div>
                <div className="text-xs font-medium text-slate-500">Address</div>
                <div className="mt-0.5 text-slate-900">
                  {[
                    detailPatient.address,
                    detailPatient.city,
                    detailPatient.state,
                    detailPatient.zip,
                  ]
                    .filter(Boolean)
                    .join(', ') || '—'}
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <div className="text-xs font-medium text-slate-500">Birth Date</div>
                  <div className="mt-0.5 font-mono text-xs text-slate-900">
                    {formatDate(detailPatient.birthDate)}
                  </div>
                </div>
                <div>
                  <div className="text-xs font-medium text-slate-500">Start Date</div>
                  <div className="mt-0.5 font-mono text-xs text-slate-900">
                    {formatDate(detailPatient.startDate)}
                  </div>
                </div>
              </div>
              {detailPatient.notes && (
                <div className="sm:col-span-2">
                  <div className="text-xs font-medium text-slate-500">Clinical Notes</div>
                  <div className="mt-1 rounded-lg border border-slate-200 bg-slate-50 p-3 text-slate-700">
                    {detailPatient.notes}
                  </div>
                </div>
              )}
            </div>

            {/* Visit History */}
            <div>
              <h3 className="text-sm font-semibold text-slate-900">
                Appointment History ({detailAppointments.length})
              </h3>
              {detailAppointments.length === 0 ? (
                <p className="mt-2 text-xs text-slate-500">No appointments recorded for this patient.</p>
              ) : (
                <div className="mt-2 max-h-48 overflow-y-auto rounded-lg border border-slate-200 divide-y divide-slate-100">
                  {detailAppointments.map((a) => (
                    <div key={a.id} className="flex items-center justify-between px-3.5 py-2.5 text-xs">
                      <div>
                        <span className="font-medium text-slate-900">
                          {a.serviceName || 'Visit'}
                        </span>
                        <span className="mx-1.5 text-slate-300">·</span>
                        <span className="text-slate-600">{a.staffName}</span>
                        {a.visitReason && (
                          <>
                            <span className="mx-1.5 text-slate-300">·</span>
                            <span className="text-slate-500">{a.visitReason}</span>
                          </>
                        )}
                      </div>
                      <span className="font-mono tabular-nums text-slate-600">
                        {formatDate(a.date)} {a.startTime}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Billing History */}
            <div>
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-slate-900">
                  Invoices & Balances ({detailInvoices.length})
                </h3>
                <span className="font-mono text-xs font-semibold tabular-nums text-slate-700">
                  Outstanding:{' '}
                  {formatMoney(
                    detailInvoices.reduce((s, i) => s + i.balance, 0),
                    currencySymbol
                  )}
                </span>
              </div>
              {detailInvoices.length === 0 ? (
                <p className="mt-2 text-xs text-slate-500">No invoices billed to this patient.</p>
              ) : (
                <div className="mt-2 max-h-48 overflow-y-auto rounded-lg border border-slate-200 divide-y divide-slate-100">
                  {detailInvoices.map((inv) => (
                    <div key={inv.id} className="flex items-center justify-between px-3.5 py-2.5 text-xs">
                      <div>
                        <span className="font-mono font-semibold text-slate-900">#{inv.id}</span>
                        <span className="mx-1.5 text-slate-300">·</span>
                        <span className="text-slate-600">{formatDate(inv.date)}</span>
                        <span className="mx-1.5 text-slate-300">·</span>
                        <span
                          className={
                            inv.status === 'Fully Paid'
                              ? 'font-medium text-emerald-700'
                              : inv.status === 'Part. Paid'
                                ? 'font-medium text-amber-700'
                                : 'font-medium text-red-700'
                          }
                        >
                          {inv.status}
                        </span>
                      </div>
                      <div className="font-mono tabular-nums text-slate-700">
                        Total {formatMoney(inv.total, currencySymbol)} · Bal{' '}
                        {formatMoney(inv.balance, currencySymbol)}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </Modal>

      {/* Add/Edit Patient Modal */}
      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={editing ? `Edit Patient #${editing.id}` : 'Add New Patient'}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                First Name *
              </label>
              <input
                required
                value={form.firstName}
                onChange={(e) => setForm({ ...form, firstName: e.target.value })}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Last Name *
              </label>
              <input
                required
                value={form.lastName}
                onChange={(e) => setForm({ ...form, lastName: e.target.value })}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Patient Type</label>
              <select
                value={form.type}
                onChange={(e) => setForm({ ...form, type: e.target.value })}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
              >
                <option value="">Standard</option>
                <option value="Referral">Referral</option>
                <option value="Walk-In">Walk-In</option>
                <option value="Insurance">Insurance</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Phone</label>
              <input
                type="tel"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Email</label>
              <input
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Birth Date</label>
              <input
                type="date"
                value={form.birthDate}
                onChange={(e) => setForm({ ...form, birthDate: e.target.value })}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-semibold text-slate-700">Address</label>
              <input
                value={form.address}
                onChange={(e) => setForm({ ...form, address: e.target.value })}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">City</label>
              <input
                value={form.city}
                onChange={(e) => setForm({ ...form, city: e.target.value })}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">State</label>
                <input
                  value={form.state}
                  onChange={(e) => setForm({ ...form, state: e.target.value })}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">ZIP</label>
                <input
                  value={form.zip}
                  onChange={(e) => setForm({ ...form, zip: e.target.value })}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
                />
              </div>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Start Date</label>
              <input
                type="date"
                value={form.startDate}
                onChange={(e) => setForm({ ...form, startDate: e.target.value })}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Clinical Notes
              </label>
              <textarea
                rows={3}
                value={form.notes}
                onChange={(e) => setForm({ ...form, notes: e.target.value })}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 border-t border-slate-200 pt-4">
            <button
              type="button"
              onClick={() => setFormOpen(false)}
              className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-lg bg-blue-700 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-800 disabled:opacity-60"
            >
              {submitting ? 'Saving...' : 'Save Patient'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete Patient Record"
        message={
          deleteTarget
            ? `Are you sure you want to delete ${patientDisplayName(deleteTarget)}? Existing historical appointments or invoices will remain preserved.`
            : ''
        }
        confirmLabel="Delete Patient"
        destructive
        busy={deleting}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
