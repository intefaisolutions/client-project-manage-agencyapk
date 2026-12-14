import { AppIconName } from '../components/common/AppIcon';
import { RootStackParamList } from './types';

export interface DrawerSubMenuItem {
  id: string;
  name: string;
  icon: AppIconName;
  route?: keyof RootStackParamList;
  params?: Record<string, any>;
  isImplemented?: boolean;
}

export interface DrawerMenuGroup {
  id: string;
  name: string;
  icon: AppIconName;
  accentColor?: string;
  items: DrawerSubMenuItem[];
}

export interface DrawerMenuItem {
  id: string;
  name: string;
  icon: AppIconName;
  route?: keyof RootStackParamList;
  badge?: string;
  isImplemented?: boolean;
}

// ── Communication Sub-items ─────────────────────────────────────────────
export const COMMUNICATION_ITEMS: DrawerSubMenuItem[] = [
  {
    id: 'all-chats',
    name: 'All Chats',
    icon: 'message',
    route: 'Communication',
    params: { filter: 'ALL' },
    isImplemented: true,
  },
  {
    id: 'internal-chats',
    name: 'Internal Team Chats',
    icon: 'users',
    route: 'Communication',
    params: { filter: 'INTERNAL' },
    isImplemented: true,
  },
  {
    id: 'client-chats',
    name: 'Client Chats',
    icon: 'building',
    route: 'Communication',
    params: { filter: 'CLIENT' },
    isImplemented: true,
  },
  {
    id: 'manage-groups',
    name: 'Manage Groups',
    icon: 'folder',
    route: 'GroupManagement',
    params: { initialSection: 'groups' },
    isImplemented: true,
  },
  {
    id: 'member-assignment',
    name: 'Member Assignment',
    icon: 'users',
    route: 'GroupManagement',
    params: { initialSection: 'members' },
    isImplemented: true,
  },
  {
    id: 'privacy-visibility',
    name: 'Privacy & Visibility',
    icon: 'shield',
    route: 'GroupManagement',
    params: { initialSection: 'privacy' },
    isImplemented: true,
  },
];

// ── Finance Sub-items ───────────────────────────────────────────────────
export const FINANCE_ITEMS: DrawerSubMenuItem[] = [
  {
    id: 'financial-overview',
    name: 'Financial Overview',
    icon: 'dashboard',
    route: 'Finance',
    params: { tab: 'overview' },
    isImplemented: true,
  },
  {
    id: 'client-costing',
    name: 'Client Costing',
    icon: 'building',
    route: 'Finance',
    params: { tab: 'clients' },
    isImplemented: true,
  },
  {
    id: 'project-costing',
    name: 'Project Costing',
    icon: 'folder',
    route: 'Finance',
    params: { tab: 'projects' },
    isImplemented: true,
  },
  {
    id: 'profitability-reports',
    name: 'Profitability Reports',
    icon: 'file-text',
    route: 'Finance',
    params: { tab: 'reports' },
    isImplemented: true,
  },
];

// ── Settings Sub-items ──────────────────────────────────────────────────
export const SETTINGS_ITEMS: DrawerSubMenuItem[] = [
  {
    id: 'general-settings',
    name: 'General Settings',
    icon: 'sliders',
    route: 'GeneralSettings',
    isImplemented: true,
  },
  {
    id: 'agency-profile',
    name: 'Agency Profile',
    icon: 'user',
    route: 'AgencyProfile',
    isImplemented: true,
  },
  {
    id: 'roles-permissions',
    name: 'Roles & Permissions',
    icon: 'shield',
    route: 'RolesPermissions',
    isImplemented: true,
  },
  {
    id: 'departments',
    name: 'Departments',
    icon: 'building',
    route: 'DepartmentManagement',
    isImplemented: true,
  },
  {
    id: 'settings-service-categories',
    name: 'Service Categories',
    icon: 'layers',
    route: 'ServiceCategories',
    isImplemented: true,
  },
  {
    id: 'portfolio-management',
    name: 'Portfolio Management',
    icon: 'folder',
    route: 'PortfolioManagement',
    isImplemented: true,
  },
  {
    id: 'status-config',
    name: 'Status Configuration',
    icon: 'sliders',
    route: 'SettingsHub',
    params: { tab: 'statuses' },
    isImplemented: true,
  },
  {
    id: 'tat-config',
    name: 'TAT Configuration',
    icon: 'clock',
    route: 'SettingsHub',
    params: { tab: 'tat' },
    isImplemented: true,
  },
  {
    id: 'notifications-settings',
    name: 'Notification Settings',
    icon: 'bell',
    route: 'SettingsHub',
    params: { tab: 'notifications' },
    isImplemented: true,
  },
  {
    id: 'email-settings',
    name: 'Email Settings',
    icon: 'mail',
    route: 'SettingsHub',
    params: { tab: 'email' },
    isImplemented: true,
  },
  {
    id: 'quotation-settings',
    name: 'Quotation Settings',
    icon: 'file-text',
    route: 'SettingsHub',
    params: { tab: 'quotations' },
    isImplemented: true,
  },
];

// ── Core Agency Navigation Items (Flat Modules) ──────────────────────────
export const CORE_NAV_ITEMS: DrawerMenuItem[] = [
  { id: 'clients', name: 'Clients', icon: 'users', route: 'Clients', isImplemented: true },
  { id: 'client-files', name: 'Client Files', icon: 'folder' },
  { id: 'projects', name: 'Projects', icon: 'folder' },
  { id: 'leads', name: 'Leads / Prospects', icon: 'users' },
  { id: 'quotations', name: 'Quotations', icon: 'file-text' },
  { id: 'agreements', name: 'Agreements', icon: 'file-text' },
  { id: 'invoices', name: 'Invoices', icon: 'file-text' },
  { id: 'tasks', name: 'Tasks', icon: 'check-circle' },
  { id: 'content', name: 'Content Pipeline', icon: 'file-text' },
  { id: 'calendar', name: 'Calendar', icon: 'calendar' },
  { id: 'shoots', name: 'Shoots', icon: 'calendar' },
  { id: 'approvals', name: 'Approvals', icon: 'check-circle' },
  { id: 'sops', name: 'SOP Library', icon: 'file-text' },
  { id: 'team', name: 'Team', icon: 'users' },
  { id: 'performance', name: 'Performance', icon: 'file-text' },
  { id: 'reports', name: 'Reports', icon: 'file-text' },
  { id: 'activity-logs', name: 'Activity Logs', icon: 'clock' },
  {
    id: 'services',
    name: 'Services Master',
    icon: 'briefcase',
    route: 'ServiceMaster',
    isImplemented: true,
  },
  {
    id: 'service-categories',
    name: 'Service Categories',
    icon: 'layers',
    route: 'ServiceCategories',
    isImplemented: true,
  },
];
