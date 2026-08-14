// =============================================
// StudentsHelper — ui.js (UI Enhancement System)
// Glassmorphism · Sidebar · Ripple · Animations
// Dark Mode · Filters · Spinners · Transitions
// =============================================

// ── 1. Page Entrance Animation ───────────────
function initPageTransition() {
    document.body.classList.add('page-ready');
    // Stagger-animate all cards on load
    const cards = document.querySelectorAll('.card, .stat-card, .action-card, .help-card, .request-card, .notification-card, .feed-item, .nearby-card, .analytics-stat-card, .chart-card');
    cards.forEach((card, i) => {
        card.style.animationDelay = `${i * 0.07}s`;
        card.classList.add('animate-in');
    });
}

// ── 2. Inject Sidebar ────────────────────────
async function injectSidebar(user) {
    if (document.getElementById('app-sidebar')) return; // already exists

    const userName = user?.user_metadata?.name || user?.email?.split('@')[0] || 'Student';
    const isAdmin  = user?.user_metadata?.is_admin;
    const isVerified = user?.user_metadata?.is_verified;
    const currentPage = window.location.pathname.split('/').pop() || 'index.html';

    const navItems = [
        { href: 'dashboard.html',     icon: '🏠', label: 'Dashboard' },
        { href: 'view-requests.html', icon: '👀', label: 'Browse Requests' },
        { href: 'my-requests.html',   icon: '📂', label: 'My Requests' },
        { href: 'help-others.html',   icon: '🤝', label: 'Help Others' },
        { href: 'request-help.html',  icon: '📘', label: 'Request Help' },
        { href: 'notifications.html', icon: '🔔', label: 'Notifications' },
        { href: 'analytics.html',     icon: '📊', label: 'Analytics' },
        { href: 'map.html',           icon: '🗺️', label: 'Map View' },
        { href: 'profile.html',       icon: '👤', label: 'Profile' },
        { href: 'settings.html',      icon: '⚙️', label: 'Settings' },
        isAdmin ? { href: 'admin.html', icon: '🛡️', label: 'Admin Panel', cls: 'admin-link' } : null,
    ].filter(Boolean);

    const isDark = document.body.classList.contains('dark') || document.body.classList.contains('dark-mode');
    const initials = userName.charAt(0).toUpperCase();

    const sidebar = document.createElement('div');
    sidebar.id = 'app-sidebar';
    sidebar.className = 'app-sidebar';
    sidebar.innerHTML = `
        <div class="sidebar-header">
            <div class="sidebar-brand">
                <div class="sidebar-brand-icon">🎓</div>
                <span class="sidebar-brand-text">StudentsHelper</span>
            </div>
            <button class="sidebar-close-btn" onclick="closeSidebar()" title="Close">✕</button>
        </div>

        <div class="sidebar-user">
            <div class="sidebar-user-avatar">${initials}</div>
            <div class="sidebar-user-info">
                <strong>${escHtml(userName)}</strong>
                ${isVerified ? '<span class="verified-badge" style="font-size:10px;padding:1px 6px;">✔ Verified</span>' : ''}
                <span class="sidebar-user-email" style="font-size:11px;opacity:0.6;display:block;">${user?.email?.substring(0,24) || ''}</span>
            </div>
        </div>

        <nav class="sidebar-nav" role="navigation">
            ${navItems.map(item => `
                <a href="${item.href}" class="sidebar-nav-item ${currentPage === item.href ? 'active' : ''} ${item.cls || ''}">
                    <span class="nav-icon">${item.icon}</span>
                    <span class="nav-label">${item.label}</span>
                    ${item.href === 'notifications.html' ? '<span class="nav-badge" id="sidebar-notif-badge" style="display:none;"></span>' : ''}
                </a>`).join('')}
        </nav>

        <div class="sidebar-footer">
            <div class="dark-mode-row" id="sidebar-dark-row">
                <span>🌙 Dark Mode</span>
                <div class="toggle-pill ${isDark ? 'on' : ''}" id="sidebar-theme-toggle"></div>
            </div>
            <a href="#" class="sidebar-nav-item danger-link" onclick="logout(); return false;">
                <span class="nav-icon">🚪</span>
                <span class="nav-label">Logout</span>
            </a>
        </div>`;

    // Overlay
    const overlay = document.createElement('div');
    overlay.id = 'sidebar-overlay';
    overlay.className = 'sidebar-overlay';
    overlay.onclick = closeSidebar;

    document.body.prepend(overlay);
    document.body.prepend(sidebar);

    // Sidebar toggle button — inject into existing navbar
    const navbar = document.querySelector('.navbar');
    if (navbar) {
        const toggleBtn = document.createElement('button');
        toggleBtn.className = 'sidebar-open-btn';
        toggleBtn.innerHTML = '<span></span><span></span><span></span>';
        toggleBtn.setAttribute('aria-label', 'Open menu');
        toggleBtn.onclick = openSidebar;
        navbar.prepend(toggleBtn);
    }

    // Theme toggle in sidebar
    const themeToggle = document.getElementById('sidebar-theme-toggle');
    themeToggle?.addEventListener('click', () => {
        const isDarkNow = document.body.classList.toggle('dark');
        document.body.classList.toggle('dark-mode');
        themeToggle.classList.toggle('on', isDarkNow);
        localStorage.setItem('theme', isDarkNow ? 'dark' : 'light');
    });

    // Keyboard close
    document.addEventListener('keydown', e => { if (e.key === 'Escape') closeSidebar(); });
}

