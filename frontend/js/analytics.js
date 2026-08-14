// =============================================
// StudentsHelper — analytics.js (Chart.js)
// =============================================
// Loaded only on analytics.html — Chart.js CDN must be loaded first

const CATEGORY_COLORS = [
    '#6366f1','#3b82f6','#22c55e','#f59e0b',
    '#ef4444','#8b5cf6','#14b8a6','#f97316'
];

async function initAnalytics() {
    const { data: { user } } = await window.sb.auth.getUser();
    if (!user) { window.location.href = 'login.html'; return; }

    // Show admin notice if admin
    if (user.user_metadata?.is_admin) {
        const n = document.getElementById('admin-note');
        if (n) n.style.display = 'block';
    }

    // Load all charts in parallel
    await Promise.all([
        renderRequestsTrend(),
        renderCategoryChart(),
        renderHelperLeaderboard(),
        renderPlatformSummary()
    ]);
}

// ── Line Chart: Requests over last 14 days ──
async function renderRequestsTrend() {
    const ctx = document.getElementById('requests-trend-chart');
    if (!ctx) return;

    const { data, error } = await window.sb
        .from('requests')
        .select('created_at')
        .order('created_at', { ascending: true });

    if (error || !data) return;

    // Group by day (last 14 days)
    const labels = [];
    const counts = [];
    for (let i = 13; i >= 0; i--) {
        const d = new Date();
        d.setDate(d.getDate() - i);
        const dayStr = d.toLocaleDateString('en-GB', { month: 'short', day: 'numeric' });
        const dayKey = d.toISOString().slice(0, 10);
        labels.push(dayStr);
        counts.push(data.filter(r => r.created_at.slice(0, 10) === dayKey).length);
    }

    const gradient = ctx.getContext('2d').createLinearGradient(0, 0, 0, 300);
    gradient.addColorStop(0, 'rgba(99, 102, 241, 0.4)');
    gradient.addColorStop(1, 'rgba(99, 102, 241, 0)');

    new Chart(ctx, {
        type: 'line',
        data: {
            labels,
            datasets: [{
                label: 'Requests Posted',
                data: counts,
                borderColor: '#6366f1',
                backgroundColor: gradient,
                borderWidth: 3,
                pointBackgroundColor: '#6366f1',
                pointRadius: 5,
                pointHoverRadius: 8,
                fill: true,
                tension: 0.4
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: { display: false },
                tooltip: {
                    callbacks: {
                        label: ctx => ` ${ctx.parsed.y} request${ctx.parsed.y !== 1 ? 's' : ''}`
                    }
                }
            },
            scales: {
                x: { grid: { display: false }, ticks: { color: '#64748b' } },
                y: {
                    beginAtZero: true,
                    ticks: { precision: 0, color: '#64748b' },
                    grid: { color: '#f1f5f9' }
                }
            }
        }
    });
}

// ── Doughnut Chart: Category breakdown ──────
async function renderCategoryChart() {
    const ctx = document.getElementById('category-chart');
    if (!ctx) return;

    const { data, error } = await window.sb
        .from('requests')
        .select('type');

    if (error || !data || data.length === 0) return;

    const counts = {};
    data.forEach(r => { counts[r.type] = (counts[r.type] || 0) + 1; });

    const labels  = Object.keys(counts);
    const values  = Object.values(counts);
    const colors  = labels.map((_, i) => CATEGORY_COLORS[i % CATEGORY_COLORS.length]);

    new Chart(ctx, {
        type: 'doughnut',
        data: {
            labels,
            datasets: [{
                data: values,
                backgroundColor: colors,
                borderWidth: 3,
                borderColor: '#fff',
                hoverOffset: 10
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            cutout: '65%',
            plugins: {
                legend: {
                    position: 'bottom',
                    labels: {
                        padding: 16,
                        font: { size: 13 },
                        color: '#334155',
                        usePointStyle: true
                    }
                },
                tooltip: {
                    callbacks: {
                        label: ctx => ` ${ctx.label}: ${ctx.parsed} request${ctx.parsed !== 1 ? 's' : ''}`
                    }
                }
            }
        }
    });
}

// ── Bar Chart: Top 5 Helpers ─────────────────
async function renderHelperLeaderboard() {
    const ctx = document.getElementById('helper-leaderboard-chart');
    if (!ctx) return;

    const { data, error } = await window.sb
        .from('acceptances')
        .select('helper_name');

    if (error || !data || data.length === 0) return;

    const counts = {};
    data.forEach(a => {
        const name = a.helper_name || 'Anonymous';
        counts[name] = (counts[name] || 0) + 1;
    });

    const sorted = Object.entries(counts).sort((a, b) => b[1] - a[1]).slice(0, 7);
    const labels = sorted.map(e => e[0]);
    const values = sorted.map(e => e[1]);

    new Chart(ctx, {
        type: 'bar',
        data: {
            labels,
            datasets: [{
                label: 'Students Helped',
                data: values,
                backgroundColor: labels.map((_, i) => CATEGORY_COLORS[i % CATEGORY_COLORS.length]),
                borderRadius: 10,
                borderSkipped: false
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: { display: false },
                tooltip: {
                    callbacks: {
                        label: ctx => ` Helped ${ctx.parsed.y} student${ctx.parsed.y !== 1 ? 's' : ''}`
                    }
                }
            },
            scales: {
                x: { grid: { display: false }, ticks: { color: '#64748b' } },
                y: {
                    beginAtZero: true,
                    ticks: { precision: 0, color: '#64748b' },
                    grid: { color: '#f1f5f9' }
                }
            }
        }
    });
}

// ── Platform summary counters ────────────────
async function renderPlatformSummary() {
    const [
        { count: totalReqs },
        { count: acceptedReqs },
        { count: pendingReqs },
        { count: msgCount }
    ] = await Promise.all([
        window.sb.from('requests').select('*', { count: 'exact', head: true }),
        window.sb.from('requests').select('*', { count: 'exact', head: true }).eq('status', 'Accepted'),
        window.sb.from('requests').select('*', { count: 'exact', head: true }).eq('status', 'Pending'),
        window.sb.from('messages').select('*', { count: 'exact', head: true }).catch(() => ({ count: 0 }))
    ]);

    const set = (id, val) => { const el = document.getElementById(id); if (el) el.textContent = val ?? 0; };
    set('analytics-total-requests', totalReqs);
    set('analytics-accepted', acceptedReqs);
    set('analytics-pending', pendingReqs);
    set('analytics-messages', msgCount);

    // Success rate
    const rateEl = document.getElementById('analytics-success-rate');
    if (rateEl && totalReqs > 0) {
        rateEl.textContent = Math.round((acceptedReqs / totalReqs) * 100) + '%';
    }
}

// Auto-init when DOM is ready
window.addEventListener('DOMContentLoaded', initAnalytics);
