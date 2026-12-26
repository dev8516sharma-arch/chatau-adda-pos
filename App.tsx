import React, { useState } from 'react';
import {
  LayoutDashboard,
  Receipt,
  UtensilsCrossed,
  BarChart3,
  CreditCard,
  TrendingDown,
  CalendarClock,
  Settings,
} from 'lucide-react';
import { ErrorBoundary } from './components/ErrorBoundary';
import { AuthScreen } from './components/AuthScreen';
import { DashboardView } from './components/DashboardView';
import { BillingView } from './components/BillingView';
import { MenuView } from './components/MenuView';
import { SalesView } from './components/SalesView';
import { PaymentsView } from './components/PaymentsView';
import { ExpensesView } from './components/ExpensesView';
import { ClosingView } from './components/ClosingView';
import { SettingsView } from './components/SettingsView';
import { PWAInstallButton } from './components/PWAInstallButton';
import { OfflineIndicator } from './components/OfflineIndicator';
import { useAuth } from './hooks/useAuth';
import { usePosData } from './hooks/usePosData';
import { useDemoPosData } from './hooks/useDemoPosData';
import * as livePosService from './firebase/posService';
import type { PosActions } from './types/posActions';
import type { AppView } from './types/pos';

const LIVE_ACTIONS: PosActions = {
  addMenuItem: livePosService.addMenuItem,
  updateMenuItem: livePosService.updateMenuItem,
  toggleMenuAvailability: livePosService.toggleMenuAvailability,
  deleteMenuItem: livePosService.deleteMenuItem,
  createSaleAndPayment: livePosService.createSaleAndPayment,
  recordCreditPayment: livePosService.recordCreditPayment,
  addExpense: livePosService.addExpense,
  updateExpense: livePosService.updateExpense,
  deleteExpense: livePosService.deleteExpense,
  saveSettings: livePosService.saveSettings,
  saveDailyClosing: livePosService.saveDailyClosing,
};

const NAV_ITEMS: Array<{ id: AppView; label: string; icon: React.ComponentType<{ className?: string }> }> = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'billing', label: 'Billing', icon: Receipt },
  { id: 'menu', label: 'Menu', icon: UtensilsCrossed },
  { id: 'sales', label: 'Sales', icon: BarChart3 },
  { id: 'payments', label: 'Payments', icon: CreditCard },
  { id: 'expenses', label: 'Expenses', icon: TrendingDown },
  { id: 'closing', label: 'Closing', icon: CalendarClock },
  { id: 'settings', label: 'Settings', icon: Settings },
];

const MOBILE_BOTTOM_NAV: Array<{ id: AppView; label: string; icon: React.ComponentType<{ className?: string }> }> = [
  { id: 'dashboard', label: 'Home', icon: LayoutDashboard },
  { id: 'menu', label: 'Menu', icon: UtensilsCrossed },
  { id: 'sales', label: 'Sales', icon: BarChart3 },
  { id: 'settings', label: 'Settings', icon: Settings },
];

