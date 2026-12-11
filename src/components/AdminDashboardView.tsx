import React, { useCallback, useEffect, useMemo, useState } from 'react';
import type { User } from '@supabase/supabase-js';
import {
  CheckCircle2,
  Download,
  FileText,
  LogOut,
  Plus,
  RefreshCw,
  Shield,
  Trash2,
  Upload,
} from 'lucide-react';
import { INDIA_LOCATIONS } from '../data/indiaLocations';
import {
  ORIGINAL_BRAND_SHOWCASE_IMAGE,
  ORIGINAL_EDIBLE_OILS_IMAGE,
  ORIGINAL_FLOURS_IMAGE,
  ORIGINAL_PORTFOLIO_IMAGE,
  ORIGINAL_PULSES_SUGAR_SALT_IMAGE,
  ORIGINAL_RICE_IMAGE,
} from '../data/seedData';
import { getSupabasePublicConfig, hydrateSupabasePublicConfig } from '../lib/supabase';
import {
  deleteProductDb,
  deleteTerritoryDb,
  fetchAdminOverviewDb,
  fetchApplicationDocumentsDb,
  fetchIntegrationStatus,
  fetchPrivateDocumentBlobUrlDb,
  fetchSupabaseHealth,
  requestAdminPasswordReset,
  saveAdminUserDb,
  saveInvestmentSettingDb,
  saveProductDb,
  saveTerritoryDb,
  saveWebsiteSettingsDb,
  seedDefaultCatalogDb,
  signInAdminWithPassword,
  signOutAdmin,
  updateAdminPassword,
  updateApplicationWorkflowDb,
  updateEnquiryStatusDb,
  uploadAdminApplicationDocumentDb,
  validateFileMagicBytes,
  verifyAdminAccessDetailedDb,
  verifyApplicationDocumentDb,
  type SupabaseHealthStatus,
} from '../services/databaseService';
import {
  APPLICATION_WORKFLOW_STEPS,
  DELEGATABLE_ADMIN_PERMISSIONS,
  OPPORTUNITY_LABELS,
  type AdminPermission,
  type AdminUserRecord,
  type ApplicationDocumentRecord,
  type ApplicationRecord,
  type ApplicationStatus,
  type AuditLogRecord,
  type EnquiryRecord,
  type IntegrationStatusResponse,
  type InvestmentSetting,
  type NotificationLogRecord,
  type OpportunityCategory,
  type Product,
  type ProductCategory,
  type Territory,
  type WebsiteSettings,
} from '../types';

type AdminTab =
  | 'overview'
  | 'applications'
  | 'products'
  | 'territories'
  | 'investments'
  | 'cms'
  | 'enquiries'
  | 'system';

interface AdminDashboardViewProps {
  user: User | null;
  isPasswordRecovery?: boolean;
  onClearPasswordRecovery?: () => void;
  settings: WebsiteSettings;
  categories: ProductCategory[];
  products: Product[];
  investments: Record<OpportunityCategory, InvestmentSetting>;
  territories: Territory[];
  onRefreshPublicData: () => Promise<void>;
}

