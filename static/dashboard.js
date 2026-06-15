/* ============================================================
   Sales Analytics Dashboard — Frontend Logic
   ============================================================
   Fetches data from Flask API, renders Chart.js charts,
   animates KPI counters, and handles filter interactions.
   ============================================================ */

// ---- Chart colour palettes ----
const PALETTE = {
    blue:    'rgba(79, 140, 255, ##)',
    purple:  'rgba(168, 85, 247, ##)',
    cyan:    'rgba(34, 211, 238, ##)',
    green:   'rgba(52, 211, 153, ##)',
    orange:  'rgba(251, 146, 60, ##)',
    pink:    'rgba(244, 114, 182, ##)',
    red:     'rgba(248, 113, 113, ##)',
};

function c(color, opacity = 1) {
    return color.replace('##', opacity);
}

const CATEGORY_COLORS = [
    PALETTE.blue, PALETTE.cyan, PALETTE.purple, PALETTE.green, PALETTE.orange,
];

const REGION_COLORS = [
    PALETTE.blue, PALETTE.green, PALETTE.orange, PALETTE.pink,
];

// ---- Chart.js defaults ----
Chart.defaults.color = 'rgba(240,240,245,0.65)';
Chart.defaults.font.family = "'Inter', sans-serif";
Chart.defaults.font.size = 12;
Chart.defaults.plugins.legend.labels.padding = 16;
Chart.defaults.plugins.legend.labels.usePointStyle = true;
Chart.defaults.plugins.legend.labels.pointStyleWidth = 10;
Chart.defaults.plugins.tooltip.backgroundColor = 'rgba(15, 22, 41, 0.92)';
Chart.defaults.plugins.tooltip.borderColor = 'rgba(255,255,255,0.1)';
Chart.defaults.plugins.tooltip.borderWidth = 1;
Chart.defaults.plugins.tooltip.padding = 12;
Chart.defaults.plugins.tooltip.cornerRadius = 8;
Chart.defaults.plugins.tooltip.titleFont = { weight: '600', size: 13 };
Chart.defaults.plugins.tooltip.bodyFont = { size: 12 };
Chart.defaults.scale.grid = { color: 'rgba(255,255,255,0.05)' };
Chart.defaults.scale.border = { color: 'rgba(255,255,255,0.08)' };

// ---- State ----
let charts = {};

// ---- Utilities ----
function formatCurrency(val) {
    if (val >= 1_000_000) return '$' + (val / 1_000_000).toFixed(1) + 'M';
    if (val >= 1_000) return '$' + (val / 1_000).toFixed(1) + 'K';
    return '$' + val.toFixed(0);
}

function formatNumber(val) {
    return val.toLocaleString('en-US');
}

function animateCounter(el, target, prefix = '', suffix = '', duration = 1200) {
    const start = 0;
    const startTime = performance.now();

    function update(currentTime) {
        const elapsed = currentTime - startTime;
        const progress = Math.min(elapsed / duration, 1);
        // Ease-out cubic
        const eased = 1 - Math.pow(1 - progress, 3);
        const current = start + (target - start) * eased;

        if (target >= 1_000_000) {
            el.textContent = prefix + (current / 1_000_000).toFixed(1) + 'M' + suffix;
        } else if (target >= 1_000) {
            el.textContent = prefix + (current / 1_000).toFixed(1) + 'K' + suffix;
        } else if (Number.isInteger(target)) {
            el.textContent = prefix + Math.round(current).toLocaleString('en-US') + suffix;
        } else {
            el.textContent = prefix + current.toFixed(1) + suffix;
        }

        if (progress < 1) requestAnimationFrame(update);
    }

    requestAnimationFrame(update);
}

function getFilterParams() {
    const year = document.getElementById('filter-year')?.value || 'All';
    const region = document.getElementById('filter-region')?.value || 'All';
    const category = document.getElementById('filter-category')?.value || 'All';
    return `?year=${year}&region=${region}&category=${category}`;
}

async function fetchJSON(endpoint) {
    const params = getFilterParams();
    const res = await fetch(`/api/${endpoint}${params}`);
    return res.json();
}

// ---- KPI Update ----
async function updateKPIs() {
    const data = await fetchJSON('summary');
    animateCounter(document.getElementById('kpi-revenue'), data.total_revenue, '$');
    animateCounter(document.getElementById('kpi-profit'), data.total_profit, '$');
    animateCounter(document.getElementById('kpi-orders'), data.total_orders);
    animateCounter(document.getElementById('kpi-avg'), data.avg_order_value, '$');

    document.getElementById('kpi-margin').textContent = data.profit_margin + '% margin';
    document.getElementById('kpi-units').textContent = formatNumber(data.total_units) + ' units sold';
}

