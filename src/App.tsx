import { Component, useCallback, useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import { clinicApi } from './api/clinicApi';
import { isValidClinicDatabase } from './data/clinicLogic';
import { AppointmentsView } from './components/AppointmentsView';
import { DashboardView } from './components/DashboardView';
import { InvoicesView } from './components/InvoicesView';
import { Layout } from './components/Layout';
import { PatientsView } from './components/PatientsView';
import { PublicSiteView } from './components/PublicSiteView';
import { ServicesView } from './components/ServicesView';
import { SettingsView } from './components/SettingsView';
import { StaffView } from './components/StaffView';
import type {
  Appointment,
  ClinicDatabase,
  ClinicSettings,
  Invoice,
  NavigationSection,
  Patient,
  ServiceItem,
  StaffMember,
} from './types/clinic';

class WorkspaceErrorBoundary extends Component<
  { children: ReactNode },
  { hasError: boolean; message: string }
> {
  constructor(props: { children: ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: unknown) {
    return {
      hasError: true,
      message: error instanceof Error ? error.message : 'Unexpected workspace error.',
    };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen items-center justify-center bg-slate-50 p-6">
          <div className="max-w-md rounded-xl border border-slate-200 bg-white p-6 text-center">
            <h1 className="text-lg font-bold text-slate-900">Clinic Workspace Recovery</h1>
            <p className="mt-2 text-sm text-slate-600">{this.state.message}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-5 rounded-lg bg-blue-700 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-800"
            >
              Reload Workspace
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

export default function App() {
  return (
    <WorkspaceErrorBoundary>
      <ClinicWorkspace />
    </WorkspaceErrorBoundary>
  );
}

function ClinicWorkspace() {
  const [db, setDb] = useState<ClinicDatabase | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [appMode, setAppMode] = useState<'public' | 'manage'>(() =>
    typeof window !== 'undefined' && window.location.hash === '#manage' ? 'manage' : 'public'
  );
  const [section, setSection] = useState<NavigationSection>('dashboard');
  const [toast, setToast] = useState<{ message: string; tone: 'ok' | 'err' } | null>(null);

  const switchMode = useCallback(
    (nextMode: 'public' | 'manage', targetSection?: NavigationSection) => {
      if (targetSection) setSection(targetSection);
      setAppMode(nextMode);
      if (typeof window !== 'undefined') {
        const nextHash = nextMode === 'manage' ? '#manage' : '#top';
        window.history.replaceState(null, '', nextHash);
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    },
    []
  );

  // Cross-view triggers
  const [patientCreateKey, setPatientCreateKey] = useState(0);
  const [apptCreateKey, setApptCreateKey] = useState(0);
  const [invoiceCreateKey, setInvoiceCreateKey] = useState(0);

  const [editAppointmentTarget, setEditAppointmentTarget] = useState<Appointment | null>(null);
  const [bookForPatientId, setBookForPatientId] = useState<number | null>(null);
  const [invoiceFromAppointment, setInvoiceFromAppointment] = useState<Appointment | null>(null);
  const [invoiceForPatientId, setInvoiceForPatientId] = useState<number | null>(null);
  const [inspectInvoiceTarget, setInspectInvoiceTarget] = useState<Invoice | null>(null);

  const notify = useCallback((message: string, tone: 'ok' | 'err' = 'ok') => {
    setToast({ message, tone });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 2800);
    return () => clearTimeout(timer);
  }, [toast]);

  const fetchDb = useCallback(async () => {
    setLoading(true);
    setLoadError('');
    try {
      const data = await clinicApi.getDatabase();
      if (!isValidClinicDatabase(data)) {
        throw new Error('Clinic data format is invalid.');
      }
      setDb(data);
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : 'Unable to load clinic database.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchDb();
  }, [fetchDb]);

  // Handlers
  const handleSavePatient = async (payload: Omit<Patient, 'id'>, editId?: number) => {
    if (editId) {
      const updated = await clinicApi.updatePatient(editId, payload);
      setDb((prev) =>
        prev
          ? { ...prev, patients: prev.patients.map((p) => (p.id === editId ? updated : p)) }
          : prev
      );
      notify('Patient record updated');
    } else {
      const created = await clinicApi.createPatient(payload);
      setDb((prev) => (prev ? { ...prev, patients: [...prev.patients, created] } : prev));
      notify('New patient added');
    }
  };

  const handleDeletePatient = async (id: number) => {
    await clinicApi.deletePatient(id);
    setDb((prev) =>
      prev ? { ...prev, patients: prev.patients.filter((p) => p.id !== id) } : prev
    );
    notify('Patient record removed');
  };

  const handleSaveStaff = async (payload: Omit<StaffMember, 'id'>, editId?: number) => {
    if (editId) {
      const updated = await clinicApi.updateStaff(editId, payload);
      setDb((prev) =>
        prev ? { ...prev, staff: prev.staff.map((s) => (s.id === editId ? updated : s)) } : prev
      );
      notify('Staff profile updated');
    } else {
      const created = await clinicApi.createStaff(payload);
      setDb((prev) => (prev ? { ...prev, staff: [...prev.staff, created] } : prev));
      notify('Staff member added');
    }
  };

  const handleDeleteStaff = async (id: number) => {
    await clinicApi.deleteStaff(id);
    setDb((prev) => (prev ? { ...prev, staff: prev.staff.filter((s) => s.id !== id) } : prev));
    notify('Staff member removed');
  };

  const handleSaveService = async (payload: Omit<ServiceItem, 'id'>, editId?: number) => {
    if (editId) {
      const updated = await clinicApi.updateService(editId, payload);
      setDb((prev) =>
        prev
          ? { ...prev, services: prev.services.map((s) => (s.id === editId ? updated : s)) }
          : prev
      );
      notify('Service pricing updated');
    } else {
      const created = await clinicApi.createService(payload);
      setDb((prev) => (prev ? { ...prev, services: [...prev.services, created] } : prev));
      notify('Service added to catalog');
    }
  };

  const handleDeleteService = async (id: number) => {
    await clinicApi.deleteService(id);
    setDb((prev) =>
      prev ? { ...prev, services: prev.services.filter((s) => s.id !== id) } : prev
    );
    notify('Service removed');
  };

  const handleSaveAppointment = async (
    payload: Omit<Appointment, 'id' | 'patientName'>,
    editId?: number
  ) => {
    if (editId) {
      const updated = await clinicApi.updateAppointment(editId, payload);
      setDb((prev) =>
        prev
          ? {
              ...prev,
              appointments: prev.appointments.map((a) => (a.id === editId ? updated : a)),
            }
          : prev
      );
      notify('Appointment updated');
    } else {
      const created = await clinicApi.createAppointment(payload);
      setDb((prev) =>
        prev ? { ...prev, appointments: [...prev.appointments, created] } : prev
      );
      notify('Appointment booked');
    }
  };

  const handleDeleteAppointment = async (id: number) => {
    await clinicApi.deleteAppointment(id);
    setDb((prev) =>
      prev ? { ...prev, appointments: prev.appointments.filter((a) => a.id !== id) } : prev
    );
    notify('Appointment deleted');
  };

  const handleSaveInvoice = async (
    payload: Omit<Invoice, 'id' | 'patientName' | 'balance'> & { useItemsSum?: boolean },
    editId?: number
  ) => {
    if (editId) {
      const updated = await clinicApi.updateInvoice(editId, payload);
      setDb((prev) =>
        prev
          ? { ...prev, invoices: prev.invoices.map((inv) => (inv.id === editId ? updated : inv)) }
          : prev
      );
      notify(`Invoice #${editId} updated`);
    } else {
      const created = await clinicApi.createInvoice(payload);
      setDb((prev) => (prev ? { ...prev, invoices: [...prev.invoices, created] } : prev));
      notify(`Invoice #${created.id} created`);
    }
  };

  const handleCreatePatientDirect = async (payload: Omit<Patient, 'id'>): Promise<Patient> => {
    const created = await clinicApi.createPatient(payload);
    setDb((prev) => (prev ? { ...prev, patients: [...prev.patients, created] } : prev));
    return created;
  };

  const handleCreateAppointmentDirect = async (
    payload: Omit<Appointment, 'id' | 'patientName'>
  ): Promise<Appointment> => {
    const created = await clinicApi.createAppointment(payload);
    setDb((prev) => (prev ? { ...prev, appointments: [...prev.appointments, created] } : prev));
    notify('Appointment confirmed');
    return created;
  };

  const handleRecordPayment = async (id: number, amount: number): Promise<void> => {
    const updated = await clinicApi.recordPayment(id, amount);
    setDb((prev) =>
      prev
        ? { ...prev, invoices: prev.invoices.map((inv) => (inv.id === id ? updated : inv)) }
        : prev
    );
    notify(`Payment applied to Invoice #${id}`);
  };

  const handleDeleteInvoice = async (id: number) => {
    await clinicApi.deleteInvoice(id);
    setDb((prev) =>
      prev ? { ...prev, invoices: prev.invoices.filter((inv) => inv.id !== id) } : prev
    );
    notify(`Invoice #${id} deleted`);
  };

  const handleSaveSettings = async (settings: ClinicSettings) => {
    const updated = await clinicApi.updateSettings(settings);
    setDb((prev) => (prev ? { ...prev, settings: updated } : prev));
    notify('Clinic settings saved');
  };

  const handleImportBackup = async (payload: unknown) => {
    const restored = await clinicApi.importBackup(payload);
    setDb(restored);
    notify('Backup imported successfully');
  };

  const handleResetWorkbook = async () => {
    const restored = await clinicApi.resetWorkbook();
    setDb(restored);
    notify('Original workbook data restored');
  };

  const triggerTopBarAction = () => {
    if (section === 'patients') {
      setPatientCreateKey((k) => k + 1);
    } else if (section === 'invoices') {
      setInvoiceCreateKey((k) => k + 1);
    } else {
      setSection('appointments');
      setApptCreateKey((k) => k + 1);
    }
  };

  const topBarActionLabel =
    section === 'patients'
      ? 'Add Patient'
      : section === 'invoices'
        ? 'Create Invoice'
        : 'Book Appointment';

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 p-6 sm:p-10">
        <div className="mx-auto max-w-6xl space-y-6">
          <div className="h-8 w-56 rounded-lg bg-slate-200 animate-pulse" />
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[1, 2, 3, 4].map((n) => (
              <div key={n} className="h-28 rounded-xl border border-slate-200 bg-white p-5" />
            ))}
          </div>
          <div className="h-96 rounded-xl border border-slate-200 bg-white" />
        </div>
      </div>
    );
  }

  if (loadError || !db) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 p-6">
        <div className="max-w-md rounded-xl border border-slate-200 bg-white p-6 text-center">
          <h1 className="text-lg font-bold text-slate-900">Unable to Connect to Clinic Workspace</h1>
          <p className="mt-2 text-sm text-slate-600">{loadError || 'Server unavailable.'}</p>
          <button
            type="button"
            onClick={fetchDb}
            className="mt-5 rounded-lg bg-blue-700 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-800"
          >
            Retry Connection
          </button>
        </div>
      </div>
    );
  }

  if (appMode === 'public') {
    return (
      <>
        <PublicSiteView
          db={db}
          onOpenManagement={(targetSection) => switchMode('manage', targetSection ?? 'dashboard')}
          onCreatePatient={handleCreatePatientDirect}
          onCreateAppointment={handleCreateAppointmentDirect}
          onRecordPayment={handleRecordPayment}
        />

        {toast && (
          <div
            role="status"
            aria-live="polite"
            className={`fixed bottom-5 right-5 z-50 rounded-lg px-4 py-2.5 text-sm font-medium text-white shadow-lg no-print ${
              toast.tone === 'err' ? 'bg-red-700' : 'bg-slate-900'
            }`}
          >
            {toast.message}
          </div>
        )}
      </>
    );
  }

  return (
    <>
      <Layout
        activeSection={section}
        onNavigate={setSection}
        clinicName={db.settings.clinicName}
        primaryActionLabel={topBarActionLabel}
        onPrimaryAction={triggerTopBarAction}
        onViewPublicSite={() => switchMode('public')}
      >
        {section === 'dashboard' && (
          <DashboardView
            db={db}
            onNavigate={setSection}
            onAddPatient={() => {
              setSection('patients');
              setPatientCreateKey((k) => k + 1);
            }}
            onBookAppointment={() => {
              setSection('appointments');
              setApptCreateKey((k) => k + 1);
            }}
            onCreateInvoice={() => {
              setSection('invoices');
              setInvoiceCreateKey((k) => k + 1);
            }}
            onEditAppointment={(appt) => {
              setEditAppointmentTarget(appt);
              setSection('appointments');
            }}
            onInspectInvoice={(inv) => {
              setInspectInvoiceTarget(inv);
              setSection('invoices');
            }}
          />
        )}

        {section === 'patients' && (
          <PatientsView
            patients={db.patients}
            appointments={db.appointments}
            invoices={db.invoices}
            currencySymbol={db.settings.currencySymbol}
            onSave={handleSavePatient}
            onDelete={handleDeletePatient}
            onBookForPatient={(patientId) => {
              setBookForPatientId(patientId);
              setSection('appointments');
            }}
            onCreateInvoiceForPatient={(patientId) => {
              setInvoiceForPatientId(patientId);
              setSection('invoices');
            }}
            externalCreateTrigger={patientCreateKey}
            onConsumeCreateTrigger={() => setPatientCreateKey(0)}
          />
        )}

        {section === 'appointments' && (
          <AppointmentsView
            appointments={db.appointments}
            patients={db.patients}
            staff={db.staff}
            services={db.services}
            onSave={handleSaveAppointment}
            onDelete={handleDeleteAppointment}
            onGenerateInvoice={(appt) => {
              setInvoiceFromAppointment(appt);
              setSection('invoices');
            }}
            initialEditAppointment={editAppointmentTarget}
            onClearInitialEdit={() => setEditAppointmentTarget(null)}
            initialCreateForPatientId={bookForPatientId}
            onClearInitialPatient={() => setBookForPatientId(null)}
            externalCreateTrigger={apptCreateKey}
            onConsumeCreateTrigger={() => setApptCreateKey(0)}
          />
        )}

        {section === 'invoices' && (
          <InvoicesView
            invoices={db.invoices}
            patients={db.patients}
            staff={db.staff}
            services={db.services}
            settings={db.settings}
            onSave={handleSaveInvoice}
            onRecordPayment={handleRecordPayment}
            onDelete={handleDeleteInvoice}
            draftFromAppointment={invoiceFromAppointment}
            onClearDraftAppointment={() => setInvoiceFromAppointment(null)}
            draftForPatientId={invoiceForPatientId}
            onClearDraftPatient={() => setInvoiceForPatientId(null)}
            initialInspectInvoice={inspectInvoiceTarget}
            onClearInspectInvoice={() => setInspectInvoiceTarget(null)}
            externalCreateTrigger={invoiceCreateKey}
            onConsumeCreateTrigger={() => setInvoiceCreateKey(0)}
          />
        )}

        {section === 'staff' && (
          <StaffView
            staff={db.staff}
            appointments={db.appointments}
            invoices={db.invoices}
            currencySymbol={db.settings.currencySymbol}
            onSave={handleSaveStaff}
            onDelete={handleDeleteStaff}
          />
        )}

        {section === 'services' && (
          <ServicesView
            services={db.services}
            currencySymbol={db.settings.currencySymbol}
            onSave={handleSaveService}
            onDelete={handleDeleteService}
          />
        )}

        {section === 'settings' && (
          <SettingsView
            db={db}
            onSaveSettings={handleSaveSettings}
            onImportBackup={handleImportBackup}
            onResetWorkbook={handleResetWorkbook}
          />
        )}
      </Layout>

      {toast && (
        <div
          role="status"
          aria-live="polite"
          className={`fixed bottom-5 right-5 z-50 rounded-lg px-4 py-2.5 text-sm font-medium text-white shadow-lg no-print ${
            toast.tone === 'err' ? 'bg-red-700' : 'bg-slate-900'
          }`}
        >
          {toast.message}
        </div>
      )}
    </>
  );
}
