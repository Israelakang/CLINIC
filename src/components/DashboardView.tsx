import { Calendar, CreditCard, ArrowRight, UserPlus, FileText, Users, Clock } from 'lucide-react';
import type { Appointment, ClinicDatabase, Invoice, NavigationSection } from '../types/clinic';
import { formatDate, formatMoney, patientDisplayName } from '../utils/format';

interface DashboardViewProps {
  db: ClinicDatabase;
  onNavigate: (section: NavigationSection) => void;
  onAddPatient: () => void;
  onBookAppointment: () => void;
  onCreateInvoice: () => void;
  onEditAppointment: (appt: Appointment) => void;
  onInspectInvoice: (inv: Invoice) => void;
}

export function DashboardView({
  db,
  onNavigate,
  onAddPatient,
  onBookAppointment,
  onCreateInvoice,
  onEditAppointment,
  onInspectInvoice,
}: DashboardViewProps) {
  const currency = db.settings.currencySymbol;
  const totalRevenue = db.invoices.reduce((sum, inv) => sum + inv.payments, 0);
  const outstandingBalance = db.invoices.reduce(
    (sum, inv) => sum + Math.max(0, inv.total - inv.payments),
    0
  );
  const openInvoicesCount = db.invoices.filter((inv) => inv.balance > 0).length;

  const todayIso = new Date().toISOString().slice(0, 10);
  const upcomingAppointments = db.appointments
    .filter((a) => a.date >= todayIso)
    .sort((a, b) => `${a.date}T${a.startTime}`.localeCompare(`${b.date}T${b.startTime}`));

  const scheduledDisplay =
    upcomingAppointments.length > 0
      ? upcomingAppointments.slice(0, 6)
      : [...db.appointments]
          .sort((a, b) => `${b.date}T${b.startTime}`.localeCompare(`${a.date}T${a.startTime}`))
          .slice(0, 6);

  const scheduleHeading =
    upcomingAppointments.length > 0 ? 'Upcoming Appointments' : 'Recent Scheduled Visits';

  // Appointments by clinician
  const staffCounts = new Map<string, number>();
  db.appointments.forEach((a) => {
    const key = a.staffName || 'Unassigned';
    staffCounts.set(key, (staffCounts.get(key) ?? 0) + 1);
  });
  const staffBreakdown = Array.from(staffCounts.entries()).sort((a, b) => b[1] - a[1]);
  const maxStaffCount = Math.max(1, ...staffBreakdown.map(([, c]) => c));

  // Highest unpaid balances
  const topOpenInvoices = db.invoices
    .filter((inv) => inv.balance > 0)
    .sort((a, b) => b.balance - a.balance)
    .slice(0, 5);

  const patientById = new Map(db.patients.map((p) => [p.id, p]));

  return (
    <div className="space-y-6">
      {/* Page Intro + Quick Actions */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Clinic Operations Overview
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Monitor patient volume, clinician schedules, and billing collections in one workspace.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={onAddPatient}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap shrink-0"
          >
            <UserPlus className="h-4 w-4 text-slate-500" />
            <span>Add Patient</span>
          </button>
          <button
            type="button"
            onClick={onCreateInvoice}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap shrink-0"
          >
            <FileText className="h-4 w-4 text-slate-500" />
            <span>Create Invoice</span>
          </button>
          <button
            type="button"
            onClick={onBookAppointment}
            className="inline-flex items-center gap-2 rounded-lg bg-blue-700 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-blue-800 whitespace-nowrap shrink-0"
          >
            <Calendar className="h-4 w-4" />
            <span>Book Appointment</span>
          </button>
        </div>
      </div>

      {/* 4-Column KPI Strip */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <button
          type="button"
          onClick={() => onNavigate('patients')}
          className="flex items-start justify-between rounded-xl border border-slate-200 bg-white p-5 text-left transition-colors hover:border-slate-300"
        >
          <div>
            <div className="text-xs font-semibold text-slate-500">Total Patients</div>
            <div className="mt-2 font-mono text-2xl font-bold tabular-nums text-slate-900">
              {db.patients.length}
            </div>
            <div className="mt-1 text-xs text-slate-500">Active patient profiles</div>
          </div>
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-50 text-blue-700">
            <Users className="h-5 w-5" />
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('appointments')}
          className="flex items-start justify-between rounded-xl border border-slate-200 bg-white p-5 text-left transition-colors hover:border-slate-300"
        >
          <div>
            <div className="text-xs font-semibold text-slate-500">Total Appointments</div>
            <div className="mt-2 font-mono text-2xl font-bold tabular-nums text-slate-900">
              {db.appointments.length}
            </div>
            <div className="mt-1 text-xs text-slate-500">
              {upcomingAppointments.length > 0
                ? `${upcomingAppointments.length} upcoming`
                : `${db.staff.length} clinicians active`}
            </div>
          </div>
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-teal-50 text-teal-700">
            <Calendar className="h-5 w-5" />
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('invoices')}
          className="flex items-start justify-between rounded-xl border border-slate-200 bg-white p-5 text-left transition-colors hover:border-slate-300"
        >
          <div>
            <div className="text-xs font-semibold text-slate-500">Payments Received</div>
            <div className="mt-2 font-mono text-2xl font-bold tabular-nums text-emerald-700">
              {formatMoney(totalRevenue, currency)}
            </div>
            <div className="mt-1 text-xs text-slate-500">Across {db.invoices.length} invoices</div>
          </div>
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700">
            <CreditCard className="h-5 w-5" />
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('invoices')}
          className="flex items-start justify-between rounded-xl border border-slate-200 bg-white p-5 text-left transition-colors hover:border-slate-300"
        >
          <div>
            <div className="text-xs font-semibold text-slate-500">Outstanding Balance</div>
            <div className="mt-2 font-mono text-2xl font-bold tabular-nums text-amber-700">
              {formatMoney(outstandingBalance, currency)}
            </div>
            <div className="mt-1 text-xs text-slate-500">{openInvoicesCount} open balances</div>
          </div>
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-amber-50 text-amber-700">
            <Clock className="h-5 w-5" />
          </div>
        </button>
      </div>

      {/* Main Two-Column Grid */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Scheduled Visits */}
        <section className="rounded-xl border border-slate-200 bg-white lg:col-span-7">
          <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
            <div>
              <h2 className="text-base font-semibold text-slate-900">{scheduleHeading}</h2>
              <p className="text-xs text-slate-500">Click any visit to edit notes or update schedule</p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('appointments')}
              className="inline-flex items-center gap-1 text-sm font-medium text-blue-700 hover:text-blue-800 whitespace-nowrap shrink-0"
            >
              <span>View all</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>

          {scheduledDisplay.length === 0 ? (
            <div className="px-5 py-12 text-center">
              <p className="text-sm text-slate-500">No appointments scheduled yet.</p>
              <button
                type="button"
                onClick={onBookAppointment}
                className="mt-3 rounded-lg bg-blue-700 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-800"
              >
                Book First Appointment
              </button>
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {scheduledDisplay.map((appt) => {
                const patient = patientById.get(appt.patientId);
                const pName = patient ? patientDisplayName(patient) : appt.patientName;
                return (
                  <button
                    key={appt.id}
                    type="button"
                    onClick={() => onEditAppointment(appt)}
                    className="flex w-full items-center justify-between gap-4 px-5 py-3.5 text-left transition-colors hover:bg-slate-50"
                  >
                    <div className="min-w-0">
                      <div className="font-medium text-slate-900 truncate">{pName}</div>
                      <div className="mt-0.5 flex flex-wrap items-center gap-x-2 text-xs text-slate-500">
                        <span>{appt.staffName}</span>
                        <span aria-hidden="true">·</span>
                        <span>{appt.serviceName || 'General Visit'}</span>
                        {appt.visitReason && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span>{appt.visitReason}</span>
                          </>
                        )}
                      </div>
                    </div>
                    <div className="shrink-0 text-right">
                      <div className="font-mono text-xs font-semibold tabular-nums text-slate-900">
                        {formatDate(appt.date)}
                      </div>
                      <div className="mt-0.5 font-mono text-xs tabular-nums text-slate-500">
                        {appt.startTime}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </section>

        {/* Clinician Workload */}
        <section className="rounded-xl border border-slate-200 bg-white lg:col-span-5">
          <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
            <div>
              <h2 className="text-base font-semibold text-slate-900">Appointments by Clinician</h2>
              <p className="text-xs text-slate-500">Visit distribution across medical staff</p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('staff')}
              className="text-sm font-medium text-blue-700 hover:text-blue-800 whitespace-nowrap shrink-0"
            >
              Staff directory
            </button>
          </div>
          <div className="p-5 space-y-3.5">
            {staffBreakdown.length === 0 ? (
              <p className="py-8 text-center text-sm text-slate-500">No appointment records yet.</p>
            ) : (
              staffBreakdown.slice(0, 8).map(([name, count]) => (
                <div key={name} className="grid grid-cols-[120px_1fr_36px] items-center gap-3 text-sm">
                  <span className="truncate font-medium text-slate-700">{name}</span>
                  <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full bg-blue-600 transition-all"
                      style={{ width: `${(count / maxStaffCount) * 100}%` }}
                    />
                  </div>
                  <span className="text-right font-mono text-xs font-semibold tabular-nums text-slate-600">
                    {count}
                  </span>
                </div>
              ))
            )}
          </div>
        </section>
      </div>

      {/* Open Balances Section */}
      <section className="rounded-xl border border-slate-200 bg-white">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900">Open Balances Requiring Follow-Up</h2>
            <p className="text-xs text-slate-500">Highest unpaid or partially paid patient invoices</p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('invoices')}
            className="inline-flex items-center gap-1 text-sm font-medium text-blue-700 hover:text-blue-800 whitespace-nowrap shrink-0"
          >
            <span>Manage billing</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>

        {topOpenInvoices.length === 0 ? (
          <div className="px-5 py-10 text-center text-sm text-slate-500">
            All invoices are settled with zero outstanding balance.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-500">
                  <th className="px-5 py-3">Invoice</th>
                  <th className="px-4 py-3">Patient</th>
                  <th className="px-4 py-3">Clinician</th>
                  <th className="px-4 py-3">Date</th>
                  <th className="px-4 py-3 text-right">Total</th>
                  <th className="px-4 py-3 text-right">Balance Due</th>
                  <th className="px-5 py-3 text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {topOpenInvoices.map((inv) => {
                  const patient = patientById.get(inv.patientId);
                  return (
                    <tr
                      key={inv.id}
                      onClick={() => onInspectInvoice(inv)}
                      className="cursor-pointer transition-colors hover:bg-slate-50"
                    >
                      <td className="px-5 py-3 font-mono text-xs font-semibold tabular-nums text-slate-900">
                        #{inv.id}
                      </td>
                      <td className="px-4 py-3 font-medium text-slate-900">
                        {patient ? patientDisplayName(patient) : inv.patientName}
                      </td>
                      <td className="px-4 py-3 text-slate-600">{inv.staffName || '—'}</td>
                      <td className="px-4 py-3 font-mono text-xs tabular-nums text-slate-500">
                        {formatDate(inv.date)}
                      </td>
                      <td className="px-4 py-3 text-right font-mono text-xs tabular-nums text-slate-700">
                        {formatMoney(inv.total, currency)}
                      </td>
                      <td className="px-4 py-3 text-right font-mono text-xs font-semibold tabular-nums text-amber-700">
                        {formatMoney(inv.balance, currency)}
                      </td>
                      <td className="px-5 py-3 text-right text-xs font-semibold">
                        <span
                          className={
                            inv.status === 'Part. Paid'
                              ? 'text-amber-700'
                              : inv.status === 'Pending'
                                ? 'text-blue-700'
                                : 'text-red-700'
                          }
                        >
                          {inv.status}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
