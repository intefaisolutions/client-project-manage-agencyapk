import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  BackHandler,
  KeyboardAvoidingView,
  Modal,
  Platform,
  RefreshControl,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  TouchableWithoutFeedback,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { RouteProp, useIsFocused, useRoute } from '@react-navigation/native';
import { RootStackParamList } from '../../navigation/types';
import {
  ClientCostingData,
  ClientProfitabilityItem,
  COST_TYPE_LABELS,
  FinanceDashboardData,
  financeService,
  formatINR,
  MonthlyFinanceItem,
  ProjectCostingData,
  ProjectProfitabilityItem,
} from '../../api/finance.service';
import { clientsService } from '../../api/clients.service';
import { AppIcon } from '../../components/common/AppIcon';
import { AgencyDrawer } from '../../components/drawer/AgencyDrawer';
import { SHADOWS } from '../../constants/theme';

type FinanceTab = 'overview' | 'clients' | 'projects' | 'reports';
type ReportSubTab = 'clients' | 'projects' | 'monthly';

const FINANCE_TABS: { id: FinanceTab; label: string }[] = [
  { id: 'overview', label: 'Overview' },
  { id: 'clients', label: 'Client Costing' },
  { id: 'projects', label: 'Project Costing' },
  { id: 'reports', label: 'Profitability' },
];