function PosShell() {
  const auth = useAuth();
  const [demoMode, setDemoMode] = useState(false);
  const liveData = usePosData(!demoMode && auth.authReady && auth.isAdmin);
  const demo = useDemoPosData();
  const [view, setView] = useState<AppView>('dashboard');

  const activeData = demoMode ? demo.data : liveData;
  const activeActions = demoMode ? demo.actions : LIVE_ACTIONS;

  if (!demoMode && (!auth.authReady || (auth.user && !auth.adminCheckDone))) {
    return (
      <div className="min-h-screen bg-[#0D110F] flex items-center justify-center p-4">
        <div className="text-center">
          <div className="w-12 h-12 rounded-xl bg-[#15803D] flex items-center justify-center mx-auto mb-3">
            <span className="font-display text-white font-extrabold text-xl">CA</span>
          </div>
          <p className="text-sm font-medium text-white">Loading CHATAU ADDA POS...</p>
        </div>
      </div>
    );
  }

  if (!demoMode && (!auth.user || !auth.isAdmin)) {
    return <AuthScreen auth={auth} onEnterDemo={() => { setDemoMode(true); setView('dashboard'); }} />;
  }

  const renderView = () => {
    switch (view) {
      case 'dashboard':
        return <DashboardView data={activeData} onNavigate={setView} />;
      case 'billing':
        return <BillingView data={activeData} actions={activeActions} onNavigate={setView} />;
      case 'menu':
        return <MenuView data={activeData} actions={activeActions} />;
      case 'sales':
        return <SalesView data={activeData} onNavigate={setView} />;
      case 'payments':
        return <PaymentsView data={activeData} actions={activeActions} />;
      case 'expenses':
        return <ExpensesView data={activeData} actions={activeActions} />;
      case 'closing':
        return <ClosingView data={activeData} actions={activeActions} />;
      case 'settings':
        return (
          <SettingsView
            data={activeData}
            actions={activeActions}
            auth={auth}
            demoMode={demoMode}
            onExitDemo={() => {
              setDemoMode(false);
              setView('dashboard');
            }}
          />
        );
      default:
        return <DashboardView data={activeData} onNavigate={setView} />;
    }
  };

  return (
    <div className="min-h-screen bg-[#F6F7F6] text-[#0D110F] flex">
      {/* Desktop Left Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-60 lg:fixed lg:inset-y-0 lg:left-0 bg-[#0D110F] text-white z-40">
        <div className="h-16 px-5 flex items-center border-b border-white/10">
          <button
            type="button"
            onClick={() => setView('dashboard')}
            className="font-display text-base font-extrabold tracking-tight text-white whitespace-nowrap shrink-0"
          >
            {activeData.settings.restaurantName}
          </button>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
          {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
            const active = view === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setView(id)}
                className={`w-full h-11 px-3.5 rounded-xl flex items-center gap-3 text-sm font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-[#15803D] text-white'
                    : 'text-[#B5C0B9] hover:bg-white/10 hover:text-white'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                {label}
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-white/10 text-xs text-[#8E9B93]">
          <p className="truncate font-mono">{demoMode ? 'Demo Preview (Offline)' : auth.user?.email}</p>
        </div>
      </aside>

      {/* Main Content Shell */}
      <div className="flex-1 flex flex-col min-w-0 lg:pl-60">
        {/* Compact Top Bar */}
        <header className="sticky top-0 z-30 h-14 bg-white/95 backdrop-blur-md border-b border-[#E2E7E3] px-4 lg:px-6 flex items-center justify-between gap-4 pt-safe">
          <button
            type="button"
            onClick={() => setView('dashboard')}
            className="font-display text-base font-extrabold tracking-tight text-[#0D110F] whitespace-nowrap shrink-0"
          >
            {activeData.settings.restaurantName}
          </button>

          <div className="flex items-center gap-2 shrink-0">
            {demoMode && (
              <button
                type="button"
                onClick={() => {
                  setDemoMode(false);
                  setView('dashboard');
                }}
                className="h-9 px-3 rounded-lg border border-amber-700 text-amber-800 bg-amber-50 text-xs font-semibold hover:bg-amber-100 whitespace-nowrap shrink-0"
              >
                Exit Demo
              </button>
            )}
            <PWAInstallButton variant="compact" />
            {view !== 'billing' && (
              <button
                type="button"
                onClick={() => setView('billing')}
                className="h-9 px-3.5 rounded-lg bg-[#0D110F] text-white text-xs font-semibold hover:bg-[#1E2622] transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
              >
                <Receipt className="w-3.5 h-3.5" />
                New Bill
              </button>
            )}
          </div>
        </header>

        {/* Scrollable Workspace */}
        <main className="flex-1 w-full max-w-7xl mx-auto p-4 lg:p-6 pb-24 lg:pb-8">
          {demoMode && (
            <div className="mb-4 rounded-xl bg-amber-50 border border-amber-200 px-4 py-2.5 text-xs text-amber-900 flex items-center justify-between gap-3">
              <span>
                <strong>Demo Preview Mode:</strong> Sample data is shown strictly in memory. Nothing is saved to your live Firebase database.
              </span>
            </div>
          )}
          {renderView()}
        </main>
      </div>

      {/* Mobile Fixed Bottom Navigation */}
      <nav
        aria-label="Primary navigation"
        className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-[#E2E7E3] pb-safe"
      >
        <div className="grid grid-cols-4 h-16">
          {MOBILE_BOTTOM_NAV.map(({ id, label, icon: Icon }) => {
            const active =
              view === id ||
              (id === 'dashboard' &&
                (view === 'billing' || view === 'payments' || view === 'expenses' || view === 'closing'));
            return (
              <button
                key={id}
                type="button"
                onClick={() => setView(id)}
                className={`flex flex-col items-center justify-center gap-1 min-h-[44px] transition-colors ${
                  active ? 'text-[#15803D]' : 'text-[#6B7670] hover:text-[#0D110F]'
                }`}
              >
                <Icon className="w-5 h-5" />
                <span className="text-[11px] font-semibold leading-none">{label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      <OfflineIndicator />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <PosShell />
    </ErrorBoundary>
  );
}
