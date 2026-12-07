/**
 * Weekly Sales & Login Sparkline Aggregation Helper
 * Aggregates live AWS Trade + EscrowPayment totals into Monday-anchored ISO-style
 * weekly buckets (zero PII) so the Admin Login card & sparkline update live and
 * roll forward automatically week over week.
 */

export const WEEKLY_SUMMARY_KEY = 'ps_admin_weekly_summary';
export const WEEKLY_UPDATED_EVENT = 'ps:weeklySalesUpdated';

const WEEKS_COUNT = 6;

export function formatCompactINR(val) {
  const num = Number(val) || 0;
  if (num >= 10000000) return `₹${(num / 10000000).toFixed(1)}Cr`;
  if (num >= 100000) return `₹${(num / 100000).toFixed(1)}L`;
  if (num >= 1000) return `₹${(num / 1000).toFixed(1)}K`;
  return `₹${Math.round(num).toLocaleString('en-IN')}`;
}

export function getWeekStart(input) {
  const d = input instanceof Date ? new Date(input.getTime()) : new Date(input);
  if (Number.isNaN(d.getTime())) return null;
  d.setHours(0, 0, 0, 0);
  const day = d.getDay(); // 0 (Sun) .. 6 (Sat)
  const diffToMonday = day === 0 ? -6 : 1 - day;
  d.setDate(d.getDate() + diffToMonday);
  return d;
}

export function getWeekKey(input) {
  const start = getWeekStart(input);
  if (!start) return null;
  const y = start.getFullYear();
  const m = String(start.getMonth() + 1).padStart(2, '0');
  const day = String(start.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function formatWeekLabel(weekStart) {
  return weekStart.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
}

export function getRollingWeeks(count = WEEKS_COUNT, now = new Date()) {
  const currentMonday = getWeekStart(now);
  const weeks = [];
  for (let i = count - 1; i >= 0; i--) {
    const start = new Date(currentMonday.getTime());
    start.setDate(start.getDate() - i * 7);
    weeks.push({
      key: getWeekKey(start),
      label: formatWeekLabel(start),
      start,
    });
  }
  return weeks;
}

function isExcludedStatus(status) {
  const s = String(status || '').toLowerCase();
  return s === 'cancelled' || s === 'refunded' || s === 'failed';
}

function computeDelta(curr, prev) {
  if (prev > 0) {
    const pct = Math.round(((curr - prev) / prev) * 100);
    return {
      pct,
      text: `${pct >= 0 ? '+' : ''}${pct}% wk`,
      up: pct >= 0,
    };
  }
  if (curr > 0) {
    return { pct: 100, text: '+100% wk', up: true };
  }
  return { pct: 0, text: '0% wk', up: true };
}

/**
 * Aggregates live AWS payments and trades into anonymous weekly buckets
 * and stores the summary in localStorage.
 */
export function syncWeeklySalesSummary({ trades = [], payments = [] } = {}) {
  try {
    const existingRaw = localStorage.getItem(WEEKLY_SUMMARY_KEY);
    const existing = existingRaw ? JSON.parse(existingRaw) : null;

    // Combine payments and any trades not already covered by an escrow payment
    const paidTradeIds = new Set();
    const records = [];

    for (const p of payments || []) {
      if (!p) continue;
      if (p.tradeId) paidTradeIds.add(p.tradeId);
      if (isExcludedStatus(p.status)) continue;
      const amount = Number(p.amount) || 0;
      const ts = p.releasedAt || p.heldAt || p.createdAt || p.updatedAt || new Date().toISOString();
      records.push({ amount, ts });
    }

    for (const t of trades || []) {
      if (!t) continue;
      const tid = t.tradeId || t.id;
      if (tid && paidTradeIds.has(tid)) continue;
      if (isExcludedStatus(t.status)) continue;
      const amount = Number(t.totalAmount) || 0;
      const ts = t.completedDate || t.createdAt || t.updatedAt || new Date().toISOString();
      records.push({ amount, ts });
    }

    // If caller only passed partial empty arrays during initial mount error, don't wipe existing good summary
    if (records.length === 0 && (trades?.length || 0) === 0 && (payments?.length || 0) === 0 && existing) {
      return existing;
    }

    const weeklyBuckets = {};
    let totalSales = 0;
    let totalOrders = 0;

    for (const rec of records) {
      totalSales += rec.amount;
      totalOrders += 1;
      const wk = getWeekKey(rec.ts) || getWeekKey(new Date());
      if (!weeklyBuckets[wk]) {
        weeklyBuckets[wk] = { sales: 0, orders: 0 };
      }
      weeklyBuckets[wk].sales += rec.amount;
      weeklyBuckets[wk].orders += 1;
    }

    const summary = {
      totalSales,
      totalOrders,
      weeklyBuckets,
      updatedAt: new Date().toISOString(),
    };

    localStorage.setItem(WEEKLY_SUMMARY_KEY, JSON.stringify(summary));
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new Event(WEEKLY_UPDATED_EVENT));
    }
    return summary;
  } catch {
    return null;
  }
}