export default function FinanceScreen() {
  const insets = useSafeAreaInsets();
  const route = useRoute<RouteProp<RootStackParamList, 'Finance'>>();
  const isFocused = useIsFocused();

  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<FinanceTab>(
    route.params?.tab || 'overview',
  );
  const [refreshing, setRefreshing] = useState(false);
  const [banner, setBanner] = useState<{ text: string; type: 'success' | 'error' } | null>(null);

  // Shared lists
  const [clientsList, setClientsList] = useState<any[]>([]);
  const [projectsList, setProjectsList] = useState<any[]>([]);

  // 1. Overview
  const [overviewLoading, setOverviewLoading] = useState(true);
  const [dashboardData, setDashboardData] = useState<FinanceDashboardData | null>(null);

  // 2. Client Costing
  const [selectedClientId, setSelectedClientId] = useState('');
  const [clientCostingLoading, setClientCostingLoading] = useState(false);
  const [clientCosting, setClientCosting] = useState<ClientCostingData | null>(null);

  // 3. Project Costing
  const [selectedProjectId, setSelectedProjectId] = useState('');
  const [projectCostingLoading, setProjectCostingLoading] = useState(false);
  const [projectCosting, setProjectCosting] = useState<ProjectCostingData | null>(null);

  // Set Project Budget Modal
  const [isBudgetOpen, setIsBudgetOpen] = useState(false);
  const [budgetAmount, setBudgetAmount] = useState('');
  const [budgetNotes, setBudgetNotes] = useState('');
  const [savingBudget, setSavingBudget] = useState(false);

  // 4. Profitability Reports
  const [reportSubTab, setReportSubTab] = useState<ReportSubTab>('clients');
  const [reportsLoading, setReportsLoading] = useState(false);
  const [clientReports, setClientReports] = useState<ClientProfitabilityItem[]>([]);
  const [projectReports, setProjectReports] = useState<ProjectProfitabilityItem[]>([]);
  const [monthlyReports, setMonthlyReports] = useState<MonthlyFinanceItem[]>([]);

  // Add Expense Modal
  const [isExpenseOpen, setIsExpenseOpen] = useState(false);
  const [expTitle, setExpTitle] = useState('');
  const [expAmount, setExpAmount] = useState('');
  const [expCostType, setExpCostType] = useState('GRAPHIC_DESIGNER');
  const [expClientId, setExpClientId] = useState('');
  const [expProjectId, setExpProjectId] = useState('');
  const [expVendor, setExpVendor] = useState('');
  const [expStatus, setExpStatus] = useState<'PAID' | 'UNPAID'>('PAID');
  const [savingExpense, setSavingExpense] = useState(false);
  const [expError, setExpError] = useState<string | null>(null);

  useEffect(() => {
    if (route.params?.tab) {
      setActiveTab(route.params.tab);
    }
  }, [route.params?.tab]);

  useEffect(() => {
    if (banner) {
      const t = setTimeout(() => setBanner(null), 4000);
      return () => clearTimeout(t);
    }
  }, [banner]);

  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (isExpenseOpen) {
        if (!savingExpense) setIsExpenseOpen(false);
        return true;
      }
      if (isBudgetOpen) {
        if (!savingBudget) setIsBudgetOpen(false);
        return true;
      }
      if (isDrawerOpen) {
        setIsDrawerOpen(false);
        return true;
      }
      return false;
    });
    return () => sub.remove();
  }, [isExpenseOpen, savingExpense, isBudgetOpen, savingBudget, isDrawerOpen]);

  const loadAuxLists = useCallback(async () => {
    const [cRes, pList] = await Promise.all([
      clientsService.getClients({ limit: 100 }).catch(() => ({ items: [] })),
      financeService.fetchProjects(),
    ]);
    const cItems = cRes.items || [];
    setClientsList(cItems);
    setProjectsList(pList);
    if (!selectedClientId && cItems.length > 0) {
      setSelectedClientId(cItems[0]._id || cItems[0].id || '');
    }
    if (!selectedProjectId && pList.length > 0) {
      setSelectedProjectId(pList[0]._id || pList[0].id || '');
    }
  }, [selectedClientId, selectedProjectId]);

  const loadOverview = useCallback(async () => {
    setOverviewLoading(true);
    try {
      const data = await financeService.getFinanceDashboard();
      setDashboardData(data);
    } catch (err: any) {
      setBanner({ text: err?.message || 'Failed to load financial overview.', type: 'error' });
    } finally {
      setOverviewLoading(false);
    }
  }, []);

  const loadClientCosting = useCallback(async (cid: string) => {
    if (!cid) return;
    setClientCostingLoading(true);
    try {
      const data = await financeService.getClientCosting(cid);
      setClientCosting(data);
    } catch (err: any) {
      setBanner({ text: err?.message || 'Failed to load client costing.', type: 'error' });
    } finally {
      setClientCostingLoading(false);
    }
  }, []);

  const loadProjectCosting = useCallback(async (pid: string) => {
    if (!pid) return;
    setProjectCostingLoading(true);
    try {
      const data = await financeService.getProjectCosting(pid);
      setProjectCosting(data);
    } catch (err: any) {
      setBanner({ text: err?.message || 'Failed to load project costing.', type: 'error' });
    } finally {
      setProjectCostingLoading(false);
    }
  }, []);

  const loadReports = useCallback(async () => {
    setReportsLoading(true);
    try {
      const [cRep, pRep, mRep] = await Promise.all([
        financeService.getClientProfitabilityReport(),
        financeService.getProjectProfitabilityReport(),
        financeService.getMonthlyFinanceReport(),
      ]);
      setClientReports(cRep);
      setProjectReports(pRep);
      setMonthlyReports(mRep);
    } catch (err: any) {
      setBanner({ text: err?.message || 'Failed to load profitability reports.', type: 'error' });
    } finally {
      setReportsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!isFocused) return;
    loadAuxLists();
  }, [isFocused, loadAuxLists]);

  useEffect(() => {
    if (!isFocused) return;
    if (activeTab === 'overview') loadOverview();
    else if (activeTab === 'clients' && selectedClientId) loadClientCosting(selectedClientId);
    else if (activeTab === 'projects' && selectedProjectId) loadProjectCosting(selectedProjectId);
    else if (activeTab === 'reports') loadReports();
  }, [
    isFocused,
    activeTab,
    selectedClientId,
    selectedProjectId,
    loadOverview,
    loadClientCosting,
    loadProjectCosting,
    loadReports,
  ]);

  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      if (activeTab === 'overview') await loadOverview();
      else if (activeTab === 'clients' && selectedClientId)
        await loadClientCosting(selectedClientId);
      else if (activeTab === 'projects' && selectedProjectId)
        await loadProjectCosting(selectedProjectId);
      else if (activeTab === 'reports') await loadReports();
    } finally {
      setRefreshing(false);
    }
  };

  const handleOpenAddExpense = () => {
    setExpTitle('');
    setExpAmount('');
    setExpCostType('GRAPHIC_DESIGNER');
    setExpClientId(
      activeTab === 'clients' && selectedClientId
        ? selectedClientId
        : clientsList[0]?._id || clientsList[0]?.id || '',
    );
    setExpProjectId(
      activeTab === 'projects' && selectedProjectId ? selectedProjectId : '',
    );
    setExpVendor('');
    setExpStatus('PAID');
    setExpError(null);
    setIsExpenseOpen(true);
  };

  const handleSaveExpense = async () => {
    if (!expTitle.trim()) {
      setExpError('Expense title is required.');
      return;
    }
    const amt = Number(expAmount);
    if (Number.isNaN(amt) || amt <= 0) {
      setExpError('Valid positive amount is required.');
      return;
    }
    if (!expClientId) {
      setExpError('Please select a client.');
      return;
    }

    setSavingExpense(true);
    setExpError(null);
    try {
      await financeService.createExpense({
        title: expTitle.trim(),
        amount: amt,
        costType: expCostType,
        clientId: expClientId,
        projectId: expProjectId || undefined,
        paymentStatus: expStatus,
        vendorName: expVendor.trim() || undefined,
        expenseDate: new Date().toISOString(),
      });
      setIsExpenseOpen(false);
      setBanner({ text: 'Expense recorded successfully.', type: 'success' });
      await handleRefresh();
    } catch (err: any) {
      setExpError(err?.message || 'Failed to record expense.');
    } finally {
      setSavingExpense(false);
    }
  };

  const handleDeleteExpense = (id: string, title: string) => {
    Alert.alert('Delete Expense', `Delete "${title}"?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            await financeService.deleteExpense(id);
            setBanner({ text: 'Expense deleted.', type: 'success' });
            await handleRefresh();
          } catch (err: any) {
            setBanner({ text: err?.message || 'Failed to delete expense.', type: 'error' });
          }
        },
      },
    ]);
  };

  const handleSaveBudget = async () => {
    if (!selectedProjectId) return;
    const amt = Number(budgetAmount);
    if (Number.isNaN(amt) || amt < 0) {
      Alert.alert('Validation', 'Please enter a valid budget amount.');
      return;
    }
    setSavingBudget(true);
    try {
      await financeService.setProjectBudget(selectedProjectId, {
        budgetAmount: amt,
        currency: 'INR',
        notes: budgetNotes.trim() || undefined,
      });
      setIsBudgetOpen(false);
      setBanner({ text: 'Project budget updated.', type: 'success' });
      await loadProjectCosting(selectedProjectId);
    } catch (err: any) {
      Alert.alert('Error', err?.message || 'Failed to update budget.');
    } finally {
      setSavingBudget(false);
    }
  };

  const summary = dashboardData?.summary;
  const budgetOv = dashboardData?.budgetOverview;

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <StatusBar barStyle="dark-content" />

      {/* Header */}
      <View style={styles.topBar}>
        <TouchableOpacity
          style={styles.menuBtn}
          onPress={() => setIsDrawerOpen(true)}>
          <AppIcon name="menu" size={22} color="#0F172A" />
        </TouchableOpacity>
        <View style={styles.topTitleWrap}>
          <Text style={styles.topTitle} numberOfLines={1}>
            Finance & Costing
          </Text>
          <Text style={styles.topSub} numberOfLines={1}>
            Revenue, budgets & profitability
          </Text>
        </View>
        <TouchableOpacity style={styles.addBtn} onPress={handleOpenAddExpense}>
          <AppIcon name="plus" size={16} color="#FFFFFF" />
          <Text style={styles.addBtnText}>Expense</Text>
        </TouchableOpacity>
      </View>

      {/* 4 Sub-View Tabs */}
      <View style={styles.tabsBar}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.tabsScroll}>
          {FINANCE_TABS.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <TouchableOpacity
                key={tab.id}
                style={[styles.tabPill, active && styles.tabPillActive]}
                onPress={() => setActiveTab(tab.id)}>
                <Text style={[styles.tabText, active && styles.tabTextActive]}>
                  {tab.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      {banner && (
        <View
          style={[
            styles.banner,
            banner.type === 'success' ? styles.bannerSuccess : styles.bannerError,
          ]}>
          <AppIcon
            name={banner.type === 'success' ? 'check' : 'alert'}
            size={16}
            color={banner.type === 'success' ? '#047857' : '#B91C1C'}
          />
          <Text
            style={[
              styles.bannerText,
              { color: banner.type === 'success' ? '#065F46' : '#991B1B' },
            ]}>
            {banner.text}
          </Text>
        </View>
      )}

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: Math.max(insets.bottom, 20) + 16 },
        ]}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            colors={['#059669']}
          />
        }>
        {/* ─── 1. FINANCIAL OVERVIEW ─────────────────────────────────────── */}
        {activeTab === 'overview' &&
          (overviewLoading ? (
            <View style={styles.centerBox}>
              <ActivityIndicator size="large" color="#059669" />
              <Text style={styles.loadingText}>Loading financial overview...</Text>
            </View>
          ) : (
            <>
              <View style={styles.kpiGrid}>
                <View style={[styles.kpiCard, SHADOWS.sm]}>
                  <Text style={styles.kpiLabel}>AGENCY REVENUE</Text>
                  <Text style={[styles.kpiValue, { color: '#059669' }]}>
                    {formatINR(summary?.recognizedAgencyRevenue)}
                  </Text>
                  <Text style={styles.kpiSub}>
                    Collected: {formatINR(summary?.totalPaymentsCollected)}
                  </Text>
                </View>

                <View style={[styles.kpiCard, SHADOWS.sm]}>
                  <Text style={styles.kpiLabel}>TOTAL EXPENSES</Text>
                  <Text style={[styles.kpiValue, { color: '#DC2626' }]}>
                    {formatINR(summary?.totalExpenses)}
                  </Text>
                  <Text style={styles.kpiSub}>
                    Paid: {formatINR(summary?.paidExpenses)}
                  </Text>
                </View>

                <View style={[styles.kpiCard, SHADOWS.sm]}>
                  <Text style={styles.kpiLabel}>EST. PROFIT</Text>
                  <Text
                    style={[
                      styles.kpiValue,
                      {
                        color:
                          (summary?.estimatedProfit ?? 0) >= 0
                            ? '#4F46E5'
                            : '#DC2626',
                      },
                    ]}>
                    {formatINR(summary?.estimatedProfit)}
                  </Text>
                  <Text style={styles.kpiSub}>
                    Margin: {(summary?.profitMargin ?? 0).toFixed(1)}%
                  </Text>
                </View>

                <View style={[styles.kpiCard, SHADOWS.sm]}>
                  <Text style={styles.kpiLabel}>RECEIVABLES</Text>
                  <Text style={[styles.kpiValue, { color: '#D97706' }]}>
                    {formatINR(summary?.outstandingReceivables)}
                  </Text>
                  <Text style={styles.kpiSub}>
                    Invoiced: {formatINR(summary?.invoicedRevenue)}
                  </Text>
                </View>
              </View>

              {/* Budget Overview */}
              {budgetOv && (
                <View style={[styles.card, SHADOWS.sm]}>
                  <View style={styles.cardRowBetween}>
                    <Text style={styles.cardHeading}>Active Budgets Overview</Text>
                    <Text style={styles.badgeText}>
                      {budgetOv.activeBudgetCount} active
                    </Text>
                  </View>
                  <View style={styles.budgetRow}>
                    <Text style={styles.metaText}>
                      Allocated: {formatINR(budgetOv.totalBudget)}
                    </Text>
                    <Text style={styles.metaText}>
                      Used: {formatINR(budgetOv.totalActualCost)} (
                      {(budgetOv.overallUtilization ?? 0).toFixed(0)}%)
                    </Text>
                  </View>
                  <View style={styles.progressBg}>
                    <View
                      style={[
                        styles.progressFill,
                        {
                          width: `${Math.min(100, budgetOv.overallUtilization || 0)}%`,
                          backgroundColor:
                            (budgetOv.overallUtilization || 0) > 90
                              ? '#EF4444'
                              : '#059669',
                        },
                      ]}
                    />
                  </View>
                </View>
              )}

              {/* Cost Type Breakdown */}
              {(dashboardData?.costTypeBreakdown || []).length > 0 && (
                <View style={[styles.card, SHADOWS.sm]}>
                  <Text style={styles.cardHeading}>Cost Breakdown</Text>
                  {(dashboardData?.costTypeBreakdown || []).map((item) => (
                    <View key={item.type} style={styles.breakdownRow}>
                      <View style={styles.cardRowBetween}>
                        <Text style={styles.breakdownLabel}>
                          {COST_TYPE_LABELS[item.type] || item.label || item.type}
                        </Text>
                        <Text style={styles.breakdownVal}>
                          {formatINR(item.totalAmount)} ({item.percentage.toFixed(0)}%)
                        </Text>
                      </View>
                      <View style={styles.progressBg}>
                        <View
                          style={[
                            styles.progressFill,
                            {
                              width: `${Math.min(100, item.percentage || 0)}%`,
                              backgroundColor: '#4F46E5',
                            },
                          ]}
                        />
                      </View>
                    </View>
                  ))}
                </View>
              )}

              {/* Recent Expenses */}
              <View style={[styles.card, SHADOWS.sm]}>
                <Text style={styles.cardHeading}>Recent Expenses</Text>
                {(dashboardData?.recentExpenses || []).length === 0 ? (
                  <Text style={styles.loadingText}>No recent expenses recorded.</Text>
                ) : (
                  (dashboardData?.recentExpenses || []).map((exp) => (
                    <View key={exp._id} style={styles.expRow}>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.expTitle} numberOfLines={1}>
                          {exp.title}
                        </Text>
                        <Text style={styles.expSub}>
                          {COST_TYPE_LABELS[exp.costType || ''] || exp.costType || 'Cost'} •{' '}
                          {exp.paymentStatus}
                        </Text>
                      </View>
                      <Text style={styles.expAmount}>{formatINR(exp.amount)}</Text>
                      <TouchableOpacity
                        style={styles.delIconBtn}
                        onPress={() => handleDeleteExpense(exp._id, exp.title)}>
                        <AppIcon name="trash" size={14} color="#DC2626" />
                      </TouchableOpacity>
                    </View>
                  ))
                )}
              </View>
            </>
          ))}

        {/* ─── 2. CLIENT COSTING ─────────────────────────────────────────── */}
        {activeTab === 'clients' && (
          <>
            <View style={[styles.card, SHADOWS.sm]}>
              <Text style={styles.label}>SELECT CLIENT</Text>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={{ gap: 8 }}>
                {clientsList.map((c) => {
                  const cid = c._id || c.id;
                  const active = selectedClientId === cid;
                  return (
                    <TouchableOpacity
                      key={cid}
                      style={[styles.chip, active && styles.chipActive]}
                      onPress={() => setSelectedClientId(cid)}>
                      <Text
                        style={[
                          styles.chipText,
                          active && styles.chipTextActive,
                        ]}>
                        {c.name}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>
            </View>

            {clientCostingLoading ? (
              <View style={styles.centerBox}>
                <ActivityIndicator size="large" color="#059669" />
              </View>
            ) : !clientCosting ? (
              <View style={styles.centerBox}>
                <Text style={styles.loadingText}>
                  Select a client to view costing details.
                </Text>
              </View>
            ) : (
              <>
                <View style={styles.kpiGrid}>
                  <View style={[styles.kpiCard, SHADOWS.sm]}>
                    <Text style={styles.kpiLabel}>COLLECTED REV.</Text>
                    <Text style={[styles.kpiValue, { color: '#059669' }]}>
                      {formatINR(clientCosting.revenue?.collectedRevenue)}
                    </Text>
                    <Text style={styles.kpiSub}>
                      Invoiced: {formatINR(clientCosting.revenue?.invoicedRevenue)}
                    </Text>
                  </View>

                  <View style={[styles.kpiCard, SHADOWS.sm]}>
                    <Text style={styles.kpiLabel}>TOTAL COST</Text>
                    <Text style={[styles.kpiValue, { color: '#DC2626' }]}>
                      {formatINR(clientCosting.costing?.totalClientCost)}
                    </Text>
                    <Text style={styles.kpiSub}>
                      {clientCosting.costing?.costsCount ?? 0} entries
                    </Text>
                  </View>

                  <View style={[styles.kpiCard, SHADOWS.sm]}>
                    <Text style={styles.kpiLabel}>EST. PROFIT</Text>
                    <Text style={[styles.kpiValue, { color: '#4F46E5' }]}>
                      {formatINR(clientCosting.profitability?.estimatedProfit)}
                    </Text>
                    <Text style={styles.kpiSub}>
                      Margin: {(clientCosting.profitability?.profitMargin ?? 0).toFixed(1)}%
                    </Text>
                  </View>

                  <View style={[styles.kpiCard, SHADOWS.sm]}>
                    <Text style={styles.kpiLabel}>AD SPEND</Text>
                    <Text style={[styles.kpiValue, { color: '#0284C7' }]}>
                      {formatINR(clientCosting.costing?.totalAdSpend)}
                    </Text>
                    <Text style={styles.kpiSub}>
                      Receivable: {formatINR(clientCosting.revenue?.outstandingReceivables)}
                    </Text>
                  </View>
                </View>

                {(clientCosting.projects || []).length > 0 && (
                  <View style={[styles.card, SHADOWS.sm]}>
                    <Text style={styles.cardHeading}>Client Projects Costing</Text>
                    {clientCosting.projects.map((p) => (
                      <View key={p.projectId} style={styles.subItemCard}>
                        <View style={styles.cardRowBetween}>
                          <Text style={styles.subItemTitle}>{p.projectName}</Text>
                          <Text style={styles.badgeText}>{p.utilizationStatus}</Text>
                        </View>
                        <Text style={styles.metaText}>
                          Budget: {formatINR(p.budgetAmount)} • Actual:{' '}
                          {formatINR(p.actualCost)}
                        </Text>
                      </View>
                    ))}
                  </View>
                )}
              </>
            )}
          </>
        )}

        {/* ─── 3. PROJECT COSTING ────────────────────────────────────────── */}
        {activeTab === 'projects' && (
          <>
            <View style={[styles.card, SHADOWS.sm]}>
              <Text style={styles.label}>SELECT PROJECT</Text>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={{ gap: 8 }}>
                {projectsList.map((p) => {
                  const pid = p._id || p.id;
                  const active = selectedProjectId === pid;
                  return (
                    <TouchableOpacity
                      key={pid}
                      style={[styles.chip, active && styles.chipActive]}
                      onPress={() => setSelectedProjectId(pid)}>
                      <Text
                        style={[
                          styles.chipText,
                          active && styles.chipTextActive,
                        ]}>
                        {p.name || p.title || 'Project'}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>
            </View>

            {projectCostingLoading ? (
              <View style={styles.centerBox}>
                <ActivityIndicator size="large" color="#059669" />
              </View>
            ) : !projectCosting ? (
              <View style={styles.centerBox}>
                <Text style={styles.loadingText}>
                  Select a project to view budget & costing.
                </Text>
              </View>
            ) : (
              <>
                <View style={[styles.card, SHADOWS.sm]}>
                  <View style={styles.cardRowBetween}>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.cardHeading}>
                        {projectCosting.project?.name}
                      </Text>
                      <Text style={styles.metaText}>
                        Status: {projectCosting.costing?.utilizationStatus || 'ON_TRACK'}
                      </Text>
                    </View>
                    <TouchableOpacity
                      style={styles.editBudgetBtn}
                      onPress={() => {
                        setBudgetAmount(
                          String(projectCosting.budget?.budgetAmount ?? 0),
                        );
                        setBudgetNotes(projectCosting.budget?.notes || '');
                        setIsBudgetOpen(true);
                      }}>
                      <AppIcon name="edit" size={14} color="#4F46E5" />
                      <Text style={styles.editBudgetText}>Set Budget</Text>
                    </TouchableOpacity>
                  </View>

                  <View style={styles.kpiGrid}>
                    <View style={styles.miniStat}>
                      <Text style={styles.kpiLabel}>BUDGET</Text>
                      <Text style={styles.miniVal}>
                        {formatINR(projectCosting.budget?.budgetAmount)}
                      </Text>
                    </View>
                    <View style={styles.miniStat}>
                      <Text style={styles.kpiLabel}>ACTUAL COST</Text>
                      <Text style={[styles.miniVal, { color: '#DC2626' }]}>
                        {formatINR(projectCosting.costing?.actualCost)}
                      </Text>
                    </View>
                    <View style={styles.miniStat}>
                      <Text style={styles.kpiLabel}>REMAINING</Text>
                      <Text style={[styles.miniVal, { color: '#059669' }]}>
                        {formatINR(projectCosting.costing?.remainingBudget)}
                      </Text>
                    </View>
                    <View style={styles.miniStat}>
                      <Text style={styles.kpiLabel}>UTILIZATION</Text>
                      <Text style={styles.miniVal}>
                        {(projectCosting.costing?.budgetUtilization ?? 0).toFixed(0)}%
                      </Text>
                    </View>
                  </View>
                </View>

                <View style={[styles.card, SHADOWS.sm]}>
                  <Text style={styles.cardHeading}>
                    Project Costs ({(projectCosting.costs || []).length})
                  </Text>
                  {(projectCosting.costs || []).length === 0 ? (
                    <Text style={styles.loadingText}>
                      No costs recorded for this project.
                    </Text>
                  ) : (
                    projectCosting.costs.map((c) => (
                      <View key={c._id} style={styles.expRow}>
                        <View style={{ flex: 1 }}>
                          <Text style={styles.expTitle}>{c.title}</Text>
                          <Text style={styles.expSub}>
                            {COST_TYPE_LABELS[c.costType || ''] || c.costType} •{' '}
                            {c.paymentStatus}
                          </Text>
                        </View>
                        <Text style={styles.expAmount}>{formatINR(c.amount)}</Text>
                      </View>
                    ))
                  )}
                </View>
              </>
            )}
          </>
        )}

        {/* ─── 4. PROFITABILITY REPORTS ──────────────────────────────────── */}
        {activeTab === 'reports' && (
          <>
            <View style={styles.subTabsRow}>
              {(
                [
                  ['clients', 'By Client'],
                  ['projects', 'By Project'],
                  ['monthly', 'Monthly'],
                ] as const
              ).map(([id, label]) => {
                const active = reportSubTab === id;
                return (
                  <TouchableOpacity
                    key={id}
                    style={[styles.subTabPill, active && styles.subTabPillActive]}
                    onPress={() => setReportSubTab(id)}>
                    <Text
                      style={[
                        styles.subTabText,
                        active && styles.subTabTextActive,
                      ]}>
                      {label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            {reportsLoading ? (
              <View style={styles.centerBox}>
                <ActivityIndicator size="large" color="#059669" />
              </View>
            ) : reportSubTab === 'clients' ? (
              clientReports.length === 0 ? (
                <View style={styles.centerBox}>
                  <Text style={styles.loadingText}>No client profitability data.</Text>
                </View>
              ) : (
                clientReports.map((item) => (
                  <View key={item.clientId} style={[styles.card, SHADOWS.sm]}>
                    <View style={styles.cardRowBetween}>
                      <Text style={styles.cardHeading}>{item.clientName}</Text>
                      <Text
                        style={[
                          styles.marginPill,
                          {
                            color:
                              item.estimatedProfit >= 0 ? '#059669' : '#DC2626',
                          },
                        ]}>
                        {item.profitMargin.toFixed(1)}% margin
                      </Text>
                    </View>
                    <View style={styles.reportMetricsRow}>
                      <Text style={styles.metaText}>
                        Rev: {formatINR(item.recognizedRevenue)}
                      </Text>
                      <Text style={styles.metaText}>
                        Cost: {formatINR(item.totalExpenses)}
                      </Text>
                      <Text style={[styles.metaText, { fontWeight: '700' }]}>
                        Profit: {formatINR(item.estimatedProfit)}
                      </Text>
                    </View>
                  </View>
                ))
              )
            ) : reportSubTab === 'projects' ? (
              projectReports.length === 0 ? (
                <View style={styles.centerBox}>
                  <Text style={styles.loadingText}>No project profitability data.</Text>
                </View>
              ) : (
                projectReports.map((item) => (
                  <View key={item.projectId} style={[styles.card, SHADOWS.sm]}>
                    <View style={styles.cardRowBetween}>
                      <Text style={styles.cardHeading}>{item.projectName}</Text>
                      <Text style={styles.badgeText}>
                        {item.budgetUtilization.toFixed(0)}% used
                      </Text>
                    </View>
                    <View style={styles.reportMetricsRow}>
                      <Text style={styles.metaText}>
                        Budget: {formatINR(item.budgetAmount)}
                      </Text>
                      <Text style={styles.metaText}>
                        Actual: {formatINR(item.actualCost)}
                      </Text>
                      <Text style={styles.metaText}>
                        Left: {formatINR(item.remainingBudget)}
                      </Text>
                    </View>
                  </View>
                ))
              )
            ) : monthlyReports.length === 0 ? (
              <View style={styles.centerBox}>
                <Text style={styles.loadingText}>No monthly finance data.</Text>
              </View>
            ) : (
              monthlyReports.map((m, idx) => (
                <View
                  key={`${m.year}-${m.month}-${idx}`}
                  style={[styles.card, SHADOWS.sm]}>
                  <View style={styles.cardRowBetween}>
                    <Text style={styles.cardHeading}>{m.monthLabel}</Text>
                    <Text
                      style={[
                        styles.marginPill,
                        { color: m.estimatedProfit >= 0 ? '#059669' : '#DC2626' },
                      ]}>
                      {m.profitMargin.toFixed(1)}%
                    </Text>
                  </View>
                  <View style={styles.reportMetricsRow}>
                    <Text style={styles.metaText}>
                      Rev: {formatINR(m.recognizedRevenue)}
                    </Text>
                    <Text style={styles.metaText}>
                      Exp: {formatINR(m.totalExpenses)}
                    </Text>
                    <Text style={[styles.metaText, { fontWeight: '700' }]}>
                      Profit: {formatINR(m.estimatedProfit)}
                    </Text>
                  </View>
                </View>
              ))
            )}
          </>
        )}
      </ScrollView>

      {/* ─── Add Expense Modal ───────────────────────────────────────────── */}
      <Modal
        visible={isExpenseOpen}
        transparent
        animationType="slide"
        onRequestClose={() => {
          if (!savingExpense) setIsExpenseOpen(false);
        }}>
        <KeyboardAvoidingView
          style={styles.modalOverlay}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
          <TouchableWithoutFeedback
            onPress={() => {
              if (!savingExpense) setIsExpenseOpen(false);
            }}>
            <View style={styles.modalBackdrop} />
          </TouchableWithoutFeedback>

          <View
            style={[
              styles.sheet,
              { paddingBottom: Math.max(insets.bottom, 16) },
            ]}>
            <View style={styles.sheetHandle} />
            <View style={styles.sheetHeader}>
              <Text style={styles.sheetTitle}>Record Cost / Expense</Text>
              <TouchableOpacity
                style={styles.closeBtn}
                disabled={savingExpense}
                onPress={() => setIsExpenseOpen(false)}>
                <AppIcon name="close" size={20} color="#64748B" />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.sheetBody} keyboardShouldPersistTaps="handled">
              {expError && (
                <View style={styles.errorBox}>
                  <Text style={styles.errorText}>{expError}</Text>
                </View>
              )}

              <View style={styles.fieldGroup}>
                <Text style={styles.label}>EXPENSE TITLE *</Text>
                <TextInput
                  value={expTitle}
                  onChangeText={setExpTitle}
                  placeholder="e.g. Reel Shoot Studio Rental"
                  placeholderTextColor="#94A3B8"
                  style={styles.input}
                />
              </View>

              <View style={styles.fieldGroup}>
                <Text style={styles.label}>AMOUNT (₹) *</Text>
                <TextInput
                  value={expAmount}
                  onChangeText={(t) => setExpAmount(t.replace(/[^0-9.]/g, ''))}
                  keyboardType="decimal-pad"
                  placeholder="5000"
                  placeholderTextColor="#94A3B8"
                  style={styles.input}
                />
              </View>

              <View style={styles.fieldGroup}>
                <Text style={styles.label}>COST TYPE</Text>
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={{ gap: 8 }}>
                  {Object.entries(COST_TYPE_LABELS).map(([k, lbl]) => {
                    const active = expCostType === k;
                    return (
                      <TouchableOpacity
                        key={k}
                        style={[styles.chip, active && styles.chipActive]}
                        onPress={() => setExpCostType(k)}>
                        <Text
                          style={[
                            styles.chipText,
                            active && styles.chipTextActive,
                          ]}>
                          {lbl}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </ScrollView>
              </View>

              <View style={styles.fieldGroup}>
                <Text style={styles.label}>CLIENT *</Text>
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={{ gap: 8 }}>
                  {clientsList.map((c) => {
                    const cid = c._id || c.id;
                    const active = expClientId === cid;
                    return (
                      <TouchableOpacity
                        key={cid}
                        style={[styles.chip, active && styles.chipActive]}
                        onPress={() => setExpClientId(cid)}>
                        <Text
                          style={[
                            styles.chipText,
                            active && styles.chipTextActive,
                          ]}>
                          {c.name}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </ScrollView>
              </View>

              <View style={styles.fieldGroup}>
                <Text style={styles.label}>VENDOR NAME</Text>
                <TextInput
                  value={expVendor}
                  onChangeText={setExpVendor}
                  placeholder="Optional vendor / freelancer"
                  placeholderTextColor="#94A3B8"
                  style={styles.input}
                />
              </View>

              <View style={styles.fieldGroup}>
                <Text style={styles.label}>PAYMENT STATUS</Text>
                <View style={{ flexDirection: 'row', gap: 8 }}>
                  {(['PAID', 'UNPAID'] as const).map((st) => {
                    const active = expStatus === st;
                    return (
                      <TouchableOpacity
                        key={st}
                        style={[styles.chip, active && styles.chipActive]}
                        onPress={() => setExpStatus(st)}>
                        <Text
                          style={[
                            styles.chipText,
                            active && styles.chipTextActive,
                          ]}>
                          {st}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </View>
            </ScrollView>

            <View style={styles.sheetFooter}>
              <TouchableOpacity
                style={styles.cancelBtn}
                disabled={savingExpense}
                onPress={() => setIsExpenseOpen(false)}>
                <Text style={styles.cancelBtnText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.submitBtn, savingExpense && { opacity: 0.65 }]}
                disabled={savingExpense}
                onPress={handleSaveExpense}>
                {savingExpense && (
                  <ActivityIndicator size="small" color="#FFFFFF" />
                )}
                <Text style={styles.submitBtnText}>Save Expense</Text>
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* ─── Set Project Budget Modal ────────────────────────────────────── */}
      <Modal
        visible={isBudgetOpen}
        transparent
        animationType="slide"
        onRequestClose={() => {
          if (!savingBudget) setIsBudgetOpen(false);
        }}>
        <KeyboardAvoidingView
          style={styles.modalOverlay}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
          <TouchableWithoutFeedback
            onPress={() => {
              if (!savingBudget) setIsBudgetOpen(false);
            }}>
            <View style={styles.modalBackdrop} />
          </TouchableWithoutFeedback>

          <View
            style={[
              styles.sheet,
              { paddingBottom: Math.max(insets.bottom, 16) },
            ]}>
            <View style={styles.sheetHandle} />
            <View style={styles.sheetHeader}>
              <Text style={styles.sheetTitle}>Set Project Budget</Text>
              <TouchableOpacity
                style={styles.closeBtn}
                onPress={() => setIsBudgetOpen(false)}>
                <AppIcon name="close" size={20} color="#64748B" />
              </TouchableOpacity>
            </View>

            <View style={styles.sheetBody}>
              <View style={styles.fieldGroup}>
                <Text style={styles.label}>BUDGET AMOUNT (₹) *</Text>
                <TextInput
                  value={budgetAmount}
                  onChangeText={(t) => setBudgetAmount(t.replace(/[^0-9.]/g, ''))}
                  keyboardType="decimal-pad"
                  placeholder="50000"
                  placeholderTextColor="#94A3B8"
                  style={styles.input}
                />
              </View>
              <View style={styles.fieldGroup}>
                <Text style={styles.label}>NOTES</Text>
                <TextInput
                  value={budgetNotes}
                  onChangeText={setBudgetNotes}
                  placeholder="Budget allocation notes..."
                  placeholderTextColor="#94A3B8"
                  style={styles.input}
                />
              </View>
            </View>

            <View style={styles.sheetFooter}>
              <TouchableOpacity
                style={styles.cancelBtn}
                onPress={() => setIsBudgetOpen(false)}>
                <Text style={styles.cancelBtnText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.submitBtn, savingBudget && { opacity: 0.65 }]}
                disabled={savingBudget}
                onPress={handleSaveBudget}>
                {savingBudget && (
                  <ActivityIndicator size="small" color="#FFFFFF" />
                )}
                <Text style={styles.submitBtnText}>Save Budget</Text>
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      <AgencyDrawer
        isOpen={isDrawerOpen}
        onClose={() => setIsDrawerOpen(false)}
        activeRoute="Finance"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8FAFC' },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
    gap: 12,
  },
  menuBtn: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  topTitleWrap: { flex: 1 },
  topTitle: { fontSize: 18, fontWeight: '700', color: '#0F172A' },
  topSub: { fontSize: 12, color: '#64748B', marginTop: 1 },
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#059669',
    paddingHorizontal: 13,
    minHeight: 44,
    borderRadius: 12,
    gap: 5,
  },
  addBtnText: { color: '#FFFFFF', fontSize: 13, fontWeight: '700' },
  tabsBar: {
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
  },
  tabsScroll: { paddingHorizontal: 16, paddingVertical: 10, gap: 8 },
  tabPill: {
    paddingHorizontal: 15,
    minHeight: 38,
    borderRadius: 20,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabPillActive: { backgroundColor: '#059669' },
  tabText: { fontSize: 13, fontWeight: '600', color: '#475569' },
  tabTextActive: { color: '#FFFFFF', fontWeight: '700' },
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginHorizontal: 16,
    marginTop: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1,
  },
  bannerSuccess: { backgroundColor: '#ECFDF5', borderColor: '#A7F3D0' },
  bannerError: { backgroundColor: '#FEF2F2', borderColor: '#FECACA' },
  bannerText: { flex: 1, fontSize: 13, fontWeight: '600' },
  scroll: { flex: 1 },
  scrollContent: { padding: 16, gap: 12 },
  centerBox: { alignItems: 'center', justifyContent: 'center', paddingVertical: 48 },
  loadingText: { fontSize: 13, color: '#64748B', marginTop: 8, textAlign: 'center' },
  kpiGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  kpiCard: {
    width: '48.5%',
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 13,
  },
  kpiLabel: { fontSize: 10, fontWeight: '700', color: '#64748B', letterSpacing: 0.5 },
  kpiValue: { fontSize: 18, fontWeight: '800', color: '#0F172A', marginTop: 4 },
  kpiSub: { fontSize: 11, color: '#64748B', marginTop: 3 },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 15,
  },
  cardRowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  cardHeading: { fontSize: 15, fontWeight: '700', color: '#0F172A', marginBottom: 6 },
  badgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#059669',
    backgroundColor: '#ECFDF5',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 10,
  },
  budgetRow: { flexDirection: 'row', justifyContent: 'space-between', marginVertical: 6 },
  metaText: { fontSize: 12, color: '#475569' },
  progressBg: {
    height: 7,
    backgroundColor: '#E2E8F0',
    borderRadius: 4,
    overflow: 'hidden',
    marginTop: 4,
  },
  progressFill: { height: '100%', borderRadius: 4 },
  breakdownRow: { marginTop: 10 },
  breakdownLabel: { fontSize: 12, fontWeight: '600', color: '#334155' },
  breakdownVal: { fontSize: 12, fontWeight: '700', color: '#0F172A' },
  expRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
    gap: 8,
  },
  expTitle: { fontSize: 13, fontWeight: '700', color: '#0F172A' },
  expSub: { fontSize: 11, color: '#64748B', marginTop: 2 },
  expAmount: { fontSize: 13, fontWeight: '800', color: '#0F172A' },
  delIconBtn: {
    width: 34,
    height: 34,
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: {
    fontSize: 11,
    fontWeight: '700',
    color: '#475569',
    letterSpacing: 0.5,
    marginBottom: 8,
  },
  chip: {
    paddingHorizontal: 14,
    minHeight: 38,
    borderRadius: 18,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  chipActive: { backgroundColor: '#059669' },
  chipText: { fontSize: 12, fontWeight: '600', color: '#475569' },
  chipTextActive: { color: '#FFFFFF', fontWeight: '700' },
  subItemCard: {
    backgroundColor: '#F8FAFC',
    borderRadius: 10,
    padding: 10,
    marginTop: 8,
  },
  subItemTitle: { fontSize: 13, fontWeight: '700', color: '#0F172A' },
  editBudgetBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#EEF2FF',
    paddingHorizontal: 12,
    minHeight: 36,
    borderRadius: 10,
  },
  editBudgetText: { fontSize: 12, fontWeight: '700', color: '#4F46E5' },
  miniStat: {
    width: '48%',
    backgroundColor: '#F8FAFC',
    borderRadius: 10,
    padding: 10,
    marginTop: 8,
  },
  miniVal: { fontSize: 15, fontWeight: '800', color: '#0F172A', marginTop: 2 },
  subTabsRow: { flexDirection: 'row', gap: 8 },
  subTabPill: {
    flex: 1,
    minHeight: 38,
    borderRadius: 12,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    alignItems: 'center',
    justifyContent: 'center',
  },
  subTabPillActive: { backgroundColor: '#0F172A', borderColor: '#0F172A' },
  subTabText: { fontSize: 12, fontWeight: '600', color: '#475569' },
  subTabTextActive: { color: '#FFFFFF', fontWeight: '700' },
  marginPill: { fontSize: 12, fontWeight: '800' },
  reportMetricsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 6,
  },
  modalOverlay: { flex: 1, justifyContent: 'flex-end' },
  modalBackdrop: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(15, 23, 42, 0.45)',
  },
  sheet: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: '88%',
    paddingTop: 8,
  },
  sheetHandle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#CBD5E1',
    alignSelf: 'center',
    marginBottom: 8,
  },
  sheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  sheetTitle: { fontSize: 17, fontWeight: '700', color: '#0F172A' },
  closeBtn: {
    width: 44,
    height: 44,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F8FAFC',
  },
  sheetBody: { paddingHorizontal: 20, paddingTop: 14 },
  errorBox: {
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FECACA',
    borderRadius: 12,
    padding: 12,
    marginBottom: 14,
  },
  errorText: { fontSize: 13, fontWeight: '600', color: '#B91C1C' },
  fieldGroup: { marginBottom: 14 },
  input: {
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 11,
    fontSize: 14,
    color: '#0F172A',
    minHeight: 46,
  },
  sheetFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 20,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
  },
  cancelBtn: {
    paddingHorizontal: 18,
    minHeight: 46,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F1F5F9',
  },
  cancelBtnText: { fontSize: 14, fontWeight: '600', color: '#475569' },
  submitBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    minHeight: 46,
    borderRadius: 12,
    backgroundColor: '#059669',
  },
  submitBtnText: { fontSize: 14, fontWeight: '700', color: '#FFFFFF' },
});
