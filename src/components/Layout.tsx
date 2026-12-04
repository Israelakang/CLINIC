import React, { useState } from 'react';
import {
  Calendar,
  CreditCard,
  Globe,
  LayoutDashboard,
  Menu,
  Plus,
  Settings,
  Stethoscope,
  Users,
  BriefcaseMedical,
  X,
} from 'lucide-react';
import type { NavigationSection } from '../types/clinic';

interface LayoutProps {
  activeSection: NavigationSection;
  onNavigate: (section: NavigationSection) => void;
  clinicName: string;
  primaryActionLabel: string;
  onPrimaryAction: () => void;
  onViewPublicSite: () => void;
  children: React.ReactNode;
}

const navGroups: Array<{
  label: string;
  items: Array<{ id: NavigationSection; label: string; icon: React.ComponentType<{ className?: string }> }>;
}> = [
  {
    label: 'Workspace',
    items: [
      { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
      { id: 'patients', label: 'Patients', icon: Users },
      { id: 'appointments', label: 'Appointments', icon: Calendar },
      { id: 'invoices', label: 'Invoices & Billing', icon: CreditCard },
    ],
  },
  {
    label: 'Management',
    items: [
      { id: 'staff', label: 'Staff Directory', icon: Stethoscope },
      { id: 'services', label: 'Services & Pricing', icon: BriefcaseMedical },
      { id: 'settings', label: 'Data & Settings', icon: Settings },
    ],
  },
];

const sectionTitles: Record<NavigationSection, string> = {
  dashboard: 'Dashboard',
  patients: 'Patients',
  appointments: 'Appointments',
  invoices: 'Invoices & Billing',
  staff: 'Staff Directory',
  services: 'Services & Pricing',
  settings: 'Data & Settings',
};

export function Layout({
  activeSection,
  onNavigate,
  clinicName,
  primaryActionLabel,
  onPrimaryAction,
  onViewPublicSite,
  children,
}: LayoutProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const todayFormatted = new Date().toLocaleDateString('en-GB', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });

  const handleSelect = (id: NavigationSection) => {
    onNavigate(id);
    setMobileMenuOpen(false);
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      {/* Top Bar */}
      <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-8 border-b border-slate-200 bg-white px-4 sm:px-6 no-print">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            aria-label="Toggle navigation menu"
            className="flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 lg:hidden shrink-0"
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
          <div className="flex items-center gap-2 text-sm min-w-0">
            <span className="font-display text-base font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0">
              {clinicName}
            </span>
            <span className="text-slate-300 hidden sm:inline" aria-hidden="true">
              /
            </span>
            <span className="text-slate-600 font-medium truncate hidden sm:inline">
              {sectionTitles[activeSection]}
            </span>
          </div>
        </div>

        <div className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-500">
          <button
            type="button"
            onClick={() => handleSelect('patients')}
            className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
          >
            Patients
          </button>
          <button
            type="button"
            onClick={() => handleSelect('appointments')}
            className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
          >
            Schedule
          </button>
          <button
            type="button"
            onClick={() => handleSelect('invoices')}
            className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
          >
            Billing
          </button>
          <span className="text-slate-300" aria-hidden="true">
            |
          </span>
          <span className="font-mono text-xs text-slate-500 whitespace-nowrap shrink-0">
            {todayFormatted}
          </span>
        </div>

        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={onPrimaryAction}
            className="inline-flex items-center gap-1.5 rounded-lg bg-blue-700 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-blue-800 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
          >
            <Plus className="h-4 w-4" />
            <span>{primaryActionLabel}</span>
          </button>
        </div>
      </header>

      <div className="flex min-h-[calc(100vh-4rem)]">
        {/* Desktop Sidebar */}
        <aside className="hidden lg:flex w-60 shrink-0 flex-col justify-between border-r border-slate-200 bg-white px-3 py-5 no-print">
          <nav className="space-y-6" aria-label="Clinic navigation">
            {navGroups.map((group) => (
              <div key={group.label}>
                <div className="px-3 pb-2 text-xs font-semibold tracking-wide text-slate-400">
                  {group.label}
                </div>
                <div className="space-y-1">
                  {group.items.map((item) => {
                    const Icon = item.icon;
                    const active = activeSection === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => handleSelect(item.id)}
                        className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm transition-colors whitespace-nowrap ${
                          active
                            ? 'bg-blue-50 font-semibold text-blue-700'
                            : 'font-medium text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                        }`}
                      >
                        <Icon className={`h-4 w-4 shrink-0 ${active ? 'text-blue-700' : 'text-slate-400'}`} />
                        <span className="truncate">{item.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </nav>

          <div className="border-t border-slate-200 pt-4">
            <button
              type="button"
              onClick={onViewPublicSite}
              className="flex w-full items-center gap-3 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5 text-left text-sm font-medium text-slate-700 transition-colors hover:bg-slate-100 whitespace-nowrap"
            >
              <Globe className="h-4 w-4 shrink-0 text-slate-500" />
              <span className="truncate">Public Clinic Site</span>
            </button>
          </div>
        </aside>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <div
            className="fixed inset-0 z-40 flex lg:hidden no-print"
            onClick={(e) => {
              if (e.target === e.currentTarget) setMobileMenuOpen(false);
            }}
          >
            <div className="fixed inset-0 bg-slate-950/40" onClick={() => setMobileMenuOpen(false)} />
            <aside className="relative z-10 flex w-64 flex-col justify-between border-r border-slate-200 bg-white px-3 py-5">
              <nav className="space-y-6" aria-label="Mobile clinic navigation">
                {navGroups.map((group) => (
                  <div key={group.label}>
                    <div className="px-3 pb-2 text-xs font-semibold tracking-wide text-slate-400">
                      {group.label}
                    </div>
                    <div className="space-y-1">
                      {group.items.map((item) => {
                        const Icon = item.icon;
                        const active = activeSection === item.id;
                        return (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => handleSelect(item.id)}
                            className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm transition-colors whitespace-nowrap ${
                              active
                                ? 'bg-blue-50 font-semibold text-blue-700'
                                : 'font-medium text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                            }`}
                          >
                            <Icon className={`h-4 w-4 shrink-0 ${active ? 'text-blue-700' : 'text-slate-400'}`} />
                            <span>{item.label}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </nav>

              <div className="border-t border-slate-200 pt-4">
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    onViewPublicSite();
                  }}
                  className="flex w-full items-center gap-3 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5 text-left text-sm font-medium text-slate-700 hover:bg-slate-100 whitespace-nowrap"
                >
                  <Globe className="h-4 w-4 shrink-0 text-slate-500" />
                  <span>Public Clinic Site</span>
                </button>
              </div>
            </aside>
          </div>
        )}

        {/* Main Content Viewport */}
        <main className="min-w-0 flex-1 px-4 py-6 sm:px-8 sm:py-7">
          <div className="mx-auto max-w-[1360px]">{children}</div>
        </main>
      </div>
    </div>
  );
}
