import type { ReactNode } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { ProtectedRoute } from './ProtectedRoute';
import { PermissionRoute } from './PermissionRoute';
import { LoginPage } from '@/pages/auth/LoginPage';
import { ForgotPasswordPage } from '@/pages/auth/ForgotPasswordPage';
import { ResetPasswordPage } from '@/pages/auth/ResetPasswordPage';
import { ActivatePage } from '@/pages/auth/ActivatePage';
import { SessionExpiredPage } from '@/pages/auth/SessionExpiredPage';
import { AccessDeniedPage } from '@/pages/errors/AccessDeniedPage';
import { ApplicationsPage } from '@/pages/operations/ApplicationsPage';
import { ApplicationDetailPage } from '@/pages/operations/ApplicationDetailPage';
import { EnquiriesPage } from '@/pages/operations/EnquiriesPage';
import { InvestorsPage } from '@/pages/operations/InvestorsPage';
import { SponsorshipsPage } from '@/pages/operations/SponsorshipsPage';
import { PartnersPage } from '@/pages/operations/PartnersPage';
import { DashboardPage } from '@/pages/dashboard/DashboardPage';
import { UsersPage } from '@/pages/users/UsersPage';
import { AuditLogsPage } from '@/pages/audit-logs/AuditLogsPage';
import { SettingsPage } from '@/pages/settings/SettingsPage';
import { AnalyticsPage } from '@/pages/analytics/AnalyticsPage';
import { PrivacyCookiesPage } from '@/pages/privacy/PrivacyCookiesPage';
import { FinanceOverviewPage } from '@/pages/finance/FinanceOverviewPage';
import { FeesPage } from '@/pages/finance/FeesPage';
import { InvoicesPage } from '@/pages/finance/InvoicesPage';
import { PaymentsPage } from '@/pages/finance/PaymentsPage';
import { BankTransfersPage } from '@/pages/finance/BankTransfersPage';
import { ContentOverviewPage } from '@/pages/content/ContentOverviewPage';
import { ContentEditorPage } from '@/pages/content/ContentEditorPage';
import { useAuthStore } from '@/stores/authStore';

function GuestOnly({ children }: { children: ReactNode }) {
  const { user, ready } = useAuthStore();
  if (!ready) return null;
  if (user) return <Navigate to="/" replace />;
  return children;
}

export function AppRoutes() {
  return (
    <Routes>
      <Route
        path="/login"
        element={
          <GuestOnly>
            <LoginPage />
          </GuestOnly>
        }
      />
      <Route path="/forgot-password" element={<ForgotPasswordPage />} />
      <Route path="/reset-password" element={<ResetPasswordPage />} />
      <Route path="/activate" element={<ActivatePage />} />
      <Route path="/session-expired" element={<SessionExpiredPage />} />

      <Route element={<ProtectedRoute />}>
        <Route path="/" element={<DashboardPage />} />
        <Route element={<PermissionRoute permission="analytics.read" />}>
          <Route path="/analytics" element={<AnalyticsPage />} />
          <Route path="/privacy" element={<PrivacyCookiesPage />} />
        </Route>
        <Route path="/access-denied" element={<AccessDeniedPage />} />
        <Route element={<PermissionRoute permission="applications.read" />}>
          <Route path="/applications" element={<ApplicationsPage />} />
          <Route path="/applications/:id" element={<ApplicationDetailPage />} />
        </Route>
        <Route element={<PermissionRoute permission="enquiries.read" />}>
          <Route path="/enquiries" element={<EnquiriesPage />} />
        </Route>
        <Route element={<PermissionRoute permission="investors.read" />}>
          <Route path="/investors" element={<InvestorsPage />} />
        </Route>
        <Route element={<PermissionRoute permission="sponsorships.read" />}>
          <Route path="/sponsorships" element={<SponsorshipsPage />} />
        </Route>
        <Route element={<PermissionRoute permission="partners.read" />}>
          <Route path="/partners" element={<PartnersPage />} />
        </Route>
        <Route element={<PermissionRoute permission="content.read" />}>
          <Route path="/content" element={<ContentOverviewPage />} />
          <Route path="/content/new" element={<ContentEditorPage />} />
          <Route path="/content/articles" element={<Navigate to="/content?type=article" replace />} />
          <Route path="/content/announcements" element={<Navigate to="/content?type=announcement" replace />} />
          <Route path="/content/press" element={<Navigate to="/content?type=press_release" replace />} />
          <Route path="/content/galleries" element={<Navigate to="/content?type=gallery" replace />} />
          <Route path="/content/videos" element={<Navigate to="/content?type=video" replace />} />
          <Route path="/content/documents" element={<Navigate to="/content?type=document" replace />} />
          <Route path="/content/scheduled" element={<Navigate to="/content?status=scheduled" replace />} />
          <Route path="/content/drafts" element={<Navigate to="/content?status=draft" replace />} />
          <Route path="/content/trash" element={<Navigate to="/content?status=trash" replace />} />
          <Route path="/content/categories" element={<Navigate to="/content?tab=categories" replace />} />
          <Route path="/content/library" element={<Navigate to="/content?tab=library" replace />} />
          <Route path="/content/:id" element={<ContentEditorPage />} />
        </Route>
        <Route element={<PermissionRoute permission="finance.read" />}>
          <Route path="/finance" element={<FinanceOverviewPage />} />
        </Route>
        <Route element={<PermissionRoute permission="fees.read" />}>
          <Route path="/finance/fees" element={<FeesPage />} />
        </Route>
        <Route element={<PermissionRoute permission="invoices.read" />}>
          <Route path="/finance/invoices" element={<InvoicesPage />} />
        </Route>
        <Route element={<PermissionRoute permission="payments.read" />}>
          <Route path="/finance/payments" element={<PaymentsPage />} />
        </Route>
        <Route element={<PermissionRoute permission="bank_transfers.read" />}>
          <Route path="/finance/bank-transfers" element={<BankTransfersPage />} />
        </Route>
        <Route element={<PermissionRoute permission="users.manage" />}>
          <Route path="/users" element={<UsersPage />} />
        </Route>
        <Route element={<PermissionRoute permission="audit.read" />}>
          <Route path="/audit-logs" element={<AuditLogsPage />} />
        </Route>
        <Route element={<PermissionRoute permission="settings.manage" />}>
          <Route path="/settings" element={<SettingsPage />} />
        </Route>
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