/**
 * Generates smooth cubic-Bezier SVG path & live endpoint dot from weekly sales points.
 */
export function buildSparklineGeometry(series, width = 110, height = 36) {
  const padX = 5;
  const padY = 6;
  const usableW = width - padX * 2;
  const usableH = height - padY * 2;
  const baselineY = height - padY; // 30

  const values = series.map(s => Number(s.sales) || 0);
  const maxVal = Math.max(...values, 0);

  if (maxVal <= 0 || values.length === 0) {
    return {
      hasData: false,
      linePath: `M ${padX} ${baselineY} L ${width - padX} ${baselineY}`,
      areaPath: `M ${padX} ${baselineY} L ${width - padX} ${baselineY} L ${width - padX} ${height} L ${padX} ${height} Z`,
      points: values.map((_, idx) => ({
        x: padX + (values.length > 1 ? (idx / (values.length - 1)) * usableW : usableW),
        y: baselineY,
      })),
      dot: { x: width - padX, y: baselineY },
    };
  }

  const points = values.map((val, idx) => {
    const x = padX + (values.length > 1 ? (idx / (values.length - 1)) * usableW : usableW);
    const ratio = val / maxVal;
    const y = Number((baselineY - ratio * usableH).toFixed(2));
    return { x: Number(x.toFixed(2)), y };
  });

  // Smooth Catmull-Rom spline converted to cubic Bezier segments, clamped inside vertical bounds
  let linePath = `M ${points[0].x} ${points[0].y}`;
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[i - 1] || points[i];
    const p1 = points[i];
    const p2 = points[i + 1];
    const p3 = points[i + 2] || p2;

    const clampY = (y) => Math.max(padY, Math.min(baselineY, y));
    const cp1x = Number((p1.x + (p2.x - p0.x) / 6).toFixed(2));
    const cp1y = Number(clampY(p1.y + (p2.y - p0.y) / 6).toFixed(2));
    const cp2x = Number((p2.x - (p3.x - p1.x) / 6).toFixed(2));
    const cp2y = Number(clampY(p2.y - (p3.y - p1.y) / 6).toFixed(2));

    linePath += ` C ${cp1x} ${cp1y}, ${cp2x} ${cp2y}, ${p2.x} ${p2.y}`;
  }

  const first = points[0];
  const last = points[points.length - 1];
  const areaPath = `${linePath} L ${last.x} ${height} L ${first.x} ${height} Z`;

  return {
    hasData: true,
    linePath,
    areaPath,
    points,
    dot: last,
  };
}

/**
 * Reads cached weekly stats (or falls back to ps_admin_payments) and maps them
 * onto the current rolling 6-week window so the view rolls forward every Monday.
 */
export function getLoginWeeklyStats(now = new Date()) {
  let summary = null;
  try {
    const raw = localStorage.getItem(WEEKLY_SUMMARY_KEY);
    if (raw) {
      summary = JSON.parse(raw);
    } else {
      const legacy = JSON.parse(localStorage.getItem('ps_admin_payments') || '[]');
      if (Array.isArray(legacy) && legacy.length > 0) {
        summary = syncWeeklySalesSummary({ payments: legacy });
      }
    }
  } catch {
    summary = null;
  }

  const rollingWeeks = getRollingWeeks(WEEKS_COUNT, now);
  const buckets = summary?.weeklyBuckets || {};

  const weeklySeries = rollingWeeks.map(({ key, label }) => ({
    key,
    label,
    sales: Number(buckets[key]?.sales) || 0,
    orders: Number(buckets[key]?.orders) || 0,
  }));

  const thisWeek = weeklySeries[weeklySeries.length - 1] || { sales: 0, orders: 0 };
  const prevWeek = weeklySeries[weeklySeries.length - 2] || { sales: 0, orders: 0 };

  const totalSales = Number(summary?.totalSales) || 0;
  const totalOrders = Number(summary?.totalOrders) || 0;

  const salesDelta = computeDelta(thisWeek.sales, prevWeek.sales);
  const ordersDelta = computeDelta(thisWeek.orders, prevWeek.orders);
  const sparkline = buildSparklineGeometry(weeklySeries, 110, 36);

  const tooltip = weeklySeries
    .map((w) => `${w.label}: ${formatCompactINR(w.sales)} (${w.orders})`)
    .join('  •  ');

  return {
    totalSales,
    totalOrders,
    thisWeekSales: thisWeek.sales,
    formattedSales: formatCompactINR(totalSales),
    formattedOrders: totalOrders.toLocaleString('en-IN'),
    salesDelta,
    ordersDelta,
    weeklySeries,
    sparkline,
    currentWeekLabel: thisWeek.label,
    updatedAt: summary?.updatedAt || null,
    tooltip,
  };
}
