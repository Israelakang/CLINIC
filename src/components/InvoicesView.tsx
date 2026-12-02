import React, { useMemo, useState } from 'react';
import {
  CreditCard,
  Pencil,
  Plus,
  Printer,
  Search,
  Trash2,
} from 'lucide-react';
import type {
  Appointment,
  ClinicSettings,
  Invoice,
  InvoiceLineItem,
  InvoiceStatus,
  Patient,
  ServiceItem,
  StaffMember,
} from '../types/clinic';
import { formatDate, formatMoney, patientDisplayName } from '../utils/format';
import { Modal } from './Modal';
import { ConfirmModal } from './ConfirmModal';

interface InvoicesViewProps {
  invoices: Invoice[];
  patients: Patient[];
  staff: StaffMember[];
  services: ServiceItem[];
  settings: ClinicSettings;
  onSave: (
    payload: Omit<Invoice, 'id' | 'patientName' | 'balance'> & { useItemsSum?: boolean },
    editId?: number
  ) => Promise<void>;
  onRecordPayment: (id: number, amount: number) => Promise<void>;
  onDelete: (id: number) => Promise<void>;
  draftFromAppointment?: Appointment | null;
  onClearDraftAppointment?: () => void;
  draftForPatientId?: number | null;
  onClearDraftPatient?: () => void;
  initialInspectInvoice?: Invoice | null;
  onClearInspectInvoice?: () => void;
  externalCreateTrigger?: number;
  onConsumeCreateTrigger?: () => void;
}

const statusTabs: Array<{ id: 'all' | InvoiceStatus; label: string }> = [
  { id: 'all', label: 'All' },
  { id: 'Unpaid', label: 'Unpaid' },
  { id: 'Part. Paid', label: 'Part. Paid' },
  { id: 'Pending', label: 'Pending' },
  { id: 'Fully Paid', label: 'Fully Paid' },
];

