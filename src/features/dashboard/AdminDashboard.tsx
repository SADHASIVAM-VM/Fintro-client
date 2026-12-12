import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Wallet,
  Receipt,
  TrendingUp,
  Users,
  MoreHorizontal,
  Calendar,
  Search,
  Filter,
  ArrowUpDown,
  ArrowUpRight,
} from 'lucide-react';
import { Avatar } from '@/components/ui/Avatar';
import { ROUTES } from '@/constants';
import type { DashboardPeriod } from '@/hooks/useDashboard';

interface AdminDashboardProps {
  data: any;
  user: any;
  currency: string;
  period: DashboardPeriod;
  onPeriodChange: (period: DashboardPeriod) => void;
}

const formatCompact = (value: number, currency: string): string => {
  if (value >= 1_000_000) return `${currency}${(value / 1_000_000).toFixed(2)}M`;
  if (value >= 1_000) return `${currency}${(value / 1_000).toFixed(value >= 10_000 ? 1 : 2)}K`;
  return `${currency}${value.toLocaleString('en-IN', { maximumFractionDigits: 0 })}`;
};

const formatFullCurrency = (value: number, currency: string): string =>
  `${currency}${Number(value || 0).toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;

const DONUT_PALETTE = ['#9BE0D5', '#F6BEC3', '#DDF2AE', '#C4CAFB', '#FDE68A'];
const BAR_PALETTE = [
  { base: '#E9BA8D', stripe: '#DFA26C' },
  { base: '#EBA3DF', stripe: '#DD82CE' },
  { base: '#C7EA78', stripe: '#AEDB4E' },
  { base: '#8AD6CA', stripe: '#6BC1B3' },
  { base: '#ECA29E', stripe: '#DE827D' },
  { base: '#A6AFF8', stripe: '#8893F0' },
  { base: '#93C5FD', stripe: '#60A5FA' },
];

const MiniBars: React.FC<{ values: number[]; colorClass: string }> = ({ values, colorClass }) => {
  const safeValues = values && values.length > 0 ? values : [0, 0, 0, 0, 0];
  const maxVal = Math.max(...safeValues, 1);
  return (
    <div className="flex items-end gap-1.5 h-11 shrink-0" aria-hidden="true">
      {safeValues.map((val, idx) => {
        const pct = val > 0 ? Math.max(22, Math.round((val / maxVal) * 100)) : 18;
        const opacityClass =
          idx === safeValues.length - 2
            ? 'opacity-90'
            : idx === safeValues.length - 1
            ? 'opacity-65'
            : 'opacity-25';
        return (
          <div
            key={idx}
            className={`w-2 rounded-full transition-all duration-300 ${colorClass} ${opacityClass}`}
            style={{ height: `${pct}%` }}
          />
        );
      })}
    </div>
  );
};

export const AdminDashboard: React.FC<AdminDashboardProps> = ({
  data,
  user,
  currency,
  period,
  onPeriodChange,
}) => {
  const navigate = useNavigate();

  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [sortBy, setSortBy] = useState<'date' | 'amount_desc' | 'amount_asc'>('date');
  const [hoveredBarIdx, setHoveredBarIdx] = useState<number | null>(null);

  const stats = data?.stats || {};
  const charts = data?.charts || {};
  const recentExpenses: any[] = data?.recentActivity?.expenses || [];

  const todaySpend = stats.todaySpend?.value ?? 0;
  const todayCount = stats.todaySpend?.count ?? 0;
  const todayChange = stats.todaySpend?.changePercent ?? null;

  const periodExpenses = stats.totalExpenses?.value ?? 0;
  const periodExpensesCount = stats.totalExpenses?.count ?? 0;
  const expensesChange = stats.totalExpenses?.changePercent ?? null;

  const periodIncome = stats.totalIncome?.value ?? 0;
  const periodIncomeCount = stats.totalIncome?.count ?? 0;
  const incomeChange = stats.totalIncome?.changePercent ?? null;

  const totalUsers = stats.totalUsers?.value ?? 0;
  const categoriesCount = stats.totalUsers?.categoriesCount ?? stats.totalCategories?.value ?? 0;
  const accountsCount = stats.totalUsers?.accountsCount ?? 0;

  // --- Category Donut Data (100% real MongoDB data) ---
  const rawCategories: Array<{ name: string; value: number; color?: string }> =
    charts.expenseCategory || [];

  const { donutSlices, totalCategorySpend } = useMemo(() => {
    const valid = rawCategories.filter((c) => Number(c.value) > 0);
    const total = valid.reduce((sum, c) => sum + Number(c.value), 0);
    if (total <= 0) return { donutSlices: [], totalCategorySpend: 0 };

    const sorted = [...valid].sort((a, b) => b.value - a.value);
    const topFour = sorted.slice(0, 4);
    const rest = sorted.slice(4);
    const restSum = rest.reduce((sum, c) => sum + Number(c.value), 0);

    const combined =
      restSum > 0 ? [...topFour, { name: 'Other', value: restSum, isStriped: true }] : topFour;

    const slices = combined.map((item: any, idx) => ({
      name: item.name,
      value: Number(item.value),
      percent: Math.round((Number(item.value) / total) * 100),
      color: item.isStriped ? '#CBD5E1' : DONUT_PALETTE[idx % DONUT_PALETTE.length],
      isStriped: Boolean(item.isStriped),
    }));

    return { donutSlices: slices, totalCategorySpend: total };
  }, [rawCategories]);

  // Precompute Donut geometry (radius 76 in 220x220 SVG)
  const donutGeometry = useMemo(() => {
    const cx = 110;
    const cy = 110;
    const r = 74;
    const circumference = 2 * Math.PI * r;
    let cumulative = 0;

    return donutSlices.map((slice) => {
      const fraction = totalCategorySpend > 0 ? slice.value / totalCategorySpend : 0;
      const startAngle = cumulative * 2 * Math.PI - Math.PI / 2;
      const midAngle = (cumulative + fraction / 2) * 2 * Math.PI - Math.PI / 2;
      cumulative += fraction;

      const labelRadius = r + 18;
      const labelX = cx + labelRadius * Math.cos(midAngle);
      const labelY = cy + labelRadius * Math.sin(midAngle);

      return {
        ...slice,
        fraction,
        startAngle,
        dashArray: `${fraction * circumference} ${circumference}`,
        dashOffset: -((cumulative - fraction) * circumference),
        labelX,
        labelY,
      };
    });
  }, [donutSlices, totalCategorySpend]);

  // --- Total Spend Overview Bar Chart Data ---
  const overviewSeries: Array<{ label: string; fullLabel: string; value: number; income?: number }> =
    charts.overviewSeries || [];

  const maxOverviewValue = useMemo(
    () => Math.max(...overviewSeries.map((d) => Number(d.value) || 0), 0),
    [overviewSeries]
  );

  const peakBarIdx = useMemo(() => {
    if (maxOverviewValue <= 0) return -1;
    let maxIdx = 0;
    overviewSeries.forEach((d, idx) => {
      if ((d.value || 0) > (overviewSeries[maxIdx]?.value || 0)) {
        maxIdx = idx;
      }
    });
    return maxIdx;
  }, [overviewSeries, maxOverviewValue]);

  const activeBarIdx = hoveredBarIdx !== null ? hoveredBarIdx : peakBarIdx;

  // Dynamic Y-Axis labels based on real data scale
  const yAxisTicks = useMemo(() => {
    const top = maxOverviewValue > 0 ? Math.ceil(maxOverviewValue / 100) * 100 : 1000;
    return [top, Math.round(top * 0.75), Math.round(top * 0.5), Math.round(top * 0.25), 0];
  }, [maxOverviewValue]);

  const yAxisMax = yAxisTicks[0] || 1;

  // --- Recent Expenses Table Filters ---
  const availableFilterCategories = useMemo(() => {
    const names = new Set<string>();
    recentExpenses.forEach((exp) => {
      const catName = typeof exp.category === 'object' ? exp.category?.name : exp.category;
      if (catName) names.add(catName);
    });
    return Array.from(names).sort();
  }, [recentExpenses]);

  const filteredExpenses = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    let list = recentExpenses.filter((exp) => {
      const catName =
        (typeof exp.category === 'object' ? exp.category?.name : exp.category) || 'Uncategorized';
      if (categoryFilter !== 'all' && catName !== categoryFilter) return false;
      if (!q) return true;
      const userName = exp.createdBy?.name || '';
      const userEmail = exp.createdBy?.email || '';
      return (
        (exp.title || '').toLowerCase().includes(q) ||
        catName.toLowerCase().includes(q) ||
        userName.toLowerCase().includes(q) ||
        userEmail.toLowerCase().includes(q)
      );
    });

    if (sortBy === 'amount_desc') {
      list = [...list].sort((a, b) => (Number(b.amount) || 0) - (Number(a.amount) || 0));
    } else if (sortBy === 'amount_asc') {
      list = [...list].sort((a, b) => (Number(a.amount) || 0) - (Number(b.amount) || 0));
    }
    return list;
  }, [recentExpenses, searchQuery, categoryFilter, sortBy]);

  const formatChangeText = (pct: number | null, fallbackLabel: string, periodSuffix: string) => {
    if (pct === null) return fallbackLabel;
    const sign = pct > 0 ? '+' : '';
    return `${sign}${pct}% ${periodSuffix}`;
  };

  const periodSuffix =
    period === 'week' ? 'vs Prev Week' : period === 'month' ? 'vs Last Month' : 'All Time';

  return (
    <div className="space-y-6 text-left font-sans pb-14 animate-fade-in">
      {/* Top Welcome Row */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-zinc-900 dark:text-white tracking-tight">
            Welcome {user?.name || 'Admin'}!
          </h1>
          <p className="text-xs sm:text-sm text-zinc-500 dark:text-zinc-400 font-medium mt-0.5">
            Live platform overview across all users, categories, and transactions
          </p>
        </div>

        <button
          type="button"
          onClick={() => navigate(ROUTES.USERS)}
          className="inline-flex items-center gap-2 self-start sm:self-auto px-5 py-2.5 rounded-full bg-[#0D2E2B] hover:bg-[#13423E] text-white text-xs font-bold shadow-sm transition-all cursor-pointer"
        >
          <Users className="w-4 h-4" />
          Team Members ({totalUsers})
        </button>
      </div>

      {/* Section 1: Pastel KPI Cards Wrapper */}
      <div className="rounded-3xl bg-[#EFF9F7] dark:bg-zinc-900/90 border border-teal-100/80 dark:border-zinc-800 p-5 sm:p-6 shadow-xs space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h2 className="text-base sm:text-lg font-extrabold text-zinc-900 dark:text-white">
            Platform Financial Results
          </h2>

          <div className="inline-flex items-center gap-2 bg-white dark:bg-zinc-800 border border-zinc-200/80 dark:border-zinc-700 rounded-full px-3.5 py-1.5 self-start sm:self-auto shadow-2xs">
            <Calendar className="w-3.5 h-3.5 text-zinc-500" />
            <select
              value={period}
              onChange={(e) => onPeriodChange(e.target.value as DashboardPeriod)}
              aria-label="Select reporting period"
              className="bg-transparent text-xs font-bold text-zinc-800 dark:text-zinc-100 focus:outline-none cursor-pointer"
            >
              <option value="month">This Month</option>
              <option value="week">This Week</option>
              <option value="all">All Time</option>
            </select>
          </div>
        </div>

        {/* 4 Pastel Cards Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          {/* Card 1: Today's Spend (Soft Lime) */}
          <div className="rounded-3xl bg-[#DDF2AE] dark:bg-lime-950/60 border border-lime-200/70 dark:border-lime-900/50 p-5 flex flex-col justify-between min-h-[156px] relative overflow-hidden">
            <div className="flex items-center justify-between">
              <div className="w-9 h-9 rounded-full bg-zinc-900/10 dark:bg-white/10 flex items-center justify-center text-zinc-900 dark:text-lime-100">
                <Wallet className="w-4 h-4" />
              </div>
              <button
                type="button"
                onClick={() => navigate(ROUTES.EXPENSES)}
                title="View Expenses"
                className="w-8 h-8 rounded-full border border-zinc-900/15 dark:border-white/15 flex items-center justify-center text-zinc-700 dark:text-lime-200 hover:bg-zinc-900/10 transition-colors cursor-pointer"
              >
                <MoreHorizontal className="w-4 h-4" />
              </button>
            </div>

            <div className="flex items-end justify-between gap-2 mt-4">
              <div className="min-w-0">
                <p className="text-xs font-semibold text-zinc-700 dark:text-lime-200/80">
                  Today&apos;s Spend
                </p>
                <h3 className="text-2xl font-black text-zinc-900 dark:text-white tracking-tight mt-1 truncate">
                  {formatFullCurrency(todaySpend, currency)}
                </h3>
                <p className="text-[11px] font-bold text-zinc-700/80 dark:text-lime-200/70 mt-1">
                  {formatChangeText(
                    todayChange,
                    `${todayCount} ${todayCount === 1 ? 'expense' : 'expenses'} today`,
                    'vs Yesterday'
                  )}
                </p>
              </div>
              <MiniBars values={stats.todaySpend?.spark} colorClass="bg-zinc-900 dark:bg-lime-300" />
            </div>
          </div>

          {/* Card 2: Period Expenses (Soft Mint) */}
          <div className="rounded-3xl bg-[#9FE2D6] dark:bg-teal-950/60 border border-teal-200/70 dark:border-teal-900/50 p-5 flex flex-col justify-between min-h-[156px] relative overflow-hidden">
            <div className="flex items-center justify-between">
              <div className="w-9 h-9 rounded-full bg-zinc-900/10 dark:bg-white/10 flex items-center justify-center text-zinc-900 dark:text-teal-100">
                <Receipt className="w-4 h-4" />
              </div>
              <button
                type="button"
                onClick={() => navigate(ROUTES.EXPENSES)}
                title="View All Expenses"
                className="w-8 h-8 rounded-full border border-zinc-900/15 dark:border-white/15 flex items-center justify-center text-zinc-700 dark:text-teal-200 hover:bg-zinc-900/10 transition-colors cursor-pointer"
              >
                <MoreHorizontal className="w-4 h-4" />
              </button>
            </div>

            <div className="flex items-end justify-between gap-2 mt-4">
              <div className="min-w-0">
                <p className="text-xs font-semibold text-zinc-700 dark:text-teal-200/80">
                  Total Expenses
                </p>
                <h3 className="text-2xl font-black text-zinc-900 dark:text-white tracking-tight mt-1 truncate">
                  {formatFullCurrency(periodExpenses, currency)}
                </h3>
                <p className="text-[11px] font-bold text-zinc-700/80 dark:text-teal-200/70 mt-1">
                  {formatChangeText(
                    expensesChange,
                    `${periodExpensesCount} recorded entries`,
                    periodSuffix
                  )}
                </p>
              </div>
              <MiniBars values={stats.totalExpenses?.spark} colorClass="bg-zinc-900 dark:bg-teal-300" />
            </div>
          </div>

          {/* Card 3: Period Income (Soft Rose) */}
          <div className="rounded-3xl bg-[#F6BEC3] dark:bg-rose-950/60 border border-rose-200/70 dark:border-rose-900/50 p-5 flex flex-col justify-between min-h-[156px] relative overflow-hidden">
            <div className="flex items-center justify-between">
              <div className="w-9 h-9 rounded-full bg-zinc-900/10 dark:bg-white/10 flex items-center justify-center text-zinc-900 dark:text-rose-100">
                <TrendingUp className="w-4 h-4" />
              </div>
              <button
                type="button"
                onClick={() => navigate(ROUTES.REPORTS)}
                title="Open Reports"
                className="w-8 h-8 rounded-full border border-zinc-900/15 dark:border-white/15 flex items-center justify-center text-zinc-700 dark:text-rose-200 hover:bg-zinc-900/10 transition-colors cursor-pointer"
              >
                <MoreHorizontal className="w-4 h-4" />
              </button>
            </div>

            <div className="flex items-end justify-between gap-2 mt-4">
              <div className="min-w-0">
                <p className="text-xs font-semibold text-zinc-700 dark:text-rose-200/80">
                  Total Income
                </p>
                <h3 className="text-2xl font-black text-zinc-900 dark:text-white tracking-tight mt-1 truncate">
                  {formatFullCurrency(periodIncome, currency)}
                </h3>
                <p className="text-[11px] font-bold text-zinc-700/80 dark:text-rose-200/70 mt-1">
                  {formatChangeText(
                    incomeChange,
                    `${periodIncomeCount} income entries`,
                    periodSuffix
                  )}
                </p>
              </div>
              <MiniBars values={stats.totalIncome?.spark} colorClass="bg-zinc-900 dark:bg-rose-300" />
            </div>
          </div>

          {/* Card 4: System Users (Soft Periwinkle) */}
          <div className="rounded-3xl bg-[#C4CAFB] dark:bg-indigo-950/60 border border-indigo-200/70 dark:border-indigo-900/50 p-5 flex flex-col justify-between min-h-[156px] relative overflow-hidden">
            <div className="flex items-center justify-between">
              <div className="w-9 h-9 rounded-full bg-zinc-900/10 dark:bg-white/10 flex items-center justify-center text-zinc-900 dark:text-indigo-100">
                <Users className="w-4 h-4" />
              </div>
              <button
                type="button"
                onClick={() => navigate(ROUTES.USERS)}
                title="Manage Users"
                className="w-8 h-8 rounded-full border border-zinc-900/15 dark:border-white/15 flex items-center justify-center text-zinc-700 dark:text-indigo-200 hover:bg-zinc-900/10 transition-colors cursor-pointer"
              >
                <MoreHorizontal className="w-4 h-4" />
              </button>
            </div>

            <div className="flex items-end justify-between gap-2 mt-4">
              <div className="min-w-0">
                <p className="text-xs font-semibold text-zinc-700 dark:text-indigo-200/80">
                  System Users
                </p>
                <h3 className="text-2xl font-black text-zinc-900 dark:text-white tracking-tight mt-1">
                  {totalUsers.toLocaleString('en-IN')}
                </h3>
                <p className="text-[11px] font-bold text-zinc-700/80 dark:text-indigo-200/70 mt-1 truncate">
                  {categoriesCount} Categories &middot; {accountsCount} Accounts
                </p>
              </div>
              <MiniBars
                values={[Math.max(1, categoriesCount), Math.max(1, accountsCount), totalUsers, categoriesCount, totalUsers]}
                colorClass="bg-zinc-900 dark:bg-indigo-300"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Section 2: Graph Report (Donut) + Total Spend Overview (Striped Capsule Bar Chart) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left Card: Graph Report */}
        <div className="lg:col-span-5 rounded-3xl bg-[#F4FBFB] dark:bg-zinc-900 border border-teal-100/70 dark:border-zinc-800 p-5 sm:p-6 shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between mb-2">
            <h2 className="text-base sm:text-lg font-extrabold text-zinc-900 dark:text-white">
              Graph Report
            </h2>
            <button
              type="button"
              onClick={() => navigate(ROUTES.REPORTS)}
              title="Open Detailed Reports"
              className="w-8 h-8 rounded-full border border-zinc-200 dark:border-zinc-700 flex items-center justify-center text-zinc-500 hover:bg-white dark:hover:bg-zinc-800 transition-colors cursor-pointer"
            >
              <MoreHorizontal className="w-4 h-4" />
            </button>
          </div>

          {donutSlices.length > 0 ? (
            <>
              <div className="relative mx-auto w-[230px] h-[230px] flex items-center justify-center my-2">
                <svg viewBox="0 0 220 220" className="w-full h-full">
                  <defs>
                    <pattern
                      id="donut-stripe-pattern"
                      width="6"
                      height="6"
                      patternTransform="rotate(45 0 0)"
                      patternUnits="userSpaceOnUse"
                    >
                      <rect width="6" height="6" fill="#E2E8F0" />
                      <line x1="0" y1="0" x2="0" y2="6" stroke="#94A3B8" strokeWidth="2.5" />
                    </pattern>
                  </defs>

                  <g transform="rotate(-90 110 110)">
                    {donutGeometry.map((slice, idx) => (
                      <circle
                        key={slice.name + idx}
                        cx="110"
                        cy="110"
                        r="74"
                        fill="transparent"
                        stroke={slice.isStriped ? 'url(#donut-stripe-pattern)' : slice.color}
                        strokeWidth="26"
                        strokeDasharray={slice.dashArray}
                        strokeDashoffset={slice.dashOffset}
                        className="transition-all duration-500"
                      />
                    ))}
                  </g>
                </svg>

                {/* Center Total Label */}
                <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                  <span className="text-xs font-semibold text-zinc-400">Total</span>
                  <span className="text-2xl font-black text-zinc-900 dark:text-white tracking-tight">
                    {formatCompact(totalCategorySpend, currency)}
                  </span>
                </div>

                {/* Floating Percentage Pills */}
                {donutGeometry.map(
                  (slice, idx) =>
                    slice.percent >= 5 && (
                      <div
                        key={'pct-' + idx}
                        style={{
                          left: `${(slice.labelX / 220) * 100}%`,
                          top: `${(slice.labelY / 220) * 100}%`,
                        }}
                        className="absolute -translate-x-1/2 -translate-y-1/2 bg-white dark:bg-zinc-800 border border-zinc-100 dark:border-zinc-700 shadow-sm rounded-full px-2 py-0.5 text-[10px] font-extrabold text-zinc-800 dark:text-zinc-100 pointer-events-none"
                      >
                        {slice.percent}%
                      </div>
                    )
                )}
              </div>

              {/* Legend */}
              <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2 pt-3 border-t border-zinc-200/60 dark:border-zinc-800">
                {donutSlices.map((slice, idx) => (
                  <div key={slice.name + idx} className="flex items-center gap-1.5 text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: slice.color }}
                    />
                    <span className="truncate max-w-[95px]">{slice.name}</span>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <div className="flex flex-col items-center justify-center py-14 text-center">
              <div className="w-32 h-32 rounded-full border-[16px] border-zinc-200/70 dark:border-zinc-800 flex flex-col items-center justify-center">
                <span className="text-[11px] font-semibold text-zinc-400">Total</span>
                <span className="text-lg font-black text-zinc-700 dark:text-zinc-200">{currency}0</span>
              </div>
              <p className="text-xs font-medium text-zinc-400 mt-4">
                No category expenses recorded for this period yet.
              </p>
            </div>
          )}
        </div>

        {/* Right Card: Total Spend Overview (Striped Capsule Bars) */}
        <div className="lg:col-span-7 rounded-3xl bg-[#F4FBFB] dark:bg-zinc-900 border border-teal-100/70 dark:border-zinc-800 p-5 sm:p-6 shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h2 className="text-base sm:text-lg font-extrabold text-zinc-900 dark:text-white">
                Total Spend Overview
              </h2>
              <p className="text-[11px] font-medium text-zinc-400 mt-0.5">
                {period === 'all' ? 'Monthly expense trend (last 6 months)' : 'Daily expense activity (last 7 days)'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigate(ROUTES.EXPENSES)}
              className="text-xs font-bold text-teal-800 dark:text-teal-300 hover:underline flex items-center gap-1 cursor-pointer"
            >
              Details <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="flex gap-3 sm:gap-4 items-stretch h-[230px]">
            {/* Y-Axis Scale */}
            <div className="flex flex-col justify-between text-[11px] font-semibold text-zinc-400 pb-7 text-right min-w-[44px]">
              {yAxisTicks.map((tick, idx) => (
                <span key={idx}>{tick === 0 ? '0' : formatCompact(tick, currency)}</span>
              ))}
            </div>

            {/* Capsule Bars Area */}
            <div className="flex-1 grid grid-cols-7 gap-2 sm:gap-4 items-end">
              {overviewSeries.map((item, idx) => {
                const value = Number(item.value) || 0;
                const heightPct = maxOverviewValue > 0 ? Math.max(value > 0 ? 12 : 0, Math.round((value / yAxisMax) * 100)) : 0;
                const barPalette = BAR_PALETTE[idx % BAR_PALETTE.length];
                const isActive = activeBarIdx === idx && value > 0;
                const patternId = `bar-stripe-${idx}`;

                return (
                  <div
                    key={item.label + idx}
                    className="flex flex-col items-center h-full group relative"
                    onMouseEnter={() => setHoveredBarIdx(idx)}
                    onMouseLeave={() => setHoveredBarIdx(null)}
                  >
                    {/* Capsule Track */}
                    <div className="relative flex-1 w-full max-w-[44px] bg-[#E8ECEF] dark:bg-zinc-800/70 rounded-full flex items-end overflow-visible">
                      {/* Dark Floating Callout Tooltip matching reference */}
                      {isActive && (
                        <div className="absolute -top-11 left-1/2 -translate-x-1/2 z-20 bg-[#0D2E2B] text-white rounded-2xl px-3 py-1.5 shadow-lg whitespace-nowrap pointer-events-none">
                          <span className="block text-[9px] font-medium text-teal-200/80 leading-tight">
                            {item.fullLabel}
                          </span>
                          <span className="block text-xs font-extrabold leading-tight mt-0.5">
                            {formatFullCurrency(value, currency)}
                          </span>
                        </div>
                      )}

                      {/* Striped Active Bar */}
                      {heightPct > 0 && (
                        <div
                          className="w-full rounded-full relative overflow-hidden transition-all duration-500"
                          style={{ height: `${Math.min(heightPct, 100)}%` }}
                        >
                          <svg className="w-full h-full block" preserveAspectRatio="none">
                            <defs>
                              <pattern
                                id={patternId}
                                width="8"
                                height="8"
                                patternTransform="rotate(45 0 0)"
                                patternUnits="userSpaceOnUse"
                              >
                                <rect width="8" height="8" fill={barPalette.base} />
                                <line x1="0" y1="0" x2="0" y2="8" stroke={barPalette.stripe} strokeWidth="3" />
                              </pattern>
                            </defs>
                            <rect width="100%" height="100%" fill={`url(#${patternId})`} />
                          </svg>

                          {/* Top Cap Dot */}
                          <span
                            className="absolute top-1.5 left-1/2 -translate-x-1/2 w-2.5 h-2.5 rounded-full bg-white border-2"
                            style={{ borderColor: barPalette.stripe }}
                          />
                        </div>
                      )}
                    </div>

                    {/* X-Axis Day/Month Label */}
                    <span
                      className={`mt-2.5 text-[11px] font-bold ${
                        isActive ? 'text-zinc-900 dark:text-white' : 'text-zinc-400'
                      }`}
                    >
                      {item.label}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Section 3: Recent Expenses List Table (100% Real Data) */}
      <div className="rounded-3xl bg-[#F4FBFB] dark:bg-zinc-900 border border-teal-100/70 dark:border-zinc-800 p-5 sm:p-6 shadow-xs space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <h2 className="text-base sm:text-lg font-extrabold text-zinc-900 dark:text-white">
              Recent Expenses List
            </h2>
            <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-white dark:bg-zinc-800 border border-zinc-200/80 dark:border-zinc-700 text-zinc-600 dark:text-zinc-300">
              {filteredExpenses.length}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {/* Search Input */}
            <div className="relative flex-1 sm:flex-initial sm:w-52">
              <Search className="w-3.5 h-3.5 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search title, user, email..."
                className="w-full pl-8 pr-3 py-1.5 rounded-full bg-white dark:bg-zinc-800 border border-zinc-200/80 dark:border-zinc-700 text-xs font-medium text-zinc-800 dark:text-zinc-100 placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-teal-500/30"
              />
            </div>

            {/* Category Filter */}
            <div className="inline-flex items-center gap-1.5 bg-white dark:bg-zinc-800 border border-zinc-200/80 dark:border-zinc-700 rounded-full px-3 py-1.5">
              <Filter className="w-3 h-3 text-zinc-400" />
              <select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                aria-label="Filter by category"
                className="bg-transparent text-xs font-semibold text-zinc-700 dark:text-zinc-200 focus:outline-none cursor-pointer"
              >
                <option value="all">All Categories</option>
                {availableFilterCategories.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            {/* Sort By */}
            <div className="inline-flex items-center gap-1.5 bg-white dark:bg-zinc-800 border border-zinc-200/80 dark:border-zinc-700 rounded-full px-3 py-1.5">
              <ArrowUpDown className="w-3 h-3 text-zinc-400" />
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as any)}
                aria-label="Sort expenses"
                className="bg-transparent text-xs font-semibold text-zinc-700 dark:text-zinc-200 focus:outline-none cursor-pointer"
              >
                <option value="date">Latest Date</option>
                <option value="amount_desc">Highest Amount</option>
                <option value="amount_asc">Lowest Amount</option>
              </select>
            </div>
          </div>
        </div>

        {/* Table */}
        <div className="overflow-x-auto bg-white dark:bg-zinc-950/60 rounded-2xl border border-zinc-200/70 dark:border-zinc-800">
          {filteredExpenses.length > 0 ? (
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-zinc-100 dark:border-zinc-800 text-[11px] font-bold uppercase tracking-wider text-zinc-400">
                  <th className="py-3.5 px-4">User / Expense</th>
                  <th className="py-3.5 px-4">Category</th>
                  <th className="py-3.5 px-4">User Email</th>
                  <th className="py-3.5 px-4">Mode</th>
                  <th className="py-3.5 px-4 text-right">Amount</th>
                  <th className="py-3.5 px-4 text-right">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800/80 text-xs">
                {filteredExpenses.map((exp) => {
                  const userName = exp.createdBy?.name || 'User';
                  const userEmail = exp.createdBy?.email || '—';
                  const userAvatar = exp.createdBy?.avatar;
                  const catName =
                    (typeof exp.category === 'object' ? exp.category?.name : exp.category) ||
                    'Uncategorized';
                  const catColor =
                    (typeof exp.category === 'object' ? exp.category?.color : null) || '#94A3B8';

                  return (
                    <tr
                      key={exp._id}
                      onClick={() => navigate(ROUTES.EXPENSES)}
                      className="hover:bg-teal-50/40 dark:hover:bg-zinc-800/50 transition-colors cursor-pointer"
                    >
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-3">
                          <Avatar src={userAvatar} alt={userName} className="h-8 w-8 shrink-0" />
                          <div className="min-w-0">
                            <p className="font-bold text-zinc-900 dark:text-white truncate max-w-[180px]">
                              {exp.title}
                            </p>
                            <p className="text-[11px] text-zinc-400 font-medium truncate">
                              {userName}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-zinc-100 dark:bg-zinc-800 font-semibold text-zinc-700 dark:text-zinc-200">
                          <span
                            className="w-2 h-2 rounded-full shrink-0"
                            style={{ backgroundColor: catColor }}
                          />
                          {catName}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-zinc-500 dark:text-zinc-400 font-medium">
                        {userEmail}
                      </td>
                      <td className="py-3 px-4 uppercase font-bold text-[11px] text-zinc-500 dark:text-zinc-400">
                        {(exp.paymentMode || 'upi').replace('_', ' ')}
                      </td>
                      <td className="py-3 px-4 text-right font-extrabold text-zinc-900 dark:text-white whitespace-nowrap">
                        {formatFullCurrency(exp.amount, currency)}
                      </td>
                      <td className="py-3 px-4 text-right text-zinc-500 dark:text-zinc-400 font-medium whitespace-nowrap">
                        {exp.date}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          ) : (
            <div className="py-12 text-center">
              <p className="text-sm font-bold text-zinc-700 dark:text-zinc-300">
                No expense transactions found
              </p>
              <p className="text-xs text-zinc-400 mt-1">
                Real expense records matching your selected period and filters will appear here.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default AdminDashboard;
