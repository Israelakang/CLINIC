import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Calendar,
  CheckCircle2,
  Clock,
  CreditCard,
  MapPin,
  Phone,
  Printer,
  Search,
  Stethoscope,
  UserCheck,
} from 'lucide-react';
import type {
  Appointment,
  ClinicDatabase,
  Invoice,
  Patient,
} from '../types/clinic';
import { formatDate, formatMoney, formatPhone, initialsFor, patientDisplayName } from '../utils/format';
import { Modal } from './Modal';

interface PublicSiteViewProps {
  db: ClinicDatabase;
  onOpenManagement: (targetSection?: 'dashboard' | 'appointments' | 'patients' | 'invoices') => void;
  onCreatePatient: (payload: Omit<Patient, 'id'>) => Promise<Patient>;
  onCreateAppointment: (payload: Omit<Appointment, 'id' | 'patientName'>) => Promise<Appointment>;
  onRecordPayment: (invoiceId: number, amount: number) => Promise<void>;
}

const HERO_IMG = '/src/assets/images/hero_nigerian_clinic_1796385974830.jpg';
const DIAGNOSTIC_IMG = '/src/assets/images/nigerian_diagnostic_care_1796385974346.jpg';
const CARE_TEAM_IMG = '/src/assets/images/nigerian_care_team_1796385975976.jpg';