// ---- Chart Creators ----
function createTrendChart(data) {
    const ctx = document.getElementById('chart-trend').getContext('2d');

    if (charts.trend) charts.trend.destroy();

    // Gradient fills
    const revenueGrad = ctx.createLinearGradient(0, 0, 0, 320);
    revenueGrad.addColorStop(0, c(PALETTE.blue, 0.25));
    revenueGrad.addColorStop(1, c(PALETTE.blue, 0.0));

    const profitGrad = ctx.createLinearGradient(0, 0, 0, 320);
    profitGrad.addColorStop(0, c(PALETTE.green, 0.2));
    profitGrad.addColorStop(1, c(PALETTE.green, 0.0));

    charts.trend = new Chart(ctx, {
        type: 'line',
        data: {
            labels: data.labels,
            datasets: [
                {
                    label: 'Revenue',
                    data: data.revenue,
                    borderColor: c(PALETTE.blue, 1),
                    backgroundColor: revenueGrad,
                    borderWidth: 2.5,
                    fill: true,
                    tension: 0.4,
                    pointRadius: 0,
                    pointHoverRadius: 6,
                    pointHoverBackgroundColor: c(PALETTE.blue, 1),
                    pointHoverBorderColor: '#fff',
                    pointHoverBorderWidth: 2,
                },
                {
                    label: 'Profit',
                    data: data.profit,
                    borderColor: c(PALETTE.green, 1),
                    backgroundColor: profitGrad,
                    borderWidth: 2,
                    fill: true,
                    tension: 0.4,
                    pointRadius: 0,
                    pointHoverRadius: 5,
                    pointHoverBackgroundColor: c(PALETTE.green, 1),
                    pointHoverBorderColor: '#fff',
                    pointHoverBorderWidth: 2,
                },
            ],
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            interaction: { mode: 'index', intersect: false },
            plugins: {
                tooltip: {
                    callbacks: {
                        label: ctx => `${ctx.dataset.label}: ${formatCurrency(ctx.parsed.y)}`,
                    },
                },
            },
            scales: {
                x: { ticks: { maxTicksLimit: 12, font: { size: 11 } } },
                y: {
                    ticks: {
                        callback: v => formatCurrency(v),
                        font: { size: 11 },
                    },
                },
            },
        },
    });
}

function createCategoryChart(data) {
    const ctx = document.getElementById('chart-category').getContext('2d');
    if (charts.category) charts.category.destroy();

    charts.category = new Chart(ctx, {
        type: 'doughnut',
        data: {
            labels: data.labels,
            datasets: [{
                data: data.revenue,
                backgroundColor: CATEGORY_COLORS.map(col => c(col, 0.8)),
                borderColor: CATEGORY_COLORS.map(col => c(col, 1)),
                borderWidth: 2,
                hoverOffset: 8,
            }],
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            cutout: '62%',
            plugins: {
                legend: { position: 'right', labels: { font: { size: 12 } } },
                tooltip: {
                    callbacks: {
                        label: ctx => {
                            const total = ctx.dataset.data.reduce((a, b) => a + b, 0);
                            const pct = ((ctx.parsed / total) * 100).toFixed(1);
                            return `${ctx.label}: ${formatCurrency(ctx.parsed)} (${pct}%)`;
                        },
                    },
                },
            },
        },
    });
}

function createRegionChart(data) {
    const ctx = document.getElementById('chart-region').getContext('2d');
    if (charts.region) charts.region.destroy();

    charts.region = new Chart(ctx, {
        type: 'bar',
        data: {
            labels: data.labels,
            datasets: [
                {
                    label: 'Revenue',
                    data: data.revenue,
                    backgroundColor: REGION_COLORS.map(col => c(col, 0.7)),
                    borderColor: REGION_COLORS.map(col => c(col, 1)),
                    borderWidth: 1.5,
                    borderRadius: 6,
                    borderSkipped: false,
                },
                {
                    label: 'Profit',
                    data: data.profit,
                    backgroundColor: REGION_COLORS.map(col => c(col, 0.35)),
                    borderColor: REGION_COLORS.map(col => c(col, 0.7)),
                    borderWidth: 1,
                    borderRadius: 6,
                    borderSkipped: false,
                },
            ],
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                tooltip: {
                    callbacks: { label: ctx => `${ctx.dataset.label}: ${formatCurrency(ctx.parsed.y)}` },
                },
            },
            scales: {
                y: { ticks: { callback: v => formatCurrency(v) } },
            },
        },
    });
}

