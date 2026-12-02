import React, { useMemo, useState } from 'react';
import {
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
  FilePlus,
  List,
  Pencil,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import type { Appointment, Patient, ServiceItem, StaffMember } from '../types/clinic';
import { formatDate, patientDisplayName } from '../utils/format';
import { Modal } from './Modal';
import { ConfirmModal } from './ConfirmModal';

interface AppointmentsViewProps {
  appointments: Appointment[];
  patients: Patient[];
  staff: StaffMember[];
  services: ServiceItem[];
  onSave: (payload: Omit<Appointment, 'id' | 'patientName'>, editId?: number) => Promise<void>;
  onDelete: (id: number) => Promise<void>;
  onGenerateInvoice: (appt: Appointment) => void;
  initialEditAppointment?: Appointment | null;
  onClearInitialEdit?: () => void;
  initialCreateForPatientId?: number | null;
  onClearInitialPatient?: () => void;
  externalCreateTrigger?: number;
  onConsumeCreateTrigger?: () => void;
}

export function AppointmentsView({
  appointments,
  patients,
  staff,
  services,
  onSave,
  onDelete,
  onGenerateInvoice,
  initialEditAppointment,
  onClearInitialEdit,
  initialCreateForPatientId,
  onClearInitialPatient,
  externalCreateTrigger,
  onConsumeCreateTrigger,
}: AppointmentsViewProps) {
  const [viewMode, setViewMode] = useState<'list' | 'calendar'>('list');
  const [search, setSearch] = useState('');
  const [dateFilter, setDateFilter] = useState('');
  const [staffFilter, setStaffFilter] = useState('all');

  // Default calendar month to July 2022 if appointments are in that month, else current month
  const defaultMonth = useMemo(() => {
    const today = new Date();
    const todayPrefix = today.toISOString().slice(0, 7);
    if (appointments.some((a) => a.date.startsWith(todayPrefix))) return todayPrefix;
    if (appointments.length > 0) {
      const sorted = [...appointments].sort((a, b) => b.date.localeCompare(a.date));
      return sorted[0].date.slice(0, 7);
    }
    return todayPrefix;
  }, [appointments]);

  const [calendarMonth, setCalendarMonth] = useState(defaultMonth);

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Appointment | null>(null);
  const [form, setForm] = useState({
    patientId: patients[0]?.id ?? 0,
    date: new Date().toISOString().slice(0, 10),
    startTime: '09:00',
    duration: '01:00',
    staffName: staff[0]?.name ?? '',
    serviceName: services[0]?.name ?? '',
    visitReason: '',
    doctorNotes: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const [deleteTarget, setDeleteTarget] = useState<Appointment | null>(null);
  const [deleting, setDeleting] = useState(false);

  // Sync external triggers
  React.useEffect(() => {
    if (initialEditAppointment) {
      openEdit(initialEditAppointment);
      onClearInitialEdit?.();
    }
  }, [initialEditAppointment]);

  React.useEffect(() => {
    if (externalCreateTrigger && externalCreateTrigger > 0) {
      openCreate();
      onConsumeCreateTrigger?.();
    }
  }, [externalCreateTrigger]);

  React.useEffect(() => {
    if (initialCreateForPatientId) {
      setEditing(null);
      setForm({
        patientId: initialCreateForPatientId,
        date: new Date().toISOString().slice(0, 10),
        startTime: '09:00',
        duration: services[0]?.duration ?? '01:00',
        staffName: staff[0]?.name ?? '',
        serviceName: services[0]?.name ?? '',
        visitReason: '',
        doctorNotes: '',
      });
      setError('');
      setFormOpen(true);
      onClearInitialPatient?.();
    }
  }, [initialCreateForPatientId]);

  const patientMap = useMemo(() => new Map(patients.map((p) => [p.id, p])), [patients]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return [...appointments]
      .filter((a) => {
        if (dateFilter && a.date.slice(0, 10) !== dateFilter) return false;
        if (staffFilter !== 'all' && a.staffName !== staffFilter) return false;
        if (!q) return true;
        const p = patientMap.get(a.patientId);
        const pName = p ? patientDisplayName(p) : a.patientName;
        return [a.id, pName, a.staffName, a.serviceName, a.visitReason, a.doctorNotes]
          .join(' ')
          .toLowerCase()
          .includes(q);
      })
      .sort((a, b) => `${b.date}T${b.startTime}`.localeCompare(`${a.date}T${a.startTime}`));
  }, [appointments, search, dateFilter, staffFilter, patientMap]);

  const openCreate = (presetDate?: string) => {
    setEditing(null);
    setForm({
      patientId: patients[0]?.id ?? 0,
      date: presetDate || new Date().toISOString().slice(0, 10),
      startTime: '09:00',
      duration: services[0]?.duration ?? '01:00',
      staffName: staff[0]?.name ?? '',
      serviceName: services[0]?.name ?? '',
      visitReason: '',
      doctorNotes: '',
    });
    setError('');
    setFormOpen(true);
  };

  function openEdit(a: Appointment) {
    setEditing(a);
    setForm({
      patientId: a.patientId,
      date: a.date.slice(0, 10),
      startTime: a.startTime,
      duration: a.duration || '01:00',
      staffName: a.staffName,
      serviceName: a.serviceName,
      visitReason: a.visitReason,
      doctorNotes: a.doctorNotes,
    });
    setError('');
    setFormOpen(true);
  }

  const handleServiceChange = (serviceName: string) => {
    const found = services.find((s) => s.name === serviceName);
    setForm((prev) => ({
      ...prev,
      serviceName,
      duration: found?.duration || prev.duration,
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    try {
      await onSave(form, editing?.id);
      setFormOpen(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save appointment.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await onDelete(deleteTarget.id);
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  };

  // Calendar Grid Calculations
  const calendarDays = useMemo(() => {
    const [yearStr, monthStr] = calendarMonth.split('-');
    const year = Number(yearStr);
    const monthIndex = Number(monthStr) - 1;
    const firstDay = new Date(year, monthIndex, 1);
    const startWeekday = firstDay.getDay();
    const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
    const cells: Array<{ date: string | null; dayNum: number | null }> = [];
    for (let i = 0; i < startWeekday; i++) {
      cells.push({ date: null, dayNum: null });
    }
    for (let d = 1; d <= daysInMonth; d++) {
      const dd = String(d).padStart(2, '0');
      cells.push({ date: `${yearStr}-${monthStr}-${dd}`, dayNum: d });
    }
    while (cells.length % 7 !== 0) {
      cells.push({ date: null, dayNum: null });
    }
    return cells;
  }, [calendarMonth]);

  const appointmentsByDate = useMemo(() => {
    const map = new Map<string, Appointment[]>();
    filtered.forEach((a) => {
      const key = a.date.slice(0, 10);
      const list = map.get(key) ?? [];
      list.push(a);
      map.set(key, list);
    });
    map.forEach((list) => list.sort((a, b) => a.startTime.localeCompare(b.startTime)));
    return map;
  }, [filtered]);

  const shiftMonth = (delta: number) => {
    const [y, m] = calendarMonth.split('-').map(Number);
    const d = new Date(y, m - 1 + delta, 1);
    setCalendarMonth(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`);
  };

  const monthLabel = useMemo(() => {
    const [y, m] = calendarMonth.split('-').map(Number);
    return new Date(y, m - 1, 1).toLocaleDateString('en-US', {
      month: 'long',
      year: 'numeric',
    });
  }, [calendarMonth]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Appointments</h1>
          <p className="mt-1 text-sm text-slate-500">
            Schedule patient visits, assign clinicians, record consultation notes, and bill visits.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <div className="flex items-center gap-1 rounded-lg bg-slate-200/70 p-1">
            <button
              type="button"
              onClick={() => setViewMode('list')}
              className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                viewMode === 'list'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <List className="h-3.5 w-3.5" />
              <span>List</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('calendar')}
              className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                viewMode === 'calendar'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <CalendarIcon className="h-3.5 w-3.5" />
              <span>Calendar</span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => openCreate()}
            className="inline-flex items-center gap-2 rounded-lg bg-blue-700 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-blue-800 whitespace-nowrap shrink-0"
          >
            <Plus className="h-4 w-4" />
            <span>Book Appointment</span>
          </button>
        </div>
      </div>

      <section className="rounded-xl border border-slate-200 bg-white">
        {/* Toolbar */}
        <div className="flex flex-col gap-3 border-b border-slate-200 p-4 md:flex-row md:items-center">
          <div className="relative flex-1 max-w-sm">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search patient, clinician, reason..."
              className="w-full rounded-lg border border-slate-200 bg-white py-2 pl-9 pr-3 text-sm focus:border-blue-600 focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <select
              value={staffFilter}
              onChange={(e) => setStaffFilter(e.target.value)}
              className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 focus:border-blue-600 focus:outline-none"
            >
              <option value="all">All Clinicians</option>
              {staff.map((s) => (
                <option key={s.id} value={s.name}>
                  {s.name}
                </option>
              ))}
            </select>

            {viewMode === 'list' && (
              <div className="flex items-center gap-2">
                <input
                  type="date"
                  value={dateFilter}
                  onChange={(e) => setDateFilter(e.target.value)}
                  className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 focus:border-blue-600 focus:outline-none"
                />
                {dateFilter && (
                  <button
                    type="button"
                    onClick={() => setDateFilter('')}
                    className="rounded-lg border border-slate-200 px-2.5 py-2 text-xs font-medium text-slate-600 hover:bg-slate-50"
                  >
                    Clear date
                  </button>
                )}
              </div>
            )}
          </div>
        </div>

        {viewMode === 'list' ? (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[840px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-500">
                  <th className="px-5 py-3">ID</th>
                  <th className="px-4 py-3">Date & Time</th>
                  <th className="px-4 py-3">Patient</th>
                  <th className="px-4 py-3">Clinician</th>
                  <th className="px-4 py-3">Service</th>
                  <th className="px-4 py-3">Visit Reason</th>
                  <th className="px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-5 py-12 text-center text-sm text-slate-500">
                      No appointments match your current filter.
                    </td>
                  </tr>
                ) : (
                  filtered.map((a) => {
                    const patient = patientMap.get(a.patientId);
                    const pName = patient ? patientDisplayName(patient) : a.patientName;
                    return (
                      <tr key={a.id} className="transition-colors hover:bg-slate-50">
                        <td className="px-5 py-3 font-mono text-xs tabular-nums text-slate-500">
                          #{a.id}
                        </td>
                        <td className="px-4 py-3">
                          <div className="font-mono text-xs font-semibold tabular-nums text-slate-900">
                            {formatDate(a.date)}
                          </div>
                          <div className="font-mono text-xs tabular-nums text-slate-500">
                            {a.startTime} · {a.duration}
                          </div>
                        </td>
                        <td className="px-4 py-3 font-medium text-slate-900">{pName}</td>
                        <td className="px-4 py-3 text-slate-700">{a.staffName}</td>
                        <td className="px-4 py-3 text-slate-700">{a.serviceName || '—'}</td>
                        <td className="px-4 py-3 text-slate-600 max-w-[200px] truncate">
                          {a.visitReason || '—'}
                        </td>
                        <td className="px-5 py-3">
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => onGenerateInvoice(a)}
                              title="Create invoice from appointment"
                              className="inline-flex h-8 items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 text-xs font-medium text-blue-700 hover:bg-blue-50 whitespace-nowrap"
                            >
                              <FilePlus className="h-3.5 w-3.5" />
                              <span>Bill</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => openEdit(a)}
                              title="Edit appointment"
                              className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeleteTarget(a)}
                              title="Delete appointment"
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
        ) : (
          <div className="p-4">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-base font-semibold text-slate-900">{monthLabel}</h2>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => shiftMonth(-1)}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50"
                  aria-label="Previous month"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setCalendarMonth(new Date().toISOString().slice(0, 7))}
                  className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                >
                  Today
                </button>
                <button
                  type="button"
                  onClick={() => shiftMonth(1)}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50"
                  aria-label="Next month"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-7 border-t border-l border-slate-200 text-xs">
              {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((day) => (
                <div
                  key={day}
                  className="border-r border-b border-slate-200 bg-slate-50 px-2 py-2 text-center font-semibold text-slate-500"
                >
                  {day}
                </div>
              ))}
              {calendarDays.map((cell, idx) => {
                const dayAppts = cell.date ? appointmentsByDate.get(cell.date) ?? [] : [];
                return (
                  <div
                    key={idx}
                    className={`min-h-[110px] border-r border-b border-slate-200 p-1.5 ${
                      cell.date ? 'bg-white' : 'bg-slate-50/70'
                    }`}
                  >
                    {cell.date && (
                      <>
                        <div className="flex items-center justify-between px-1 pb-1">
                          <span className="font-mono text-xs font-semibold text-slate-700">
                            {cell.dayNum}
                          </span>
                          <button
                            type="button"
                            onClick={() => openCreate(cell.date!)}
                            title={`Book on ${cell.date}`}
                            className="rounded p-0.5 text-slate-400 hover:bg-slate-100 hover:text-blue-700"
                          >
                            <Plus className="h-3.5 w-3.5" />
                          </button>
                        </div>
                        <div className="space-y-1">
                          {dayAppts.slice(0, 3).map((a) => {
                            const p = patientMap.get(a.patientId);
                            return (
                              <button
                                key={a.id}
                                type="button"
                                onClick={() => openEdit(a)}
                                className="block w-full truncate rounded border border-blue-200 bg-blue-50 px-1.5 py-1 text-left text-[11px] font-medium text-blue-900 hover:bg-blue-100"
                              >
                                <span className="font-mono">{a.startTime}</span>{' '}
                                {p ? patientDisplayName(p) : a.patientName}
                              </button>
                            );
                          })}
                          {dayAppts.length > 3 && (
                            <button
                              type="button"
                              onClick={() => {
                                setDateFilter(cell.date!);
                                setViewMode('list');
                              }}
                              className="w-full text-left px-1 text-[11px] font-medium text-slate-500 hover:text-blue-700"
                            >
                              +{dayAppts.length - 3} more
                            </button>
                          )}
                        </div>
                      </>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </section>

      {/* Appointment Form Modal */}
      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={editing ? `Edit Appointment #${editing.id}` : 'Book Appointment'}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Patient *</label>
              <select
                required
                value={form.patientId}
                onChange={(e) => setForm({ ...form, patientId: Number(e.target.value) })}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
              >
                <option value="">Select patient...</option>
                {patients.map((p) => (
                  <option key={p.id} value={p.id}>
                    {patientDisplayName(p)}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Clinician *</label>
              <select
                required
                value={form.staffName}
                onChange={(e) => setForm({ ...form, staffName: e.target.value })}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
              >
                <option value="">Select clinician...</option>
                {staff.map((s) => (
                  <option key={s.id} value={s.name}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Date *</label>
              <input
                type="date"
                required
                value={form.date}
                onChange={(e) => setForm({ ...form, date: e.target.value })}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Start Time *
                </label>
                <input
                  type="time"
                  required
                  value={form.startTime}
                  onChange={(e) => setForm({ ...form, startTime: e.target.value })}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">Duration</label>
                <input
                  type="text"
                  placeholder="01:00"
                  value={form.duration}
                  onChange={(e) => setForm({ ...form, duration: e.target.value })}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Service</label>
              <select
                value={form.serviceName}
                onChange={(e) => handleServiceChange(e.target.value)}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
              >
                <option value="">Select service...</option>
                {services.map((srv) => (
                  <option key={srv.id} value={srv.name}>
                    {srv.name} ({srv.duration})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Visit Reason
              </label>
              <input
                type="text"
                value={form.visitReason}
                onChange={(e) => setForm({ ...form, visitReason: e.target.value })}
                placeholder="e.g. Follow-up, Back pain, Fever"
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Clinician Notes
              </label>
              <textarea
                rows={3}
                value={form.doctorNotes}
                onChange={(e) => setForm({ ...form, doctorNotes: e.target.value })}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
              />
            </div>
          </div>

          <div className="flex items-center justify-between border-t border-slate-200 pt-4">
            {editing ? (
              <button
                type="button"
                onClick={() => {
                  const target = editing;
                  setFormOpen(false);
                  onGenerateInvoice(target);
                }}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-blue-700 hover:bg-blue-50"
              >
                <FilePlus className="h-4 w-4" />
                <span>Create Invoice</span>
              </button>
            ) : (
              <div />
            )}

            <div className="flex items-center gap-3">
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
                {submitting ? 'Saving...' : 'Save Appointment'}
              </button>
            </div>
          </div>
        </form>
      </Modal>

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete Appointment"
        message={
          deleteTarget
            ? `Delete Appointment #${deleteTarget.id} on ${formatDate(deleteTarget.date)}?`
            : ''
        }
        confirmLabel="Delete Appointment"
        destructive
        busy={deleting}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
