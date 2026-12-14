import { request } from './client';

export const COST_TYPE_LABELS: Record<string, string> = {
  GRAPHIC_DESIGNER: 'Graphic Designer',
  VIDEO_EDITOR: 'Video Editor',
  CONTENT_CREATOR: 'Content Creator',
  FREELANCER: 'Freelancer / Contractor',
  PRODUCTION: 'Production & Shoot',
  MEDIA_BUY_ADS: 'Media Buying / Ad Spend',
  OTHER: 'Other Client Work',
};

export interface Expense {
  _id: string;
  expenseNumber?: string;
  title: string;
  description?: string;
  costType?: string;
  expenseType?: 'CLIENT' | 'PROJECT';
  amount: number;
  expenseDate: string;
  paymentStatus: 'UNPAID' | 'PAID' | 'PARTIALLY_PAID';
  paidAmount: number;
  outstandingAmount: number;
  vendorName?: string;
  clientId: any;
  projectId?: any;
  isAdSpend?: boolean;
  notes?: string;
}

export interface FinanceDashboardSummary {
  recognizedAgencyRevenue: number;
  clientAdSpendRevenue: number;
  totalPaymentsCollected: number;
  invoicedRevenue: number;
  outstandingReceivables: number;
  totalExpenses: number;
  paidExpenses: number;
  outstandingExpenses: number;
  adSpendExpenses: number;
  eligibleAgencyExpenses: number;
  estimatedProfit: number;
  profitMargin: number;
  currency: string;
}

export interface BudgetOverview {
  totalBudget: number;
  totalActualCost: number;
  totalRemaining: number;
  overallUtilization: number;
  activeBudgetCount: number;
}

export interface CostTypeBreakdownItem {
  type: string;
  label: string;
  totalAmount: number;
  percentage: number;
}

export interface FinanceDashboardData {
  summary: FinanceDashboardSummary;
  budgetOverview: BudgetOverview;
  costTypeBreakdown: CostTypeBreakdownItem[];
  recentExpenses: Expense[];
}

export interface ClientCostingData {
  client: {
    _id: string;
    name: string;
    status: string;
    industry?: string;
  };
  revenue: {
    collectedRevenue: number;
    recognizedAgencyRevenue: number;
    clientAdSpendRevenue: number;
    invoicedRevenue: number;
    outstandingReceivables: number;
  };
  costing: {
    totalClientCost: number;
    directClientCostWithoutProject: number;
    projectCostsTotal: number;
    totalAdSpend: number;
    costTypeBreakdown: Array<{
      type: string;
      label: string;
      totalAmount: number;
      count: number;
      percentage: number;
    }>;
    costsCount: number;
  };
  profitability: {
    estimatedProfit: number;
    profitMargin: number;
    invoicedProfit: number;
    invoicedMargin: number;
  };
  projects: Array<{
    projectId: string;
    projectName: string;
    status: string;
    budgetAmount: number;
    actualCost: number;
    remainingBudget: number;
    budgetUtilization: number;
    utilizationStatus: string;
    costCount: number;
  }>;
  recentCosts: Expense[];
}

export interface ProjectCostingData {
  project: {
    _id: string;
    projectId: string;
    name: string;
    status: string;
    client?: any;
  };
  budget: {
    _id?: string;
    budgetAmount: number;
    currency: string;
    period: string;
    notes?: string;
  };
  costing: {
    actualCost: number;
    paidCost: number;
    outstandingCost: number;
    remainingBudget: number;
    budgetUtilization: number;
    utilizationStatus: 'ON_TRACK' | 'NEAR_BUDGET' | 'OVER_BUDGET';
    costsCount: number;
    costTypeBreakdown: Array<{
      type: string;
      label: string;
      totalAmount: number;
      count: number;
      percentage: number;
    }>;
  };
  costs: Expense[];
}

export interface ClientProfitabilityItem {
  clientId: string;
  clientName: string;
  status: string;
  projectsCount?: number;
  recognizedRevenue: number;
  totalCollectedRevenue: number;
  totalExpenses: number;
  estimatedProfit: number;
  profitMargin: number;
}

export interface ProjectProfitabilityItem {
  projectId: string;
  projectName: string;
  client?: any;
  status: string;
  budgetAmount: number;
  actualCost: number;
  remainingBudget: number;
  budgetUtilization: number;
}