window.openSidebar = function() {
    document.getElementById('app-sidebar')?.classList.add('open');
    document.getElementById('sidebar-overlay')?.classList.add('visible');
    document.body.style.overflow = 'hidden';
};
window.closeSidebar = function() {
    document.getElementById('app-sidebar')?.classList.remove('open');
    document.getElementById('sidebar-overlay')?.classList.remove('visible');
    document.body.style.overflow = '';
};

// ── 3. Ripple Effect on Buttons ──────────────
function initRippleEffects() {
    document.addEventListener('click', function(e) {
        const btn = e.target.closest('button:not(.sidebar-close-btn):not(.sidebar-open-btn), .action-card, .login-submit-btn');
        if (!btn || btn.disabled || btn.classList.contains('no-ripple')) return;
        if (getComputedStyle(btn).position === 'static') btn.style.position = 'relative';
        btn.style.overflow = 'hidden';

        const rect = btn.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;

        const ripple = document.createElement('span');
        ripple.className = 'ripple-effect';
        ripple.style.cssText = `left:${x}px;top:${y}px;`;
        btn.appendChild(ripple);
        setTimeout(() => ripple.remove(), 700);
    });
}

// ── 4. Enhanced Loading Spinner ──────────────
window.showSpinner = function(containerId, message = 'Loading…') {
    const el = document.getElementById(containerId);
    if (!el) return;
    el.innerHTML = `
        <div class="spinner-wrap">
            <div class="spinner"></div>
            <p class="spinner-label">${message}</p>
        </div>`;
};

// ── 5. Empty State Component ─────────────────
window.showEmptyState = function(containerId, { icon = '📭', title = 'Nothing here yet', subtitle = '', action = '' } = {}) {
    const el = document.getElementById(containerId);
    if (!el) return;
    el.innerHTML = `
        <div class="empty-state">
            <div class="empty-icon">${icon}</div>
            <h3>${title}</h3>
            ${subtitle ? `<p>${subtitle}</p>` : ''}
            ${action}
        </div>`;
};

// ── 6. Enhanced Search & Filter System ───────
function initFilterSystem() {
    const filterBar = document.getElementById('filter-bar');
    if (!filterBar) return;

    const catFilter  = document.getElementById('filter-category');
    const statusFilter = document.getElementById('filter-status');
    const sortFilter  = document.getElementById('filter-sort');
    const searchInput = document.getElementById('request-search');

    const onFilterChange = () => {
        const search  = searchInput?.value.trim()  || '';
        const cat     = catFilter?.value            || '';
        const status  = statusFilter?.value         || '';
        const sort    = sortFilter?.value           || 'newest';
        renderAllRequestsFiltered(search, cat, status, sort);
    };

    [catFilter, statusFilter, sortFilter].forEach(el => el?.addEventListener('change', onFilterChange));
    searchInput?.addEventListener('input', onFilterChange);
}