function createProductsChart(data) {
    const ctx = document.getElementById('chart-products').getContext('2d');
    if (charts.products) charts.products.destroy();

    // Build gradient colours based on rank
    const colors = data.revenue.map((_, i) => {
        const t = i / Math.max(data.revenue.length - 1, 1);
        return `rgba(${79 + t * 170}, ${140 - t * 40}, ${255 - t * 100}, 0.75)`;
    });

    charts.products = new Chart(ctx, {
        type: 'bar',
        data: {
            labels: data.labels,
            datasets: [{
                label: 'Revenue',
                data: data.revenue,
                backgroundColor: colors,
                borderColor: colors.map(c => c.replace('0.75', '1')),
                borderWidth: 1.5,
                borderRadius: 6,
                borderSkipped: false,
            }],
        },
        options: {
            indexAxis: 'y',
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: { display: false },
                tooltip: {
                    callbacks: {
                        label: ctx => {
                            const units = data.units[ctx.dataIndex];
                            return `${formatCurrency(ctx.parsed.x)}  |  ${formatNumber(units)} units`;
                        },
                    },
                },
            },
            scales: {
                x: { ticks: { callback: v => formatCurrency(v) } },
                y: { ticks: { font: { size: 11 } } },
            },
        },
    });
}

function createSalespersonChart(data) {
    const ctx = document.getElementById('chart-salesperson').getContext('2d');
    if (charts.salesperson) charts.salesperson.destroy();

    charts.salesperson = new Chart(ctx, {
        type: 'bar',
        data: {
            labels: data.labels,
            datasets: [
                {
                    label: 'Revenue',
                    data: data.revenue,
                    backgroundColor: c(PALETTE.purple, 0.65),
                    borderColor: c(PALETTE.purple, 1),
                    borderWidth: 1.5,
                    borderRadius: 6,
                    borderSkipped: false,
                },
                {
                    label: 'Profit',
                    data: data.profit,
                    backgroundColor: c(PALETTE.cyan, 0.5),
                    borderColor: c(PALETTE.cyan, 0.9),
                    borderWidth: 1,
                    borderRadius: 6,
                    borderSkipped: false,
                },
            ],
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                tooltip: {
                    callbacks: {
                        label: ctx => {
                            const idx = ctx.dataIndex;
                            if (ctx.dataset.label === 'Revenue') {
                                return `Revenue: ${formatCurrency(ctx.parsed.y)}  |  ${formatNumber(data.units[idx])} units`;
                            }
                            return `Profit: ${formatCurrency(ctx.parsed.y)}`;
                        },
                    },
                },
            },
            scales: {
                y: { ticks: { callback: v => formatCurrency(v) } },
            },
        },
    });
}

// ---- Main Data Fetch & Render ----
async function loadDashboard() {
    try {
        const [summary, monthly, category, region, products, salesperson] = await Promise.all([
            fetchJSON('summary'),
            fetchJSON('monthly-revenue'),
            fetchJSON('by-category'),
            fetchJSON('by-region'),
            fetchJSON('top-products'),
            fetchJSON('salesperson'),
        ]);

        // KPIs
        animateCounter(document.getElementById('kpi-revenue'), summary.total_revenue, '$');
        animateCounter(document.getElementById('kpi-profit'), summary.total_profit, '$');
        animateCounter(document.getElementById('kpi-orders'), summary.total_orders);
        animateCounter(document.getElementById('kpi-avg'), summary.avg_order_value, '$');
        document.getElementById('kpi-margin').textContent = summary.profit_margin + '% margin';
        document.getElementById('kpi-units').textContent = formatNumber(summary.total_units) + ' units sold';

        // Charts
        createTrendChart(monthly);
        createCategoryChart(category);
        createRegionChart(region);
        createProductsChart(products);
        createSalespersonChart(salesperson);

        // Hide loader
        document.getElementById('loading-overlay').classList.add('hidden');

    } catch (err) {
        console.error('Dashboard load error:', err);
    }
}

// ---- Filter Handlers ----
async function loadFilters() {
    const data = await fetchJSON('filters');
    populateSelect('filter-year', data.years);
    populateSelect('filter-region', data.regions);
    populateSelect('filter-category', data.categories);
}

function populateSelect(id, options) {
    const select = document.getElementById(id);
    if (!select) return;
    select.innerHTML = '';
    options.forEach(opt => {
        const el = document.createElement('option');
        el.value = opt;
        el.textContent = opt;
        select.appendChild(el);
    });
}

function onFilterChange() {
    loadDashboard();
}

// ---- Init ----
document.addEventListener('DOMContentLoaded', async () => {
    await loadFilters();
    await loadDashboard();

    document.getElementById('filter-year').addEventListener('change', onFilterChange);
    document.getElementById('filter-region').addEventListener('change', onFilterChange);
    document.getElementById('filter-category').addEventListener('change', onFilterChange);
});