export function PublicSiteView({
  db,
  onOpenManagement,
  onCreatePatient,
  onCreateAppointment,
  onRecordPayment,
}: PublicSiteViewProps) {
  const currency = db.settings.currencySymbol;

  // Image fallback flags
  const [heroImgErr, setHeroImgErr] = useState(false);
  const [diagImgErr, setDiagImgErr] = useState(false);
  const [teamImgErr, setTeamImgErr] = useState(false);

  // Booking state
  const [bookingMode, setBookingMode] = useState<'new' | 'returning'>('new');
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [birthDate, setBirthDate] = useState('');
  const [visitType, setVisitType] = useState('Walk-In');
  const [returningPatientId, setReturningPatientId] = useState<number>(db.patients[0]?.id ?? 0);

  const [selectedServiceName, setSelectedServiceName] = useState(db.services[0]?.name ?? '');
  const [selectedStaffName, setSelectedStaffName] = useState(db.staff[0]?.name ?? '');
  const [apptDate, setApptDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 1);
    return d.toISOString().slice(0, 10);
  });
  const [apptTime, setApptTime] = useState('10:00');
  const [visitReason, setVisitReason] = useState('');
  const [bookingBusy, setBookingBusy] = useState(false);
  const [bookingError, setBookingError] = useState('');
  const [confirmedBooking, setConfirmedBooking] = useState<{
    appointment: Appointment;
    patientName: string;
    servicePrice: number;
  } | null>(null);

  // Patient Lookup Portal state
  const [lookupQuery, setLookupQuery] = useState('');
  const [activeLookupQuery, setActiveLookupQuery] = useState('');
  const [payingInvoice, setPayingInvoice] = useState<Invoice | null>(null);
  const [payAmount, setPayAmount] = useState('');
  const [payBusy, setPayBusy] = useState(false);
  const [receiptInvoice, setReceiptInvoice] = useState<Invoice | null>(null);

  const selectedService = useMemo(
    () => db.services.find((s) => s.name === selectedServiceName) ?? db.services[0],
    [db.services, selectedServiceName]
  );

  React.useEffect(() => {
    if (db.services.length > 0 && !db.services.some((s) => s.name === selectedServiceName)) {
      setSelectedServiceName(db.services[0].name);
    }
    if (db.staff.length > 0 && !db.staff.some((s) => s.name === selectedStaffName)) {
      setSelectedStaffName(db.staff[0].name);
    }
    if (db.patients.length > 0 && !db.patients.some((p) => p.id === returningPatientId)) {
      setReturningPatientId(db.patients[0].id);
    }
  }, [db.services, db.staff, db.patients, selectedServiceName, selectedStaffName, returningPatientId]);

  const scrollToSection = (id: string) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const prefillServiceAndScroll = (serviceName: string) => {
    setSelectedServiceName(serviceName);
    setConfirmedBooking(null);
    scrollToSection('book');
  };

  const prefillStaffAndScroll = (staffName: string) => {
    setSelectedStaffName(staffName);
    setConfirmedBooking(null);
    scrollToSection('book');
  };

  const handleBookSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBookingError('');
    setBookingBusy(true);

    try {
      let patientId = returningPatientId;
      let displayPatientName = '';

      if (bookingMode === 'new') {
        const cleanEmail = email.trim().toLowerCase();
        const existingMatch = cleanEmail
          ? db.patients.find((p) => p.email.toLowerCase() === cleanEmail)
          : undefined;

        if (existingMatch) {
          patientId = existingMatch.id;
          displayPatientName = patientDisplayName(existingMatch);
        } else {
          if (!firstName.trim() || !lastName.trim()) {
            throw new Error('Please enter both your first and last name.');
          }
          if (!phone.trim() && !email.trim()) {
            throw new Error('Please provide a phone number or email address for confirmation.');
          }
          const createdPatient = await onCreatePatient({
            firstName: firstName.trim(),
            lastName: lastName.trim(),
            type: visitType,
            phone: phone.trim(),
            email: email.trim(),
            address: '',
            city: '',
            state: '',
            zip: '',
            startDate: new Date().toISOString().slice(0, 10),
            birthDate,
            notes: 'Registered via online patient booking.',
          });
          patientId = createdPatient.id;
          displayPatientName = patientDisplayName(createdPatient);
        }
      } else {
        const found = db.patients.find((p) => p.id === returningPatientId);
        if (!found) {
          throw new Error('Please select your patient profile.');
        }
        displayPatientName = patientDisplayName(found);
      }

      if (!selectedStaffName) {
        throw new Error('Please select an attending clinician.');
      }

      const createdAppt = await onCreateAppointment({
        patientId,
        date: apptDate,
        startTime: apptTime,
        duration: selectedService?.duration || '01:00',
        staffName: selectedStaffName,
        serviceName: selectedServiceName,
        visitReason: visitReason.trim() || 'Online consultation booking',
        doctorNotes: '',
      });

      setConfirmedBooking({
        appointment: createdAppt,
        patientName: displayPatientName,
        servicePrice: selectedService?.price ?? 0,
      });

      // Reset form inputs
      setFirstName('');
      setLastName('');
      setPhone('');
      setEmail('');
      setBirthDate('');
      setVisitReason('');
    } catch (err) {
      setBookingError(err instanceof Error ? err.message : 'Unable to submit booking.');
    } finally {
      setBookingBusy(false);
    }
  };

  // Patient portal matched records
  const matchedPatient = useMemo(() => {
    const q = activeLookupQuery.trim().toLowerCase();
    if (!q) return null;
    return (
      db.patients.find((p) => p.email && p.email.toLowerCase() === q) ||
      db.patients.find((p) => patientDisplayName(p).toLowerCase() === q) ||
      db.patients.find(
        (p) =>
          patientDisplayName(p).toLowerCase().includes(q) ||
          (p.email && p.email.toLowerCase().includes(q)) ||
          (p.phone && p.phone.replace(/\D/g, '').includes(q.replace(/\D/g, '')) && q.replace(/\D/g, '').length >= 4)
      ) ||
      null
    );
  }, [db.patients, activeLookupQuery]);

  const patientAppointments = useMemo(() => {
    if (!matchedPatient) return [];
    return db.appointments
      .filter((a) => a.patientId === matchedPatient.id)
      .sort((a, b) => `${b.date}T${b.startTime}`.localeCompare(`${a.date}T${a.startTime}`));
  }, [db.appointments, matchedPatient]);

  const patientInvoices = useMemo(() => {
    if (!matchedPatient) return [];
    return db.invoices
      .filter((inv) => inv.patientId === matchedPatient.id)
      .sort((a, b) => b.id - a.id);
  }, [db.invoices, matchedPatient]);

  const clinicianVisitCounts = useMemo(() => {
    const map = new Map<string, number>();
    db.appointments.forEach((a) => {
      map.set(a.staffName, (map.get(a.staffName) ?? 0) + 1);
    });
    return map;
  }, [db.appointments]);

  const handlePortalSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setActiveLookupQuery(lookupQuery);
  };

  const handlePortalPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!payingInvoice) return;
    const amt = Number(payAmount);
    if (!Number.isFinite(amt) || amt <= 0) return;
    setPayBusy(true);
    try {
      await onRecordPayment(payingInvoice.id, amt);
      setPayingInvoice(null);
      setPayAmount('');
    } finally {
      setPayBusy(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      {/* Top Bar Contract: [Brand title, one line] — [4 nav links] — [1 primary action] */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-xs no-print">
        <div className="mx-auto flex h-16 max-w-[1280px] items-center justify-between gap-8 px-4 sm:px-8">
          <a
            href="#top"
            onClick={(e) => {
              e.preventDefault();
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="font-display text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
          >
            {db.settings.clinicName}
          </a>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600">
            <button
              type="button"
              onClick={() => scrollToSection('services')}
              className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Services
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('clinicians')}
              className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Clinicians
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('book')}
              className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Book Visit
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('portal')}
              className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Patient Lookup
            </button>
          </nav>

          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={() => onOpenManagement('dashboard')}
              className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-slate-800 whitespace-nowrap shrink-0"
            >
              Management Portal
            </button>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section id="top" className="border-b border-slate-200 bg-white no-print">
        <div className="mx-auto max-w-[1280px] px-4 py-12 sm:px-8 lg:py-16">
          <div className="grid grid-cols-1 items-stretch gap-10 lg:grid-cols-12">
            <div className="flex flex-col justify-between lg:col-span-6">
              <div>
                <div className="text-xs font-medium text-slate-500">
                  Outpatient Medical Practice · Direct &amp; Referral Appointments
                </div>

                <h1
                  className="mt-4 font-display font-bold tracking-tight text-slate-900 leading-[1.08]"
                  style={{ fontSize: 'clamp(2.25rem, 4vw, 3.5rem)', textWrap: 'balance' }}
                >
                  Focused outpatient care with transparent scheduling and billing.
                </h1>

                <p className="mt-5 max-w-xl text-base leading-relaxed text-slate-600">
                  Book evaluations, diagnostic imaging, lab panels, and specialist treatments
                  directly with our attending physicians. Every visit and itemized bill syncs
                  directly with our clinic care desk.
                </p>

                <div className="mt-8 flex flex-wrap items-center gap-4">
                  <button
                    type="button"
                    onClick={() => scrollToSection('book')}
                    className="inline-flex items-center gap-2 rounded-lg bg-blue-700 px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-blue-800 whitespace-nowrap shrink-0"
                  >
                    <span>Book an Appointment</span>
                    <ArrowRight className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => scrollToSection('portal')}
                    className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-5 py-3 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap shrink-0"
                  >
                    <span>Check Visits &amp; Invoices</span>
                  </button>
                </div>
              </div>

              <div className="mt-10 flex flex-wrap items-center gap-x-6 gap-y-2 border-t border-slate-200 pt-5 text-xs text-slate-500">
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="h-3.5 w-3.5 text-slate-400" />
                  <span>{db.settings.clinicAddress}</span>
                </span>
                <span className="inline-flex items-center gap-1.5 font-mono">
                  <Phone className="h-3.5 w-3.5 text-slate-400" />
                  <span>{db.settings.clinicPhone}</span>
                </span>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="h-full min-h-[300px] overflow-hidden rounded-xl border border-slate-200 bg-slate-100">
                {!heroImgErr ? (
                  <img
                    src={HERO_IMG}
                    alt={`${db.settings.clinicName} reception lounge and patient check-in desk`}
                    referrerPolicy="no-referrer"
                    onError={() => setHeroImgErr(true)}
                    className="h-full w-full object-cover object-left lg:h-full"
                  />
                ) : (
                  <div className="flex h-full min-h-[320px] flex-col items-center justify-center bg-slate-100 p-8 text-center">
                    <Stethoscope className="h-10 w-10 text-blue-700" />
                    <div className="mt-3 font-display text-lg font-semibold text-slate-900">
                      {db.settings.clinicName}
                    </div>
                    <p className="mt-1 text-sm text-slate-500">{db.settings.clinicAddress}</p>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* 4-Column Proof Strip below hero split */}
          <div className="mt-10 grid grid-cols-2 gap-6 border-t border-slate-200 pt-8 sm:grid-cols-4">
            <div>
              <div className="font-mono text-2xl font-bold tabular-nums text-slate-900">
                {db.staff.length}
              </div>
              <div className="mt-1 text-xs text-slate-500">Attending Physicians</div>
            </div>
            <div>
              <div className="font-mono text-2xl font-bold tabular-nums text-slate-900">
                {db.services.length}
              </div>
              <div className="mt-1 text-xs text-slate-500">Clinical Procedures</div>
            </div>
            <div>
              <div className="font-mono text-2xl font-bold tabular-nums text-slate-900">
                {db.appointments.length}
              </div>
              <div className="mt-1 text-xs text-slate-500">Visits Coordinated</div>
            </div>
            <div>
              <div className="font-mono text-2xl font-bold tabular-nums text-slate-900">
                {db.settings.defaultTerms}
              </div>
              <div className="mt-1 text-xs text-slate-500">Standard Billing Terms</div>
            </div>
          </div>
        </div>
      </section>

      {/* Services & Transparent Fee Schedule */}
      <section id="services" className="mx-auto max-w-[1280px] px-4 py-16 sm:px-8 no-print">
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
          <div className="lg:col-span-5 space-y-6">
            <div>
              <div className="text-xs font-semibold text-blue-700">Services &amp; Fee Schedule</div>
              <h2
                className="mt-2 font-display text-3xl font-bold tracking-tight text-slate-900"
                style={{ textWrap: 'balance' }}
              >
                Clear procedure durations and upfront patient pricing.
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-slate-600">
                All services below reflect live clinic rates set by administration. Select any
                procedure to start an appointment request with the corresponding duration.
              </p>
            </div>

            <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
              {!diagImgErr ? (
                <img
                  src={DIAGNOSTIC_IMG}
                  alt="Nigerian physician consulting with a patient in the diagnostic evaluation room"
                  referrerPolicy="no-referrer"
                  onError={() => setDiagImgErr(true)}
                  className="aspect-[4/3] w-full object-cover"
                />
              ) : (
                <div className="flex aspect-[4/3] items-center justify-center bg-slate-100 p-6 text-sm text-slate-500">
                  Diagnostic &amp; Outpatient Examination Suite
                </div>
              )}
              <div className="border-t border-slate-200 p-5">
                <div className="text-sm font-semibold text-slate-900">
                  Direct Diagnostics &amp; Acute Treatment
                </div>
                <p className="mt-1 text-xs leading-relaxed text-slate-500">
                  On-site X-ray evaluation, laboratory panels, orthopedic casting, and wound care
                  under one roof.
                </p>
              </div>
            </div>
          </div>

          <div className="lg:col-span-7">
            <div className="divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white">
              {db.services.map((srv, index) => (
                <div
                  key={srv.id}
                  className="flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0">
                    <div className="flex items-baseline gap-2.5">
                      <span className="font-mono text-xs font-semibold tabular-nums text-slate-400">
                        {String(index + 1).padStart(2, '0')}.
                      </span>
                      <h3 className="text-base font-semibold text-slate-900">{srv.name}</h3>
                    </div>
                    <p className="mt-1 text-sm text-slate-600">
                      {srv.description || 'Standard clinical consultation and care.'}
                    </p>
                    <div className="mt-1.5 flex items-center gap-2 text-xs text-slate-500">
                      <Clock className="h-3.5 w-3.5 text-slate-400" />
                      <span>Duration {srv.duration}</span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-4 sm:justify-end shrink-0">
                    <div className="text-left sm:text-right">
                      <div className="text-[11px] text-slate-500">Standard Fee</div>
                      <div className="font-mono text-lg font-bold tabular-nums text-slate-900">
                        {formatMoney(srv.price, currency)}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => prefillServiceAndScroll(srv.name)}
                      className="rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 transition-colors hover:border-blue-600 hover:text-blue-700 whitespace-nowrap shrink-0"
                    >
                      Select
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Attending Clinicians Directory */}
      <section id="clinicians" className="border-y border-slate-200 bg-white no-print">
        <div className="mx-auto max-w-[1280px] px-4 py-16 sm:px-8">
          <div className="grid grid-cols-1 items-start gap-10 lg:grid-cols-12">
            <div className="lg:col-span-4 space-y-5">
              <div>
                <div className="text-xs font-semibold text-blue-700">Medical Staff</div>
                <h2
                  className="mt-2 font-display text-3xl font-bold tracking-tight text-slate-900"
                  style={{ textWrap: 'balance' }}
                >
                  Attending clinicians across our practice.
                </h2>
                <p className="mt-3 text-sm leading-relaxed text-slate-600">
                  Choose a clinician below to pre-select them for your upcoming visit. Roster
                  updates in the Management Portal appear here automatically.
                </p>
              </div>

              <div className="overflow-hidden rounded-xl border border-slate-200 bg-slate-100">
                {!teamImgErr ? (
                  <img
                    src={CARE_TEAM_IMG}
                    alt="Senior Nigerian attending physician reviewing a patient chart"
                    referrerPolicy="no-referrer"
                    onError={() => setTeamImgErr(true)}
                    className="aspect-[4/3] w-full object-cover"
                  />
                ) : (
                  <div className="flex aspect-[4/3] items-center justify-center p-6 text-sm text-slate-500">
                    Attending Clinical Team
                  </div>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:col-span-8">
              {db.staff.map((doc) => {
                const count = clinicianVisitCounts.get(doc.name) ?? 0;
                return (
                  <div
                    key={doc.id}
                    className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5"
                  >
                    <div>
                      <div className="flex items-center gap-3">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-blue-50 font-display text-xs font-bold text-blue-700">
                          {initialsFor(doc.name)}
                        </div>
                        <div className="min-w-0">
                          <h3 className="font-semibold text-slate-900 truncate">{doc.name}</h3>
                          <div className="text-xs text-slate-500 truncate">
                            {[doc.city, doc.state].filter(Boolean).join(', ') || 'Main Clinic'}
                            <span className="mx-1.5" aria-hidden="true">
                              ·
                            </span>
                            <span className="font-mono tabular-nums">{count} visits</span>
                          </div>
                        </div>
                      </div>
                      <p className="mt-3 text-sm text-slate-600">
                        {doc.notes || 'General outpatient consultation and clinical care.'}
                      </p>
                    </div>

                    <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3">
                      <span className="font-mono text-xs text-slate-500">
                        {formatPhone(doc.phone)}
                      </span>
                      <button
                        type="button"
                        onClick={() => prefillStaffAndScroll(doc.name)}
                        className="text-xs font-semibold text-blue-700 hover:text-blue-800 whitespace-nowrap"
                      >
                        Book with {doc.name}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* Online Appointment Booking + Patient Lookup Grid */}
      <section className="mx-auto max-w-[1280px] px-4 py-16 sm:px-8 space-y-16 no-print">
        {/* Booking Engine */}
        <div id="book" className="grid grid-cols-1 gap-10 lg:grid-cols-12">
          <div className="lg:col-span-5 space-y-4">
            <div className="text-xs font-semibold text-blue-700">Online Scheduling</div>
            <h2
              className="font-display text-3xl font-bold tracking-tight text-slate-900"
              style={{ textWrap: 'balance' }}
            >
              Book an appointment directly into the clinic schedule.
            </h2>
            <p className="text-sm leading-relaxed text-slate-600">
              New patients are registered automatically when booking. Returning patients can select
              their existing profile to attach the new visit directly to their medical record.
            </p>

            {selectedService && (
              <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-2">
                <div className="text-xs font-semibold text-slate-500">Selected Procedure</div>
                <div className="flex items-baseline justify-between">
                  <span className="text-base font-semibold text-slate-900">
                    {selectedService.name}
                  </span>
                  <span className="font-mono text-lg font-bold tabular-nums text-blue-700">
                    {formatMoney(selectedService.price, currency)}
                  </span>
                </div>
                <p className="text-xs text-slate-600">{selectedService.description}</p>
                <div className="pt-1 font-mono text-xs text-slate-500">
                  Estimated duration: {selectedService.duration}
                </div>
              </div>
            )}
          </div>

          <div className="lg:col-span-7">
            <div className="rounded-xl border border-slate-200 bg-white p-6 sm:p-8">
              {confirmedBooking ? (
                <div className="space-y-5">
                  <div className="flex items-start gap-3">
                    <CheckCircle2 className="mt-0.5 h-6 w-6 shrink-0 text-emerald-600" />
                    <div>
                      <h3 className="text-lg font-bold text-slate-900">
                        Appointment Confirmed (#{confirmedBooking.appointment.id})
                      </h3>
                      <p className="mt-1 text-sm text-slate-600">
                        Your visit has been added to the clinic schedule and is immediately visible
                        in the Management Portal.
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4 rounded-lg border border-slate-200 bg-slate-50 p-4 text-sm">
                    <div>
                      <div className="text-xs text-slate-500">Patient</div>
                      <div className="font-semibold text-slate-900">
                        {confirmedBooking.patientName}
                      </div>
                    </div>
                    <div>
                      <div className="text-xs text-slate-500">Clinician</div>
                      <div className="font-semibold text-slate-900">
                        {confirmedBooking.appointment.staffName}
                      </div>
                    </div>
                    <div>
                      <div className="text-xs text-slate-500">Date &amp; Time</div>
                      <div className="font-mono text-xs font-semibold text-slate-900">
                        {formatDate(confirmedBooking.appointment.date)} ·{' '}
                        {confirmedBooking.appointment.startTime}
                      </div>
                    </div>
                    <div>
                      <div className="text-xs text-slate-500">Procedure &amp; Fee</div>
                      <div className="font-semibold text-slate-900">
                        {confirmedBooking.appointment.serviceName} (
                        {formatMoney(confirmedBooking.servicePrice, currency)})
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-3">
                    <button
                      type="button"
                      onClick={() => setConfirmedBooking(null)}
                      className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      Book Another Visit
                    </button>
                    <button
                      type="button"
                      onClick={() => onOpenManagement('appointments')}
                      className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800"
                    >
                      <span>Open in Management Portal</span>
                      <ArrowRight className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ) : (
                <form onSubmit={handleBookSubmit} className="space-y-5">
                  <div className="flex items-center justify-between gap-4 border-b border-slate-200 pb-4">
                    <h3 className="text-base font-semibold text-slate-900">
                      Patient Appointment Request
                    </h3>
                    <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1">
                      <button
                        type="button"
                        onClick={() => setBookingMode('new')}
                        className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                          bookingMode === 'new'
                            ? 'bg-white text-slate-900 shadow-xs'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        New Patient
                      </button>
                      <button
                        type="button"
                        onClick={() => setBookingMode('returning')}
                        className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                          bookingMode === 'returning'
                            ? 'bg-white text-slate-900 shadow-xs'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        Returning Patient
                      </button>
                    </div>
                  </div>

                  {bookingError && (
                    <div className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700">
                      {bookingError}
                    </div>
                  )}

                  {bookingMode === 'new' ? (
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <div>
                        <label className="mb-1 block text-xs font-semibold text-slate-700">
                          First Name *
                        </label>
                        <input
                          required
                          value={firstName}
                          onChange={(e) => setFirstName(e.target.value)}
                          placeholder="e.g. Amara"
                          className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-xs font-semibold text-slate-700">
                          Last Name *
                        </label>
                        <input
                          required
                          value={lastName}
                          onChange={(e) => setLastName(e.target.value)}
                          placeholder="e.g. Okafor"
                          className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-xs font-semibold text-slate-700">
                          Phone Number *
                        </label>
                        <input
                          type="tel"
                          required
                          value={phone}
                          onChange={(e) => setPhone(e.target.value)}
                          placeholder="(555) 014-8920"
                          className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-xs font-semibold text-slate-700">
                          Email Address
                        </label>
                        <input
                          type="email"
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          placeholder="patient@example.com"
                          className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-xs font-semibold text-slate-700">
                          Date of Birth
                        </label>
                        <input
                          type="date"
                          value={birthDate}
                          onChange={(e) => setBirthDate(e.target.value)}
                          className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-xs font-semibold text-slate-700">
                          Visit Category
                        </label>
                        <select
                          value={visitType}
                          onChange={(e) => setVisitType(e.target.value)}
                          className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
                        >
                          <option value="Walk-In">Walk-In</option>
                          <option value="Referral">Referral</option>
                          <option value="Insurance">Insurance</option>
                        </select>
                      </div>
                    </div>
                  ) : (
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-slate-700">
                        Select Existing Patient Profile *
                      </label>
                      <select
                        required
                        value={returningPatientId}
                        onChange={(e) => setReturningPatientId(Number(e.target.value))}
                        className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
                      >
                        {db.patients.map((p) => (
                          <option key={p.id} value={p.id}>
                            {patientDisplayName(p)}
                            {p.email ? ` (${p.email})` : ''}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}

                  <div className="grid grid-cols-1 gap-4 border-t border-slate-100 pt-4 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-slate-700">
                        Service / Procedure *
                      </label>
                      <select
                        required
                        value={selectedServiceName}
                        onChange={(e) => setSelectedServiceName(e.target.value)}
                        className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
                      >
                        {db.services.map((srv) => (
                          <option key={srv.id} value={srv.name}>
                            {srv.name} — {formatMoney(srv.price, currency)}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-slate-700">
                        Attending Clinician *
                      </label>
                      <select
                        required
                        value={selectedStaffName}
                        onChange={(e) => setSelectedStaffName(e.target.value)}
                        className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
                      >
                        {db.staff.map((s) => (
                          <option key={s.id} value={s.name}>
                            {s.name}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-slate-700">
                        Preferred Date *
                      </label>
                      <input
                        type="date"
                        required
                        value={apptDate}
                        onChange={(e) => setApptDate(e.target.value)}
                        className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-slate-700">
                        Preferred Time *
                      </label>
                      <input
                        type="time"
                        required
                        value={apptTime}
                        onChange={(e) => setApptTime(e.target.value)}
                        className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="mb-1 block text-xs font-semibold text-slate-700">
                        Reason for Visit
                      </label>
                      <input
                        type="text"
                        value={visitReason}
                        onChange={(e) => setVisitReason(e.target.value)}
                        placeholder="Describe symptoms or consultation focus"
                        className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
                      />
                    </div>
                  </div>

                  <div className="flex items-center justify-end pt-2">
                    <button
                      type="submit"
                      disabled={bookingBusy}
                      className="inline-flex items-center gap-2 rounded-lg bg-blue-700 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-blue-800 disabled:opacity-60"
                    >
                      <Calendar className="h-4 w-4" />
                      <span>{bookingBusy ? 'Confirming...' : 'Confirm Appointment'}</span>
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>
        </div>

        {/* Patient Portal Lookup */}
        <div id="portal" className="rounded-xl border border-slate-200 bg-white p-6 sm:p-8">
          <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-xl">
              <div className="text-xs font-semibold text-blue-700">Patient Visit &amp; Billing Portal</div>
              <h2 className="mt-1.5 font-display text-2xl font-bold tracking-tight text-slate-900">
                Look up your appointments and pay open invoices.
              </h2>
              <p className="mt-2 text-sm text-slate-600">
                Search by patient name, email, or phone number (for example:{' '}
                <button
                  type="button"
                  onClick={() => {
                    setLookupQuery('Fred@Fredders.com');
                    setActiveLookupQuery('Fred@Fredders.com');
                  }}
                  className="font-medium text-blue-700 hover:underline"
                >
                  Fred@Fredders.com
                </button>{' '}
                or{' '}
                <button
                  type="button"
                  onClick={() => {
                    setLookupQuery('Mary Badger');
                    setActiveLookupQuery('Mary Badger');
                  }}
                  className="font-medium text-blue-700 hover:underline"
                >
                  Mary Badger
                </button>
                ).
              </p>
            </div>

            <form onSubmit={handlePortalSearch} className="flex w-full max-w-md gap-2">
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={lookupQuery}
                  onChange={(e) => setLookupQuery(e.target.value)}
                  placeholder="Enter patient name, email, or phone..."
                  className="w-full rounded-lg border border-slate-200 bg-white py-2.5 pl-9 pr-3 text-sm focus:border-blue-600 focus:outline-none"
                />
              </div>
              <button
                type="submit"
                className="rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-800 whitespace-nowrap shrink-0"
              >
                Look Up
              </button>
            </form>
          </div>

          {activeLookupQuery && !matchedPatient && (
            <div className="mt-6 rounded-lg border border-slate-200 bg-slate-50 p-6 text-center text-sm text-slate-600">
              No patient profile matched &ldquo;{activeLookupQuery}&rdquo;. Try full name or the
              email used during booking.
            </div>
          )}

          {matchedPatient && (
            <div className="mt-8 space-y-6 border-t border-slate-200 pt-6">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-50 text-blue-700">
                    <UserCheck className="h-5 w-5" />
                  </div>
                  <div>
                    <div className="text-base font-bold text-slate-900">
                      {patientDisplayName(matchedPatient)}
                    </div>
                    <div className="text-xs text-slate-500">
                      Patient #{matchedPatient.id}
                      {matchedPatient.email ? ` · ${matchedPatient.email}` : ''}
                      {matchedPatient.phone ? ` · ${formatPhone(matchedPatient.phone)}` : ''}
                    </div>
                  </div>
                </div>
                <div className="font-mono text-sm font-semibold tabular-nums text-slate-700">
                  Total Balance Due:{' '}
                  <span className="text-amber-700">
                    {formatMoney(
                      patientInvoices.reduce((s, inv) => s + inv.balance, 0),
                      currency
                    )}
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                {/* Patient Appointments */}
                <div className="rounded-lg border border-slate-200">
                  <div className="border-b border-slate-200 bg-slate-50 px-4 py-3 text-xs font-semibold text-slate-600">
                    Scheduled Visits ({patientAppointments.length})
                  </div>
                  {patientAppointments.length === 0 ? (
                    <div className="p-5 text-xs text-slate-500">No visits on record.</div>
                  ) : (
                    <div className="max-h-72 overflow-y-auto divide-y divide-slate-100">
                      {patientAppointments.map((a) => (
                        <div key={a.id} className="flex items-center justify-between px-4 py-3 text-xs">
                          <div>
                            <div className="font-semibold text-slate-900">
                              {a.serviceName || 'Consultation'}
                            </div>
                            <div className="text-slate-500">
                              {a.staffName}
                              {a.visitReason ? ` · ${a.visitReason}` : ''}
                            </div>
                          </div>
                          <div className="text-right font-mono tabular-nums text-slate-700">
                            <div>{formatDate(a.date)}</div>
                            <div className="text-slate-500">{a.startTime}</div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Patient Invoices */}
                <div className="rounded-lg border border-slate-200">
                  <div className="border-b border-slate-200 bg-slate-50 px-4 py-3 text-xs font-semibold text-slate-600">
                    Billing &amp; Receipts ({patientInvoices.length})
                  </div>
                  {patientInvoices.length === 0 ? (
                    <div className="p-5 text-xs text-slate-500">No invoices on record.</div>
                  ) : (
                    <div className="max-h-72 overflow-y-auto divide-y divide-slate-100">
                      {patientInvoices.map((inv) => (
                        <div key={inv.id} className="flex items-center justify-between gap-3 px-4 py-3 text-xs">
                          <div>
                            <div className="font-mono font-semibold text-slate-900">
                              Invoice #{inv.id}{' '}
                              <span
                                className={`ml-1.5 font-sans ${
                                  inv.status === 'Fully Paid'
                                    ? 'text-emerald-700'
                                    : inv.status === 'Part. Paid'
                                      ? 'text-amber-700'
                                      : 'text-red-700'
                                }`}
                              >
                                · {inv.status}
                              </span>
                            </div>
                            <div className="mt-0.5 font-mono tabular-nums text-slate-500">
                              {formatDate(inv.date)} · Total {formatMoney(inv.total, currency)} · Bal{' '}
                              {formatMoney(inv.balance, currency)}
                            </div>
                          </div>

                          <div className="flex items-center gap-1.5 shrink-0">
                            {inv.balance > 0 && (
                              <button
                                type="button"
                                onClick={() => {
                                  setPayingInvoice(inv);
                                  setPayAmount(String(inv.balance));
                                }}
                                className="inline-flex items-center gap-1 rounded-md border border-emerald-200 bg-emerald-50 px-2.5 py-1.5 font-semibold text-emerald-800 hover:bg-emerald-100"
                              >
                                <CreditCard className="h-3.5 w-3.5" />
                                <span>Pay</span>
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => setReceiptInvoice(inv)}
                              title="Print receipt"
                              className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                            >
                              <Printer className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Quiet Footer */}
      <footer className="border-t border-slate-200 bg-white no-print">
        <div className="mx-auto flex max-w-[1280px] flex-col gap-6 px-4 py-10 sm:flex-row sm:items-center sm:justify-between sm:px-8">
          <div>
            <div className="font-display text-base font-bold text-slate-900">
              {db.settings.clinicName}
            </div>
            <div className="mt-1 text-xs text-slate-500">
              {db.settings.clinicAddress} · {db.settings.clinicPhone} · {db.settings.clinicEmail}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-6 text-xs font-medium text-slate-600">
            <button type="button" onClick={() => scrollToSection('services')} className="hover:text-slate-900">
              Services
            </button>
            <button type="button" onClick={() => scrollToSection('clinicians')} className="hover:text-slate-900">
              Clinicians
            </button>
            <button type="button" onClick={() => scrollToSection('book')} className="hover:text-slate-900">
              Book Visit
            </button>
            <button
              type="button"
              onClick={() => onOpenManagement('dashboard')}
              className="font-semibold text-blue-700 hover:text-blue-800"
            >
              Staff Management Portal
            </button>
          </div>
        </div>
      </footer>

      {/* Online Payment Modal */}
      <Modal
        open={Boolean(payingInvoice)}
        onClose={() => setPayingInvoice(null)}
        title={payingInvoice ? `Pay Invoice #${payingInvoice.id}` : 'Pay Invoice'}
        maxWidth="max-w-md"
      >
        {payingInvoice && (
          <form onSubmit={handlePortalPayment} className="space-y-4">
            <div className="rounded-lg border border-slate-200 bg-slate-50 p-3.5 text-sm space-y-1">
              <div className="flex justify-between">
                <span className="text-slate-500">Invoice Total</span>
                <span className="font-mono font-semibold text-slate-900">
                  {formatMoney(payingInvoice.total, currency)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Remaining Balance</span>
                <span className="font-mono font-semibold text-amber-700">
                  {formatMoney(payingInvoice.balance, currency)}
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
                value={payAmount}
                onChange={(e) => setPayAmount(e.target.value)}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 font-mono text-sm focus:border-blue-600 focus:outline-none"
              />
            </div>

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setPayingInvoice(null)}
                className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={payBusy}
                className="rounded-lg bg-emerald-700 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-800 disabled:opacity-60"
              >
                {payBusy ? 'Processing...' : 'Submit Payment'}
              </button>
            </div>
          </form>
        )}
      </Modal>

      {/* Printable Receipt */}
      {receiptInvoice && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 print:static print:bg-white print:p-0">
          <div className="w-full max-w-xl max-h-[92vh] overflow-y-auto rounded-xl border border-slate-200 bg-white p-8 shadow-xl print:max-h-none print:border-0 print:shadow-none print:p-0">
            <div className="flex items-start justify-between border-b border-slate-200 pb-5">
              <div>
                <h2 className="font-display text-xl font-bold text-slate-900">
                  {db.settings.clinicName}
                </h2>
                <p className="mt-1 text-xs text-slate-500">{db.settings.clinicAddress}</p>
                <p className="text-xs text-slate-500">{db.settings.clinicPhone}</p>
              </div>
              <div className="text-right">
                <div className="font-mono text-lg font-bold text-slate-900">
                  INVOICE #{receiptInvoice.id}
                </div>
                <div className="font-mono text-xs text-slate-500">
                  {formatDate(receiptInvoice.date)}
                </div>
              </div>
            </div>

            <div className="mt-5 flex justify-between text-sm">
              <div>
                <div className="text-xs font-semibold text-slate-500">Patient</div>
                <div className="font-semibold text-slate-900">
                  {matchedPatient
                    ? patientDisplayName(matchedPatient)
                    : receiptInvoice.patientName}
                </div>
              </div>
              <div className="text-right">
                <div className="text-xs font-semibold text-slate-500">Clinician</div>
                <div className="font-medium text-slate-900">
                  {receiptInvoice.staffName || '—'}
                </div>
              </div>
            </div>

            <table className="mt-5 w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs font-semibold text-slate-500">
                  <th className="py-2">Service</th>
                  <th className="py-2 text-right">Qty</th>
                  <th className="py-2 text-right">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {receiptInvoice.items.length === 0 ? (
                  <tr>
                    <td className="py-2.5 text-slate-900" colSpan={2}>
                      Clinical Services Summary
                    </td>
                    <td className="py-2.5 text-right font-mono tabular-nums text-slate-900">
                      {formatMoney(receiptInvoice.total, currency)}
                    </td>
                  </tr>
                ) : (
                  receiptInvoice.items.map((item) => (
                    <tr key={item.id}>
                      <td className="py-2.5 text-slate-900">{item.itemName}</td>
                      <td className="py-2.5 text-right font-mono tabular-nums text-slate-700">
                        {item.qty}
                      </td>
                      <td className="py-2.5 text-right font-mono tabular-nums text-slate-900">
                        {formatMoney(item.qty * item.unitPrice, currency)}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>

            <div className="mt-5 flex justify-end border-t border-slate-200 pt-4 text-sm">
              <div className="w-56 space-y-1">
                <div className="flex justify-between">
                  <span className="text-slate-500">Total</span>
                  <span className="font-mono font-semibold tabular-nums">
                    {formatMoney(receiptInvoice.total, currency)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Paid</span>
                  <span className="font-mono tabular-nums text-emerald-700">
                    {formatMoney(receiptInvoice.payments, currency)}
                  </span>
                </div>
                <div className="flex justify-between border-t border-slate-200 pt-1 font-bold">
                  <span>Balance</span>
                  <span className="font-mono tabular-nums">
                    {formatMoney(receiptInvoice.balance, currency)}
                  </span>
                </div>
              </div>
            </div>

            <div className="mt-7 flex justify-end gap-3 border-t border-slate-200 pt-4 no-print">
              <button
                type="button"
                onClick={() => setReceiptInvoice(null)}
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
    </div>
  );
}