export function InvoicesView({
  invoices,
  patients,
  staff,
  services,
  settings,
  onSave,
  onRecordPayment,
  onDelete,
  draftFromAppointment,
  onClearDraftAppointment,
  draftForPatientId,
  onClearDraftPatient,
  initialInspectInvoice,
  onClearInspectInvoice,
  externalCreateTrigger,
  onConsumeCreateTrigger,
}: InvoicesViewProps) {
  const currency = settings.currencySymbol;
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | InvoiceStatus>('all');

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Invoice | null>(null);
  const [form, setForm] = useState<{
    patientId: number;
    appointmentId: string;
    date: string;
    dueDate: string;
    staffName: string;
    terms: string;
    payments: string;
    status: InvoiceStatus;
    footer: string;
    manualTotal: string;
    useItemsSum: boolean;
    items: InvoiceLineItem[];
  }>({
    patientId: patients[0]?.id ?? 0,
    appointmentId: '',
    date: new Date().toISOString().slice(0, 10),
    dueDate: '',
    staffName: staff[0]?.name ?? '',
    terms: settings.defaultTerms,
    payments: '0',
    status: 'Unpaid',
    footer: 'Thank You',
    manualTotal: '0',
    useItemsSum: true,
    items: [],
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const [paymentModalInv, setPaymentModalInv] = useState<Invoice | null>(null);
  const [paymentAmount, setPaymentAmount] = useState('');
  const [paymentBusy, setPaymentBusy] = useState(false);

  const [printInvoice, setPrintInvoice] = useState<Invoice | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Invoice | null>(null);
  const [deleting, setDeleting] = useState(false);

  const patientMap = useMemo(() => new Map(patients.map((p) => [p.id, p])), [patients]);

  // Handle external draft from appointment
  React.useEffect(() => {
    if (!draftFromAppointment) return;
    const matchedService = services.find((s) => s.name === draftFromAppointment.serviceName);
    const defaultItem: InvoiceLineItem = matchedService
      ? {
          id: `draft-${Date.now()}`,
          itemName: matchedService.name,
          description: matchedService.description,
          qty: 1,
          unitPrice: matchedService.price,
        }
      : {
          id: `draft-${Date.now()}`,
          itemName: draftFromAppointment.serviceName || 'Consultation',
          description: draftFromAppointment.visitReason || 'Clinic visit',
          qty: 1,
          unitPrice: 200,
        };

    setEditing(null);
    setForm({
      patientId: draftFromAppointment.patientId,
      appointmentId: String(draftFromAppointment.id),
      date: new Date().toISOString().slice(0, 10),
      dueDate: '',
      staffName: draftFromAppointment.staffName,
      terms: settings.defaultTerms,
      payments: '0',
      status: 'Unpaid',
      footer: 'Thank You',
      manualTotal: String(defaultItem.unitPrice),
      useItemsSum: true,
      items: [defaultItem],
    });
    setError('');
    setFormOpen(true);
    onClearDraftAppointment?.();
  }, [draftFromAppointment]);

  // Handle external draft for patient
  React.useEffect(() => {
    if (!draftForPatientId) return;
    const srv = services[0];
    setEditing(null);
    setForm({
      patientId: draftForPatientId,
      appointmentId: '',
      date: new Date().toISOString().slice(0, 10),
      dueDate: '',
      staffName: staff[0]?.name ?? '',
      terms: settings.defaultTerms,
      payments: '0',
      status: 'Unpaid',
      footer: 'Thank You',
      manualTotal: String(srv?.price ?? 0),
      useItemsSum: true,
      items: srv
        ? [
            {
              id: `draft-${Date.now()}`,
              itemName: srv.name,
              description: srv.description,
              qty: 1,
              unitPrice: srv.price,
            },
          ]
        : [],
    });
    setError('');
    setFormOpen(true);
    onClearDraftPatient?.();
  }, [draftForPatientId]);

  React.useEffect(() => {
    if (initialInspectInvoice) {
      openEdit(initialInspectInvoice);
      onClearInspectInvoice?.();
    }
  }, [initialInspectInvoice]);

  React.useEffect(() => {
    if (externalCreateTrigger && externalCreateTrigger > 0) {
      openCreate();
      onConsumeCreateTrigger?.();
    }
  }, [externalCreateTrigger]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return [...invoices]
      .filter((inv) => {
        if (statusFilter !== 'all' && inv.status !== statusFilter) return false;
        if (!q) return true;
        const p = patientMap.get(inv.patientId);
        const pName = p ? patientDisplayName(p) : inv.patientName;
        return [inv.id, pName, inv.staffName, inv.status, inv.terms]
          .join(' ')
          .toLowerCase()
          .includes(q);
      })
      .sort((a, b) => b.id - a.id);
  }, [invoices, search, statusFilter, patientMap]);

  const openCreate = () => {
    const srv = services[0];
    setEditing(null);
    setForm({
      patientId: patients[0]?.id ?? 0,
      appointmentId: '',
      date: new Date().toISOString().slice(0, 10),
      dueDate: '',
      staffName: staff[0]?.name ?? '',
      terms: settings.defaultTerms,
      payments: '0',
      status: 'Unpaid',
      footer: 'Thank You',
      manualTotal: String(srv?.price ?? 0),
      useItemsSum: true,
      items: srv
        ? [
            {
              id: `row-${Date.now()}`,
              itemName: srv.name,
              description: srv.description,
              qty: 1,
              unitPrice: srv.price,
            },
          ]
        : [],
    });
    setError('');
    setFormOpen(true);
  };

  function openEdit(inv: Invoice) {
    setEditing(inv);
    const itemsSum = inv.items.reduce((s, item) => s + item.qty * item.unitPrice, 0);
    // Preserve workbook total if items array is empty or differed (e.g. legacy 5% tax)
    const shouldUseItems = inv.items.length > 0 && Math.abs(itemsSum - inv.total) < 0.01;
    setForm({
      patientId: inv.patientId,
      appointmentId: inv.appointmentId ? String(inv.appointmentId) : '',
      date: inv.date.slice(0, 10),
      dueDate: inv.dueDate ? inv.dueDate.slice(0, 10) : '',
      staffName: inv.staffName,
      terms: inv.terms,
      payments: String(inv.payments),
      status: inv.status,
      footer: inv.footer,
      manualTotal: String(inv.total),
      useItemsSum: shouldUseItems,
      items: inv.items.map((x) => ({ ...x })),
    });
    setError('');
    setFormOpen(true);
  }

  const addLineItem = () => {
    const srv = services[0];
    setForm((prev) => ({
      ...prev,
      useItemsSum: true,
      items: [
        ...prev.items,
        {
          id: `row-${Date.now()}-${prev.items.length}`,
          itemName: srv?.name ?? 'Service',
          description: srv?.description ?? '',
          qty: 1,
          unitPrice: srv?.price ?? 0,
        },
      ],
    }));
  };

  const updateLineItem = (idx: number, patch: Partial<InvoiceLineItem>) => {
    setForm((prev) => {
      const next = [...prev.items];
      next[idx] = { ...next[idx], ...patch };
      return { ...prev, useItemsSum: true, items: next };
    });
  };

  const selectServiceForLine = (idx: number, serviceName: string) => {
    const srv = services.find((s) => s.name === serviceName);
    if (!srv) {
      updateLineItem(idx, { itemName: serviceName });
      return;
    }
    updateLineItem(idx, {
      itemName: srv.name,
      description: srv.description,
      unitPrice: srv.price,
    });
  };

  const removeLineItem = (idx: number) => {
    setForm((prev) => ({
      ...prev,
      useItemsSum: prev.items.length > 1 ? true : prev.useItemsSum,
      items: prev.items.filter((_, i) => i !== idx),
    }));
  };

  const computedItemsTotal = useMemo(
    () => form.items.reduce((sum, item) => sum + item.qty * item.unitPrice, 0),
    [form.items]
  );

  const effectiveTotal = form.useItemsSum ? computedItemsTotal : Number(form.manualTotal) || 0;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    try {
      await onSave(
        {
          patientId: form.patientId,
          appointmentId: form.appointmentId ? Number(form.appointmentId) : null,
          date: form.date,
          dueDate: form.dueDate,
          staffName: form.staffName,
          terms: form.terms,
          payments: Number(form.payments) || 0,
          status: form.status,
          footer: form.footer,
          total: effectiveTotal,
          items: form.items,
          useItemsSum: form.useItemsSum,
        },
        editing?.id
      );
      setFormOpen(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save invoice.');
    } finally {
      setSubmitting(false);
    }
  };

  const handlePaymentSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!paymentModalInv) return;
    const amt = Number(paymentAmount);
    if (!Number.isFinite(amt) || amt <= 0) return;
    setPaymentBusy(true);
    try {
      await onRecordPayment(paymentModalInv.id, amt);
      setPaymentModalInv(null);
      setPaymentAmount('');
    } finally {
      setPaymentBusy(false);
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

  const totalBilled = useMemo(() => filtered.reduce((s, i) => s + i.total, 0), [filtered]);
  const totalCollected = useMemo(() => filtered.reduce((s, i) => s + i.payments, 0), [filtered]);
  const totalOutstanding = useMemo(() => filtered.reduce((s, i) => s + i.balance, 0), [filtered]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between no-print">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Invoices & Billing</h1>
          <p className="mt-1 text-sm text-slate-500">
            Build itemized patient invoices, record partial or full payments, and print receipts.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-2 rounded-lg bg-blue-700 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-blue-800 whitespace-nowrap shrink-0"
        >
          <Plus className="h-4 w-4" />
          <span>Create Invoice</span>
        </button>
      </div>

      {/* Summary Strip */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3 no-print">
        <div className="rounded-xl border border-slate-200 bg-white px-5 py-4">
          <div className="text-xs font-semibold text-slate-500">Filtered Billed Total</div>
          <div className="mt-1 font-mono text-xl font-bold tabular-nums text-slate-900">
            {formatMoney(totalBilled, currency)}
          </div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white px-5 py-4">
          <div className="text-xs font-semibold text-slate-500">Payments Collected</div>
          <div className="mt-1 font-mono text-xl font-bold tabular-nums text-emerald-700">
            {formatMoney(totalCollected, currency)}
          </div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white px-5 py-4">
          <div className="text-xs font-semibold text-slate-500">Outstanding Balance</div>
          <div className="mt-1 font-mono text-xl font-bold tabular-nums text-amber-700">
            {formatMoney(totalOutstanding, currency)}
          </div>
        </div>
      </div>

      {/* Filter & Table */}
      <section className="rounded-xl border border-slate-200 bg-white no-print">
        <div className="flex flex-col gap-3 border-b border-slate-200 p-4 md:flex-row md:items-center md:justify-between">
          <div className="relative flex-1 max-w-md">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search invoice #, patient, or clinician..."
              className="w-full rounded-lg border border-slate-200 bg-white py-2 pl-9 pr-3 text-sm focus:border-blue-600 focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap items-center gap-1 rounded-lg bg-slate-100 p-1">
            {statusTabs.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setStatusFilter(tab.id)}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                  statusFilter === tab.id
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[880px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-500">
                <th className="px-5 py-3">Invoice</th>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3">Patient</th>
                <th className="px-4 py-3">Clinician</th>
                <th className="px-4 py-3 text-right">Total</th>
                <th className="px-4 py-3 text-right">Paid</th>
                <th className="px-4 py-3 text-right">Balance</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-5 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={9} className="px-5 py-12 text-center text-sm text-slate-500">
                    No invoices match your filters.
                  </td>
                </tr>
              ) : (
                filtered.map((inv) => {
                  const p = patientMap.get(inv.patientId);
                  const pName = p ? patientDisplayName(p) : inv.patientName;
                  return (
                    <tr key={inv.id} className="transition-colors hover:bg-slate-50">
                      <td className="px-5 py-3 font-mono text-xs font-semibold tabular-nums text-slate-900">
                        #{inv.id}
                        {inv.items.length > 0 && (
                          <span className="ml-1.5 font-sans font-normal text-slate-400">
                            ({inv.items.length})
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3 font-mono text-xs tabular-nums text-slate-600">
                        {formatDate(inv.date)}
                      </td>
                      <td className="px-4 py-3 font-medium text-slate-900">{pName}</td>
                      <td className="px-4 py-3 text-slate-600">{inv.staffName || '—'}</td>
                      <td className="px-4 py-3 text-right font-mono text-xs tabular-nums text-slate-900">
                        {formatMoney(inv.total, currency)}
                      </td>
                      <td className="px-4 py-3 text-right font-mono text-xs tabular-nums text-emerald-700">
                        {formatMoney(inv.payments, currency)}
                      </td>
                      <td className="px-4 py-3 text-right font-mono text-xs font-semibold tabular-nums text-slate-900">
                        {formatMoney(inv.balance, currency)}
                      </td>
                      <td className="px-4 py-3 text-xs font-semibold">
                        <span
                          className={
                            inv.status === 'Fully Paid'
                              ? 'text-emerald-700'
                              : inv.status === 'Part. Paid'
                                ? 'text-amber-700'
                                : inv.status === 'Pending'
                                  ? 'text-blue-700'
                                  : 'text-red-700'
                          }
                        >
                          {inv.status}
                        </span>
                      </td>
                      <td className="px-5 py-3">
                        <div className="flex items-center justify-end gap-1.5">
                          {inv.balance > 0 && (
                            <button
                              type="button"
                              onClick={() => {
                                setPaymentModalInv(inv);
                                setPaymentAmount(String(inv.balance));
                              }}
                              title="Record payment"
                              className="inline-flex h-8 items-center gap-1 rounded-md border border-emerald-200 bg-emerald-50 px-2.5 text-xs font-semibold text-emerald-800 hover:bg-emerald-100 whitespace-nowrap"
                            >
                              <CreditCard className="h-3.5 w-3.5" />
                              <span>Pay</span>
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => setPrintInvoice(inv)}
                            title="View / print receipt"
                            className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                          >
                            <Printer className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => openEdit(inv)}
                            title="Edit invoice"
                            className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(inv)}
                            title="Delete invoice"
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

      {/* Itemized Invoice Builder / Editor Modal */}
      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={editing ? `Edit Invoice #${editing.id}` : 'Create Itemized Invoice'}
        maxWidth="max-w-3xl"
      >
        <form onSubmit={handleSubmit} className="space-y-5">
          {error && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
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
              <label className="mb-1 block text-xs font-semibold text-slate-700">Clinician</label>
              <select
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
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Linked Appt. ID
              </label>
              <input
                type="number"
                value={form.appointmentId}
                onChange={(e) => setForm({ ...form, appointmentId: e.target.value })}
                placeholder="Optional"
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Invoice Date *
              </label>
              <input
                type="date"
                required
                value={form.date}
                onChange={(e) => setForm({ ...form, date: e.target.value })}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Due Date</label>
              <input
                type="date"
                value={form.dueDate}
                onChange={(e) => setForm({ ...form, dueDate: e.target.value })}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Terms</label>
              <select
                value={form.terms}
                onChange={(e) => setForm({ ...form, terms: e.target.value })}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
              >
                <option value="Due On Receipt">Due On Receipt</option>
                <option value="Net 15">Net 15</option>
                <option value="Net 30">Net 30</option>
                <option value="Net 60">Net 60</option>
              </select>
            </div>
          </div>

          {/* Line Items Builder */}
          <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-slate-900">Line Items</h3>
              <button
                type="button"
                onClick={addLineItem}
                className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Add Service Line</span>
              </button>
            </div>

            {form.items.length === 0 ? (
              <p className="py-3 text-center text-xs text-slate-500">
                No itemized rows attached. Add a service line or enter a manual invoice total below.
              </p>
            ) : (
              <div className="space-y-2">
                {form.items.map((item, idx) => (
                  <div
                    key={item.id}
                    className="grid grid-cols-1 gap-2 rounded-lg border border-slate-200 bg-white p-2.5 sm:grid-cols-[1.3fr_1.5fr_70px_100px_36px] sm:items-center"
                  >
                    <select
                      value={item.itemName}
                      onChange={(e) => selectServiceForLine(idx, e.target.value)}
                      className="rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs focus:border-blue-600 focus:outline-none"
                    >
                      <option value={item.itemName}>{item.itemName}</option>
                      {services
                        .filter((s) => s.name !== item.itemName)
                        .map((s) => (
                          <option key={s.id} value={s.name}>
                            {s.name}
                          </option>
                        ))}
                    </select>
                    <input
                      type="text"
                      value={item.description}
                      onChange={(e) => updateLineItem(idx, { description: e.target.value })}
                      placeholder="Description"
                      className="rounded-md border border-slate-200 px-2.5 py-1.5 text-xs focus:border-blue-600 focus:outline-none"
                    />
                    <input
                      type="number"
                      min={1}
                      value={item.qty}
                      onChange={(e) =>
                        updateLineItem(idx, { qty: Math.max(1, Number(e.target.value) || 1) })
                      }
                      className="rounded-md border border-slate-200 px-2 py-1.5 text-right font-mono text-xs focus:border-blue-600 focus:outline-none"
                    />
                    <input
                      type="number"
                      min={0}
                      step="0.01"
                      value={item.unitPrice}
                      onChange={(e) =>
                        updateLineItem(idx, { unitPrice: Math.max(0, Number(e.target.value) || 0) })
                      }
                      className="rounded-md border border-slate-200 px-2 py-1.5 text-right font-mono text-xs focus:border-blue-600 focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => removeLineItem(idx)}
                      aria-label="Remove line item"
                      className="flex h-8 w-8 items-center justify-center rounded-md text-red-600 hover:bg-red-50"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label className="mb-1 flex items-center justify-between text-xs font-semibold text-slate-700">
                <span>Invoice Total ({currency})</span>
                {form.items.length > 0 && (
                  <button
                    type="button"
                    onClick={() =>
                      setForm((prev) => ({
                        ...prev,
                        useItemsSum: !prev.useItemsSum,
                        manualTotal: String(computedItemsTotal),
                      }))
                    }
                    className="font-normal text-blue-700 hover:underline"
                  >
                    {form.useItemsSum ? 'Override' : 'Use items sum'}
                  </button>
                )}
              </label>
              <input
                type="number"
                step="0.01"
                min={0}
                disabled={form.useItemsSum && form.items.length > 0}
                value={form.useItemsSum ? computedItemsTotal : form.manualTotal}
                onChange={(e) =>
                  setForm({ ...form, useItemsSum: false, manualTotal: e.target.value })
                }
                className="w-full rounded-lg border border-slate-200 px-3 py-2 font-mono text-sm disabled:bg-slate-100 focus:border-blue-600 focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Payments Received ({currency})
              </label>
              <input
                type="number"
                step="0.01"
                min={0}
                value={form.payments}
                onChange={(e) => setForm({ ...form, payments: e.target.value })}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 font-mono text-sm focus:border-blue-600 focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Status</label>
              <select
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value as InvoiceStatus })}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
              >
                <option value="Unpaid">Unpaid</option>
                <option value="Pending">Pending</option>
                <option value="Part. Paid">Part. Paid</option>
                <option value="Fully Paid">Fully Paid</option>
              </select>
            </div>

            <div className="sm:col-span-3">
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Invoice Footer Note
              </label>
              <input
                type="text"
                value={form.footer}
                onChange={(e) => setForm({ ...form, footer: e.target.value })}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
              />
            </div>
          </div>

          <div className="flex items-center justify-between border-t border-slate-200 pt-4">
            <div className="font-mono text-sm text-slate-700">
              Balance Due:{' '}
              <strong className="text-slate-900">
                {formatMoney(Math.max(0, effectiveTotal - (Number(form.payments) || 0)), currency)}
              </strong>
            </div>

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
                {submitting ? 'Saving...' : 'Save Invoice'}
              </button>
            </div>
          </div>
        </form>
      </Modal>

      {/* Quick Payment Modal */}
      <Modal
        open={Boolean(paymentModalInv)}
        onClose={() => setPaymentModalInv(null)}
        title={paymentModalInv ? `Record Payment — Invoice #${paymentModalInv.id}` : 'Payment'}
        maxWidth="max-w-md"
      >
        {paymentModalInv && (
          <form onSubmit={handlePaymentSubmit} className="space-y-4">
            <div className="rounded-lg border border-slate-200 bg-slate-50 p-3.5 text-sm space-y-1">
              <div className="flex justify-between">
                <span className="text-slate-500">Patient</span>
                <span className="font-medium text-slate-900">
                  {patientDisplayName(
                    patientMap.get(paymentModalInv.patientId),
                    paymentModalInv.patientName
                  )}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Current Balance Due</span>
                <span className="font-mono font-semibold text-amber-700">
                  {formatMoney(paymentModalInv.balance, currency)}
                </span>
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Payment Amount ({currency}) *
              </label>
              <input
                type="number"
                step="0.01"
                min="0.01"
                required
                value={paymentAmount}
                onChange={(e) => setPaymentAmount(e.target.value)}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 font-mono text-sm focus:border-blue-600 focus:outline-none"
              />
            </div>

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setPaymentModalInv(null)}
                className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={paymentBusy}
                className="rounded-lg bg-emerald-700 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-800 disabled:opacity-60"
              >
                {paymentBusy ? 'Applying...' : 'Apply Payment'}
              </button>
            </div>
          </form>
        )}
      </Modal>

      {/* Printable Invoice Modal & Print Sheet */}
      {printInvoice && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 print:static print:bg-white print:p-0">
          <div className="w-full max-w-2xl max-h-[92vh] overflow-y-auto rounded-xl border border-slate-200 bg-white p-8 shadow-xl print:max-h-none print:border-0 print:shadow-none print:p-0">
            <div className="flex items-start justify-between border-b border-slate-200 pb-6">
              <div>
                <h2 className="font-display text-xl font-bold text-slate-900">
                  {settings.clinicName}
                </h2>
                <p className="mt-1 text-xs text-slate-500">{settings.clinicAddress}</p>
                <p className="text-xs text-slate-500">
                  {settings.clinicPhone} · {settings.clinicEmail}
                </p>
              </div>
              <div className="text-right">
                <div className="font-mono text-lg font-bold text-slate-900">
                  INVOICE #{printInvoice.id}
                </div>
                <div className="mt-1 font-mono text-xs text-slate-500">
                  Date: {formatDate(printInvoice.date)}
                </div>
                {printInvoice.dueDate && (
                  <div className="font-mono text-xs text-slate-500">
                    Due: {formatDate(printInvoice.dueDate)}
                  </div>
                )}
              </div>
            </div>

            <div className="mt-6 grid grid-cols-2 gap-6 text-sm">
              <div>
                <div className="text-xs font-semibold text-slate-500">Bill To</div>
                <div className="mt-1 font-semibold text-slate-900">
                  {patientDisplayName(
                    patientMap.get(printInvoice.patientId),
                    printInvoice.patientName
                  )}
                </div>
                {patientMap.get(printInvoice.patientId)?.address && (
                  <div className="text-xs text-slate-600">
                    {patientMap.get(printInvoice.patientId)?.address}
                  </div>
                )}
              </div>
              <div className="text-right">
                <div className="text-xs font-semibold text-slate-500">Attending Clinician</div>
                <div className="mt-1 font-medium text-slate-900">
                  {printInvoice.staffName || '—'}
                </div>
                <div className="mt-1 text-xs text-slate-500">
                  Terms: {printInvoice.terms || 'Net 30'}
                </div>
              </div>
            </div>

            <table className="mt-6 w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs font-semibold text-slate-500">
                  <th className="py-2.5">Service</th>
                  <th className="py-2.5">Description</th>
                  <th className="py-2.5 text-right">Qty</th>
                  <th className="py-2.5 text-right">Price</th>
                  <th className="py-2.5 text-right">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {printInvoice.items.length === 0 ? (
                  <tr>
                    <td className="py-3 text-slate-900" colSpan={4}>
                      Clinical Services Summary
                    </td>
                    <td className="py-3 text-right font-mono tabular-nums text-slate-900">
                      {formatMoney(printInvoice.total, currency)}
                    </td>
                  </tr>
                ) : (
                  printInvoice.items.map((item) => (
                    <tr key={item.id}>
                      <td className="py-2.5 font-medium text-slate-900">{item.itemName}</td>
                      <td className="py-2.5 text-xs text-slate-600">{item.description}</td>
                      <td className="py-2.5 text-right font-mono tabular-nums text-slate-700">
                        {item.qty}
                      </td>
                      <td className="py-2.5 text-right font-mono tabular-nums text-slate-700">
                        {formatMoney(item.unitPrice, currency)}
                      </td>
                      <td className="py-2.5 text-right font-mono tabular-nums text-slate-900">
                        {formatMoney(item.qty * item.unitPrice, currency)}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>

            <div className="mt-6 flex justify-end border-t border-slate-200 pt-4">
              <div className="w-60 space-y-1.5 text-sm">
                <div className="flex justify-between">
                  <span className="text-slate-500">Invoice Total</span>
                  <span className="font-mono font-semibold tabular-nums text-slate-900">
                    {formatMoney(printInvoice.total, currency)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Payments Applied</span>
                  <span className="font-mono tabular-nums text-emerald-700">
                    {formatMoney(printInvoice.payments, currency)}
                  </span>
                </div>
                <div className="flex justify-between border-t border-slate-200 pt-1.5 text-base font-bold">
                  <span className="text-slate-900">Balance Due</span>
                  <span className="font-mono tabular-nums text-slate-900">
                    {formatMoney(printInvoice.balance, currency)}
                  </span>
                </div>
              </div>
            </div>

            {printInvoice.footer && (
              <p className="mt-6 text-center text-xs text-slate-500">{printInvoice.footer}</p>
            )}

            <div className="mt-8 flex items-center justify-end gap-3 border-t border-slate-200 pt-4 no-print">
              <button
                type="button"
                onClick={() => setPrintInvoice(null)}
                className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-2 rounded-lg bg-blue-700 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-800"
              >
                <Printer className="h-4 w-4" />
                <span>Print Receipt</span>
              </button>
            </div>
          </div>
        </div>
      )}

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete Invoice"
        message={
          deleteTarget
            ? `Permanently delete Invoice #${deleteTarget.id} (${formatMoney(deleteTarget.total, currency)})?`
            : ''
        }
        confirmLabel="Delete Invoice"
        destructive
        busy={deleting}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