export interface MonthlyFinanceItem {
  year: number;
  month: number;
  monthLabel: string;
  recognizedRevenue: number;
  totalPaymentsCollected: number;
  totalExpenses: number;
  estimatedProfit: number;
  profitMargin: number;
}

function buildQuery(params?: Record<string, any>): string {
  if (!params) return '';
  const entries = Object.entries(params).filter(
    ([, val]) => val !== undefined && val !== null && String(val).trim() !== '',
  );
  if (entries.length === 0) return '';
  return (
    '?' +
    entries
      .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(String(v).trim())}`)
      .join('&')
  );
}

function unwrap<T>(res: any): T {
  return res?.data !== undefined ? res.data : res;
}

export function formatINR(amount?: number): string {
  const num = typeof amount === 'number' && !Number.isNaN(amount) ? amount : 0;
  const sign = num < 0 ? '-' : '';
  const abs = Math.abs(Math.round(num));
  try {
    return `${sign}₹${abs.toLocaleString('en-IN')}`;
  } catch {
    return `${sign}₹${abs}`;
  }
}

export const financeService = {
  async getFinanceDashboard(params?: Record<string, any>): Promise<FinanceDashboardData> {
    const qs = buildQuery(params);
    const raw = await request<any>(`/finance/dashboard${qs}`);
    return unwrap<FinanceDashboardData>(raw);
  },

  async getClientCosting(
    clientId: string,
    params?: Record<string, any>,
  ): Promise<ClientCostingData> {
    const qs = buildQuery(params);
    const raw = await request<any>(`/finance/clients/${clientId}/costing${qs}`);
    return unwrap<ClientCostingData>(raw);
  },

  async getProjectCosting(projectId: string): Promise<ProjectCostingData> {
    const raw = await request<any>(`/finance/projects/${projectId}/costing`);
    return unwrap<ProjectCostingData>(raw);
  },

  async setProjectBudget(
    projectId: string,
    data: { budgetAmount: number; currency?: string; notes?: string },
  ): Promise<ProjectCostingData> {
    const raw = await request<any>(`/finance/projects/${projectId}/budget`, {
      method: 'POST',
      body: JSON.stringify(data),
    });
    return unwrap<ProjectCostingData>(raw);
  },

  async createExpense(data: {
    title: string;
    amount: number;
    costType: string;
    clientId: string;
    projectId?: string;
    expenseDate?: string;
    paymentStatus?: string;
    vendorName?: string;
    notes?: string;
  }): Promise<Expense> {
    const raw = await request<any>('/finance/costs', {
      method: 'POST',
      body: JSON.stringify(data),
    });
    return unwrap<Expense>(raw);
  },

  async deleteExpense(id: string): Promise<void> {
    await request<any>(`/finance/costs/${id}`, {
      method: 'DELETE',
    });
  },

  async getClientProfitabilityReport(params?: Record<string, any>): Promise<ClientProfitabilityItem[]> {
    const qs = buildQuery(params);
    const raw = await request<any>(`/finance/reports/clients${qs}`);
    const payload = unwrap<any>(raw);
    return Array.isArray(payload?.items)
      ? payload.items
      : Array.isArray(payload)
        ? payload
        : [];
  },

  async getProjectProfitabilityReport(params?: Record<string, any>): Promise<ProjectProfitabilityItem[]> {
    const qs = buildQuery(params);
    const raw = await request<any>(`/finance/reports/projects${qs}`);
    const payload = unwrap<any>(raw);
    return Array.isArray(payload?.items)
      ? payload.items
      : Array.isArray(payload)
        ? payload
        : [];
  },

  async getMonthlyFinanceReport(params?: Record<string, any>): Promise<MonthlyFinanceItem[]> {
    const qs = buildQuery(params);
    const raw = await request<any>(`/finance/reports/monthly${qs}`);
    const payload = unwrap<any>(raw);
    return Array.isArray(payload) ? payload : Array.isArray(payload?.items) ? payload.items : [];
  },

  async fetchProjects(): Promise<any[]> {
    try {
      const raw = await request<any>('/projects?limit=100');
      const payload = unwrap<any>(raw);
      return Array.isArray(payload?.items)
        ? payload.items
        : Array.isArray(payload)
          ? payload
          : [];
    } catch {
      return [];
    }
  },
};