export const AdminDashboardView: React.FC<AdminDashboardViewProps> = ({
  user,
  isPasswordRecovery = false,
  onClearPasswordRecovery,
  settings,
  categories,
  products,
  investments,
  territories,
  onRefreshPublicData,
}) => {
  const [isAuthorized, setIsAuthorized] = useState<boolean | null>(null);
  const [isSuperAdminVerified, setIsSuperAdminVerified] = useState(false);
  const [adminRole, setAdminRole] = useState<AdminUserRecord['role'] | null>(null);
  const [adminPermissions, setAdminPermissions] = useState<AdminPermission[]>([]);
  const [adminDisplayName, setAdminDisplayName] = useState('');
  const [authError, setAuthError] = useState('');
  const [authSuccess, setAuthSuccess] = useState('');
  const [authMode, setAuthMode] = useState<'login' | 'reset'>('login');
  const [authEmail, setAuthEmail] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [newRecoveryPassword, setNewRecoveryPassword] = useState('');
  const [confirmRecoveryPassword, setConfirmRecoveryPassword] = useState('');
  const [authSubmitting, setAuthSubmitting] = useState(false);
  const [supabaseClientReady, setSupabaseClientReady] = useState<boolean>(
    () => getSupabasePublicConfig().configured
  );

  useEffect(() => {
    if (supabaseClientReady) return;
    let active = true;
    void hydrateSupabasePublicConfig().then((cfg) => {
      if (active && cfg.configured) {
        setSupabaseClientReady(true);
      }
    });
    return () => {
      active = false;
    };
  }, [supabaseClientReady]);

  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
  const [loadingData, setLoadingData] = useState(false);
  const [statusBanner, setStatusBanner] = useState('');
  const [errorBanner, setErrorBanner] = useState('');
  const [adminDocType, setAdminDocType] = useState('Verification Supporting Document');
  const [uploadingAdminDoc, setUploadingAdminDoc] = useState(false);

  // Admin datasets
  const [applications, setApplications] = useState<ApplicationRecord[]>([]);
  const [allProducts, setAllProducts] = useState<Product[]>(products);
  const [adminTerritories, setAdminTerritories] = useState<Territory[]>(territories);
  const [enquiries, setEnquiries] = useState<EnquiryRecord[]>([]);
  const [adminUsers, setAdminUsers] = useState<AdminUserRecord[]>([]);
  const [notificationLogs, setNotificationLogs] = useState<NotificationLogRecord[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLogRecord[]>([]);
  const [integrations, setIntegrations] = useState<IntegrationStatusResponse | null>(null);
  const [supabaseHealth, setSupabaseHealth] = useState<SupabaseHealthStatus | null>(null);

  // Application filters & inspection
  const [filterCat, setFilterCat] = useState<string>('all');
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [filterState, setFilterState] = useState<string>('');
  const [searchApp, setSearchApp] = useState('');
  const [selectedApp, setSelectedApp] = useState<ApplicationRecord | null>(null);
  const [selectedAppDocs, setSelectedAppDocs] = useState<ApplicationDocumentRecord[]>([]);
  const [previewDoc, setPreviewDoc] = useState<{
    doc: ApplicationDocumentRecord;
    objectUrl: string;
    revoke: () => void;
  } | null>(null);
  const [wfStatus, setWfStatus] = useState<ApplicationStatus>('Initial Screening');
  const [wfPublicRemark, setWfPublicRemark] = useState('');
  const [wfInternalRemark, setWfInternalRemark] = useState('');
  const [wfPendingDocs, setWfPendingDocs] = useState('');
  const [savingWorkflow, setSavingWorkflow] = useState(false);

  // Action loading guards (prevent double-submission)
  const [syncingSeed, setSyncingSeed] = useState(false);
  const [savingProduct, setSavingProduct] = useState(false);
  const [deletingProductId, setDeletingProductId] = useState<string | null>(null);
  const [savingTerritory, setSavingTerritory] = useState(false);
  const [deletingTerritoryId, setDeletingTerritoryId] = useState<string | null>(null);
  const [savingInvestment, setSavingInvestment] = useState(false);
  const [savingCms, setSavingCms] = useState(false);
  const [updatingEnquiryId, setUpdatingEnquiryId] = useState<string | null>(null);
  const [savingAdmin, setSavingAdmin] = useState(false);
  const [togglingAdminId, setTogglingAdminId] = useState<string | null>(null);
  const [verifyingDocId, setVerifyingDocId] = useState<string | null>(null);

  // Client-side table pagination (25 rows per page)
  const ADMIN_PAGE_SIZE = 25;
  const [appPage, setAppPage] = useState(1);
  const [prodPage, setProdPage] = useState(1);
  const [terrPage, setTerrPage] = useState(1);
  const [enqPage, setEnqPage] = useState(1);

  // Product editor state
  const [prodForm, setProdForm] = useState<Partial<Product>>({
    name: '',
    categoryId: categories[0]?.id || 'packaged-food',
    description: '',
    productInfo: '',
    packSizes: '',
    imageUrl: '',
    status: 'published',
    featured: false,
    isSample: false,
  });

  // Territory editor state
  const [terrForm, setTerrForm] = useState({
    id: '',
    state: 'Maharashtra',
    district: 'Pune',
    city: 'Pune',
    pinCode: '411001',
    status: 'open' as Territory['status'],
    allocatedPartner: '',
    availableCategories: ['dealership', 'cf_agency', 'super_stockist', 'distributorship'] as OpportunityCategory[],
  });

  // Investment editor
  const [editInvType, setEditInvType] = useState<OpportunityCategory>('dealership');
  const [invDrafts, setInvDrafts] = useState<
    Partial<Record<OpportunityCategory, InvestmentSetting>>
  >({});
  const invDraft = invDrafts[editInvType] ?? investments[editInvType];
  const setInvDraft = (next: InvestmentSetting) =>
    setInvDrafts((prev) => ({ ...prev, [editInvType]: next }));

  // Website CMS editor
  const [cmsDraftEdits, setCmsDraftEdits] = useState<WebsiteSettings | null>(null);
  const cmsDraft = cmsDraftEdits ?? settings;
  const setCmsDraft = (next: WebsiteSettings) => setCmsDraftEdits(next);

  // Admin user form
  const [newAdmin, setNewAdmin] = useState<AdminUserRecord>({
    id: '',
    uid: '',
    authUserId: null,
    email: '',
    displayName: '',
    role: 'operations_admin',
    active: true,
    permissions: [],
    inviteViaEmail: true,
  });

  useEffect(() => {
    return () => {
      if (previewDoc) {
        previewDoc.revoke();
      }
    };
  }, [previewDoc]);

  const loadAdminDatasets = useCallback(async () => {
    setLoadingData(true);
    setErrorBanner('');
    try {
      const [health, intStatus] = await Promise.all([
        fetchSupabaseHealth().catch(() => null),
        fetchIntegrationStatus().catch(() => null),
      ]);
      setSupabaseHealth(health);
      setIntegrations(intStatus);

      const overview = await fetchAdminOverviewDb();
      setApplications(overview.applications);
      setEnquiries(overview.enquiries);
      setAdminUsers(overview.admins);
      setNotificationLogs(overview.notifications);
      setAuditLogs(overview.auditLogs);
      setAllProducts(overview.products.length > 0 ? overview.products : products);
      setAdminTerritories(overview.territories);
    } catch (err) {
      setErrorBanner(err instanceof Error ? err.message : 'Error loading Supabase admin data.');
    } finally {
      setLoadingData(false);
    }
  }, [products]);

  const verifyAndLoadAdmin = useCallback(async () => {
    const check = await verifyAdminAccessDetailedDb();
    setIsAuthorized(check.authorized);
    setIsSuperAdminVerified(Boolean(check.isSuperAdmin));
    setAdminRole(check.role || null);
    setAdminPermissions(check.permissions || []);
    setAdminDisplayName(check.displayName || '');
    if (check.authorized) {
      void loadAdminDatasets();
    } else if (check.reason) {
      setAuthError(check.reason);
    }
  }, [loadAdminDatasets]);

  useEffect(() => {
    let active = true;
    const verify = async () => {
      if (!user) {
        if (active) {
          setIsAuthorized(false);
          setIsSuperAdminVerified(false);
          setAdminRole(null);
          setAdminPermissions([]);
          setAdminDisplayName('');
          setApplications([]);
          setAdminTerritories([]);
          setEnquiries([]);
          setAdminUsers([]);
          setNotificationLogs([]);
          setAuditLogs([]);
          setSelectedApp(null);
          setSelectedAppDocs([]);
          setPreviewDoc(null);
        }
        return;
      }
      if (isPasswordRecovery) {
        return;
      }
      const check = await verifyAdminAccessDetailedDb();
      if (active) {
        setIsAuthorized(check.authorized);
        setIsSuperAdminVerified(Boolean(check.isSuperAdmin));
        setAdminRole(check.role || null);
        setAdminPermissions(check.permissions || []);
        setAdminDisplayName(check.displayName || '');
        if (check.authorized) {
          setAuthError('');
          void loadAdminDatasets();
        } else if (check.reason) {
          setAuthError(check.reason);
        }
      }
    };
    void verify();
    return () => {
      active = false;
    };
  }, [user, isPasswordRecovery, loadAdminDatasets]);

  const handlePasswordSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setAuthSuccess('');
    setAuthSubmitting(true);
    try {
      const check = await signInAdminWithPassword(authEmail, authPassword);
      setIsAuthorized(check.authorized);
      setIsSuperAdminVerified(Boolean(check.isSuperAdmin));
      setAdminRole(check.role || null);
      setAdminPermissions(check.permissions || []);
      setAdminDisplayName(check.displayName || '');
      setAuthPassword('');
      await loadAdminDatasets();
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Administrator sign-in failed.');
    } finally {
      setAuthSubmitting(false);
    }
  };

  const handlePasswordResetRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setAuthSuccess('');
    setAuthSubmitting(true);
    try {
      await requestAdminPasswordReset(authEmail);
      setAuthSuccess(
        'If this administrator email exists in Supabase Auth, a secure password reset link has been sent.'
      );
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Unable to send password reset email.');
    } finally {
      setAuthSubmitting(false);
    }
  };

  const handleUpdateRecoveryPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setAuthSuccess('');
    if (newRecoveryPassword !== confirmRecoveryPassword) {
      setAuthError('Passwords do not match.');
      return;
    }
    setAuthSubmitting(true);
    try {
      await updateAdminPassword(newRecoveryPassword);
      setNewRecoveryPassword('');
      setConfirmRecoveryPassword('');
      if (window.location.hash || window.location.search.includes('type=recovery')) {
        window.history.replaceState(null, '', '/admin');
      }
      onClearPasswordRecovery?.();
      await verifyAndLoadAdmin();
      setStatusBanner('Administrator password updated via Supabase Auth.');
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Unable to update password.');
    } finally {
      setAuthSubmitting(false);
    }
  };

  const isSuperAdmin = isSuperAdminVerified && adminRole === 'super_admin';
  const hasPerm = (perm: AdminPermission): boolean =>
    isSuperAdmin || adminPermissions.includes(perm);

  const canViewApplications = hasPerm('view_applications');
  const canViewDocuments = hasPerm('view_documents');
  const canUploadDocuments = hasPerm('upload_documents');
  const canUpdateWorkflow = hasPerm('update_application_workflow');
  const canViewEnquiries = hasPerm('view_enquiries');
  const canUpdateEnquiries = hasPerm('update_enquiries');
  const canViewNotifications = hasPerm('view_notifications');
  const canViewTerritories = hasPerm('view_territories');

  const handleOpenApplication = async (app: ApplicationRecord) => {
    if (previewDoc) {
      previewDoc.revoke();
      setPreviewDoc(null);
    }
    setSelectedApp(app);
    setWfStatus(app.status);
    setWfPublicRemark(app.publicRemarks || '');
    setWfInternalRemark(app.internalRemarks || '');
    setWfPendingDocs((app.pendingDocuments || []).join(', '));
    if (!canViewDocuments) {
      setSelectedAppDocs([]);
      return;
    }
    try {
      const docs = await fetchApplicationDocumentsDb(app.id);
      setSelectedAppDocs(docs);
    } catch (err) {
      setSelectedAppDocs([]);
      setErrorBanner(err instanceof Error ? err.message : 'Unable to load application documents.');
    }
  };

  const handleOpenPrivateDocPreview = async (docRecord: ApplicationDocumentRecord) => {
    try {
      if (previewDoc) {
        previewDoc.revoke();
      }
      const { objectUrl, revoke } = await fetchPrivateDocumentBlobUrlDb(docRecord);
      setPreviewDoc({ doc: docRecord, objectUrl, revoke });
    } catch (err) {
      setErrorBanner(err instanceof Error ? err.message : 'Unable to load private document.');
    }
  };

  const handleDownloadPrivateDoc = async (docRecord: ApplicationDocumentRecord) => {
    try {
      const { objectUrl, revoke } = await fetchPrivateDocumentBlobUrlDb(docRecord);
      const a = document.createElement('a');
      a.href = objectUrl;
      a.download = docRecord.fileName;
      a.click();
      setTimeout(() => revoke(), 1500);
    } catch (err) {
      setErrorBanner(err instanceof Error ? err.message : 'Unable to download private document.');
    }
  };

  const handleSaveWorkflow = async (overrideStatus?: ApplicationStatus) => {
    if (!selectedApp || !user?.email || savingWorkflow) return;
    setErrorBanner('');
    setSavingWorkflow(true);
    try {
      const nextStatus = overrideStatus || wfStatus;
      const pendingList = wfPendingDocs
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
      const updated = await updateApplicationWorkflowDb({
        applicationId: selectedApp.id,
        newStatus: nextStatus,
        publicRemarks: wfPublicRemark,
        internalRemarks: isSuperAdmin ? wfInternalRemark : '',
        pendingDocuments: pendingList,
      });
      setWfStatus(updated.status);
      setStatusBanner(`Updated ${selectedApp.applicationRefId} to ${nextStatus} in PostgreSQL.`);
      await loadAdminDatasets();
      setSelectedApp(updated);
    } catch (err) {
      setErrorBanner(err instanceof Error ? err.message : 'Unable to update application workflow.');
    } finally {
      setSavingWorkflow(false);
    }
  };

  const filteredApps = useMemo(() => {
    const q = searchApp.trim().toLowerCase();
    return applications.filter((a) => {
      if (filterCat !== 'all' && a.category !== filterCat) return false;
      if (filterStatus !== 'all' && a.status !== filterStatus) return false;
      if (filterState && a.state !== filterState) return false;
      if (
        q &&
        !a.applicationRefId.toLowerCase().includes(q) &&
        !a.applicantName.toLowerCase().includes(q) &&
        !a.mobile.includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [applications, filterCat, filterStatus, filterState, searchApp]);

  const handleExportCsv = () => {
    const headers = isSuperAdmin
      ? [
          'ReferenceID',
          'Category',
          'ApplicantName',
          'Mobile',
          'Email',
          'State',
          'District',
          'City',
          'PINCode',
          'Territory',
          'Status',
        ]
      : [
          'ReferenceID',
          'Category',
          'State',
          'District',
          'City',
          'PINCode',
          'Territory',
          'DocumentCount',
          'Status',
        ];
    const rows = filteredApps.map((a) =>
      isSuperAdmin
        ? [
            a.applicationRefId,
            OPPORTUNITY_LABELS[a.category],
            a.applicantName,
            a.mobile,
            a.email,
            a.state,
            a.district,
            a.city,
            a.pinCode,
            a.preferredTerritory,
            a.status,
          ]
        : [
            a.applicationRefId,
            OPPORTUNITY_LABELS[a.category],
            a.state,
            a.district,
            a.city,
            a.pinCode,
            a.preferredTerritory,
            String(a.documentCount),
            a.status,
          ]
    );
    const csv = [headers, ...rows]
      .map((r) => r.map((v) => `"${String(v || '').replace(/"/g, '""')}"`).join(','))
      .join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `independence_fmcg_applications_${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const appTotalPages = Math.max(1, Math.ceil(filteredApps.length / ADMIN_PAGE_SIZE));
  const safeAppPage = Math.min(appPage, appTotalPages);
  const pagedApps = useMemo(
    () =>
      filteredApps.slice(
        (safeAppPage - 1) * ADMIN_PAGE_SIZE,
        safeAppPage * ADMIN_PAGE_SIZE
      ),
    [filteredApps, safeAppPage]
  );

  const prodTotalPages = Math.max(1, Math.ceil(allProducts.length / ADMIN_PAGE_SIZE));
  const safeProdPage = Math.min(prodPage, prodTotalPages);
  const pagedProducts = useMemo(
    () =>
      allProducts.slice(
        (safeProdPage - 1) * ADMIN_PAGE_SIZE,
        safeProdPage * ADMIN_PAGE_SIZE
      ),
    [allProducts, safeProdPage]
  );

  const terrTotalPages = Math.max(1, Math.ceil(adminTerritories.length / ADMIN_PAGE_SIZE));
  const safeTerrPage = Math.min(terrPage, terrTotalPages);
  const pagedTerritories = useMemo(
    () =>
      adminTerritories.slice(
        (safeTerrPage - 1) * ADMIN_PAGE_SIZE,
        safeTerrPage * ADMIN_PAGE_SIZE
      ),
    [adminTerritories, safeTerrPage]
  );

  const enqTotalPages = Math.max(1, Math.ceil(enquiries.length / ADMIN_PAGE_SIZE));
  const safeEnqPage = Math.min(enqPage, enqTotalPages);
  const pagedEnquiries = useMemo(
    () =>
      enquiries.slice(
        (safeEnqPage - 1) * ADMIN_PAGE_SIZE,
        safeEnqPage * ADMIN_PAGE_SIZE
      ),
    [enquiries, safeEnqPage]
  );

  const kpis = useMemo(() => {
    const total = applications.length;
    const submitted = applications.filter((a) => a.status === 'Application Submitted').length;
    const pendingDocs = applications.filter((a) => a.status === 'Documents Pending').length;
    const underReview = applications.filter((a) =>
      [
        'Initial Screening',
        'Under Verification',
        'Business Evaluation',
        'Territory Availability Check',
        'Management Review',
      ].includes(a.status)
    ).length;
    const approved = applications.filter((a) => a.status === 'Approved').length;
    const rejected = applications.filter((a) => a.status === 'Rejected').length;
    return { total, submitted, pendingDocs, underReview, approved, rejected };
  }, [applications]);

  // 0. Password Recovery Gate (From Supabase Reset Email Link)
  if (isPasswordRecovery && user) {
    return (
      <div className="min-h-[75vh] bg-slate-50 flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-white border border-slate-200 rounded-xl p-8 space-y-6">
          <div>
            <p className="text-xs font-semibold tracking-wider text-[#EA580C] mb-1">
              SUPABASE AUTH PASSWORD RECOVERY
            </p>
            <h1 className="font-display text-2xl font-bold text-[#0F2447]">
              Set New Administrator Password
            </h1>
            <p className="text-sm text-slate-600 mt-2">
              Signed in as <strong>{user.email}</strong>. Enter a strong new password (minimum 8
              characters) to complete recovery.
            </p>
          </div>

          {authError && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-xs text-red-800">
              {authError}
            </div>
          )}

          <form onSubmit={handleUpdateRecoveryPassword} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                New Password
              </label>
              <input
                required
                minLength={8}
                type="password"
                autoComplete="new-password"
                value={newRecoveryPassword}
                onChange={(e) => setNewRecoveryPassword(e.target.value)}
                placeholder="Minimum 8 characters"
                className="w-full px-3 py-2.5 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Confirm New Password
              </label>
              <input
                required
                minLength={8}
                type="password"
                autoComplete="new-password"
                value={confirmRecoveryPassword}
                onChange={(e) => setConfirmRecoveryPassword(e.target.value)}
                placeholder="Re-enter new password"
                className="w-full px-3 py-2.5 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <button
              type="submit"
              disabled={authSubmitting}
              className="w-full py-3 px-4 bg-[#0F2447] text-white text-sm font-semibold rounded-lg hover:bg-[#173566] disabled:opacity-60"
            >
              {authSubmitting ? 'Updating Password...' : 'Save Password & Enter Portal'}
            </button>
          </form>
        </div>
      </div>
    );
  }

  // 1. Login Gate (Supabase Email + Password Only; Public Registration Disabled)
  if (!user) {
    return (
      <div className="min-h-[75vh] bg-slate-50 flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-white border border-slate-200 rounded-xl p-8 space-y-6">
          <div>
            <p className="text-xs font-semibold tracking-wider text-[#EA580C] mb-1">
              RESTRICTED CORPORATE ACCESS
            </p>
            <h1 className="font-display text-2xl font-bold text-[#0F2447]">
              INDEPENDENCE FMCG Admin Portal
            </h1>
            <p className="text-sm text-slate-600 mt-2">
              Sign in with your authorized corporate Supabase administrator credentials. Self-service
              registration is disabled.
            </p>
          </div>

          {!supabaseClientReady && (
            <div className="p-3 bg-amber-50 border border-amber-200 rounded-lg text-xs text-amber-900">
              Supabase browser configuration pending: set <code>VITE_SUPABASE_URL</code> and{' '}
              <code>VITE_SUPABASE_PUBLISHABLE_KEY</code> in environment variables.
            </div>
          )}

          {authError && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-xs text-red-800">
              {authError}
            </div>
          )}

          {authSuccess && (
            <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-lg text-xs text-emerald-900">
              {authSuccess}
            </div>
          )}

          {authMode === 'login' ? (
            <form onSubmit={handlePasswordSignIn} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Administrator Email
                </label>
                <input
                  required
                  type="email"
                  autoComplete="email"
                  value={authEmail}
                  onChange={(e) => setAuthEmail(e.target.value)}
                  placeholder="admin@independencefmcg.in"
                  className="w-full px-3 py-2.5 text-sm border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Password
                </label>
                <input
                  required
                  type="password"
                  autoComplete="current-password"
                  value={authPassword}
                  onChange={(e) => setAuthPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="w-full px-3 py-2.5 text-sm border border-slate-300 rounded-lg"
                />
              </div>
              <button
                type="submit"
                disabled={authSubmitting || !supabaseClientReady}
                className="w-full py-3 px-4 bg-[#0F2447] text-white text-sm font-semibold rounded-lg hover:bg-[#173566] transition-colors flex items-center justify-center gap-2 disabled:opacity-60"
              >
                <Shield className="w-4 h-4" />
                <span>{authSubmitting ? 'Verifying Credentials...' : 'Sign In (Admin)'}</span>
              </button>
              <div className="text-right">
                <button
                  type="button"
                  onClick={() => {
                    setAuthMode('reset');
                    setAuthError('');
                    setAuthSuccess('');
                  }}
                  className="text-xs font-semibold text-[#0F2447] hover:underline"
                >
                  Forgot or Reset Password?
                </button>
              </div>
            </form>
          ) : (
            <form onSubmit={handlePasswordResetRequest} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Registered Administrator Email
                </label>
                <input
                  required
                  type="email"
                  autoComplete="email"
                  value={authEmail}
                  onChange={(e) => setAuthEmail(e.target.value)}
                  placeholder="admin@independencefmcg.in"
                  className="w-full px-3 py-2.5 text-sm border border-slate-300 rounded-lg"
                />
              </div>
              <button
                type="submit"
                disabled={authSubmitting || !supabaseClientReady}
                className="w-full py-3 px-4 bg-[#0F2447] text-white text-sm font-semibold rounded-lg hover:bg-[#173566] transition-colors disabled:opacity-60"
              >
                {authSubmitting ? 'Sending Reset Link...' : 'Send Password Reset Link'}
              </button>
              <div className="text-right">
                <button
                  type="button"
                  onClick={() => {
                    setAuthMode('login');
                    setAuthError('');
                    setAuthSuccess('');
                  }}
                  className="text-xs font-semibold text-[#0F2447] hover:underline"
                >
                  Back to Admin Sign In
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    );
  }

  if (isAuthorized === null) {
    return (
      <div className="min-h-[75vh] bg-slate-50 flex items-center justify-center p-6 text-sm text-slate-600">
        Verifying administrator role permissions...
      </div>
    );
  }

  if (!isAuthorized) {
    return (
      <div className="min-h-[75vh] bg-slate-50 flex items-center justify-center p-6">
        <div className="max-w-lg w-full bg-white border border-slate-200 rounded-xl p-8 space-y-4">
          <h1 className="font-display text-xl font-bold text-red-700">
            Unauthorized Account
          </h1>
          <p className="text-sm text-slate-600">
            Signed in as <strong>{user.email}</strong>, which is not authorized as an active
            INDEPENDENCE FMCG administrator.
          </p>
          {authError && <p className="text-xs text-red-700">{authError}</p>}
          <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg text-xs font-mono text-slate-700">
            Supabase Auth UUID: {user.id}
          </div>
          <button
            type="button"
            onClick={() => void signOutAdmin()}
            className="px-4 py-2 bg-[#0F2447] text-white text-xs font-semibold rounded-lg"
          >
            Sign Out
          </button>
        </div>
      </div>
    );
  }

  const visibleTabs: Array<{ id: AdminTab; label: string }> = [
    { id: 'overview', label: 'Dashboard Overview' },
    ...(canViewApplications
      ? [{ id: 'applications' as AdminTab, label: `Applications (${applications.length})` }]
      : []),
    ...(isSuperAdmin ? [{ id: 'products' as AdminTab, label: 'Products & Categories' }] : []),
    ...(isSuperAdmin || canViewTerritories
      ? [{ id: 'territories' as AdminTab, label: 'Pan-India Territories' }]
      : []),
    ...(isSuperAdmin ? [{ id: 'investments' as AdminTab, label: 'Investment Terms' }] : []),
    ...(isSuperAdmin ? [{ id: 'cms' as AdminTab, label: 'Website Content & FAQs' }] : []),
    ...(canViewEnquiries
      ? [{ id: 'enquiries' as AdminTab, label: `Enquiries (${enquiries.length})` }]
      : []),
    { id: 'system', label: isSuperAdmin ? 'System, Roles & Logs' : 'System & Permissions' },
  ];

  return (
    <div className="bg-slate-50 min-h-[82vh] flex flex-col lg:flex-row">
      {/* Sidebar Navigation */}
      <aside className="lg:w-64 bg-[#0F2447] text-slate-200 shrink-0 p-4 space-y-1">
        <div className="px-3 py-3 border-b border-slate-800 mb-3">
          <p className="text-xs font-semibold text-amber-300">
            ADMIN CONSOLE · {adminRole?.toUpperCase()}
          </p>
          {adminDisplayName && (
            <p className="text-xs font-semibold text-white truncate mt-0.5">{adminDisplayName}</p>
          )}
          <p className="text-xs text-slate-300 truncate mt-0.5">{user.email}</p>
        </div>

        {visibleTabs.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={`w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
              activeTab === tab.id
                ? 'bg-white text-[#0F2447] font-semibold'
                : 'text-slate-200 hover:bg-slate-800'
            }`}
          >
            {tab.label}
          </button>
        ))}

        <div className="pt-4 border-t border-slate-800 mt-4 space-y-2">
          {isSuperAdmin && (
            <button
              type="button"
              disabled={syncingSeed}
              onClick={async () => {
                if (!user.email || syncingSeed) return;
                setErrorBanner('');
                setSyncingSeed(true);
                try {
                  await seedDefaultCatalogDb();
                  await onRefreshPublicData();
                  await loadAdminDatasets();
                  setStatusBanner(
                    'Synchronized default corporate catalog & settings to Supabase PostgreSQL.'
                  );
                } catch (err) {
                  setErrorBanner(
                    err instanceof Error
                      ? err.message
                      : 'Failed to synchronize PostgreSQL seed data.'
                  );
                } finally {
                  setSyncingSeed(false);
                }
              }}
              className="w-full px-3 py-2 bg-slate-800 hover:bg-slate-700 disabled:opacity-60 text-xs font-semibold text-amber-300 rounded-lg text-left"
            >
              {syncingSeed ? 'Syncing Seed Data...' : 'Sync Default Seed to PostgreSQL'}
            </button>
          )}
          <button
            type="button"
            onClick={() => void signOutAdmin()}
            className="w-full flex items-center gap-2 px-3 py-2 text-xs text-slate-300 hover:text-white"
          >
            <LogOut className="w-4 h-4" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Main Workspace */}
      <main className="flex-1 p-5 sm:p-8 space-y-6 overflow-x-hidden">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-4">
          <div>
            <p className="text-xs text-slate-500">INDEPENDENCE FMCG / Operations Console</p>
            <h1 className="font-display text-2xl font-bold text-[#0F2447] capitalize">
              {activeTab.replace('_', ' ')}
            </h1>
          </div>
          <button
            type="button"
            onClick={() => loadAdminDatasets()}
            disabled={loadingData}
            className="inline-flex items-center gap-2 px-3.5 py-2 bg-white border border-slate-300 rounded-lg text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loadingData ? 'animate-spin' : ''}`} />
            <span>Refresh Data</span>
          </button>
        </div>

        {errorBanner && (
          <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-xs text-red-800 flex items-center justify-between gap-4">
            <span>{errorBanner}</span>
            <button
              type="button"
              onClick={() => setErrorBanner('')}
              className="font-semibold underline shrink-0"
            >
              Dismiss
            </button>
          </div>
        )}

        {statusBanner && (
          <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-lg text-xs text-emerald-900 flex items-center justify-between">
            <span>{statusBanner}</span>
            <button
              type="button"
              onClick={() => setStatusBanner('')}
              className="font-semibold underline"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* TAB 1: OVERVIEW */}
        {activeTab === 'overview' && (
          <div className="space-y-6">
            {canViewApplications ? (
              <>
                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
                  {[
                    { label: 'Total Applications', value: kpis.total, color: 'text-[#0F2447]' },
                    { label: 'New Submitted', value: kpis.submitted, color: 'text-[#EA580C]' },
                    { label: 'Docs Pending', value: kpis.pendingDocs, color: 'text-amber-700' },
                    { label: 'Under Review', value: kpis.underReview, color: 'text-blue-700' },
                    { label: 'Approved', value: kpis.approved, color: 'text-[#15803D]' },
                    { label: 'Rejected', value: kpis.rejected, color: 'text-red-700' },
                  ].map((kpi) => (
                    <div key={kpi.label} className="bg-white border border-slate-200 rounded-xl p-4">
                      <p className="text-xs text-slate-500">{kpi.label}</p>
                      <p className={`font-mono-tabular text-2xl font-bold mt-1 ${kpi.color}`}>
                        {kpi.value}
                      </p>
                    </div>
                  ))}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                  {(['dealership', 'cf_agency', 'super_stockist', 'distributorship'] as OpportunityCategory[]).map(
                    (cat) => (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => {
                          setFilterCat(cat);
                          setAppPage(1);
                          setActiveTab('applications');
                        }}
                        className="bg-white border border-slate-200 rounded-xl p-5 text-left hover:border-[#0F2447] transition-colors"
                      >
                        <p className="text-xs text-slate-500">{OPPORTUNITY_LABELS[cat]}</p>
                        <p className="font-mono-tabular text-xl font-bold text-[#0F2447] mt-1">
                          {applications.filter((a) => a.category === cat).length} Applications
                        </p>
                      </button>
                    )
                  )}
                </div>
              </>
            ) : (
              <div className="bg-white border border-slate-200 rounded-xl p-5 text-xs text-slate-600">
                Application records and metrics are restricted. Only permissions explicitly granted
                by the Super Admin appear in your sidebar.
              </div>
            )}
            {supabaseHealth && (
              <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-wrap items-center justify-between gap-4 text-xs">
                <div>
                  <p className="font-bold text-[#0F2447]">
                    Primary Database: Supabase PostgreSQL ({supabaseHealth.projectUrl})
                  </p>
                  <p className="text-slate-600 mt-0.5">{supabaseHealth.rlsVerifiedNote}</p>
                  {supabaseHealth.error && (
                    <p className="text-red-700 mt-1 font-medium">{supabaseHealth.error}</p>
                  )}
                </div>
                <span
                  className={`px-3 py-1.5 rounded-lg font-mono font-bold ${
                    supabaseHealth.status === 'READY'
                      ? 'bg-emerald-50 text-[#15803D] border border-emerald-200'
                      : 'bg-amber-50 text-amber-800 border border-amber-200'
                  }`}
                >
                  {supabaseHealth.status}
                </span>
              </div>
            )}
          </div>
        )}

        {/* TAB 2: APPLICATIONS */}
        {activeTab === 'applications' && canViewApplications && (
          <div className="space-y-6">
            <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-wrap items-center gap-3">
              <input
                type="search"
                value={searchApp}
                onChange={(e) => {
                  setSearchApp(e.target.value);
                  setAppPage(1);
                }}
                placeholder="Search Ref ID, Name, Mobile..."
                className="px-3 py-2 text-xs border border-slate-300 rounded-lg w-60"
              />
              <select
                value={filterCat}
                onChange={(e) => {
                  setFilterCat(e.target.value);
                  setAppPage(1);
                }}
                className="px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg"
              >
                <option value="all">All Categories</option>
                <option value="dealership">Dealership</option>
                <option value="cf_agency">C&amp;F Agency</option>
                <option value="super_stockist">Super Stockist</option>
                <option value="distributorship">Distributorship</option>
              </select>
              <select
                value={filterState}
                onChange={(e) => {
                  setFilterState(e.target.value);
                  setAppPage(1);
                }}
                className="px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg"
              >
                <option value="">All States / UTs</option>
                {INDIA_LOCATIONS.map((s) => (
                  <option key={s.code} value={s.name}>
                    {s.name}
                  </option>
                ))}
              </select>
              <select
                value={filterStatus}
                onChange={(e) => {
                  setFilterStatus(e.target.value);
                  setAppPage(1);
                }}
                className="px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg"
              >
                <option value="all">All Statuses</option>
                {APPLICATION_WORKFLOW_STEPS.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={handleExportCsv}
                className="ml-auto inline-flex items-center gap-1.5 px-3 py-2 bg-[#0F2447] text-white text-xs font-semibold rounded-lg"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Download CSV</span>
              </button>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                  <tr>
                    <th className="px-4 py-3 font-semibold">Reference ID</th>
                    <th className="px-4 py-3 font-semibold">Category</th>
                    <th className="px-4 py-3 font-semibold">Applicant</th>
                    <th className="px-4 py-3 font-semibold">State / District</th>
                    <th className="px-4 py-3 font-semibold">Docs</th>
                    <th className="px-4 py-3 font-semibold">Status</th>
                    <th className="px-4 py-3 font-semibold text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredApps.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="px-4 py-8 text-center text-slate-500">
                        No applications match the active filter criteria.
                      </td>
                    </tr>
                  ) : (
                    pagedApps.map((app) => (
                      <tr key={app.id} className="hover:bg-slate-50">
                        <td className="px-4 py-3 font-mono-tabular font-semibold text-[#0F2447]">
                          {app.applicationRefId}
                        </td>
                        <td className="px-4 py-3">{OPPORTUNITY_LABELS[app.category]}</td>
                        <td className="px-4 py-3">
                          <div className="font-semibold text-slate-900">{app.applicantName}</div>
                          <div className="font-mono-tabular text-slate-500">{app.mobile}</div>
                        </td>
                        <td className="px-4 py-3">
                          {app.district}, {app.state}
                        </td>
                        <td className="px-4 py-3 font-mono-tabular">{app.documentCount}</td>
                        <td className="px-4 py-3 font-semibold">{app.status}</td>
                        <td className="px-4 py-3 text-right">
                          <button
                            type="button"
                            onClick={() => handleOpenApplication(app)}
                            className="px-3 py-1.5 bg-[#0F2447] text-white rounded text-xs font-semibold"
                          >
                            Review
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
              {filteredApps.length > 0 && (
                <div className="px-4 py-3 bg-slate-50 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-600">
                  <span>
                    Showing {(safeAppPage - 1) * ADMIN_PAGE_SIZE + 1}–
                    {Math.min(safeAppPage * ADMIN_PAGE_SIZE, filteredApps.length)} of{' '}
                    {filteredApps.length} applications
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={safeAppPage <= 1}
                      onClick={() => setAppPage(Math.max(1, safeAppPage - 1))}
                      className="px-3 py-1.5 bg-white border border-slate-300 rounded font-semibold disabled:opacity-50"
                    >
                      Previous
                    </button>
                    <span className="font-mono-tabular">
                      Page {safeAppPage} of {appTotalPages}
                    </span>
                    <button
                      type="button"
                      disabled={safeAppPage >= appTotalPages}
                      onClick={() => setAppPage(Math.min(appTotalPages, safeAppPage + 1))}
                      className="px-3 py-1.5 bg-white border border-slate-300 rounded font-semibold disabled:opacity-50"
                    >
                      Next
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Selected Application Detail Inspector */}
            {selectedApp && (
              <div className="bg-white border border-slate-300 rounded-xl p-6 space-y-6">
                <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-4">
                  <div>
                    <p className="text-xs text-slate-500">{OPPORTUNITY_LABELS[selectedApp.category]}</p>
                    <h2 className="font-mono-tabular text-xl font-bold text-[#0F2447]">
                      {selectedApp.applicationRefId}
                      {isSuperAdmin ? ` — ${selectedApp.applicantName}` : ''}
                    </h2>
                    {isSuperAdmin ? (
                      <p className="text-xs text-slate-600 mt-1">
                        Mobile: {selectedApp.mobile} · Email: {selectedApp.email} · PIN:{' '}
                        {selectedApp.pinCode}
                      </p>
                    ) : (
                      <p className="text-xs text-slate-600 mt-1">
                        PIN: {selectedApp.pinCode} · Applicant contact PII, business details, and
                        internal remarks are restricted to Primary Super Admin.
                      </p>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      if (previewDoc) {
                        previewDoc.revoke();
                        setPreviewDoc(null);
                      }
                      setSelectedApp(null);
                    }}
                    className="px-3 py-1.5 border border-slate-300 rounded text-xs"
                  >
                    Close Inspector
                  </button>
                </div>

                {/* Business Details */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
                  <div className="p-3 bg-slate-50 border border-slate-200 rounded">
                    <span className="text-slate-500 block">Location</span>
                    <strong>
                      {selectedApp.city}, {selectedApp.district}, {selectedApp.state}
                    </strong>
                  </div>
                  <div className="p-3 bg-slate-50 border border-slate-200 rounded">
                    <span className="text-slate-500 block">Preferred Territory</span>
                    <strong>{selectedApp.preferredTerritory}</strong>
                  </div>
                  {Object.entries(selectedApp.businessDetails || {}).map(([k, v]) => (
                    <div key={k} className="p-3 bg-slate-50 border border-slate-200 rounded">
                      <span className="text-slate-500 block capitalize">{k}</span>
                      <strong>{v || '-'}</strong>
                    </div>
                  ))}
                </div>

                {/* Private Documents */}
                {canViewDocuments ? (
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <h3 className="text-sm font-bold text-[#0F2447]">
                      Uploaded Private Documents ({selectedAppDocs.length})
                    </h3>
                    {canUploadDocuments && (
                    <div className="flex flex-wrap items-center gap-2">
                      <input
                        type="text"
                        value={adminDocType}
                        onChange={(e) => setAdminDocType(e.target.value)}
                        placeholder="Document label"
                        className="px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg"
                      />
                      <label className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#0F2447] text-white rounded-lg text-xs font-semibold cursor-pointer hover:bg-[#173566]">
                        <Upload className="w-3.5 h-3.5" />
                        <span>{uploadingAdminDoc ? 'Uploading...' : 'Upload Supporting Doc'}</span>
                        <input
                          type="file"
                          disabled={uploadingAdminDoc}
                          accept=".pdf,image/jpeg,image/png,image/webp"
                          className="sr-only"
                          onChange={async (e) => {
                            const f = e.target.files?.[0];
                            e.target.value = '';
                            if (!f || !selectedApp) return;
                            setErrorBanner('');
                            const allowed = [
                              'application/pdf',
                              'image/jpeg',
                              'image/png',
                              'image/webp',
                            ];
                            if (!allowed.includes(f.type)) {
                              setErrorBanner('Only PDF, JPG, PNG, or WEBP documents are permitted.');
                              return;
                            }
                            if (f.size > 5 * 1024 * 1024) {
                              setErrorBanner('Document exceeds 5 MB private storage limit.');
                              return;
                            }
                            const magic = await validateFileMagicBytes(f);
                            if (!magic.valid) {
                              setErrorBanner(magic.reason || 'Invalid file signature.');
                              return;
                            }
                            setUploadingAdminDoc(true);
                            try {
                              const uploaded = await uploadAdminApplicationDocumentDb(
                                selectedApp.id,
                                adminDocType.trim() || 'Verification Supporting Document',
                                f
                              );
                              setSelectedAppDocs((prev) => [...prev, uploaded]);
                              setStatusBanner(
                                `Uploaded ${uploaded.fileName} securely to private partner-documents storage.`
                              );
                            } catch (err) {
                              setErrorBanner(
                                err instanceof Error
                                  ? err.message
                                  : 'Unable to upload private document.'
                              );
                            } finally {
                              setUploadingAdminDoc(false);
                            }
                          }}
                        />
                      </label>
                    </div>
                    )}
                  </div>
                  {selectedAppDocs.length === 0 ? (
                    <p className="text-xs text-slate-500">No documents attached to this record.</p>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      {selectedAppDocs.map((d) => (
                        <div
                          key={d.id}
                          className="p-3 border border-slate-200 rounded-lg flex items-center justify-between gap-3"
                        >
                          <div className="min-w-0">
                            <p className="text-xs font-bold text-slate-900 truncate">{d.docType}</p>
                            <p className="text-xs text-slate-500 truncate">
                              {d.fileName}
                              {d.storageProvider && (
                                <>
                                  {' '}
                                  ·{' '}
                                  <span className="font-mono">
                                    {d.storageProvider === 'supabase_storage'
                                      ? 'Supabase Private Storage'
                                      : 'PostgreSQL Private Vault'}
                                  </span>
                                </>
                              )}
                            </p>
                            <p
                              className={`text-xs font-semibold mt-0.5 ${
                                d.verified ? 'text-[#15803D]' : 'text-amber-700'
                              }`}
                            >
                              {d.verified ? 'Verified' : 'Pending Verification'}
                            </p>
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            {isSuperAdmin ? (
                              <>
                                <button
                                  type="button"
                                  onClick={() => handleOpenPrivateDocPreview(d)}
                                  className="px-2.5 py-1.5 border border-slate-300 rounded text-xs font-semibold hover:bg-slate-50"
                                >
                                  Preview
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleDownloadPrivateDoc(d)}
                                  className="px-2.5 py-1.5 border border-slate-300 rounded text-xs font-semibold hover:bg-slate-50"
                                >
                                  Download
                                </button>
                              </>
                            ) : (
                              <span className="text-[11px] text-slate-500 px-1">
                                Raw file: Super Admin only
                              </span>
                            )}
                            {canUpdateWorkflow && (
                            <button
                              type="button"
                              disabled={verifyingDocId === d.id}
                              onClick={async () => {
                                if (!user?.email || verifyingDocId === d.id) return;
                                setErrorBanner('');
                                setVerifyingDocId(d.id);
                                try {
                                  await verifyApplicationDocumentDb(
                                    selectedApp.id,
                                    d.id,
                                    !d.verified
                                  );
                                  setSelectedAppDocs((prev) =>
                                    prev.map((item) =>
                                      item.id === d.id ? { ...item, verified: !d.verified } : item
                                    )
                                  );
                                } catch (err) {
                                  setErrorBanner(
                                    err instanceof Error
                                      ? err.message
                                      : 'Unable to update document verification status.'
                                  );
                                } finally {
                                  setVerifyingDocId(null);
                                }
                              }}
                              className="px-2.5 py-1.5 bg-[#0F2447] text-white rounded text-xs font-semibold disabled:opacity-60"
                            >
                              {verifyingDocId === d.id
                                ? 'Updating...'
                                : d.verified
                                  ? 'Unverify'
                                  : 'Verify'}
                            </button>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  {previewDoc && (
                    <div className="mt-4 border border-slate-300 rounded-xl overflow-hidden bg-slate-50">
                      <div className="px-4 py-2.5 bg-[#0F2447] text-white flex items-center justify-between text-xs">
                        <span className="font-semibold truncate">
                          Private Document Preview: {previewDoc.doc.docType} ({previewDoc.doc.fileName})
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            previewDoc.revoke();
                            setPreviewDoc(null);
                          }}
                          className="px-2.5 py-1 bg-white text-[#0F2447] font-semibold rounded"
                        >
                          Close Preview
                        </button>
                      </div>
                      <div className="p-4 flex justify-center bg-white">
                        {previewDoc.doc.mimeType === 'application/pdf' ? (
                          <iframe
                            src={previewDoc.objectUrl}
                            title={previewDoc.doc.fileName}
                            className="w-full h-[460px] border border-slate-200 rounded"
                          />
                        ) : (
                          <img
                            src={previewDoc.objectUrl}
                            alt={previewDoc.doc.fileName}
                            className="max-h-[460px] object-contain rounded border border-slate-200"
                          />
                        )}
                      </div>
                    </div>
                  )}
                </div>
                ) : (
                  <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-600">
                    Private KYC documents require explicit <code>view_documents</code> permission
                    granted by Super Admin.
                  </div>
                )}

                {/* Workflow Transition Controls */}
                {canUpdateWorkflow && (
                <div className="border-t border-slate-200 pt-4 space-y-4">
                  <h3 className="text-sm font-bold text-[#0F2447]">Update Workflow &amp; Remarks</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Application Status
                      </label>
                      <select
                        value={wfStatus}
                        onChange={(e) => setWfStatus(e.target.value as ApplicationStatus)}
                        className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg"
                      >
                        {APPLICATION_WORKFLOW_STEPS.map((st) => (
                          <option key={st} value={st}>
                            {st}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Pending Documents (comma-separated)
                      </label>
                      <input
                        type="text"
                        value={wfPendingDocs}
                        onChange={(e) => setWfPendingDocs(e.target.value)}
                        placeholder="e.g. GST Certificate, Lease Deed"
                        className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Applicant-Visible Communication
                      </label>
                      <textarea
                        rows={2}
                        value={wfPublicRemark}
                        onChange={(e) => setWfPublicRemark(e.target.value)}
                        className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                      />
                    </div>
                    {isSuperAdmin && (
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Internal Admin Remarks (Private)
                      </label>
                      <textarea
                        rows={2}
                        value={wfInternalRemark}
                        onChange={(e) => setWfInternalRemark(e.target.value)}
                        className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                      />
                    </div>
                    )}
                  </div>
                  <div className="flex flex-wrap gap-3">
                    <button
                      type="button"
                      disabled={savingWorkflow}
                      onClick={() => handleSaveWorkflow()}
                      className="px-4 py-2 bg-[#0F2447] text-white text-xs font-semibold rounded-lg disabled:opacity-60"
                    >
                      {savingWorkflow ? 'Saving...' : 'Save Status Update'}
                    </button>
                    <button
                      type="button"
                      disabled={savingWorkflow}
                      onClick={() => handleSaveWorkflow('Approved')}
                      className="px-4 py-2 bg-[#15803D] text-white text-xs font-semibold rounded-lg disabled:opacity-60"
                    >
                      Approve Application
                    </button>
                    <button
                      type="button"
                      disabled={savingWorkflow}
                      onClick={() => handleSaveWorkflow('Rejected')}
                      className="px-4 py-2 bg-red-700 text-white text-xs font-semibold rounded-lg disabled:opacity-60"
                    >
                      Reject Application
                    </button>
                  </div>
                </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* TAB 3: PRODUCTS (Strictly Super Admin) */}
        {activeTab === 'products' && isSuperAdmin && (
          <div className="space-y-6">
            <form
              id="admin-product-form"
              onSubmit={async (e) => {
                e.preventDefault();
                if (!user?.email || savingProduct) return;
                setErrorBanner('');
                setSavingProduct(true);
                try {
                  const cat = categories.find((c) => c.id === prodForm.categoryId);
                  await saveProductDb({
                    id: prodForm.id || '',
                    name: prodForm.name || '',
                    categoryId: prodForm.categoryId || 'packaged-food',
                    categoryName: cat?.name || 'Packaged Food',
                    description: prodForm.description || '',
                    productInfo: prodForm.productInfo || '',
                    packSizes: prodForm.packSizes || '',
                    imageUrl: (prodForm.imageUrl || '').trim(),
                    status: (prodForm.status as Product['status']) || 'published',
                    featured: Boolean(prodForm.featured),
                    isSample: Boolean(prodForm.isSample),
                  });
                  setProdForm({
                    name: '',
                    categoryId: categories[0]?.id || 'packaged-food',
                    description: '',
                    productInfo: '',
                    packSizes: '',
                    imageUrl: '',
                    status: 'published',
                    featured: false,
                    isSample: false,
                  });
                  await onRefreshPublicData();
                  await loadAdminDatasets();
                  setStatusBanner('Product saved to Supabase PostgreSQL catalogue.');
                } catch (err) {
                  setErrorBanner(err instanceof Error ? err.message : 'Unable to save product.');
                } finally {
                  setSavingProduct(false);
                }
              }}
              className="bg-white border border-slate-200 rounded-xl p-6 space-y-4"
            >
              <div className="flex items-center justify-between gap-4">
                <h2 className="font-display text-lg font-bold text-[#0F2447]">
                  {prodForm.id ? 'Edit Product' : 'Add New FMCG Product'}
                </h2>
                {prodForm.id && (
                  <button
                    type="button"
                    onClick={() =>
                      setProdForm({
                        name: '',
                        categoryId: categories[0]?.id || 'packaged-food',
                        description: '',
                        productInfo: '',
                        packSizes: '',
                        imageUrl: '',
                        status: 'published',
                        featured: false,
                        isSample: false,
                      })
                    }
                    className="px-3 py-1.5 border border-slate-300 rounded-lg text-xs font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    Cancel Edit
                  </button>
                )}
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <input
                  required
                  type="text"
                  value={prodForm.name || ''}
                  onChange={(e) => setProdForm({ ...prodForm, name: e.target.value })}
                  placeholder="Product Name"
                  className="px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
                <select
                  value={prodForm.categoryId}
                  onChange={(e) => setProdForm({ ...prodForm, categoryId: e.target.value })}
                  className="px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg"
                >
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
                <input
                  type="text"
                  value={prodForm.packSizes || ''}
                  onChange={(e) => setProdForm({ ...prodForm, packSizes: e.target.value })}
                  placeholder="Pack Sizes (e.g. 500 g · 1 kg)"
                  className="px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
                <input
                  required
                  type="text"
                  value={prodForm.description || ''}
                  onChange={(e) => setProdForm({ ...prodForm, description: e.target.value })}
                  placeholder="Short Description"
                  className="md:col-span-2 px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
                <select
                  value={prodForm.status}
                  onChange={(e) =>
                    setProdForm({ ...prodForm, status: e.target.value as Product['status'] })
                  }
                  className="px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg"
                >
                  <option value="published">Published</option>
                  <option value="draft">Draft</option>
                  <option value="archived">Archived</option>
                </select>
                <input
                  type="text"
                  value={prodForm.productInfo || ''}
                  onChange={(e) => setProdForm({ ...prodForm, productInfo: e.target.value })}
                  placeholder="Product Information / Technical Specifications (optional)"
                  className="md:col-span-3 px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
                <select
                  value={prodForm.imageUrl || ''}
                  onChange={(e) => setProdForm({ ...prodForm, imageUrl: e.target.value })}
                  className="md:col-span-2 px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg"
                >
                  <option value="">No Image (Empty Placeholder — Awaiting Original Photo)</option>
                  <option value={ORIGINAL_FLOURS_IMAGE}>Original Photo: Flours (Atta, Rawa Suji, Besan)</option>
                  <option value={ORIGINAL_EDIBLE_OILS_IMAGE}>Original Photo: Edible Oils</option>
                  <option value={ORIGINAL_RICE_IMAGE}>Original Photo: Basmati &amp; Regional Rice</option>
                  <option value={ORIGINAL_PULSES_SUGAR_SALT_IMAGE}>Original Photo: Pulses, Sugar &amp; Salt</option>
                  <option value={ORIGINAL_BRAND_SHOWCASE_IMAGE}>Original Photo: Independence Core Lineup Cover</option>
                  <option value={ORIGINAL_PORTFOLIO_IMAGE}>Original Photo: Water, Beverages &amp; Snacks Portfolio</option>
                </select>
                <input
                  type="text"
                  value={prodForm.imageUrl || ''}
                  onChange={(e) => setProdForm({ ...prodForm, imageUrl: e.target.value })}
                  placeholder="Or paste original photo path/URL"
                  className="px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
              <div className="flex items-center gap-4">
                <label className="flex items-center gap-2 text-xs">
                  <input
                    type="checkbox"
                    checked={Boolean(prodForm.featured)}
                    onChange={(e) => setProdForm({ ...prodForm, featured: e.target.checked })}
                  />
                  Featured on Homepage
                </label>
                <button
                  type="submit"
                  disabled={savingProduct}
                  className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#0F2447] text-white text-xs font-semibold rounded-lg disabled:opacity-60"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>
                    {savingProduct
                      ? prodForm.id
                        ? 'Updating Product...'
                        : 'Saving Product...'
                      : prodForm.id
                        ? 'Update Product'
                        : 'Save Product'}
                  </span>
                </button>
              </div>
            </form>

            <div className="bg-white border border-slate-200 rounded-xl overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-200">
                  <tr>
                    <th className="px-4 py-3">Product Name</th>
                    <th className="px-4 py-3">Category</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {allProducts.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="px-4 py-6 text-center text-slate-500">
                        No products configured in catalog.
                      </td>
                    </tr>
                  ) : (
                    pagedProducts.map((p) => (
                      <tr key={p.id}>
                        <td className="px-4 py-3 font-semibold">{p.name}</td>
                        <td className="px-4 py-3">{p.categoryName}</td>
                        <td className="px-4 py-3 uppercase font-mono">{p.status}</td>
                        <td className="px-4 py-3 text-right space-x-2">
                          <button
                            type="button"
                            disabled={savingProduct || deletingProductId === p.id}
                            onClick={() => {
                              setProdForm(p);
                              document
                                .getElementById('admin-product-form')
                                ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                            }}
                            className="text-[#0F2447] font-semibold hover:underline disabled:opacity-50"
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            disabled={deletingProductId === p.id}
                            onClick={async () => {
                              if (!user?.email || deletingProductId === p.id) return;
                              setErrorBanner('');
                              setDeletingProductId(p.id);
                              try {
                                await deleteProductDb(p.id);
                                await onRefreshPublicData();
                                await loadAdminDatasets();
                                setStatusBanner(`Removed product "${p.name}" from PostgreSQL.`);
                              } catch (err) {
                                setErrorBanner(
                                  err instanceof Error ? err.message : 'Unable to remove product.'
                                );
                              } finally {
                                setDeletingProductId(null);
                              }
                            }}
                            className="text-red-700 font-semibold hover:underline disabled:opacity-50"
                          >
                            {deletingProductId === p.id ? 'Removing...' : 'Remove'}
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
              {allProducts.length > 0 && (
                <div className="px-4 py-3 bg-slate-50 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-600">
                  <span>
                    Showing {(safeProdPage - 1) * ADMIN_PAGE_SIZE + 1}–
                    {Math.min(safeProdPage * ADMIN_PAGE_SIZE, allProducts.length)} of{' '}
                    {allProducts.length} products
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={safeProdPage <= 1}
                      onClick={() => setProdPage(Math.max(1, safeProdPage - 1))}
                      className="px-3 py-1.5 bg-white border border-slate-300 rounded font-semibold disabled:opacity-50"
                    >
                      Previous
                    </button>
                    <span className="font-mono-tabular">
                      Page {safeProdPage} of {prodTotalPages}
                    </span>
                    <button
                      type="button"
                      disabled={safeProdPage >= prodTotalPages}
                      onClick={() => setProdPage(Math.min(prodTotalPages, safeProdPage + 1))}
                      className="px-3 py-1.5 bg-white border border-slate-300 rounded font-semibold disabled:opacity-50"
                    >
                      Next
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 4: TERRITORIES (Write strictly Super Admin; read-only for view_territories) */}
        {activeTab === 'territories' && (isSuperAdmin || canViewTerritories) && (
          <div className="space-y-6">
            {isSuperAdmin ? (
            <form
              id="admin-territory-form"
              onSubmit={async (e) => {
                e.preventDefault();
                if (!user?.email || savingTerritory) return;
                setErrorBanner('');
                if (!/^[0-9]{6}$/.test(terrForm.pinCode)) {
                  setErrorBanner('Territory PIN code must be exactly 6 digits.');
                  return;
                }
                setSavingTerritory(true);
                try {
                  const stObj = INDIA_LOCATIONS.find((s) => s.name === terrForm.state);
                  await saveTerritoryDb({
                    id: terrForm.id || '',
                    state: terrForm.state,
                    stateType: stObj?.type || 'State',
                    district: terrForm.district,
                    city: terrForm.city,
                    pinCode: terrForm.pinCode,
                    status: terrForm.status,
                    availableCategories: terrForm.availableCategories,
                    allocatedPartner: terrForm.allocatedPartner,
                  });
                  setTerrForm({
                    id: '',
                    state: 'Maharashtra',
                    district: 'Pune',
                    city: 'Pune',
                    pinCode: '411001',
                    status: 'open',
                    allocatedPartner: '',
                    availableCategories: [
                      'dealership',
                      'cf_agency',
                      'super_stockist',
                      'distributorship',
                    ],
                  });
                  await onRefreshPublicData();
                  await loadAdminDatasets();
                  setStatusBanner('Territory rule saved to Supabase PostgreSQL.');
                } catch (err) {
                  setErrorBanner(err instanceof Error ? err.message : 'Unable to save territory.');
                } finally {
                  setSavingTerritory(false);
                }
              }}
              className="bg-white border border-slate-200 rounded-xl p-6 space-y-4"
            >
              <div className="flex items-center justify-between gap-4">
                <h2 className="font-display text-lg font-bold text-[#0F2447]">
                  {terrForm.id
                    ? 'Edit Territory Rule'
                    : 'Configure Territory Status (28 States & 8 UTs)'}
                </h2>
                {terrForm.id && (
                  <button
                    type="button"
                    onClick={() =>
                      setTerrForm({
                        id: '',
                        state: 'Maharashtra',
                        district: 'Pune',
                        city: 'Pune',
                        pinCode: '411001',
                        status: 'open',
                        allocatedPartner: '',
                        availableCategories: [
                          'dealership',
                          'cf_agency',
                          'super_stockist',
                          'distributorship',
                        ],
                      })
                    }
                    className="px-3 py-1.5 border border-slate-300 rounded-lg text-xs font-semibold text-slate-700"
                  >
                    Cancel Edit
                  </button>
                )}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
                <select
                  value={terrForm.state}
                  onChange={(e) => {
                    const found = INDIA_LOCATIONS.find((s) => s.name === e.target.value);
                    const firstDist = found?.districts[0];
                    setTerrForm({
                      ...terrForm,
                      state: e.target.value,
                      district: firstDist?.district || '',
                      city: firstDist?.cities[0]?.city || '',
                      pinCode: firstDist?.cities[0]?.pinCode || '110001',
                    });
                  }}
                  className="px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg"
                >
                  {INDIA_LOCATIONS.map((s) => (
                    <option key={s.code} value={s.name}>
                      {s.name}
                    </option>
                  ))}
                </select>
                <input
                  required
                  type="text"
                  value={terrForm.district}
                  onChange={(e) => setTerrForm({ ...terrForm, district: e.target.value })}
                  placeholder="District"
                  className="px-3 py-2 text-xs border border-slate-300 rounded-lg"
                />
                <input
                  required
                  type="text"
                  value={terrForm.city}
                  onChange={(e) => setTerrForm({ ...terrForm, city: e.target.value })}
                  placeholder="City"
                  className="px-3 py-2 text-xs border border-slate-300 rounded-lg"
                />
                <input
                  required
                  type="text"
                  maxLength={6}
                  pattern="^[0-9]{6}$"
                  value={terrForm.pinCode}
                  onChange={(e) =>
                    setTerrForm({ ...terrForm, pinCode: e.target.value.replace(/\D/g, '').slice(0, 6) })
                  }
                  placeholder="6-Digit PIN Code"
                  className="px-3 py-2 text-xs font-mono border border-slate-300 rounded-lg"
                />
                <select
                  value={terrForm.status}
                  onChange={(e) =>
                    setTerrForm({ ...terrForm, status: e.target.value as Territory['status'] })
                  }
                  className="px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg"
                >
                  <option value="open">Open Territory</option>
                  <option value="closed">Closed Territory</option>
                  <option value="allocated">Allocated</option>
                </select>
              </div>
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-center text-xs">
                <div className="space-y-1.5">
                  <p className="font-semibold text-slate-700">Available Opportunity Categories</p>
                  <div className="flex flex-wrap gap-3">
                    {(
                      ['dealership', 'cf_agency', 'super_stockist', 'distributorship'] as OpportunityCategory[]
                    ).map((cat) => {
                      const checked = terrForm.availableCategories.includes(cat);
                      return (
                        <label key={cat} className="inline-flex items-center gap-1.5 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={(e) => {
                              setTerrForm((prev) => ({
                                ...prev,
                                availableCategories: e.target.checked
                                  ? [...prev.availableCategories, cat]
                                  : prev.availableCategories.filter((c) => c !== cat),
                              }));
                            }}
                          />
                          <span>{OPPORTUNITY_LABELS[cat]}</span>
                        </label>
                      );
                    })}
                  </div>
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Allocated Partner / Note (Optional)
                  </label>
                  <input
                    type="text"
                    value={terrForm.allocatedPartner}
                    onChange={(e) => setTerrForm({ ...terrForm, allocatedPartner: e.target.value })}
                    placeholder="Assigned partner enterprise or territory note"
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
                  />
                </div>
              </div>
              <button
                type="submit"
                disabled={savingTerritory}
                className="px-4 py-2 bg-[#0F2447] text-white text-xs font-semibold rounded-lg disabled:opacity-60"
              >
                {savingTerritory
                  ? terrForm.id
                    ? 'Updating Territory...'
                    : 'Saving Territory...'
                  : terrForm.id
                    ? 'Update Territory Rule'
                    : 'Save Territory Rule'}
              </button>
            </form>
            ) : (
              <div className="p-4 bg-white border border-slate-200 rounded-xl text-xs text-slate-600">
                Read-only territory availability view. Only <strong>Super Admin</strong> can create,
                modify, or delete territories and view partner allocation records.
              </div>
            )}

            <div className="bg-white border border-slate-200 rounded-xl overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-200">
                  <tr>
                    <th className="px-4 py-3">State / UT</th>
                    <th className="px-4 py-3">District &amp; City</th>
                    <th className="px-4 py-3">PIN</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Open Categories</th>
                    {isSuperAdmin && <th className="px-4 py-3">Allocated Partner</th>}
                    {isSuperAdmin && <th className="px-4 py-3 text-right">Actions</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {adminTerritories.length === 0 ? (
                    <tr>
                      <td colSpan={isSuperAdmin ? 7 : 5} className="px-4 py-6 text-center text-slate-500">
                        All 36 States/UTs default to Open unless restricted above.
                      </td>
                    </tr>
                  ) : (
                    pagedTerritories.map((t) => (
                      <tr key={t.id}>
                        <td className="px-4 py-3 font-semibold">{t.state}</td>
                        <td className="px-4 py-3">
                          {t.district} · {t.city}
                        </td>
                        <td className="px-4 py-3 font-mono-tabular">{t.pinCode}</td>
                        <td className="px-4 py-3 uppercase font-semibold">{t.status}</td>
                        <td className="px-4 py-3 text-slate-600">
                          {t.availableCategories.length > 0
                            ? t.availableCategories.map((c) => OPPORTUNITY_LABELS[c]).join(', ')
                            : 'None'}
                        </td>
                        {isSuperAdmin && (
                          <td className="px-4 py-3 text-slate-700">
                            {t.allocatedPartner ? t.allocatedPartner : <span className="text-slate-400">—</span>}
                          </td>
                        )}
                        {isSuperAdmin && (
                        <td className="px-4 py-3 text-right space-x-3">
                          <button
                            type="button"
                            disabled={savingTerritory || deletingTerritoryId === t.id}
                            onClick={() => {
                              setTerrForm({
                                id: t.id,
                                state: t.state,
                                district: t.district,
                                city: t.city,
                                pinCode: t.pinCode,
                                status: t.status,
                                allocatedPartner: t.allocatedPartner || '',
                                availableCategories: t.availableCategories || [],
                              });
                              document
                                .getElementById('admin-territory-form')
                                ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                            }}
                            className="text-[#0F2447] font-semibold hover:underline disabled:opacity-50"
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            disabled={deletingTerritoryId === t.id}
                            aria-label={`Delete territory ${t.city}, ${t.state}`}
                            onClick={async () => {
                              if (!user?.email || deletingTerritoryId === t.id) return;
                              setErrorBanner('');
                              setDeletingTerritoryId(t.id);
                              try {
                                await deleteTerritoryDb(t.id);
                                await onRefreshPublicData();
                                await loadAdminDatasets();
                                setStatusBanner(`Removed territory rule for ${t.city}, ${t.state}.`);
                              } catch (err) {
                                setErrorBanner(
                                  err instanceof Error ? err.message : 'Unable to delete territory.'
                                );
                              } finally {
                                setDeletingTerritoryId(null);
                              }
                            }}
                            className="text-red-700 disabled:opacity-50"
                          >
                            <Trash2 className="w-4 h-4 inline" />
                          </button>
                        </td>
                        )}
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
              {adminTerritories.length > 0 && (
                <div className="px-4 py-3 bg-slate-50 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-600">
                  <span>
                    Showing {(safeTerrPage - 1) * ADMIN_PAGE_SIZE + 1}–
                    {Math.min(safeTerrPage * ADMIN_PAGE_SIZE, adminTerritories.length)} of{' '}
                    {adminTerritories.length} territory rules
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={safeTerrPage <= 1}
                      onClick={() => setTerrPage(Math.max(1, safeTerrPage - 1))}
                      className="px-3 py-1.5 bg-white border border-slate-300 rounded font-semibold disabled:opacity-50"
                    >
                      Previous
                    </button>
                    <span className="font-mono-tabular">
                      Page {safeTerrPage} of {terrTotalPages}
                    </span>
                    <button
                      type="button"
                      disabled={safeTerrPage >= terrTotalPages}
                      onClick={() => setTerrPage(Math.min(terrTotalPages, safeTerrPage + 1))}
                      className="px-3 py-1.5 bg-white border border-slate-300 rounded font-semibold disabled:opacity-50"
                    >
                      Next
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 5: INVESTMENTS (Strictly Super Admin) */}
        {activeTab === 'investments' && isSuperAdmin && (
          <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
            <div className="flex flex-wrap gap-2">
              {(['dealership', 'cf_agency', 'super_stockist', 'distributorship'] as OpportunityCategory[]).map(
                (t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setEditInvType(t)}
                    className={`px-3.5 py-2 text-xs font-semibold rounded-lg ${
                      editInvType === t
                        ? 'bg-[#0F2447] text-white'
                        : 'bg-slate-100 text-slate-700'
                    }`}
                  >
                    {OPPORTUNITY_LABELS[t]}
                  </button>
                )
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              <div>
                <label className="block font-semibold mb-1">Opportunity Display Title</label>
                <input
                  type="text"
                  value={invDraft.title}
                  onChange={(e) => setInvDraft({ ...invDraft, title: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">Terms Label</label>
                <select
                  value={invDraft.termsLabel}
                  onChange={(e) =>
                    setInvDraft({
                      ...invDraft,
                      termsLabel: e.target.value as InvestmentSetting['termsLabel'],
                    })
                  }
                  className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg"
                >
                  <option value="Estimated Indicative Range">Estimated Indicative Range</option>
                  <option value="Approved Commercial Terms">Approved Commercial Terms</option>
                  <option value="Subject to Territory Assessment">
                    Subject to Territory Assessment
                  </option>
                </select>
              </div>
              <div className="md:col-span-2">
                <label className="block font-semibold mb-1">Opportunity Summary</label>
                <textarea
                  rows={2}
                  value={invDraft.summary}
                  onChange={(e) => setInvDraft({ ...invDraft, summary: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">Initial Investment</label>
                <input
                  type="text"
                  value={invDraft.initialInvestment || ''}
                  onChange={(e) =>
                    setInvDraft({ ...invDraft, initialInvestment: e.target.value })
                  }
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">Security Deposit</label>
                <input
                  type="text"
                  value={invDraft.securityDeposit || ''}
                  onChange={(e) => setInvDraft({ ...invDraft, securityDeposit: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">Initial Stock</label>
                <input
                  type="text"
                  value={invDraft.initialStock || ''}
                  onChange={(e) => setInvDraft({ ...invDraft, initialStock: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">Infrastructure</label>
                <input
                  type="text"
                  value={invDraft.infrastructure || ''}
                  onChange={(e) => setInvDraft({ ...invDraft, infrastructure: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">Warehouse / Godown</label>
                <input
                  type="text"
                  value={invDraft.warehouse || ''}
                  onChange={(e) => setInvDraft({ ...invDraft, warehouse: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">Transportation</label>
                <input
                  type="text"
                  value={invDraft.transportation || ''}
                  onChange={(e) => setInvDraft({ ...invDraft, transportation: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                />
              </div>
              <div className="md:col-span-2">
                <label className="block font-semibold mb-1">Other Applicable Charges</label>
                <input
                  type="text"
                  value={invDraft.otherCharges || ''}
                  onChange={(e) => setInvDraft({ ...invDraft, otherCharges: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">
                  Eligibility Points (One per line)
                </label>
                <textarea
                  rows={4}
                  value={(invDraft.eligibilityPoints || []).join('\n')}
                  onChange={(e) =>
                    setInvDraft({
                      ...invDraft,
                      eligibilityPoints: e.target.value
                        .split('\n')
                        .map((s) => s.trim())
                        .filter(Boolean),
                    })
                  }
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">
                  Required Documents Checklist (One per line)
                </label>
                <textarea
                  rows={4}
                  value={(invDraft.requiredDocuments || []).join('\n')}
                  onChange={(e) =>
                    setInvDraft({
                      ...invDraft,
                      requiredDocuments: e.target.value
                        .split('\n')
                        .map((s) => s.trim())
                        .filter(Boolean),
                    })
                  }
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                />
              </div>
              <div className="md:col-span-2">
                <label className="block font-semibold mb-1">Disclaimer Text</label>
                <textarea
                  rows={2}
                  value={invDraft.disclaimer}
                  onChange={(e) => setInvDraft({ ...invDraft, disclaimer: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                />
              </div>
            </div>

            <button
              type="button"
              disabled={savingInvestment}
              onClick={async () => {
                if (!user?.email || savingInvestment) return;
                setErrorBanner('');
                setSavingInvestment(true);
                try {
                  await saveInvestmentSettingDb(invDraft);
                  await onRefreshPublicData();
                  setInvDrafts((prev) => {
                    const next = { ...prev };
                    delete next[editInvType];
                    return next;
                  });
                  setStatusBanner(`Updated investment terms for ${invDraft.title} in PostgreSQL.`);
                } catch (err) {
                  setErrorBanner(
                    err instanceof Error ? err.message : 'Unable to save investment terms.'
                  );
                } finally {
                  setSavingInvestment(false);
                }
              }}
              className="px-5 py-2.5 bg-[#0F2447] text-white text-xs font-semibold rounded-lg disabled:opacity-60"
            >
              {savingInvestment ? 'Saving Commercial Terms...' : 'Save Commercial Terms'}
            </button>
          </div>
        )}

        {/* TAB 6: CMS (Strictly Super Admin) */}
        {activeTab === 'cms' && isSuperAdmin && (
          <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-6 text-xs">
            <h2 className="font-display text-lg font-bold text-[#0F2447]">
              Website Content, Corporate Profile &amp; Contact Settings
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block font-semibold mb-1">Company Name</label>
                <input
                  type="text"
                  value={cmsDraft.companyName}
                  onChange={(e) => setCmsDraft({ ...cmsDraft, companyName: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">Brand Tagline</label>
                <input
                  type="text"
                  value={cmsDraft.tagline}
                  onChange={(e) => setCmsDraft({ ...cmsDraft, tagline: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">Hero Heading</label>
                <input
                  type="text"
                  value={cmsDraft.heroHeading}
                  onChange={(e) => setCmsDraft({ ...cmsDraft, heroHeading: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">Hero Subheading</label>
                <input
                  type="text"
                  value={cmsDraft.heroSubheading}
                  onChange={(e) => setCmsDraft({ ...cmsDraft, heroSubheading: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">Contact Email</label>
                <input
                  type="text"
                  value={cmsDraft.contactEmail || ''}
                  onChange={(e) => setCmsDraft({ ...cmsDraft, contactEmail: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">Contact Phone</label>
                <input
                  type="text"
                  value={cmsDraft.contactPhone || ''}
                  onChange={(e) => setCmsDraft({ ...cmsDraft, contactPhone: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">WhatsApp Business Number</label>
                <input
                  type="text"
                  value={cmsDraft.whatsappNumber || ''}
                  onChange={(e) => setCmsDraft({ ...cmsDraft, whatsappNumber: e.target.value })}
                  placeholder="91XXXXXXXXXX"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">Corporate Office Address</label>
                <input
                  type="text"
                  value={cmsDraft.officeAddress || ''}
                  onChange={(e) => setCmsDraft({ ...cmsDraft, officeAddress: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                />
              </div>
              <div className="md:col-span-2">
                <label className="block font-semibold mb-1">About Us Introduction</label>
                <textarea
                  rows={3}
                  value={cmsDraft.aboutIntro || ''}
                  onChange={(e) => setCmsDraft({ ...cmsDraft, aboutIntro: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">Vision</label>
                <textarea
                  rows={3}
                  value={cmsDraft.vision || ''}
                  onChange={(e) => setCmsDraft({ ...cmsDraft, vision: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">Mission</label>
                <textarea
                  rows={3}
                  value={cmsDraft.mission || ''}
                  onChange={(e) => setCmsDraft({ ...cmsDraft, mission: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                />
              </div>
              <div className="md:col-span-2">
                <label className="block font-semibold mb-1">Business Objectives</label>
                <textarea
                  rows={3}
                  value={cmsDraft.objectives || ''}
                  onChange={(e) => setCmsDraft({ ...cmsDraft, objectives: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">Quality Commitment</label>
                <textarea
                  rows={3}
                  value={cmsDraft.qualityCommitment || ''}
                  onChange={(e) => setCmsDraft({ ...cmsDraft, qualityCommitment: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">Distribution Strategy</label>
                <textarea
                  rows={3}
                  value={cmsDraft.distributionStrategy || ''}
                  onChange={(e) =>
                    setCmsDraft({ ...cmsDraft, distributionStrategy: e.target.value })
                  }
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                />
              </div>
            </div>

            {/* FAQs Editor */}
            <div className="border-t border-slate-200 pt-5 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="font-display text-sm font-bold text-[#0F2447]">
                  Frequently Asked Questions ({(cmsDraft.faqs || []).length})
                </h3>
                <button
                  type="button"
                  onClick={() =>
                    setCmsDraft({
                      ...cmsDraft,
                      faqs: [
                        ...(cmsDraft.faqs || []),
                        { category: 'General', question: 'New Question', answer: 'Answer details' },
                      ],
                    })
                  }
                  className="inline-flex items-center gap-1 px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-[#0F2447] font-semibold rounded-lg"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add FAQ</span>
                </button>
              </div>
              <div className="space-y-3">
                {(cmsDraft.faqs || []).map((faq, idx) => (
                  <div
                    key={idx}
                    className="p-3 bg-slate-50 border border-slate-200 rounded-lg space-y-2"
                  >
                    <div className="flex flex-wrap items-center gap-2">
                      <input
                        type="text"
                        value={faq.category}
                        onChange={(e) => {
                          const next = [...(cmsDraft.faqs || [])];
                          next[idx] = { ...faq, category: e.target.value };
                          setCmsDraft({ ...cmsDraft, faqs: next });
                        }}
                        placeholder="Category"
                        className="w-36 px-2.5 py-1.5 border border-slate-300 rounded bg-white"
                      />
                      <input
                        type="text"
                        value={faq.question}
                        onChange={(e) => {
                          const next = [...(cmsDraft.faqs || [])];
                          next[idx] = { ...faq, question: e.target.value };
                          setCmsDraft({ ...cmsDraft, faqs: next });
                        }}
                        placeholder="Question"
                        className="flex-1 min-w-[200px] px-2.5 py-1.5 border border-slate-300 rounded bg-white"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          const next = (cmsDraft.faqs || []).filter((_, i) => i !== idx);
                          setCmsDraft({ ...cmsDraft, faqs: next });
                        }}
                        aria-label="Remove FAQ"
                        className="p-1.5 text-red-700 hover:bg-red-50 rounded"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                    <textarea
                      rows={2}
                      value={faq.answer}
                      onChange={(e) => {
                        const next = [...(cmsDraft.faqs || [])];
                        next[idx] = { ...faq, answer: e.target.value };
                        setCmsDraft({ ...cmsDraft, faqs: next });
                      }}
                      placeholder="Answer"
                      className="w-full px-2.5 py-1.5 border border-slate-300 rounded bg-white"
                    />
                  </div>
                ))}
              </div>
            </div>

            <button
              type="button"
              disabled={savingCms}
              onClick={async () => {
                if (!user?.email || savingCms) return;
                setErrorBanner('');
                setSavingCms(true);
                try {
                  await saveWebsiteSettingsDb(cmsDraft);
                  await onRefreshPublicData();
                  setCmsDraftEdits(null);
                  setStatusBanner('Website content and contact details published to PostgreSQL.');
                } catch (err) {
                  setErrorBanner(
                    err instanceof Error ? err.message : 'Unable to publish website settings.'
                  );
                } finally {
                  setSavingCms(false);
                }
              }}
              className="px-5 py-2.5 bg-[#0F2447] text-white text-xs font-semibold rounded-lg disabled:opacity-60"
            >
              {savingCms ? 'Publishing Website Settings...' : 'Publish Website Settings'}
            </button>
          </div>
        )}

        {/* TAB 7: ENQUIRIES */}
        {activeTab === 'enquiries' && canViewEnquiries && (
          <div className="bg-white border border-slate-200 rounded-xl overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200">
                <tr>
                  <th className="px-4 py-3">Sender</th>
                  <th className="px-4 py-3">Desk</th>
                  <th className="px-4 py-3">Message</th>
                  <th className="px-4 py-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {enquiries.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="px-4 py-6 text-center text-slate-500">
                      No enquiries submitted yet.
                    </td>
                  </tr>
                ) : (
                  pagedEnquiries.map((enq) => (
                    <tr key={enq.id}>
                      <td className="px-4 py-3">
                        <div className="font-semibold">{enq.name}</div>
                        <div className="text-slate-500">
                          {enq.mobile} · {enq.email}
                        </div>
                      </td>
                      <td className="px-4 py-3">{enq.enquiryType}</td>
                      <td className="px-4 py-3 max-w-md">{enq.message}</td>
                      <td className="px-4 py-3">
                        <select
                          value={enq.status}
                          disabled={!canUpdateEnquiries || updatingEnquiryId === enq.id}
                          onChange={async (e) => {
                            if (!user?.email || !canUpdateEnquiries || updatingEnquiryId === enq.id) {
                              return;
                            }
                            setErrorBanner('');
                            setUpdatingEnquiryId(enq.id);
                            const next = e.target.value as EnquiryRecord['status'];
                            try {
                              await updateEnquiryStatusDb(enq.id, next);
                              setEnquiries((prev) =>
                                prev.map((item) =>
                                  item.id === enq.id ? { ...item, status: next } : item
                                )
                              );
                            } catch (err) {
                              setErrorBanner(
                                err instanceof Error
                                  ? err.message
                                  : 'Unable to update enquiry status.'
                              );
                            } finally {
                              setUpdatingEnquiryId(null);
                            }
                          }}
                          className="px-2 py-1 border border-slate-300 rounded bg-white disabled:opacity-60"
                        >
                          <option value="new">New</option>
                          <option value="in_progress">In Progress</option>
                          <option value="resolved">Resolved</option>
                        </select>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
            {enquiries.length > 0 && (
              <div className="px-4 py-3 bg-slate-50 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-600">
                <span>
                  Showing {(safeEnqPage - 1) * ADMIN_PAGE_SIZE + 1}–
                  {Math.min(safeEnqPage * ADMIN_PAGE_SIZE, enquiries.length)} of{' '}
                  {enquiries.length} enquiries
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={safeEnqPage <= 1}
                    onClick={() => setEnqPage(Math.max(1, safeEnqPage - 1))}
                    className="px-3 py-1.5 bg-white border border-slate-300 rounded font-semibold disabled:opacity-50"
                  >
                    Previous
                  </button>
                  <span className="font-mono-tabular">
                    Page {safeEnqPage} of {enqTotalPages}
                  </span>
                  <button
                    type="button"
                    disabled={safeEnqPage >= enqTotalPages}
                    onClick={() => setEnqPage(Math.min(enqTotalPages, safeEnqPage + 1))}
                    className="px-3 py-1.5 bg-white border border-slate-300 rounded font-semibold disabled:opacity-50"
                  >
                    Next
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* TAB 8: SYSTEM, ROLES & LOGS */}
        {activeTab === 'system' && (
          <div className="space-y-6">
            {/* Supabase PostgreSQL & Storage Health */}
            {supabaseHealth && (
              <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
                <h2 className="font-display text-lg font-bold text-[#0F2447]">
                  Supabase PostgreSQL &amp; Private Document Bucket Status
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
                  <div className="p-4 bg-slate-50 border border-slate-200 rounded-lg">
                    <p className="font-bold text-[#0F2447] uppercase">PostgreSQL Database</p>
                    <p className="text-slate-600 mt-1 truncate">{supabaseHealth.projectUrl}</p>
                    <p
                      className={`mt-2 font-mono font-bold ${
                        supabaseHealth.status === 'READY' ? 'text-[#15803D]' : 'text-amber-700'
                      }`}
                    >
                      {supabaseHealth.status}
                    </p>
                  </div>
                  <div className="p-4 bg-slate-50 border border-slate-200 rounded-lg">
                    <p className="font-bold text-[#0F2447] uppercase">Schema &amp; RLS Policies</p>
                    <p className="text-slate-600 mt-1">{supabaseHealth.rlsVerifiedNote}</p>
                    <p
                      className={`mt-2 font-mono font-bold ${
                        supabaseHealth.schemaReady ? 'text-[#15803D]' : 'text-amber-700'
                      }`}
                    >
                      {supabaseHealth.schemaReady ? 'READY' : 'NOT READY'}
                    </p>
                  </div>
                  <div className="p-4 bg-slate-50 border border-slate-200 rounded-lg">
                    <p className="font-bold text-[#0F2447] uppercase">Private Storage Bucket</p>
                    <p className="text-slate-600 mt-1">partner-documents (non-public)</p>
                    <p
                      className={`mt-2 font-mono font-bold ${
                        supabaseHealth.storageBucketReady ? 'text-[#15803D]' : 'text-amber-700'
                      }`}
                    >
                      {supabaseHealth.storageBucketReady ? 'READY' : 'NOT READY'}
                    </p>
                  </div>
                </div>
              </div>
            )}

            {/* Notification Integration Health */}
            <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
              <h2 className="font-display text-lg font-bold text-[#0F2447]">
                Email, WhatsApp &amp; SMS Gateway Status
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
                {integrations &&
                  (['email', 'whatsapp', 'sms'] as const).map((k) => {
                    const item = integrations[k];
                    const isSmsPending = k === 'sms' && !item.configured;
                    return (
                      <div key={k} className="p-4 bg-slate-50 border border-slate-200 rounded-lg">
                        <p className="font-bold text-[#0F2447] uppercase">{k}</p>
                        <p className="text-slate-600 mt-1">{item.provider}</p>
                        <p
                          className={`mt-2 font-mono font-bold ${
                            item.configured ? 'text-[#15803D]' : 'text-amber-700'
                          }`}
                        >
                          {isSmsPending ? 'PENDING INTEGRATION' : item.status}
                        </p>
                      </div>
                    );
                  })}
              </div>
            </div>

            {/* Non-Super-Admin Granted Permissions Summary */}
            {!isSuperAdmin && (
              <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-3 text-xs">
                <h2 className="font-display text-lg font-bold text-[#0F2447]">
                  Explicitly Delegated Permissions ({adminRole})
                </h2>
                <p className="text-slate-600">
                  Your account access is strictly scoped by the Super Admin. System settings,
                  catalog, territories, admin accounts, and audit logs are reserved exclusively for
                  Super Admin.
                </p>
                {adminPermissions.length === 0 ? (
                  <p className="font-semibold text-amber-800">
                    No operational permissions have been granted to this account yet.
                  </p>
                ) : (
                  <div className="flex flex-wrap gap-2">
                    {adminPermissions.map((perm) => (
                      <span
                        key={perm}
                        className="px-2.5 py-1 bg-slate-100 border border-slate-300 rounded font-mono text-[#0F2447]"
                      >
                        {perm}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Admin Role & Permission Management (Strictly Super Admin) */}
            {isSuperAdmin && (
            <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
              <div>
                <h2 className="font-display text-lg font-bold text-[#0F2447]">
                  Admin Role &amp; Permission Management (Exclusive Super Admin)
                </h2>
                <p className="text-xs text-slate-600 mt-1">
                  Super Admin retains sole unrestricted authority over system configurations,
                  products, territories, admin accounts, and audit logs. Other roles receive only
                  the operational permissions explicitly selected below.
                </p>
              </div>
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  if (!user?.email || savingAdmin) return;
                  setErrorBanner('');
                  setSavingAdmin(true);
                  try {
                    const res = await saveAdminUserDb(newAdmin);
                    setNewAdmin({
                      id: '',
                      uid: '',
                      authUserId: null,
                      email: '',
                      displayName: '',
                      role: 'operations_admin',
                      active: true,
                      permissions: [],
                      inviteViaEmail: true,
                    });
                    await loadAdminDatasets();
                    setStatusBanner(
                      res.invited
                        ? 'Administrator saved in PostgreSQL and Supabase Auth invite email sent.'
                        : 'Administrator role & explicit permissions saved in Supabase PostgreSQL.'
                    );
                  } catch (err) {
                    setErrorBanner(
                      err instanceof Error ? err.message : 'Unable to save administrator role.'
                    );
                  } finally {
                    setSavingAdmin(false);
                  }
                }}
                className="space-y-4 text-xs"
              >
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
                  <input
                    type="text"
                    value={newAdmin.uid}
                    onChange={(e) => setNewAdmin({ ...newAdmin, uid: e.target.value })}
                    placeholder="Supabase Auth UUID (optional)"
                    className="px-3 py-2 border border-slate-300 rounded-lg"
                  />
                  <input
                    required
                    type="email"
                    value={newAdmin.email}
                    onChange={(e) => setNewAdmin({ ...newAdmin, email: e.target.value })}
                    placeholder="Admin Email"
                    className="px-3 py-2 border border-slate-300 rounded-lg"
                  />
                  <input
                    required
                    type="text"
                    value={newAdmin.displayName}
                    onChange={(e) => setNewAdmin({ ...newAdmin, displayName: e.target.value })}
                    placeholder="Display Name"
                    className="px-3 py-2 border border-slate-300 rounded-lg"
                  />
                  <select
                    value={newAdmin.role === 'super_admin' ? 'operations_admin' : newAdmin.role}
                    onChange={(e) =>
                      setNewAdmin({
                        ...newAdmin,
                        role: e.target.value as AdminUserRecord['role'],
                      })
                    }
                    className="px-3 py-2 bg-white border border-slate-300 rounded-lg"
                  >
                    <option value="operations_admin">Operations Admin (Restricted)</option>
                    <option value="territory_manager">Territory Manager (Restricted)</option>
                    <option value="reviewer">Reviewer (Restricted)</option>
                  </select>
                  <button
                    type="submit"
                    disabled={savingAdmin}
                    className="px-4 py-2 bg-[#0F2447] text-white font-semibold rounded-lg disabled:opacity-60"
                  >
                    {savingAdmin
                      ? 'Saving Admin...'
                      : newAdmin.id
                        ? 'Update Delegated Admin'
                        : 'Grant Restricted Access'}
                  </button>
                </div>

                <div className="p-4 bg-slate-50 border border-slate-200 rounded-lg space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <p className="font-semibold text-[#0F2447]">
                      Explicitly Granted Restricted Permissions
                    </p>
                    {newAdmin.id && (
                      <button
                        type="button"
                        onClick={() =>
                          setNewAdmin({
                            id: '',
                            uid: '',
                            authUserId: null,
                            email: '',
                            displayName: '',
                            role: 'operations_admin',
                            active: true,
                            permissions: [],
                            inviteViaEmail: true,
                          })
                        }
                        className="text-slate-600 underline"
                      >
                        Reset Form
                      </button>
                    )}
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-2.5">
                    {DELEGATABLE_ADMIN_PERMISSIONS.map((perm) => {
                      const checked = (newAdmin.permissions || []).includes(perm.key);
                      return (
                        <label
                          key={perm.key}
                          className="flex items-start gap-2 p-2 bg-white border border-slate-200 rounded cursor-pointer"
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={(e) => {
                              const current = newAdmin.permissions || [];
                              setNewAdmin({
                                ...newAdmin,
                                permissions: e.target.checked
                                  ? Array.from(new Set([...current, perm.key]))
                                  : current.filter((p) => p !== perm.key),
                              });
                            }}
                            className="mt-0.5"
                          />
                          <span>
                            <span className="font-semibold text-slate-800 block">{perm.label}</span>
                            <span className="text-[11px] text-slate-500">{perm.description}</span>
                          </span>
                        </label>
                      );
                    })}
                  </div>
                </div>

                <label className="inline-flex items-center gap-2 text-slate-600 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(newAdmin.inviteViaEmail)}
                    onChange={(e) => setNewAdmin({ ...newAdmin, inviteViaEmail: e.target.checked })}
                  />
                  <span>
                    Send Supabase Auth invitation email if this administrator does not have a
                    Supabase Auth account yet
                  </span>
                </label>
              </form>

              <div className="text-xs text-slate-600 space-y-2">
                <p>
                  Active Configured Admins: {adminUsers.filter((a) => a.active).length} /{' '}
                  {adminUsers.length} (primary Super Admin protected)
                </p>
                {adminUsers.length > 0 && (
                  <div className="overflow-x-auto border border-slate-200 rounded-lg">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-slate-50 border-b border-slate-200">
                        <tr>
                          <th className="px-3 py-2">Name</th>
                          <th className="px-3 py-2">Email</th>
                          <th className="px-3 py-2">Role</th>
                          <th className="px-3 py-2">Delegated Permissions</th>
                          <th className="px-3 py-2">Auth UUID</th>
                          <th className="px-3 py-2">Status</th>
                          <th className="px-3 py-2 text-right">Action</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {adminUsers.map((adm) => (
                          <tr key={adm.id}>
                            <td className="px-3 py-2 font-semibold">{adm.displayName}</td>
                            <td className="px-3 py-2">{adm.email}</td>
                            <td className="px-3 py-2 font-mono">{adm.role}</td>
                            <td className="px-3 py-2 text-slate-600">
                              {adm.role === 'super_admin'
                                ? 'ALL (Exclusive Full Control)'
                                : (adm.permissions || []).length > 0
                                  ? (adm.permissions || []).join(', ')
                                  : 'None granted'}
                            </td>
                            <td className="px-3 py-2 font-mono text-slate-500">
                              {adm.authUserId ? `${adm.authUserId.slice(0, 8)}...` : 'Pending first login'}
                            </td>
                            <td className="px-3 py-2">
                              <span
                                className={`font-semibold ${
                                  adm.active ? 'text-[#15803D]' : 'text-red-700'
                                }`}
                              >
                                {adm.active ? 'ACTIVE' : 'DISABLED'}
                              </span>
                            </td>
                            <td className="px-3 py-2 text-right space-x-2">
                              {adm.id !== 'admin_bootstrap_super' && adm.role !== 'super_admin' && (
                                  <>
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setNewAdmin({
                                          ...adm,
                                          permissions: adm.permissions || [],
                                          inviteViaEmail: false,
                                        })
                                      }
                                      className="text-[#0F2447] font-semibold hover:underline"
                                    >
                                      Edit
                                    </button>
                                    <button
                                      type="button"
                                      disabled={togglingAdminId === adm.id}
                                      onClick={async () => {
                                        if (togglingAdminId === adm.id) return;
                                        setErrorBanner('');
                                        setTogglingAdminId(adm.id);
                                        try {
                                          await saveAdminUserDb({
                                            ...adm,
                                            permissions: adm.permissions || [],
                                            active: !adm.active,
                                          });
                                          await loadAdminDatasets();
                                          setStatusBanner(
                                            `${adm.active ? 'Disabled' : 'Activated'} admin ${adm.email}.`
                                          );
                                        } catch (err) {
                                          setErrorBanner(
                                            err instanceof Error
                                              ? err.message
                                              : 'Unable to update admin status.'
                                          );
                                        } finally {
                                          setTogglingAdminId(null);
                                        }
                                      }}
                                      className="text-amber-700 font-semibold hover:underline disabled:opacity-50"
                                    >
                                      {togglingAdminId === adm.id
                                        ? 'Updating...'
                                        : adm.active
                                          ? 'Disable'
                                          : 'Activate'}
                                    </button>
                                  </>
                                )}
                              {(adm.id === 'admin_bootstrap_super' || adm.role === 'super_admin') && (
                                <span className="font-mono text-slate-400">Protected</span>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
            )}

            {/* Notification & Audit Logs */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {canViewNotifications && (
              <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
                <div className="flex items-center gap-2 text-sm font-bold text-[#0F2447]">
                  <FileText className="w-4 h-4" />
                  <span>Notification Logs ({notificationLogs.length})</span>
                </div>
                <div className="space-y-2 max-h-64 overflow-y-auto text-xs">
                  {notificationLogs.slice(0, 15).map((n) => (
                    <div key={n.id} className="p-2.5 bg-slate-50 border border-slate-200 rounded">
                      <span className="font-bold uppercase">{n.channel}</span> ·{' '}
                      <span>{n.eventType}</span> ·{' '}
                      <span className="font-mono">{n.status}</span>
                      {n.detail && <p className="text-slate-500 mt-0.5">{n.detail}</p>}
                    </div>
                  ))}
                </div>
              </div>
              )}

              {isSuperAdmin && (
              <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
                <div className="flex items-center gap-2 text-sm font-bold text-[#0F2447]">
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Admin Audit Logs ({auditLogs.length})</span>
                </div>
                <div className="space-y-2 max-h-64 overflow-y-auto text-xs">
                  {auditLogs.slice(0, 15).map((l) => (
                    <div key={l.id} className="p-2.5 bg-slate-50 border border-slate-200 rounded">
                      <span className="font-bold">{l.action}</span> ·{' '}
                      <span className="text-slate-500">{l.actorEmail}</span>
                      <p className="text-slate-700 mt-0.5">{l.summary}</p>
                    </div>
                  ))}
                </div>
              </div>
              )}
            </div>
          </div>
        )}
      </main>
    </div>
  );
};
