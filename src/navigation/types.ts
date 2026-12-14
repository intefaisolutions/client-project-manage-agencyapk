export type RootStackParamList = {
  Login: undefined;
  Otp: { phoneNumber: string };
  Dashboard: undefined;

  // ── Prepared Module Navigation Entries (Phase 1 structure) ────────────────
  AgencyProfile: undefined;
  GeneralSettings: undefined;
  DepartmentManagement: undefined;
  ServiceCategories: undefined;
  ServiceMaster: undefined;

  // ── Communication (Chat & Messaging) ──────────────────────────────────────
  Communication: { filter?: 'ALL' | 'INTERNAL' | 'CLIENT' } | undefined;
  ChatRoom: { groupId: string; groupName?: string; groupType?: 'INTERNAL' | 'CLIENT' };
  GroupManagement: { initialSection?: 'groups' | 'members' | 'privacy' } | undefined;

  // ── Core Operations Modules ───────────────────────────────────────────────
  Clients: undefined;

  // ── Finance & Costing (4 Sub-views) ───────────────────────────────────────
  Finance: { tab?: 'overview' | 'clients' | 'projects' | 'reports' } | undefined;

  // ── Remaining Settings Modules ────────────────────────────────────────────
  RolesPermissions: undefined;
  PortfolioManagement: undefined;
  SettingsHub: {
    tab?: 'statuses' | 'tat' | 'notifications' | 'email' | 'quotations';
  } | undefined;
};
