import React, { useRef, useState } from 'react';
import { Download, RotateCcw, Save, Upload } from 'lucide-react';
import type { ClinicDatabase, ClinicSettings } from '../types/clinic';
import { downloadFile, toCsv } from '../utils/format';
import { ConfirmModal } from './ConfirmModal';

interface SettingsViewProps {
  db: ClinicDatabase;
  onSaveSettings: (settings: ClinicSettings) => Promise<void>;
  onImportBackup: (payload: unknown) => Promise<void>;
  onResetWorkbook: () => Promise<void>;
}

export function SettingsView({
  db,
  onSaveSettings,
  onImportBackup,
  onResetWorkbook,
}: SettingsViewProps) {
  const [form, setForm] = useState<ClinicSettings>(db.settings);
  const [saving, setSaving] = useState(false);
  const [resetConfirmOpen, setResetConfirmOpen] = useState(false);
  const [resetBusy, setResetBusy] = useState(false);
  const [importError, setImportError] = useState('');
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  React.useEffect(() => {
    setForm(db.settings);
  }, [db.settings]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await onSaveSettings(form);
    } finally {
      setSaving(false);
    }
  };

  const handleExportJson = () => {
    downloadFile(
      JSON.stringify(db, null, 2),
      `clinic-manager-backup-${new Date().toISOString().slice(0, 10)}.json`,
      'application/json'
    );
  };

  const handleExportPatientsCsv = () => {
    const csv = toCsv(
      ['Pat. ID', 'First Name', 'Last Name', 'Type', 'Phone', 'Email', 'Address', 'City', 'State', 'ZIP'],
      db.patients.map((p) => [
        p.id,
        p.firstName,
        p.lastName,
        p.type,
        p.phone,
        p.email,
        p.address,
        p.city,
        p.state,
        p.zip,
      ])
    );
    downloadFile(csv, 'clinic-patients.csv', 'text/csv');
  };

  const handleExportAppointmentsCsv = () => {
    const csv = toCsv(
      ['Appt. ID', 'Date', 'Start Time', 'Duration', 'Patient', 'Clinician', 'Service', 'Visit Reason', 'Notes'],
      db.appointments.map((a) => [
        a.id,
        a.date,
        a.startTime,
        a.duration,
        a.patientName,
        a.staffName,
        a.serviceName,
        a.visitReason,
        a.doctorNotes,
      ])
    );
    downloadFile(csv, 'clinic-appointments.csv', 'text/csv');
  };

  const handleExportInvoicesCsv = () => {
    const csv = toCsv(
      ['Inv. ID', 'Date', 'Due Date', 'Patient', 'Clinician', 'Terms', 'Total', 'Payments', 'Balance', 'Status'],
      db.invoices.map((i) => [
        i.id,
        i.date,
        i.dueDate,
        i.patientName,
        i.staffName,
        i.terms,
        i.total,
        i.payments,
        i.balance,
        i.status,
      ])
    );
    downloadFile(csv, 'clinic-invoices.csv', 'text/csv');
  };

  const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImportError('');
    const reader = new FileReader();
    reader.onload = async () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        await onImportBackup(parsed);
      } catch (err) {
        setImportError(err instanceof Error ? err.message : 'Invalid JSON backup file.');
      } finally {
        if (fileInputRef.current) fileInputRef.current.value = '';
      }
    };
    reader.readAsText(file);
  };

  const handleReset = async () => {
    setResetBusy(true);
    try {
      await onResetWorkbook();
      setResetConfirmOpen(false);
    } finally {
      setResetBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Data & Settings</h1>
        <p className="mt-1 text-sm text-slate-500">
          Configure clinic details, billing defaults, CSV exports, and full database backups.
        </p>
      </div>

      {/* Clinic Configuration */}
      <section className="rounded-xl border border-slate-200 bg-white p-6">
        <h2 className="text-base font-semibold text-slate-900">Clinic Profile & Billing Defaults</h2>
        <p className="mt-1 text-xs text-slate-500">
          Displayed on printed patient invoices and across workspace totals.
        </p>

        <form onSubmit={handleSave} className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">Clinic Name</label>
            <input
              required
              value={form.clinicName}
              onChange={(e) => setForm({ ...form, clinicName: e.target.value })}
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">Clinic Phone</label>
            <input
              value={form.clinicPhone}
              onChange={(e) => setForm({ ...form, clinicPhone: e.target.value })}
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">Clinic Email</label>
            <input
              type="email"
              value={form.clinicEmail}
              onChange={(e) => setForm({ ...form, clinicEmail: e.target.value })}
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">Clinic Address</label>
            <input
              value={form.clinicAddress}
              onChange={(e) => setForm({ ...form, clinicAddress: e.target.value })}
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Currency Symbol
            </label>
            <select
              value={form.currencySymbol}
              onChange={(e) => setForm({ ...form, currencySymbol: e.target.value })}
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
            >
              <option value="₦">₦ (NGN)</option>
              <option value="$">$ (USD)</option>
              <option value="£">£ (GBP)</option>
              <option value="€">€ (EUR)</option>
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Default Payment Terms
            </label>
            <select
              value={form.defaultTerms}
              onChange={(e) => setForm({ ...form, defaultTerms: e.target.value })}
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
            >
              <option value="Due On Receipt">Due On Receipt</option>
              <option value="Net 15">Net 15</option>
              <option value="Net 30">Net 30</option>
              <option value="Net 60">Net 60</option>
            </select>
          </div>

          <div className="sm:col-span-2 flex justify-end pt-2">
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-lg bg-blue-700 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-800 disabled:opacity-60"
            >
              <Save className="h-4 w-4" />
              <span>{saving ? 'Saving...' : 'Save Settings'}</span>
            </button>
          </div>
        </form>
      </section>

      {/* CSV & Backup Management */}
      <section className="rounded-xl border border-slate-200 bg-white p-6 space-y-5">
        <div>
          <h2 className="text-base font-semibold text-slate-900">Data Storage, Exports & Backups</h2>
          <p className="mt-1 text-sm text-slate-600">
            Records are stored on the server in persistent storage so updates remain available across sessions. Download spreadsheet CSVs or full JSON backups at any time.
          </p>
        </div>

        {importError && (
          <div className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700">
            {importError}
          </div>
        )}

        <div className="space-y-3">
          <div className="text-xs font-semibold text-slate-500">Spreadsheet Exports (CSV)</div>
          <div className="flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={handleExportPatientsCsv}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              <Download className="h-4 w-4 text-slate-500" />
              <span>Export Patients CSV</span>
            </button>
            <button
              type="button"
              onClick={handleExportAppointmentsCsv}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              <Download className="h-4 w-4 text-slate-500" />
              <span>Export Appointments CSV</span>
            </button>
            <button
              type="button"
              onClick={handleExportInvoicesCsv}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              <Download className="h-4 w-4 text-slate-500" />
              <span>Export Invoices CSV</span>
            </button>
          </div>
        </div>

        <div className="border-t border-slate-200 pt-5 space-y-3">
          <div className="text-xs font-semibold text-slate-500">Full Database Backup & Restore</div>
          <div className="flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={handleExportJson}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              <Download className="h-4 w-4 text-slate-500" />
              <span>Export Full Backup (JSON)</span>
            </button>

            <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50">
              <Upload className="h-4 w-4 text-slate-500" />
              <span>Import Backup (JSON)</span>
              <input
                ref={fileInputRef}
                type="file"
                accept=".json,application/json"
                onChange={handleImportFile}
                className="hidden"
              />
            </label>

            <button
              type="button"
              onClick={() => setResetConfirmOpen(true)}
              className="inline-flex items-center gap-2 rounded-lg border border-red-200 bg-white px-3.5 py-2 text-sm font-medium text-red-700 hover:bg-red-50"
            >
              <RotateCcw className="h-4 w-4" />
              <span>Restore Original Workbook Data</span>
            </button>
          </div>
        </div>
      </section>

      <ConfirmModal
        open={resetConfirmOpen}
        title="Restore Original Workbook Data"
        message="This will replace all current clinic patients, appointments, staff, services, and invoices with the original starter workbook records. Make sure you have exported a backup if you want to keep recent edits."
        confirmLabel="Restore Data"
        destructive
        busy={resetBusy}
        onConfirm={handleReset}
        onCancel={() => setResetConfirmOpen(false)}
      />
    </div>
  );
}