window.renderAllRequestsFiltered = async function(search = '', category = '', status = '', sort = 'newest') {
    const container = document.getElementById('all-requests-list');
    if (!container) return;

    container.innerHTML = `<div class="spinner-wrap" style="grid-column:1/-1;"><div class="spinner"></div><p class="spinner-label">Filtering…</p></div>`;

    const { data: { user } } = await window.sb.auth.getUser();
    let blockedIds = [];
    if (user) {
        const { data: blocks } = await window.sb.from('blocks').select('blocked_id').eq('blocker_id', user.id);
        blockedIds = (blocks || []).map(b => b.blocked_id);
    }

    let query = window.sb.from('requests').select('*');
    if (status) query = query.eq('status', status);
    if (category) query = query.eq('type', category);
    query = query.order('created_at', { ascending: sort === 'oldest' });

    const { data, error } = await query;
    if (error) { container.innerHTML = `<p style="grid-column:1/-1;color:#ef4444;text-align:center;">❌ ${error.message}</p>`; return; }

    let filtered = (data || []).filter(r => !blockedIds.includes(r.user_id));
    if (search) {
        const f = search.toLowerCase();
        filtered = filtered.filter(r =>
            r.title.toLowerCase().includes(f) ||
            r.type.toLowerCase().includes(f) ||
            (r.description || '').toLowerCase().includes(f)
        );
    }

    if (filtered.length === 0) {
        container.innerHTML = `<div class="empty-state" style="grid-column:1/-1;">
            <div class="empty-icon">🔍</div>
            <h3>No requests found</h3>
            <p>Try adjusting your filters or search term</p>
            <a href="request-help.html" class="login-submit-btn" style="display:inline-block;width:auto;padding:12px 28px;margin-top:16px;text-decoration:none;">📘 Post a Request</a>
        </div>`;
        return;
    }

    // Delegate to existing render function from script.js
    // Temporarily override the container content
    await renderAllRequests(search, user);
};

// ── 7. Scroll-reveal for cards ───────────────
function initScrollReveal() {
    if (!('IntersectionObserver' in window)) return;
    const obs = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.classList.add('revealed');
                obs.unobserve(entry.target);
            }
        });
    }, { threshold: 0.1, rootMargin: '0px 0px -40px 0px' });

    const targets = document.querySelectorAll('.card, .stat-card, .help-card, .request-card, .notification-card, .chart-card, .analytics-stat-card');
    targets.forEach(el => { el.classList.add('reveal-on-scroll'); obs.observe(el); });
}

// ── 8. Button Hover Sound (subtle) ───────────
// (visual feedback only — no sound, just pulse glow)
function initButtonFeedback() {
    document.querySelectorAll('.login-submit-btn, .btn-primary, .action-card').forEach(btn => {
        btn.addEventListener('mouseenter', () => btn.classList.add('btn-glow'));
        btn.addEventListener('mouseleave', () => btn.classList.remove('btn-glow'));
        btn.addEventListener('focus', () => btn.classList.add('btn-glow'));
        btn.addEventListener('blur', () => btn.classList.remove('btn-glow'));
    });
}

// ── 9. Typing indicator in search ────────────
function initSearchEnhancement() {
    const search = document.getElementById('request-search');
    if (!search) return;
    search.addEventListener('focus', () => search.parentElement?.classList.add('search-focused'));
    search.addEventListener('blur', () => search.parentElement?.classList.remove('search-focused'));
}

// ── 10. Card count badge ─────────────────────
function updateResultCount(count, containerId = 'result-count') {
    const el = document.getElementById(containerId);
    if (el) el.textContent = `${count} result${count !== 1 ? 's' : ''}`;
}

// ── Master Init ──────────────────────────────
window.addEventListener('DOMContentLoaded', async () => {
    // Apply saved theme immediately
    const savedTheme = localStorage.getItem('theme');
    if (savedTheme === 'dark') {
        document.body.classList.add('dark', 'dark-mode');
    }

    // Page entrance
    initPageTransition();
    initRippleEffects();
    initSearchEnhancement();

    // Sidebar (only for logged-in pages, not login/register/index)
    const publicPages = ['login.html', 'register.html', 'index.html', 'about.html', 'about2.html', 'contact.html', 'contact2.html', 'map.html'];
    const currentPage = window.location.pathname.split('/').pop() || 'index.html';
    if (!publicPages.includes(currentPage)) {
        try {
            const { data: { user } } = await window.sb.auth.getUser();
            if (user) {
                await injectSidebar(user);
                // Delay scroll reveal so dynamic cards render first
                setTimeout(initScrollReveal, 800);
            }
        } catch (_) {}
    }

    // Filter system
    initFilterSystem();
    initButtonFeedback();
});
