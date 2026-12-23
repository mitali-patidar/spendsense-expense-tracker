/**
 * SpendSense - Expense Tracker & Insights
 * ----------------------------------------
 * Features:
 * - Add / edit / delete expenses (CRUD)
 * - Persistent storage via localStorage
 * - Monthly budget tracking
 * - Category breakdown (doughnut) + monthly trend (bar) charts
 * - Search, filter (month/category), sort
 * - Quick insights (top category, biggest expense, budget pace)
 * - CSV export and CSV import
 * - Sample data loader
 *
 * Built with vanilla HTML/CSS/JS.
 */

(() => {
  'use strict';

  // -------------------- Constants --------------------
  const STORAGE_KEY = 'spendsense_expenses_v1';
  const BUDGET_KEY = 'spendsense_budget_v1';
  const DEFAULT_BUDGET = 10000;

  const CATEGORIES = {
    Food:          { label: 'Food & Dining',     color: '#e88a42', badge: 'cat-food' },
    Transport:     { label: 'Transport',          color: '#5b93dc', badge: 'cat-transport' },
    Shopping:      { label: 'Shopping',           color: '#9a7ad1', badge: 'cat-shopping' },
    Bills:         { label: 'Bills & Utilities',  color: '#58ad8d', badge: 'cat-bills' },
    Health:        { label: 'Health',             color: '#e07a7a', badge: 'cat-health' },
    Entertainment: { label: 'Entertainment',      color: '#7598c7', badge: 'cat-entertainment' },
    Education:     { label: 'Education',          color: '#57aeb2', badge: 'cat-education' },
    Other:         { label: 'Other',              color: '#96a3b3', badge: 'cat-other' }
  };

  // -------------------- State --------------------
  let expenses = loadExpenses();
  let monthlyBudget = loadBudget();
  let categoryChart = null;
  let trendChart = null;
  let activeChart = 'category'; // 'category' | 'trend'

  // -------------------- DOM --------------------
  const form = document.getElementById('expenseForm');
  const expenseIdInput = document.getElementById('expenseId');
  const descriptionInput = document.getElementById('description');
  const amountInput = document.getElementById('amount');
  const dateInput = document.getElementById('date');
  const categoryInput = document.getElementById('category');
  const paymentInput = document.getElementById('payment');
  const notesInput = document.getElementById('notes');
  const formError = document.getElementById('formError');
  const formTitle = document.getElementById('formTitle');
  const submitBtn = document.getElementById('submitBtn');
  const resetFormBtn = document.getElementById('resetFormBtn');

  const tbody = document.getElementById('expenseTbody');
  const emptyState = document.getElementById('emptyState');
  const tableCount = document.getElementById('tableCount');
  const filteredTotalEl = document.getElementById('filteredTotal');
  const tableSub = document.getElementById('tableSub');

  const searchInput = document.getElementById('searchInput');
  const filterMonth = document.getElementById('filterMonth');
  const filterCategory = document.getElementById('filterCategory');
  const sortBy = document.getElementById('sortBy');

  const statTotal = document.getElementById('statTotal');
  const statTotalMeta = document.getElementById('statTotalMeta');
  const statMonth = document.getElementById('statMonth');
  const statMonthMeta = document.getElementById('statMonthMeta');
  const statAvg = document.getElementById('statAvg');
  const statAvgMeta = document.getElementById('statAvgMeta');
  const statTopCat = document.getElementById('statTopCat');
  const statTopCatMeta = document.getElementById('statTopCatMeta');

  const budgetSpentLabel = document.getElementById('budgetSpentLabel');
  const budgetLimitLabel = document.getElementById('budgetLimitLabel');
  const budgetBarFill = document.getElementById('budgetBarFill');
  const budgetMeta = document.getElementById('budgetMeta');
  const editBudgetBtn = document.getElementById('editBudgetBtn');
  const budgetSetRow = document.getElementById('budgetSetRow');
  const budgetInput = document.getElementById('budgetInput');
  const saveBudgetBtn = document.getElementById('saveBudgetBtn');

  const insightsList = document.getElementById('insightsList');
  const categoryLegend = document.getElementById('categoryLegend');
  const chartEmpty = document.getElementById('chartEmpty');
  const todayLabel = document.getElementById('todayLabel');
  const toastEl = document.getElementById('toast');

  const exportBtn = document.getElementById('exportBtn');
  const importInput = document.getElementById('importInput');
  const sampleBtn = document.getElementById('sampleBtn');

  // -------------------- Utilities --------------------
  function uid() {
    return 'exp_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 8);
  }

  function todayISO() {
    const d = new Date();
    const local = new Date(d.getTime() - d.getTimezoneOffset() * 60000);
    return local.toISOString().slice(0, 10);
  }

  function formatCurrency(amount) {
    const n = Number(amount) || 0;
    return '₹' + n.toLocaleString('en-IN', { maximumFractionDigits: 2, minimumFractionDigits: 0 });
  }

  function formatCurrencyPrecise(amount) {
    const n = Number(amount) || 0;
    return '₹' + n.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }

  function formatDate(iso) {
    if (!iso) return '—';
    const d = new Date(iso + 'T00:00:00');
    if (Number.isNaN(d.getTime())) return iso;
    return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
  }

  function monthKey(iso) {
    // YYYY-MM
    return (iso || '').slice(0, 7);
  }

  function monthLabel(key) {
    // key = YYYY-MM
    if (!key || key.length < 7) return 'Unknown';
    const d = new Date(key + '-01T00:00:00');
    if (Number.isNaN(d.getTime())) return key;
    return d.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' });
  }

  function shortMonthLabel(key) {
    if (!key || key.length < 7) return key;
    const d = new Date(key + '-01T00:00:00');
    if (Number.isNaN(d.getTime())) return key;
    return d.toLocaleDateString('en-IN', { month: 'short', year: '2-digit' });
  }

  function escapeHTML(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function getCategoryMeta(name) {
    return CATEGORIES[name] || CATEGORIES.Other;
  }

  function showToast(message, type) {
    toastEl.textContent = message;
    toastEl.className = 'toast show' + (type === 'error' ? ' error' : '');
    clearTimeout(showToast._timer);
    showToast._timer = setTimeout(() => {
      toastEl.classList.remove('show');
    }, 2400);
  }

  function debounce(fn, delay) {
    let t;
    return function (...args) {
      clearTimeout(t);
      t = setTimeout(() => fn.apply(this, args), delay);
    };
  }
  // -------------------- Storage --------------------
  function loadExpenses() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) return [];
      return parsed.filter(isValidExpense).map(normalizeExpense);
    } catch (e) {
      console.warn('Could not load expenses:', e);
      return [];
    }
  }

  function saveExpenses() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(expenses));
  }

  function loadBudget() {
    try {
      const raw = localStorage.getItem(BUDGET_KEY);
      const n = Number(raw);
      if (Number.isFinite(n) && n > 0) return n;
      return DEFAULT_BUDGET;
    } catch (e) {
      return DEFAULT_BUDGET;
    }
  }

  function saveBudget() {
    localStorage.setItem(BUDGET_KEY, String(monthlyBudget));
  }

  function isValidExpense(item) {
    return item && typeof item === 'object'
      && typeof item.id === 'string'
      && typeof item.description === 'string'
      && typeof item.date === 'string'
      && (typeof item.amount === 'number' || typeof item.amount === 'string');
  }

  function normalizeExpense(item) {
    return {
      id: String(item.id),
      description: String(item.description || '').slice(0, 80),
      amount: round2(Number(item.amount) || 0),
      date: String(item.date || '').slice(0, 10),
      category: CATEGORIES[item.category] ? item.category : 'Other',
      payment: String(item.payment || 'Other').slice(0, 30),
      notes: String(item.notes || '').slice(0, 120),
      createdAt: item.createdAt || new Date().toISOString()
    };
  }

  function round2(n) {
    return Math.round((Number(n) + Number.EPSILON) * 100) / 100;
  }

  // -------------------- Derived data --------------------
  function getFilteredExpenses() {
    const q = searchInput.value.trim().toLowerCase();
    const monthVal = filterMonth.value;
    const catVal = filterCategory.value;
    const sortVal = sortBy.value;

    let list = expenses.filter(exp => {
      const matchesSearch = !q
        || exp.description.toLowerCase().includes(q)
        || exp.notes.toLowerCase().includes(q)
        || getCategoryMeta(exp.category).label.toLowerCase().includes(q)
        || (exp.payment || '').toLowerCase().includes(q);
      const matchesMonth = monthVal === 'all' || monthKey(exp.date) === monthVal;
      const matchesCat = catVal === 'all' || exp.category === catVal;
      return matchesSearch && matchesMonth && matchesCat;
    });

    list.sort((a, b) => {
      switch (sortVal) {
        case 'date-asc':    return a.date.localeCompare(b.date) || a.createdAt.localeCompare(b.createdAt);
        case 'amount-desc': return b.amount - a.amount || b.date.localeCompare(a.date);
        case 'amount-asc':  return a.amount - b.amount || b.date.localeCompare(a.date);
        case 'date-desc':
        default:            return b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt);
      }
    });

    return list;
  }

  function getMonthTotal(yearMonth) {
    return expenses
      .filter(e => monthKey(e.date) === yearMonth)
      .reduce((sum, e) => sum + e.amount, 0);
  }

  function getCurrentMonthKey() {
    return monthKey(todayISO());
  }

  function computeStats(filtered) {
    const total = expenses.reduce((s, e) => s + e.amount, 0);
    const currentMonth = getCurrentMonthKey();
    const monthTotal = getMonthTotal(currentMonth);
    const monthCount = expenses.filter(e => monthKey(e.date) === currentMonth).length;

    // Average per day (this month) based on elapsed days in the month (or day of month for current month)
    const now = new Date();
    const isCurrentMonth = true;
    const dayOfMonth = now.getDate();
    const avgPerDay = dayOfMonth > 0 ? monthTotal / dayOfMonth : 0;

    // Top category overall (based on all expenses, not filtered) - more useful
    const totalsByCat = {};
    for (const e of expenses) {
      totalsByCat[e.category] = (totalsByCat[e.category] || 0) + e.amount;
    }
    let topCat = null;
    let topCatAmount = 0;
    for (const [cat, amt] of Object.entries(totalsByCat)) {
      if (amt > topCatAmount) { topCat = cat; topCatAmount = amt; }
    }

    return { total, monthTotal, monthCount, avgPerDay, topCat, topCatAmount, currentMonth };
  }

  // -------------------- Render --------------------
  function render() {
    const filtered = getFilteredExpenses();
    renderStats(filtered);
    renderBudget();
    renderInsights();
    renderTable(filtered);
    renderCharts(filtered);
    syncMonthFilterOptions();
  }

  function renderStats(filtered) {
    const s = computeStats(filtered);

    statTotal.textContent = formatCurrency(s.total);
    statTotalMeta.textContent = s.total > 0 ? `Across ${expenses.length} transaction${expenses.length === 1 ? '' : 's'}` : 'All-time total';

    statMonth.textContent = formatCurrency(s.monthTotal);
    statMonthMeta.textContent = monthLabel(s.currentMonth);

    statAvg.textContent = formatCurrency(round2(s.avgPerDay));
    statAvgMeta.textContent = s.monthTotal > 0 ? `Based on ${new Date().getDate()} day(s)` : 'This month';

    if (s.topCat) {
      const meta = getCategoryMeta(s.topCat);
      statTopCat.textContent = meta.label;
      statTopCatMeta.textContent = formatCurrency(s.topCatAmount) + ' total';
    } else {
      statTopCat.textContent = '—';
      statTopCatMeta.textContent = 'No data yet';
    }
  }

  function renderBudget() {
    const currentMonth = getCurrentMonthKey();
    const spent = getMonthTotal(currentMonth);
    const limit = monthlyBudget > 0 ? monthlyBudget : DEFAULT_BUDGET;
    const pct = limit > 0 ? (spent / limit) * 100 : 0;
    const capped = Math.min(pct, 100);

    budgetSpentLabel.textContent = formatCurrency(spent);
    budgetLimitLabel.textContent = formatCurrency(limit);
    budgetBarFill.style.width = capped + '%';
    budgetBarFill.classList.toggle('warn', pct >= 75 && pct < 100);
    budgetBarFill.classList.toggle('over', pct >= 100);

    if (spent === 0) {
      budgetMeta.textContent = `You have ${formatCurrency(limit)} budgeted for ${monthLabel(currentMonth)}.`;
    } else if (pct < 75) {
      const remaining = Math.max(limit - spent, 0);
      budgetMeta.textContent = `${formatCurrency(remaining)} left for this month (${Math.round(pct)}% used).`;
    } else if (pct < 100) {
      const remaining = Math.max(limit - spent, 0);
      budgetMeta.textContent = `Heads up: ${formatCurrency(remaining)} left (${Math.round(pct)}% used).`;
    } else {
      const over = spent - limit;
      budgetMeta.textContent = `Over budget by ${formatCurrency(over)} (${Math.round(pct)}% used).`;
    }
  }

  function renderInsights() {
    insightsList.innerHTML = '';
    const items = buildInsights();
    if (items.length === 0) {
      const li = document.createElement('li');
      li.className = 'insight-item muted';
      li.textContent = 'Add expenses to see insights.';
      insightsList.appendChild(li);
      return;
    }
    for (const it of items) {
      const li = document.createElement('li');
      li.className = 'insight-item';
      li.innerHTML = '<span class="insight-dot ' + (it.tone || '') + '"></span><span>' + escapeHTML(it.text) + '</span>';
      insightsList.appendChild(li);
    }
  }

  function buildInsights() {
    if (expenses.length === 0) return [];
    const out = [];
    const currentMonth = getCurrentMonthKey();
    const monthExpenses = expenses.filter(e => monthKey(e.date) === currentMonth);
    const monthTotal = monthExpenses.reduce((s, e) => s + e.amount, 0);

    // 1. Top category this month
    const byCat = {};
    for (const e of monthExpenses) byCat[e.category] = (byCat[e.category] || 0) + e.amount;
    let topCat = null, topAmt = 0;
    for (const [c, a] of Object.entries(byCat)) { if (a > topAmt) { topCat = c; topAmt = a; } }
    if (topCat) {
      const pct = monthTotal > 0 ? Math.round((topAmt / monthTotal) * 100) : 0;
      out.push({ tone: 'amber', text: `${getCategoryMeta(topCat).label} is your top spend this month (${pct}% of total).` });
    }

    // 2. Biggest single expense
    const biggest = expenses.reduce((max, e) => e.amount > max.amount ? e : max, expenses[0]);
    if (biggest && biggest.amount > 0) {
      out.push({ tone: 'blue', text: `Biggest expense: ${biggest.description} (${formatCurrency(biggest.amount)}).` });
    }

    // 3. Budget pace / remaining
    if (monthlyBudget > 0 && monthTotal > 0) {
      const pct = (monthTotal / monthlyBudget) * 100;
      if (pct >= 100) {
        out.push({ tone: 'rose', text: `You've exceeded your monthly budget by ${formatCurrency(monthTotal - monthlyBudget)}.` });
      } else {
        const day = new Date().getDate();
        const daysInMonth = new Date(new Date().getFullYear(), new Date().getMonth() + 1, 0).getDate();
        const remainingDays = Math.max(daysInMonth - day, 0);
        const remaining = monthlyBudget - monthTotal;
        const perDay = remainingDays > 0 ? remaining / remainingDays : remaining;
        out.push({ tone: 'green', text: `You can spend about ${formatCurrency(round2(perDay))}/day for the rest of the month.` });
      }
    } else if (monthExpenses.length === 0) {
      out.push({ tone: 'blue', text: 'No expenses recorded for this month yet.' });
    }

    return out.slice(0, 3);
  }
  function renderTable(list) {
    tbody.innerHTML = '';

    if (list.length === 0) {
      emptyState.classList.add('show');
    } else {
      emptyState.classList.remove('show');
    }

    const frag = document.createDocumentFragment();
    for (const exp of list) {
      frag.appendChild(buildRow(exp));
    }
    tbody.appendChild(frag);

    const total = list.reduce((s, e) => s + e.amount, 0);
    tableCount.textContent = `${list.length} transaction${list.length === 1 ? '' : 's'}`;
    filteredTotalEl.textContent = formatCurrency(total);

    // subtitle
    const parts = [];
    if (filterMonth.value !== 'all') parts.push(monthLabel(filterMonth.value));
    if (filterCategory.value !== 'all') parts.push(getCategoryMeta(filterCategory.value).label);
    if (searchInput.value.trim()) parts.push(`matching "${searchInput.value.trim()}"`);
    tableSub.textContent = parts.length ? `Filtered by ${parts.join(', ')}.` : 'Showing all expenses.';
  }

  function buildRow(exp) {
    const tr = document.createElement('tr');
    tr.dataset.id = exp.id;

    const meta = getCategoryMeta(exp.category);
    const noteHtml = exp.notes ? `<span class="td-notes">${escapeHTML(exp.notes)}</span>` : '';

    tr.innerHTML = `
      <td class="td-date">${formatDate(exp.date)}</td>
      <td class="td-desc">
        <span>${escapeHTML(exp.description)}</span>
        ${noteHtml}
      </td>
      <td>
        <span class="cat-badge ${meta.badge}">
          <span class="cat-dot"></span>
          ${escapeHTML(meta.label)}
        </span>
      </td>
      <td class="td-payment">${escapeHTML(exp.payment || '—')}</td>
      <td class="td-amount align-right">${formatCurrencyPrecise(exp.amount)}</td>
      <td class="align-right">
        <div class="actions">
          <button class="icon-btn edit" type="button" data-action="edit" data-id="${escapeHTML(exp.id)}" aria-label="Edit expense" title="Edit">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4 12.5-12.5Z" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>
          </button>
          <button class="icon-btn delete" type="button" data-action="delete" data-id="${escapeHTML(exp.id)}" aria-label="Delete expense" title="Delete">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M4 7h16M9 7V5h6v2M7 7l1 12h8l1-12" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>
          </button>
        </div>
      </td>
    `;
    return tr;
  }
  // -------------------- Charts --------------------
  function renderCharts(filtered) {
    renderCategoryChart(filtered);
    renderTrendChart();
    renderLegend(filtered);
    syncChartVisibility();
  }

  function getCategoryTotals(list) {
    const totals = {};
    for (const exp of list) {
      totals[exp.category] = (totals[exp.category] || 0) + exp.amount;
    }
    // sort desc
    return Object.entries(totals)
      .map(([cat, amount]) => ({ cat, amount, meta: getCategoryMeta(cat) }))
      .sort((a, b) => b.amount - a.amount);
  }

  function renderCategoryChart(filtered) {
    const canvas = document.getElementById('categoryChart');
    const ctx = canvas.getContext('2d');
    const data = getCategoryTotals(filtered);
    const hasData = data.length > 0 && data.some(d => d.amount > 0);

    const labels = data.map(d => d.meta.label);
    const values = data.map(d => round2(d.amount));
    const colors = data.map(d => d.meta.color);

    if (categoryChart) {
      categoryChart.data.labels = labels;
      categoryChart.data.datasets[0].data = values;
      categoryChart.data.datasets[0].backgroundColor = colors;
      categoryChart.update();
    } else {
      categoryChart = new Chart(ctx, {
        type: 'doughnut',
        data: {
          labels,
          datasets: [{
            data: values,
            backgroundColor: colors,
            borderColor: '#ffffff',
            borderWidth: 3,
            hoverBorderWidth: 2,
            hoverOffset: 6,
            spacing: 2,
            borderRadius: 4
          }]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          cutout: '68%',
          animation: { duration: 300 },
          plugins: {
            legend: { display: false },
            tooltip: {
              backgroundColor: '#1f2d3f',
              padding: 10,
              cornerRadius: 8,
              displayColors: true,
              callbacks: {
                label: function (context) {
                  const value = context.parsed || 0;
                  const total = context.dataset.data.reduce((a, b) => a + b, 0) || 1;
                  const pct = Math.round((value / total) * 100);
                  return ` ${formatCurrencyPrecise(value)} (${pct}%)`;
                }
              }
            }
          }
        }
      });
    }

    // toggle empty state per chart type
    if (activeChart === 'category') {
      chartEmpty.classList.toggle('show', !hasData);
      canvas.style.visibility = hasData ? 'visible' : 'hidden';
    }
  }

  function renderTrendChart() {
    const canvas = document.getElementById('trendChart');
    const ctx = canvas.getContext('2d');

    // last 6 months including current
    const months = [];
    const now = new Date();
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const key = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0');
      months.push(key);
    }
    const totals = months.map(m => round2(getMonthTotal(m)));
    const hasData = totals.some(v => v > 0);
    const labels = months.map(shortMonthLabel);

    if (trendChart) {
      trendChart.data.labels = labels;
      trendChart.data.datasets[0].data = totals;
      trendChart.update();
    } else {
      trendChart = new Chart(ctx, {
        type: 'bar',
        data: {
          labels,
          datasets: [{
            label: 'Monthly spending',
            data: totals,
            backgroundColor: 'rgba(31, 143, 120, 0.75)',
            hoverBackgroundColor: 'rgba(31, 143, 120, 0.95)',
            borderRadius: 6,
            borderSkipped: false,
            maxBarThickness: 52
          }]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          animation: { duration: 300 },
          plugins: {
            legend: { display: false },
            tooltip: {
              backgroundColor: '#1f2d3f',
              padding: 10,
              cornerRadius: 8,
              callbacks: {
                label: function (context) {
                  return ` ${formatCurrencyPrecise(context.parsed.y || 0)}`;
                }
              }
            }
          },
          scales: {
            x: {
              grid: { display: false },
              border: { display: false },
              ticks: { color: '#6a7a8f', font: { size: 12 } }
            },
            y: {
              beginAtZero: true,
              grid: { color: '#edf1f5', drawBorder: false },
              border: { display: false },
              ticks: {
                color: '#7a889a',
                font: { size: 12 },
                callback: function (value) {
                  if (value >= 100000) return '₹' + (value / 100000).toFixed(1) + 'L';
                  if (value >= 1000) return '₹' + (value / 1000).toFixed(1) + 'k';
                  return '₹' + value;
                }
              }
            }
          }
        }
      });
    }

    if (activeChart === 'trend') {
      chartEmpty.classList.toggle('show', !hasData);
      canvas.style.visibility = hasData ? 'visible' : 'hidden';
    }
  }

  function renderLegend(filtered) {
    categoryLegend.innerHTML = '';
    if (activeChart !== 'category') {
      categoryLegend.style.display = 'none';
      return;
    }
    categoryLegend.style.display = 'flex';
    const data = getCategoryTotals(filtered);
    const total = data.reduce((s, d) => s + d.amount, 0) || 1;
    for (const d of data) {
      const pct = Math.round((d.amount / total) * 100);
      const item = document.createElement('span');
      item.className = 'legend-item';
      item.innerHTML = `<span class="legend-dot" style="background:${d.meta.color}"></span><span>${escapeHTML(d.meta.label)}</span><span class="legend-val">${pct}%</span>`;
      categoryLegend.appendChild(item);
    }
  }

  function syncChartVisibility() {
    const catCanvas = document.getElementById('categoryChart');
    const trendCanvas = document.getElementById('trendChart');
    const catHas = getCategoryTotals(getFilteredExpenses()).length > 0;
    const trendHas = [0,1,2,3,4,5].some(i => {
      const d = new Date(); d.setMonth(d.getMonth() - i);
      const k = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0');
      return getMonthTotal(k) > 0;
    });

    if (activeChart === 'category') {
      catCanvas.style.display = 'block';
      trendCanvas.style.display = 'none';
      chartEmpty.classList.toggle('show', !catHas);
      catCanvas.style.visibility = catHas ? 'visible' : 'hidden';
    } else {
      catCanvas.style.display = 'none';
      trendCanvas.style.display = 'block';
      chartEmpty.classList.toggle('show', !trendHas);
      trendCanvas.style.visibility = trendHas ? 'visible' : 'hidden';
    }
    renderLegend(getFilteredExpenses());
  }
  // -------------------- Month filter options --------------------
  function syncMonthFilterOptions() {
    const months = new Set(expenses.map(e => monthKey(e.date)).filter(Boolean));
    // Ensure current month is available for convenience? No, only months with data.
    const sorted = Array.from(months).sort((a, b) => b.localeCompare(a));
    const current = filterMonth.value;

    // Rebuild options, preserve selection
    filterMonth.innerHTML = '<option value="all">All months</option>';
    for (const m of sorted) {
      const opt = document.createElement('option');
      opt.value = m;
      opt.textContent = monthLabel(m);
      filterMonth.appendChild(opt);
    }
    // Restore selection if still present
    if (current !== 'all' && sorted.includes(current)) {
      filterMonth.value = current;
    } else {
      filterMonth.value = 'all';
    }
  }

  // -------------------- Form handling --------------------
  function getFormData() {
    return {
      id: expenseIdInput.value.trim(),
      description: descriptionInput.value.trim(),
      amount: amountInput.value.trim(),
      date: dateInput.value,
      category: categoryInput.value,
      payment: paymentInput.value,
      notes: notesInput.value.trim()
    };
  }

  function validate(data) {
    if (!data.description) return { ok: false, msg: 'Please enter a description.', field: descriptionInput };
    if (data.description.length < 2) return { ok: false, msg: 'Description is too short.', field: descriptionInput };
    if (data.amount === '' || data.amount === null) return { ok: false, msg: 'Please enter an amount.', field: amountInput };
    const amountNum = Number(data.amount);
    if (!Number.isFinite(amountNum) || amountNum <= 0) return { ok: false, msg: 'Amount must be greater than 0.', field: amountInput };
    if (amountNum > 100000000) return { ok: false, msg: 'Amount looks too large. Please check.', field: amountInput };
    if (!data.date) return { ok: false, msg: 'Please select a date.', field: dateInput };
    if (!/^\d{4}-\d{2}-\d{2}$/.test(data.date)) return { ok: false, msg: 'Please enter a valid date.', field: dateInput };
    if (!CATEGORIES[data.category]) return { ok: false, msg: 'Please select a valid category.', field: categoryInput };
    return { ok: true, amountNum };
  }

  function clearFormError() {
    formError.textContent = '';
    [descriptionInput, amountInput, dateInput, categoryInput].forEach(el => el.classList.remove('input-error'));
  }

  function showFormError(msg, field) {
    formError.textContent = msg;
    if (field) {
      field.classList.add('input-error');
      field.focus({ preventScroll: false });
    }
  }

  function resetForm() {
    form.reset();
    expenseIdInput.value = '';
    dateInput.value = todayISO();
    clearFormError();
    formTitle.textContent = 'Add expense';
    submitBtn.innerHTML = '<span>Add expense</span>';
    resetFormBtn.style.display = 'none';
  }

  function startEdit(id) {
    const exp = expenses.find(e => e.id === id);
    if (!exp) return;
    expenseIdInput.value = exp.id;
    descriptionInput.value = exp.description;
    amountInput.value = exp.amount;
    dateInput.value = exp.date;
    categoryInput.value = exp.category;
    paymentInput.value = exp.payment || 'UPI';
    notesInput.value = exp.notes || '';
    clearFormError();
    formTitle.textContent = 'Edit expense';
    submitBtn.innerHTML = '<span>Update expense</span>';
    resetFormBtn.style.display = 'inline-flex';
    // scroll form into view on small screens
    document.querySelector('.panel-form').scrollIntoView({ behavior: 'smooth', block: 'start' });
    descriptionInput.focus({ preventScroll: true });
  }

  function handleSubmit(e) {
    e.preventDefault();
    clearFormError();
    const data = getFormData();
    const v = validate(data);
    if (!v.ok) {
      showFormError(v.msg, v.field);
      return;
    }

    if (data.id) {
      // update
      const idx = expenses.findIndex(x => x.id === data.id);
      if (idx === -1) {
        showFormError('This expense no longer exists. Please add it again.');
        resetForm();
        return;
      }
      expenses[idx] = {
        ...expenses[idx],
        description: data.description,
        amount: round2(v.amountNum),
        date: data.date,
        category: data.category,
        payment: data.payment,
        notes: data.notes
      };
      saveExpenses();
      render();
      resetForm();
      showToast('Expense updated.');
    } else {
      // create
      const expense = {
        id: uid(),
        description: data.description,
        amount: round2(v.amountNum),
        date: data.date,
        category: data.category,
        payment: data.payment,
        notes: data.notes,
        createdAt: new Date().toISOString()
      };
      expenses.push(expense);
      saveExpenses();
      render();
      resetForm();
      showToast('Expense added.');
    }
  }

  function handleDelete(id) {
    const exp = expenses.find(e => e.id === id);
    if (!exp) return;
    const ok = window.confirm(`Delete "${exp.description}" (${formatCurrencyPrecise(exp.amount)})? This cannot be undone.`);
    if (!ok) return;
    expenses = expenses.filter(e => e.id !== id);
    saveExpenses();
    // if we were editing this one, reset form
    if (expenseIdInput.value === id) resetForm();
    render();
    showToast('Expense deleted.');
  }
  // -------------------- Budget --------------------
  function toggleBudgetEditor() {
    const isOpen = budgetSetRow.style.display !== 'none';
    if (isOpen) {
      budgetSetRow.style.display = 'none';
      return;
    }
    budgetInput.value = String(monthlyBudget);
    budgetSetRow.style.display = 'flex';
    budgetInput.focus();
    budgetInput.select();
  }

  function handleSaveBudget() {
    const raw = budgetInput.value.trim();
    const n = Number(raw);
    if (!Number.isFinite(n) || n <= 0) {
      showToast('Enter a valid budget amount.', 'error');
      budgetInput.focus();
      return;
    }
    if (n > 100000000) {
      showToast('Budget amount is too large.', 'error');
      return;
    }
    monthlyBudget = round2(n);
    saveBudget();
    budgetSetRow.style.display = 'none';
    renderBudget();
    renderInsights();
    showToast('Monthly budget saved.');
  }

  // -------------------- CSV Export / Import --------------------
  function exportCSV() {
    const list = getFilteredExpenses();
    if (list.length === 0) {
      showToast('No expenses to export.', 'error');
      return;
    }
    const header = ['Date', 'Description', 'Category', 'Payment Method', 'Amount (INR)', 'Notes'];
    const rows = list.map(e => [
      e.date,
      e.description,
      getCategoryMeta(e.category).label,
      e.payment || '',
      e.amount.toFixed(2),
      e.notes || ''
    ]);
    const csv = [header, ...rows].map(cols => cols.map(csvCell).join(',')).join('\r\n');
    const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const stamp = todayISO();
    a.href = url;
    a.download = `spendsense-expenses-${stamp}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    showToast('CSV exported.');
  }

  function csvCell(value) {
    const s = String(value ?? '');
    if (/[",\n\r]/.test(s)) return '"' + s.replace(/"/g, '""') + '"';
    return s;
  }

  function handleImportFile(event) {
    const file = event.target.files && event.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = function (e) {
      try {
        const text = String(e.target.result || '');
        const imported = parseCSV(text);
        if (imported.length === 0) {
          showToast('No valid rows found in CSV.', 'error');
          return;
        }
        const ok = window.confirm(`Import ${imported.length} expense(s) from "${file.name}"? They will be added to your existing data.`);
        if (!ok) return;
        expenses.push(...imported);
        saveExpenses();
        render();
        showToast(`${imported.length} expense(s) imported.`);
      } catch (err) {
        console.error(err);
        showToast('Could not import CSV. Check the file format.', 'error');
      } finally {
        importInput.value = '';
      }
    };
    reader.onerror = function () {
      showToast('Could not read the file.', 'error');
      importInput.value = '';
    };
    reader.readAsText(file);
  }

  function parseCSV(text) {
    // Simple CSV parser (handles quoted fields, commas, newlines in quotes)
    const rows = [];
    let row = [];
    let cell = '';
    let inQuotes = false;

    // Strip BOM
    const src = text.replace(/^\uFEFF/, '');
    for (let i = 0; i < src.length; i++) {
      const ch = src[i];
      const next = src[i + 1];
      if (inQuotes) {
        if (ch === '"' && next === '"') { cell += '"'; i++; }
        else if (ch === '"') { inQuotes = false; }
        else { cell += ch; }
      } else {
        if (ch === '"') { inQuotes = true; }
        else if (ch === ',') { row.push(cell); cell = ''; }
        else if (ch === '\n') { row.push(cell); rows.push(row); row = []; cell = ''; }
        else if (ch === '\r') { /* ignore, handle on \n */ }
        else { cell += ch; }
      }
    }
    // last cell
    if (cell.length > 0 || row.length > 0) { row.push(cell); rows.push(row); }

    if (rows.length < 2) return [];

    // Map headers
    const headers = rows[0].map(h => h.trim().toLowerCase());
    const idx = (nameParts) => headers.findIndex(h => nameParts.some(p => h.includes(p)));
    const iDate = idx(['date']);
    const iDesc = idx(['description', 'desc', 'title', 'note']);
    const iCat = idx(['category', 'type']);
    const iPay = idx(['payment', 'method']);
    const iAmt = idx(['amount', 'amt', 'price', 'value']);
    const iNotes = idx(['notes', 'remark', 'comment']);

    // If we can't find required columns, try positional fallback
    const usePositional = (iDate === -1 || iDesc === -1 || iAmt === -1);

    const out = [];
    for (let r = 1; r < rows.length; r++) {
      const cols = rows[r];
      if (!cols || cols.every(c => String(c).trim() === '')) continue;

      let date, description, category, payment, amount, notes;
      if (usePositional) {
        // Expect: Date, Description, Category, Payment, Amount, Notes
        date = (cols[0] || '').trim();
        description = (cols[1] || '').trim();
        category = (cols[2] || '').trim();
        payment = (cols[3] || '').trim();
        amount = (cols[4] || '').trim();
        notes = (cols[5] || '').trim();
      } else {
        date = (cols[iDate] || '').trim();
        description = (cols[iDesc] || '').trim();
        category = iCat >= 0 ? (cols[iCat] || '').trim() : 'Other';
        payment = iPay >= 0 ? (cols[iPay] || '').trim() : 'Other';
        amount = (cols[iAmt] || '').trim();
        notes = iNotes >= 0 ? (cols[iNotes] || '').trim() : '';
      }

      // Clean amount
      amount = amount.replace(/[₹,\s]/g, '');
      const amountNum = Number(amount);
      if (!description || !Number.isFinite(amountNum) || amountNum <= 0) continue;

      // Normalize date (accept YYYY-MM-DD or DD/MM/YYYY or DD-MM-YYYY)
      const normDate = normalizeDate(date);
      if (!normDate) continue;

      // Map category label to key
      const catKey = resolveCategory(category);

      out.push({
        id: uid(),
        description: description.slice(0, 80),
        amount: round2(amountNum),
        date: normDate,
        category: catKey,
        payment: (payment || 'Other').slice(0, 30),
        notes: (notes || '').slice(0, 120),
        createdAt: new Date().toISOString()
      });
    }
    return out;
  }

  function normalizeDate(input) {
    if (!input) return null;
    const s = String(input).trim();
    // YYYY-MM-DD
    if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s;
    // DD/MM/YYYY or DD-MM-YYYY
    const m = s.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})$/);
    if (m) {
      const dd = m[1].padStart(2, '0');
      const mm = m[2].padStart(2, '0');
      const yyyy = m[3];
      return `${yyyy}-${mm}-${dd}`;
    }
    // Try Date parse as last resort
    const d = new Date(s);
    if (!Number.isNaN(d.getTime())) {
      const local = new Date(d.getTime() - d.getTimezoneOffset() * 60000);
      return local.toISOString().slice(0, 10);
    }
    return null;
  }

  function resolveCategory(input) {
    if (!input) return 'Other';
    const s = input.trim().toLowerCase();
    for (const [key, meta] of Object.entries(CATEGORIES)) {
      if (key.toLowerCase() === s) return key;
      if (meta.label.toLowerCase() === s) return key;
    }
    // fuzzy contains
    if (s.includes('food') || s.includes('dining') || s.includes('grocer')) return 'Food';
    if (s.includes('transport') || s.includes('travel') || s.includes('uber') || s.includes('fuel')) return 'Transport';
    if (s.includes('shop')) return 'Shopping';
    if (s.includes('bill') || s.includes('util') || s.includes('rent') || s.includes('electric')) return 'Bills';
    if (s.includes('health') || s.includes('med') || s.includes('doctor')) return 'Health';
    if (s.includes('entertain') || s.includes('movie') || s.includes('fun')) return 'Entertainment';
    if (s.includes('educat') || s.includes('course') || s.includes('book')) return 'Education';
    return 'Other';
  }
  // -------------------- Sample data --------------------
  function loadSampleData() {
    if (expenses.length > 0) {
      const ok = window.confirm('This will replace your current expenses with sample data. Continue?');
      if (!ok) return;
    }
    const base = new Date();
    const y = base.getFullYear();
    const m = base.getMonth(); // 0-indexed
    const mk = (monthOffset, day) => {
      const d = new Date(y, m + monthOffset, day);
      const local = new Date(d.getTime() - d.getTimezoneOffset() * 60000);
      return local.toISOString().slice(0, 10);
    };

    expenses = [
      { id: uid(), description: 'Lunch at office canteen', amount: 180, date: mk(0, 2),  category: 'Food',          payment: 'UPI',  notes: 'Weekday lunch', createdAt: new Date().toISOString() },
      { id: uid(), description: 'Metro card recharge',     amount: 500, date: mk(0, 3),  category: 'Transport',     payment: 'UPI',  notes: 'Monthly top-up', createdAt: new Date().toISOString() },
      { id: uid(), description: 'Groceries & essentials',  amount: 860, date: mk(0, 5),  category: 'Food',          payment: 'UPI',  notes: 'Vegetables and staples', createdAt: new Date().toISOString() },
      { id: uid(), description: 'Internet bill',           amount: 799, date: mk(0, 7),  category: 'Bills',         payment: 'UPI',  notes: 'Home WiFi plan', createdAt: new Date().toISOString() },
      { id: uid(), description: 'Online course subscription', amount: 1299, date: mk(0, 9), category: 'Education',  payment: 'Card', notes: 'Data analytics course', createdAt: new Date().toISOString() },
      { id: uid(), description: 'Coffee with friends',     amount: 320, date: mk(0, 12), category: 'Food',          payment: 'UPI',  notes: '', createdAt: new Date().toISOString() },
      { id: uid(), description: 'Medicine',                amount: 450, date: mk(0, 14), category: 'Health',        payment: 'Cash', notes: 'Pharmacy', createdAt: new Date().toISOString() },
      { id: uid(), description: 'Movie ticket',            amount: 350, date: mk(0, 15), category: 'Entertainment', payment: 'UPI',  notes: 'Weekend', createdAt: new Date().toISOString() },
      { id: uid(), description: 'T-shirt',                 amount: 999, date: mk(0, 18), category: 'Shopping',      payment: 'Card', notes: '', createdAt: new Date().toISOString() },
      { id: uid(), description: 'Auto rickshaw',           amount: 120, date: mk(0, 20), category: 'Transport',     payment: 'Cash', notes: 'Office commute', createdAt: new Date().toISOString() },
      { id: uid(), description: 'Snacks & tea',            amount: 95,  date: mk(0, 22), category: 'Food',          payment: 'UPI',  notes: '', createdAt: new Date().toISOString() },

      // Previous month
      { id: uid(), description: 'Electricity bill',        amount: 1350, date: mk(-1, 6), category: 'Bills',        payment: 'Net Banking', notes: 'Monthly bill', createdAt: new Date().toISOString() },
      { id: uid(), description: 'Groceries',               amount: 1200, date: mk(-1, 10), category: 'Food',        payment: 'UPI',  notes: '', createdAt: new Date().toISOString() },
      { id: uid(), description: 'Bus pass',                amount: 600,  date: mk(-1, 2), category: 'Transport',    payment: 'UPI',  notes: '', createdAt: new Date().toISOString() },
      { id: uid(), description: 'Dinner out',              amount: 750,  date: mk(-1, 18), category: 'Food',        payment: 'Card', notes: 'Weekend dinner', createdAt: new Date().toISOString() },
      { id: uid(), description: 'Headphones',              amount: 1899, date: mk(-1, 24), category: 'Shopping',    payment: 'Card', notes: 'Work from home', createdAt: new Date().toISOString() }
    ];

    saveExpenses();
    // set a sensible default budget for demo
    if (!localStorage.getItem(BUDGET_KEY)) {
      monthlyBudget = 10000;
      saveBudget();
    }
    render();
    showToast('Sample data loaded.');
  }

  // -------------------- Events --------------------
  function bindEvents() {
    form.addEventListener('submit', handleSubmit);
    resetFormBtn.addEventListener('click', resetForm);

    tbody.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-action]');
      if (!btn) return;
      const id = btn.getAttribute('data-id');
      const action = btn.getAttribute('data-action');
      if (action === 'edit') startEdit(id);
      if (action === 'delete') handleDelete(id);
    });

    // Filters
    const onFilterChange = () => render();
    searchInput.addEventListener('input', debounce(onFilterChange, 180));
    filterMonth.addEventListener('change', onFilterChange);
    filterCategory.addEventListener('change', onFilterChange);
    sortBy.addEventListener('change', onFilterChange);

    // Budget
    editBudgetBtn.addEventListener('click', toggleBudgetEditor);
    saveBudgetBtn.addEventListener('click', handleSaveBudget);
    budgetInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') { e.preventDefault(); handleSaveBudget(); }
      if (e.key === 'Escape') { budgetSetRow.style.display = 'none'; }
    });

    // Export / Import / Sample
    exportBtn.addEventListener('click', exportCSV);
    importInput.addEventListener('change', handleImportFile);
    sampleBtn.addEventListener('click', loadSampleData);

    // Chart tabs
    document.querySelectorAll('.tab-btn[data-chart]').forEach(btn => {
      btn.addEventListener('click', () => {
        const chart = btn.getAttribute('data-chart');
        if (chart !== 'category' && chart !== 'trend') return;
        activeChart = chart;
        document.querySelectorAll('.tab-btn[data-chart]').forEach(b => {
          const isActive = b.getAttribute('data-chart') === activeChart;
          b.classList.toggle('active', isActive);
          b.setAttribute('aria-selected', String(isActive));
        });
        syncChartVisibility();
        // also update legend and empty state for active chart
        renderCharts(getFilteredExpenses());
      });
    });
  }

  // -------------------- Init --------------------
  function init() {
    // Set today's date
    todayLabel.textContent = new Date().toLocaleDateString('en-IN', {
      weekday: 'short', day: '2-digit', month: 'long', year: 'numeric'
    });
    dateInput.value = todayISO();

    // Default budget in input
    budgetInput.value = String(monthlyBudget);

    bindEvents();
    render();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

})();
