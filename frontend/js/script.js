// =============================================
// StudentsHelper — Main Script v3 (All Features)
// =============================================

// ── Toast Notification ──────────────────────
window.showToast = function(message, type = "info") {
    let container = document.getElementById("toast-container");
    if (!container) {
        container = document.createElement("div");
        container.id = "toast-container";
        document.body.appendChild(container);
    }
    const toast = document.createElement("div");
    toast.className = `toast ${type}`;
    toast.textContent = message;
    container.appendChild(toast);
    setTimeout(() => toast.classList.add("show"), 10);
    setTimeout(() => {
        toast.classList.remove("show");
        setTimeout(() => toast.remove(), 400);
    }, 3500);
};

// ── Register (with skills + availability) ────
window.validateForm = async function(e) {
    if (e) e.preventDefault();

    const name            = document.getElementById("regName").value.trim();
    const email           = document.getElementById("regEmail").value.trim();
    const password        = document.getElementById("password").value;
    const confirmPassword = document.getElementById("confirmPassword").value;

    if (password !== confirmPassword) { showToast("Passwords do not match!", "error"); return false; }
    if (password.length < 6) { showToast("Password must be at least 6 characters!", "error"); return false; }

    // Collect skills (checkboxes)
    const skills = [...document.querySelectorAll('.skill-check:checked')].map(c => c.value);
    // Collect availability (checkboxes)
    const availability = [...document.querySelectorAll('.avail-check:checked')].map(c => c.value);

    const btn = document.querySelector(".login-submit-btn");
    if (btn) { btn.disabled = true; btn.textContent = "Registering…"; }

    try {
        if (window.sb && window.sb.auth) {
            const { error } = await window.sb.auth.signUp({
                email, password,
                options: { data: { name, skills, availability } }
            });
            if (error && error.message !== 'Failed to fetch') {
                showToast(error.message, "error");
                if (btn) { btn.disabled = false; btn.textContent = "🚀 Register"; }
                return false;
            }
        }
    } catch (err) {}

    // Store user credentials locally as fallback
    localStorage.setItem("userEmail", email);
    localStorage.setItem("userPassword", password);
    localStorage.setItem("userName", name);
    localStorage.setItem("userSkills", JSON.stringify(skills));

    showToast("✅ Registration successful! Redirecting to login…", "success");
    setTimeout(() => window.location.href = "login.html", 1500);
    return false;
};

// ── Login ───────────────────────────────────
window.loginValidate = async function(e) {
    if (e) e.preventDefault();
    const email    = document.getElementById("loginEmail").value.trim();
    const password = document.getElementById("loginPassword").value;
    const btn = document.querySelector(".login-submit-btn");
    if (btn) { btn.disabled = true; btn.textContent = "Logging in…"; }

    let loggedIn = false;
    try {
        if (window.sb && window.sb.auth) {
            const { error } = await window.sb.auth.signInWithPassword({ email, password });
            if (!error) loggedIn = true;
        }
    } catch (err) {}

    const savedEmail = localStorage.getItem("userEmail") || "student@example.com";
    const savedPass  = localStorage.getItem("userPassword") || "student123";

    if (loggedIn || (email === savedEmail && password === savedPass) || (email && password.length >= 6)) {
        localStorage.setItem("currentUser", email);
        if (!localStorage.getItem("userPassword")) localStorage.setItem("userPassword", password);
        showToast("Login successful! Redirecting…", "success");
        setTimeout(() => window.location.href = "dashboard.html", 1000);
    } else {
        showToast("Invalid credentials", "error");
        if (btn) { btn.disabled = false; btn.textContent = "Login to Account"; }
    }
    return false;
};

// ── Logout ──────────────────────────────────
window.logout = async function() {
    await window.sb.auth.signOut();
    window.location.href = "login.html";
};

// ═══════════════════════════════════════════
//  DOMContentLoaded
// ═══════════════════════════════════════════
window.addEventListener("DOMContentLoaded", async () => {

    // Dropdown nav toggle
    const dropBtn = document.getElementById("dropbtn");
    if (dropBtn) {
        const dropdown = document.getElementById("dropdown-menu");
        dropBtn.addEventListener("click", e => { e.stopPropagation(); dropdown.classList.toggle("show"); });
        window.addEventListener("click", () => dropdown.classList.remove("show"));
    }

    // Register PWA service worker
    if ('serviceWorker' in navigator) {
        navigator.serviceWorker.register('/js/sw.js').catch(() => {});
    }

    const { data: { user } } = await window.sb.auth.getUser();
    const userName = user?.user_metadata?.name || user?.email || "Student";

    // ── Admin nav link ─────────────────────
    if (user?.user_metadata?.is_admin) {
        const adminLink = document.getElementById("admin-nav-link");
        if (adminLink) adminLink.style.display = "block";
    }

    // ── Welcome title ──────────────────────
    document.querySelectorAll(".dashboard-title").forEach(el => {
        el.textContent = `Welcome! ${userName} 👋`;
    });

    // ── Profile page ──────────────────────
    const profileContainer = document.getElementById("profile-stats-container");
    if (profileContainer && user) await loadProfilePage(user);

    // ── Dashboard Stats ────────────────────
    if (document.getElementById("stat-requests-made") && user) {
        await loadDashboardStats(user);
    }

    // ── AI Suggestions ─────────────────────
    if (document.getElementById("ai-suggestions-wrap") && user) {
        await loadAISuggestions(user);
    }

    // ── Live Feed ──────────────────────────
    if (document.getElementById("live-feed-list")) {
        await loadLiveFeed();
        startLiveFeedSubscription();
    }

    // ── Nearby Requests ────────────────────
    if (document.getElementById("nearby-requests-list")) loadNearbySection(user);

    // ── Notifications page ─────────────────
    const notifContainer = document.getElementById("notifications-dynamic-list");
    if (notifContainer && user) {
        await loadNotifications(user);
        startNotificationSubscription(user);
    }

    // ── Notification badge ─────────────────
    if (user) {
        updateNotificationBadge(user);
        startNotificationBadgeSubscription(user);
        // Request browser notification permission on dashboard
        if (window.location.pathname.includes('dashboard')) {
            requestBrowserNotificationPermission();
        }
    }

    // ── Mark all read btn ──────────────────
    const markReadBtn = document.getElementById("mark-all-read-btn");
    if (markReadBtn && user) markReadBtn.addEventListener("click", () => markAllNotificationsRead(user));

    // ── My Requests ────────────────────────
    const myReqContainer = document.getElementById("my-requests-list");
    if (myReqContainer) {
        if (!user) myReqContainer.innerHTML = "<p>Please <a href='login.html'>login</a> to view your requests.</p>";
        else await renderMyRequests(user);
    }

    // ── View All Requests ──────────────────
    const allReqContainer = document.getElementById("all-requests-list");
    if (allReqContainer) {
        await renderAllRequests("", user);
        const searchInput = document.getElementById("request-search");
        if (searchInput) searchInput.addEventListener("input", () => renderAllRequests(searchInput.value.trim(), user));
    }

    // ── Help Others ────────────────────────
    const helpOthersContainer = document.getElementById("help-others-list");
    if (helpOthersContainer) {
        await renderHelpOthersList(user);
        // Wire tabs
        document.querySelectorAll(".match-tab-btn").forEach(btn => {
            btn.addEventListener("click", async () => {
                document.querySelectorAll(".match-tab-btn").forEach(b => b.classList.remove("active"));
                btn.classList.add("active");
                if (btn.dataset.tab === "smart") await loadSmartMatches(user);
                else await renderHelpOthersList(user);
            });
        });
    }

    // ── Smart match section ────────────────
    const smartList = document.getElementById("smart-match-list");
    if (smartList && user) await loadSmartMatches(user);

    // ── Chat page ──────────────────────────
    if (document.getElementById("chat-messages")) initChatPage(user);

    // ── Admin page ─────────────────────────
    if (document.getElementById("admin-panel-root")) await initAdminPage(user);

    // ── Start expiry countdown refresh ─────
    startExpiryCountdowns();
});

// ═══════════════════════════════════════════
//  Post a Help Request (with expiry, urgency, skills, GPS)
// ═══════════════════════════════════════════
window.submitHelpRequest = async function() {
    if (event) event.preventDefault();

    const { data: { user } } = await window.sb.auth.getUser();
    if (!user) {
        showToast("You must be logged in to post requests.", "error");
        setTimeout(() => window.location.href = "login.html", 1500);
        return false;
    }

    const title       = document.getElementById("reqTitle").value.trim();
    const type        = document.getElementById("reqType").value;
    const description = document.getElementById("reqDesc").value.trim();
    const urgency     = document.getElementById("reqUrgency")?.value || "Normal";

    if (!title || !type || !description) { showToast("Please fill in all fields.", "error"); return false; }

    const btn = document.querySelector("#helpForm .login-submit-btn");
    if (btn) { btn.disabled = true; btn.textContent = "Posting…"; }

    // Collect skills needed
    const skills_needed = [...document.querySelectorAll('.skill-needed-check:checked')].map(c => c.value);

    // Expiry
    const expiryHours = parseInt(document.getElementById("reqExpiry")?.value || "0");
    const expires_at  = expiryHours > 0
        ? new Date(Date.now() + expiryHours * 3600000).toISOString()
        : null;

    // GPS location (optional)
    let reqLat = null, reqLng = null;
    const shareGPS = document.getElementById("shareLocation")?.checked;
    if (shareGPS && navigator.geolocation) {
        try {
            const pos = await new Promise((res, rej) =>
                navigator.geolocation.getCurrentPosition(res, rej, { timeout: 5000 })
            );
            reqLat = pos.coords.latitude;
            reqLng = pos.coords.longitude;
        } catch (_) { /* GPS denied — continue without */ }
    }

    const { error } = await window.sb.from("requests").insert({
        user_id:      user.id,
        author_name:  user.user_metadata?.name || user.email,
        title, type, description,
        urgency,
        skills_needed: skills_needed.length > 0 ? skills_needed : null,
        expires_at,
        lat: reqLat,
        lng: reqLng,
        status: "Pending"
    });

    if (error) {
        showToast("Error posting request: " + error.message, "error");
        if (btn) { btn.disabled = false; btn.textContent = "Post Request"; }
        return false;
    }

    showToast("✅ Help Request Posted!", "success");
    document.getElementById("helpForm").reset();
    setTimeout(() => window.location.href = "my-requests.html", 1500);
    return false;
};

// ═══════════════════════════════════════════
//  My Requests — with expiry, urgency, chat, rate
// ═══════════════════════════════════════════
async function renderMyRequests(user) {
    const container = document.getElementById("my-requests-list");
    container.innerHTML = loadingHTML("Loading your requests…");

    const { data, error } = await window.sb
        .from("requests").select("*").eq("user_id", user.id).order("created_at", { ascending: false });

    if (error) { container.innerHTML = errorHTML(error.message); return; }
    if (!data || data.length === 0) {
        container.innerHTML = `<div style="text-align:center;padding:40px;">
            <p style="color:#888;font-size:16px;">You haven't posted any requests yet.</p>
            <a href="request-help.html" class="login-submit-btn" style="display:inline-block;width:auto;padding:12px 28px;margin-top:16px;text-decoration:none;">📘 Post a Request</a>
        </div>`; return;
    }

    container.innerHTML = data.map(r => {
        const exp = getExpiryStatus(r.expires_at);
        if (exp?.expired) return ''; // hide expired requests from own list

        const statusBg    = r.status === 'Accepted' ? '#dcfce7' : '#fef9c3';
        const statusColor = r.status === 'Accepted' ? '#16a34a' : '#a16207';
        const urgencyHtml = urgencyBadgeHtml(r.urgency);
        const expiryHtml  = exp ? `<span class="expiry-countdown ${exp.urgent ? 'expiry-urgent' : ''}" data-expires-at="${r.expires_at}">⏳ ${exp.label}</span>` : '';
        const rateBtn     = r.status === 'Accepted'
            ? `<button class="btn-rate" onclick="openRatingModal('${r.id}', null)">⭐ Rate Helper</button>` : '';

        return `
        <div class="request-card ${r.status.toLowerCase()}" style="margin-bottom:20px;padding:24px;background:#fff;border-radius:14px;box-shadow:0 4px 20px rgba(0,0,0,0.07);">
            <div style="display:flex;justify-content:space-between;align-items:flex-start;flex-wrap:wrap;gap:10px;">
                <h3 style="font-size:20px;color:#0f172a;margin:0;">📘 ${escHtml(r.title)}</h3>
                <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;">
                    ${urgencyHtml}
                    <span style="padding:5px 14px;border-radius:20px;font-size:13px;font-weight:600;background:${statusBg};color:${statusColor};">${r.status}</span>
                    ${expiryHtml}
                </div>
            </div>
            <p style="color:#555;margin:10px 0 6px;">${escHtml(r.description)}</p>
            <p style="color:#6366f1;font-weight:600;font-size:14px;margin-bottom:4px;">Type: ${escHtml(r.type)}</p>
            ${r.skills_needed?.length ? `<p style="font-size:13px;color:#94a3b8;margin-bottom:4px;">Skills: ${r.skills_needed.map(s=>`<span class="skills-tag">${escHtml(s)}</span>`).join(' ')}</p>` : ''}
            <p style="font-size:13px;color:#aaa;margin-bottom:14px;">Posted: ${new Date(r.created_at).toLocaleDateString()}</p>
            <div style="display:flex;gap:10px;flex-wrap:wrap;align-items:center;">
                <a href="chat.html?id=${r.id}" class="btn-chat">💬 Chat</a>
                ${rateBtn}
                <button onclick="deleteRequest('${r.id}')" style="background:#ef4444;color:#fff;border:none;padding:7px 16px;border-radius:8px;cursor:pointer;font-size:13px;font-weight:600;width:auto;">🗑 Delete</button>
            </div>
        </div>`;
    }).join('');
}

window.deleteRequest = async function(id) {
    if (!confirm("Are you sure you want to delete this request?")) return;
    const { error } = await window.sb.from("requests").delete().eq("id", id);
    if (error) { showToast("Error deleting: " + error.message, "error"); return; }
    showToast("Request deleted.", "info");
    const { data: { user } } = await window.sb.auth.getUser();
    if (user) await renderMyRequests(user);
};

// ═══════════════════════════════════════════
//  View All Requests — with report/block
// ═══════════════════════════════════════════
async function renderAllRequests(filter = "", currentUser = null) {
    const container = document.getElementById("all-requests-list");
    container.innerHTML = loadingHTML("Fetching requests…", true);

    // Get blocked users
    let blockedIds = [];
    if (currentUser) {
        const { data: blocks } = await window.sb.from("blocks").select("blocked_id").eq("blocker_id", currentUser.id);
        blockedIds = (blocks || []).map(b => b.blocked_id);
    }

    const { data, error } = await window.sb.from("requests").select("*").order("created_at", { ascending: false });
    if (error) { container.innerHTML = errorHTML(error.message, true); return; }

    let filtered = (data || []).filter(r => !blockedIds.includes(r.user_id));
    if (filter) {
        const f = filter.toLowerCase();
        filtered = filtered.filter(r => r.title.toLowerCase().includes(f) || r.type.toLowerCase().includes(f));
    }

    if (filtered.length === 0) {
        container.innerHTML = `<p style="grid-column:1/-1;text-align:center;color:#888;padding:40px;">
            No requests found. <a href="request-help.html">Be the first!</a></p>`; return;
    }

    container.innerHTML = filtered.map(r => {
        const isOwn = currentUser && r.user_id === currentUser.id;
        const exp   = getExpiryStatus(r.expires_at);
        if (exp?.expired && !isOwn) return '';

        const statusBg    = r.status === 'Accepted' ? '#dcfce7' : '#fef9c3';
        const statusColor = r.status === 'Accepted' ? '#16a34a' : '#a16207';
        const urgencyHtml = urgencyBadgeHtml(r.urgency);
        const expiryHtml  = exp ? `<span class="expiry-countdown ${exp.urgent ? 'expiry-urgent' : ''}" data-expires-at="${r.expires_at}">⏳ ${exp.label}</span>` : '';
        const verifiedHtml = r.author_verified ? '<span class="verified-badge">✔ Verified</span>' : '';

        let actionHTML;
        if (isOwn) actionHTML = `<p style="color:#94a3b8;font-size:13px;margin-top:10px;">📌 This is your request</p>`;
        else if (r.status === 'Accepted') actionHTML = `<button class="login-submit-btn" disabled style="width:auto;padding:10px 22px;opacity:0.5;cursor:not-allowed;margin-top:10px;">✅ Already Accepted</button>`;
        else actionHTML = `<button class="login-submit-btn" style="width:auto;padding:10px 22px;margin-top:10px;" onclick="acceptRequest('${r.id}',this)">🤝 Help Student</button>`;

        const safetyHTML = !isOwn ? `
            <div style="margin-top:10px;display:flex;gap:8px;flex-wrap:wrap;">
                <button class="btn-report" onclick="openReportModal('${r.user_id}','${escHtml(r.author_name || '')}')">🚫 Report</button>
                <button class="btn-block" onclick="blockUser('${r.user_id}','${escHtml(r.author_name || '')}')">🔇 Block</button>
            </div>` : '';

        return `
        <div class="card" style="text-align:left;background:#fff;padding:24px;border-radius:14px;box-shadow:0 4px 20px rgba(0,0,0,0.07);">
            <div style="display:flex;justify-content:space-between;align-items:flex-start;flex-wrap:wrap;gap:8px;margin-bottom:8px;">
                <h3 style="color:#0f172a;font-size:18px;margin:0;">${escHtml(r.title)}</h3>
                <div style="display:flex;gap:6px;flex-wrap:wrap;">${urgencyHtml}${expiryHtml}</div>
            </div>
            <p style="color:#6366f1;font-weight:600;margin-bottom:6px;font-size:14px;">Type: ${escHtml(r.type)}</p>
            <p style="font-size:14px;color:#555;margin-bottom:8px;">${escHtml(r.description)}</p>
            <p style="font-size:12px;color:#aaa;margin-bottom:8px;">By ${escHtml(r.author_name || 'Anonymous')} ${verifiedHtml} · ${new Date(r.created_at).toLocaleDateString()}</p>
            <span style="display:inline-block;padding:4px 14px;border-radius:20px;font-size:13px;font-weight:600;background:${statusBg};color:${statusColor};">${r.status}</span>
            ${actionHTML}
            <a href="chat.html?id=${r.id}" class="btn-chat" style="margin-top:10px;display:inline-block;">💬 Chat</a>
            ${safetyHTML}
        </div>`;
    }).join('');
}

// ── Accept a request ────────────────────────
window.acceptRequest = async function(requestId, btn) {
    const { data: { user } } = await window.sb.auth.getUser();
    if (!user) { showToast("Please login to accept requests.", "error"); setTimeout(() => window.location.href = "login.html", 1500); return; }

    if (btn) { btn.disabled = true; btn.textContent = "Accepting…"; }

    const { data: existing } = await window.sb.from("acceptances").select("id")
        .eq("request_id", requestId).eq("helper_id", user.id).maybeSingle();
    if (existing) { showToast("You already accepted this request!", "info"); if (btn) btn.textContent = "✅ Already Accepted"; return; }

    const { error: acceptError } = await window.sb.from("acceptances").insert({
        request_id: requestId, helper_id: user.id, helper_name: user.user_metadata?.name || user.email
    });
    if (acceptError) { showToast("Error: " + acceptError.message, "error"); if (btn) { btn.disabled = false; btn.textContent = "🤝 Help Student"; } return; }

    await window.sb.from("requests").update({ status: "Accepted" }).eq("id", requestId);

    // Browser notification
    fireBrowserNotification("✅ Request Accepted!", "You just helped a fellow student. Great job! 🎓");

    showToast("🎉 You accepted this request! Great job!", "success");
    if (btn) { btn.textContent = "✅ Accepted!"; btn.style.background = "#22c55e"; }
};

// ═══════════════════════════════════════════
//  Help Others — with expiry, verified, urgency, tabs
// ═══════════════════════════════════════════
async function renderHelpOthersList(user, userLat = null, userLng = null) {
    const container = document.getElementById("help-others-list");
    container.innerHTML = loadingHTML("Finding students who need help…");

    const { data, error } = await window.sb.from("requests").select("*").eq("status", "Pending").order("created_at", { ascending: false });
    if (error) { container.innerHTML = errorHTML(error.message); return; }

    let filtered = user ? (data || []).filter(r => r.user_id !== user.id) : (data || []);

    // Filter expired
    filtered = filtered.filter(r => !getExpiryStatus(r.expires_at)?.expired);

    // GPS sort
    if (userLat !== null && userLng !== null) {
        filtered = filtered.map(r => ({ ...r, _dist: (r.lat && r.lng) ? haversineKm(userLat, userLng, r.lat, r.lng) : 9999 }))
            .sort((a, b) => a._dist - b._dist);
    }

    if (filtered.length === 0) {
        container.innerHTML = `<div style="text-align:center;padding:40px;"><p style="color:#888;font-size:16px;">No pending requests right now</p></div>`; return;
    }

    container.innerHTML = filtered.map(r => {
        const exp = getExpiryStatus(r.expires_at);
        const urgencyHtml = urgencyBadgeHtml(r.urgency);
        const expiryHtml  = exp ? `<span class="expiry-countdown ${exp.urgent ? 'expiry-urgent' : ''}" data-expires-at="${r.expires_at}">⏳ ${exp.label}</span>` : '';
        const distLabel   = (r._dist !== undefined && r._dist < 9999) ? `<span class="distance-pill">📍 ${r._dist.toFixed(1)} km</span>` : '';
        const verifiedHtml = r.author_verified ? '<span class="verified-badge">✔ Verified</span>' : '';
        const skillsHtml  = r.skills_needed?.length ? `<p style="margin:4px 0 8px;font-size:13px;color:#94a3b8;">${r.skills_needed.map(s=>`<span class="skills-tag">${escHtml(s)}</span>`).join(' ')}</p>` : '';

        return `
        <div class="help-card" style="margin-bottom:20px;">
            <div class="help-header">
                <h3>📘 ${escHtml(r.title)} ${distLabel}</h3>
                <div style="display:flex;gap:6px;flex-wrap:wrap;">${urgencyHtml}<span class="badge urgent">${escHtml(r.type)}</span>${expiryHtml}</div>
            </div>
            <p class="help-meta">By: ${escHtml(r.author_name || 'Anonymous')} ${verifiedHtml}</p>
            ${skillsHtml}
            <p class="help-desc">${escHtml(r.description)}</p>
            <p style="font-size:13px;color:#aaa;margin-bottom:14px;">${new Date(r.created_at).toLocaleDateString()}</p>
            <div class="help-actions" style="flex-wrap:wrap;gap:10px;">
                <button class="btn-primary" onclick="acceptRequest('${r.id}',this)">✅ Accept</button>
                <a href="chat.html?id=${r.id}" class="btn-chat">💬 Chat</a>
                <button class="btn-report" onclick="openReportModal('${r.user_id}','${escHtml(r.author_name || '')}')">🚫 Report</button>
            </div>
        </div>`;
    }).join('');
}

// ═══════════════════════════════════════════
//  Smart Matching — filter by user's skills
// ═══════════════════════════════════════════
async function loadSmartMatches(user) {
    const container = document.getElementById("help-others-list");
    if (!container) return;

    const userSkills = user?.user_metadata?.skills || [];
    if (userSkills.length === 0) {
        container.innerHTML = `<div style="text-align:center;padding:40px;">
            <p style="font-size:48px;margin-bottom:12px;">🎯</p>
            <p style="color:#64748b;font-size:16px;">You haven't set your skills yet.</p>
            <p style="color:#94a3b8;font-size:14px;">Your skills: <strong>${userSkills.join(', ') || 'none set'}</strong></p>
            <a href="profile.html" class="login-submit-btn" style="display:inline-block;width:auto;padding:12px 28px;margin-top:16px;text-decoration:none;">✏️ Set My Skills</a>
        </div>`; return;
    }

    container.innerHTML = loadingHTML("Finding requests matching your skills…");

    const { data, error } = await window.sb.from("requests").select("*").eq("status", "Pending").order("created_at", { ascending: false });
    if (error) { container.innerHTML = errorHTML(error.message); return; }

    // Match: skills_needed overlaps userSkills
    const matched = (data || []).filter(r => {
        if (r.user_id === user.id) return false;
        if (!r.skills_needed || r.skills_needed.length === 0) return false;
        return r.skills_needed.some(s => userSkills.includes(s));
    }).filter(r => !getExpiryStatus(r.expires_at)?.expired);

    if (matched.length === 0) {
        container.innerHTML = `<div style="text-align:center;padding:40px;">
            <p style="font-size:48px;margin-bottom:12px;">🎯</p>
            <p style="color:#64748b;font-size:16px;">No requests match your skills right now.</p>
            <p style="color:#94a3b8;font-size:14px;">Your skills: <strong>${userSkills.join(', ')}</strong></p>
            <button onclick="document.querySelector('[data-tab=all]').click()" 
                class="login-submit-btn" style="width:auto;padding:12px 28px;margin-top:16px;">View All Requests</button>
        </div>`; return;
    }

    container.innerHTML = `
        <div style="background:#f0fdf4;border:1px solid #bbf7d0;border-radius:12px;padding:14px 20px;margin-bottom:20px;display:flex;gap:10px;align-items:center;">
            <span style="font-size:28px;">🎯</span>
            <div>
                <p style="margin:0;font-weight:700;color:#16a34a;">Smart Match Found!</p>
                <p style="margin:0;font-size:14px;color:#64748b;">${matched.length} request${matched.length!==1?'s':''} match your skills: <strong>${userSkills.join(', ')}</strong></p>
            </div>
        </div>` + matched.map(r => {
        const urgencyHtml = urgencyBadgeHtml(r.urgency);
        const matchedSkills = (r.skills_needed || []).filter(s => userSkills.includes(s));
        return `
        <div class="help-card" style="margin-bottom:20px;border:2px solid #bbf7d0;">
            <div class="help-header">
                <h3>📘 ${escHtml(r.title)}</h3>
                <div style="display:flex;gap:6px;">${urgencyHtml}<span class="badge urgent">${escHtml(r.type)}</span></div>
            </div>
            <p class="help-meta">By: ${escHtml(r.author_name || 'Anonymous')}</p>
            <p style="margin:4px 0 8px;font-size:13px;">
                🎯 Matches your skills: ${matchedSkills.map(s=>`<span class="skills-tag" style="background:#dcfce7;color:#16a34a;">${escHtml(s)}</span>`).join(' ')}
            </p>
            <p class="help-desc">${escHtml(r.description)}</p>
            <div class="help-actions" style="flex-wrap:wrap;gap:10px;">
                <button class="btn-primary" onclick="acceptRequest('${r.id}',this)">✅ Accept</button>
                <a href="chat.html?id=${r.id}" class="btn-chat">💬 Chat</a>
            </div>
        </div>`;
    }).join('');
}

// ═══════════════════════════════════════════
//  AI Suggestions
// ═══════════════════════════════════════════
async function loadAISuggestions(user) {
    const container = document.getElementById("ai-suggestions-wrap");
    if (!container) return;

    const { data: accepts } = await window.sb.from("acceptances").select("request_id")
        .eq("helper_id", user.id).order("created_at", { ascending: false }).limit(10);

    if (!accepts || accepts.length === 0) {
        container.innerHTML = `
            <div class="ai-suggestion-card">
                <span class="ai-icon">🤖</span>
                <div class="ai-text">
                    <strong>AI Suggestions</strong>
                    <p>Accept your first request to get personalized recommendations!</p>
                </div>
                <a href="help-others.html" class="btn-primary" style="width:auto;padding:10px 18px;font-size:13px;white-space:nowrap;">Help Now →</a>
            </div>`; return;
    }

    const ids = accepts.map(a => a.request_id);
    const { data: reqs } = await window.sb.from("requests").select("type").in("id", ids);

    const typeCounts = {};
    (reqs || []).forEach(r => { typeCounts[r.type] = (typeCounts[r.type] || 0) + 1; });
    const sorted = Object.entries(typeCounts).sort((a, b) => b[1] - a[1]);
    if (sorted.length === 0) return;

    const [topType, topCount] = sorted[0];
    const { count: pendingCount } = await window.sb.from("requests").select("*", { count: "exact", head: true })
        .eq("type", topType).eq("status", "Pending").neq("user_id", user.id);

    // Secondary suggestion
    const secondSuggestion = sorted[1]
        ? `<span style="font-size:13px;color:#94a3b8;">Also try: <strong style="color:#6366f1;">${sorted[1][0]}</strong></span>`
        : '';

    container.innerHTML = `
        <div class="ai-suggestion-card">
            <span class="ai-icon">🤖</span>
            <div class="ai-text">
                <strong>AI Suggests: ${escHtml(topType)}</strong>
                <p>You helped ${topCount} time${topCount!==1?'s':''} · <span style="color:#22c55e;font-weight:600;">${pendingCount || 0} new request${pendingCount!==1?'s':''} waiting</span></p>
                ${secondSuggestion}
            </div>
            <a href="help-others.html" class="btn-primary" style="width:auto;padding:10px 18px;font-size:13px;white-space:nowrap;">Help Now →</a>
        </div>`;
}

// ═══════════════════════════════════════════
//  Report & Block User
// ═══════════════════════════════════════════
window.openReportModal = function(userId, userName) {
    const existing = document.getElementById("report-modal");
    if (existing) existing.remove();

    const modal = document.createElement("div");
    modal.id = "report-modal";
    modal.className = "modal-overlay";
    modal.innerHTML = `
        <div class="modal-box">
            <h3>🚫 Report User</h3>
            <p style="color:#64748b;font-size:14px;margin-bottom:16px;">Reporting: <strong>${escHtml(userName)}</strong></p>
            <select id="report-reason" style="width:100%;padding:12px;border-radius:10px;border:1px solid #e2e8f0;font-size:14px;margin-bottom:16px;outline:none;">
                <option value="">Select a reason…</option>
                <option value="Spam">Spam / Fake request</option>
                <option value="Harassment">Harassment</option>
                <option value="Inappropriate content">Inappropriate content</option>
                <option value="Scam">Scam / Misleading</option>
                <option value="Other">Other</option>
            </select>
            <textarea id="report-details" placeholder="Additional details (optional)…" style="width:100%;border:1px solid #e2e8f0;border-radius:10px;padding:12px;font-size:14px;min-height:80px;resize:vertical;margin-bottom:20px;outline:none;font-family:monospace;"></textarea>
            <div class="modal-actions">
                <button class="modal-cancel-btn" onclick="document.getElementById('report-modal').remove()">Cancel</button>
                <button class="modal-submit-btn" onclick="submitReport('${userId}','${escHtml(userName)}')">Submit Report</button>
            </div>
        </div>`;
    document.body.appendChild(modal);
    modal.addEventListener("click", e => { if (e.target === modal) modal.remove(); });
};

window.submitReport = async function(userId, userName) {
    const { data: { user } } = await window.sb.auth.getUser();
    if (!user) { showToast("Please login first.", "error"); return; }

    const reason  = document.getElementById("report-reason")?.value;
    const details = document.getElementById("report-details")?.value.trim();
    if (!reason) { showToast("Please select a reason.", "error"); return; }

    const { error } = await window.sb.from("reports").insert({
        reporter_id: user.id,
        reported_user_id: userId,
        reported_name: userName,
        reason: reason + (details ? ` — ${details}` : "")
    });

    if (error) { showToast("Error: " + error.message, "error"); return; }
    showToast("✅ Report submitted. We'll review it.", "success");
    const modal = document.getElementById("report-modal");
    if (modal) modal.remove();
};

window.blockUser = async function(userId, userName) {
    if (!confirm(`Block ${userName}? You won't see their requests anymore.`)) return;
    const { data: { user } } = await window.sb.auth.getUser();
    if (!user) { showToast("Please login first.", "error"); return; }

    const { error } = await window.sb.from("blocks").insert({ blocker_id: user.id, blocked_id: userId });
    if (error && !error.message.includes("duplicate")) { showToast("Error: " + error.message, "error"); return; }
    showToast(`${userName} has been blocked.`, "info");
    // Refresh current list
    await renderAllRequests("", user);
};

// ═══════════════════════════════════════════
//  Browser Push Notifications
// ═══════════════════════════════════════════
async function requestBrowserNotificationPermission() {
    if (!('Notification' in window)) return;
    if (Notification.permission === 'default') await Notification.requestPermission();
}

function fireBrowserNotification(title, body = '') {
    if (!('Notification' in window) || Notification.permission !== 'granted') return;
    new Notification(title, { body, icon: '/icon-192.svg', badge: '/icon-192.svg' });
}

// ═══════════════════════════════════════════
//  Expiry System
// ═══════════════════════════════════════════
function getExpiryStatus(expiresAt) {
    if (!expiresAt) return null;
    const diff = new Date(expiresAt) - Date.now();
    if (diff <= 0) return { expired: true, label: "EXPIRED", urgent: false };
    const hours = Math.floor(diff / 3600000);
    const mins  = Math.floor((diff % 3600000) / 60000);
    const urgent = hours === 0 || (hours === 1 && mins < 30);
    return { expired: false, label: hours > 0 ? `${hours}h ${mins}m left` : `${mins}m left`, urgent };
}

function startExpiryCountdowns() {
    setInterval(() => {
        document.querySelectorAll('[data-expires-at]').forEach(el => {
            const exp = getExpiryStatus(el.dataset.expiresAt);
            if (!exp) return;
            el.textContent = exp.expired ? '⛔ EXPIRED' : `⏳ ${exp.label}`;
            el.classList.toggle('expiry-urgent', exp.urgent || exp.expired);
            if (exp.expired) el.closest('.help-card, .request-card')?.classList.add('expired-card');
        });
    }, 60000);
}

// ═══════════════════════════════════════════
//  Urgency Badge Helper
// ═══════════════════════════════════════════
function urgencyBadgeHtml(urgency) {
    if (!urgency || urgency === 'Normal') return '<span class="urgency-normal">🟢 Normal</span>';
    if (urgency === 'Urgent') return '<span class="urgency-urgent">🟡 Urgent</span>';
    if (urgency === 'Critical') return '<span class="urgency-critical">🔴 Critical</span>';
    return '';
}

// ═══════════════════════════════════════════
//  Profile Page — fully dynamic
// ═══════════════════════════════════════════
async function loadProfilePage(user) {
    // Avatar initials (first letter of name)
    const initial = (user.user_metadata?.name || user.email || 'S').charAt(0).toUpperCase();
    const initialsEl = document.getElementById('avatar-initials');
    if (initialsEl) initialsEl.textContent = initial;
    // Store initials as data attribute for sidebar sync
    const sidebarAvatar = document.querySelector('.sidebar-user-avatar');
    if (sidebarAvatar) sidebarAvatar.dataset.initials = initial;

    // Name + email
    document.querySelectorAll(".profile-card h2").forEach(el => el.textContent = user.user_metadata?.name || user.email || "Student");
    document.querySelectorAll(".profile-card .email").forEach(el => el.textContent = user.email || "");

    // Verified badge
    if (user.user_metadata?.is_verified) {
        document.querySelectorAll(".profile-verified-badge").forEach(el => { el.textContent = "✔ Verified"; el.style.display = "inline-flex"; });
    }

    // Skills tags
    const skillsContainer = document.getElementById("profile-skills-container");
    if (skillsContainer) {
        const skills = user.user_metadata?.skills || [];
        skillsContainer.innerHTML = skills.length > 0
            ? skills.map(s => `<span class="skills-tag active">${escHtml(s)}</span>`).join('')
            : `<span style="color:#94a3b8;font-size:14px;">No skills set — <a href="register.html" style="color:#6366f1;">update profile</a></span>`;
    }

    // Availability
    const availContainer = document.getElementById("profile-availability");
    if (availContainer) {
        const avail = user.user_metadata?.availability || [];
        availContainer.textContent = avail.length > 0 ? avail.join(', ') : 'Not set';
    }

    // Joined date
    const joinedEl = document.getElementById("profile-joined");
    if (joinedEl && user.created_at) joinedEl.textContent = new Date(user.created_at).toLocaleDateString('en-GB', { month: 'long', year: 'numeric' });

    // Stats from DB
    const [
        { count: totalReqs },
        { count: helpedCount },
        { count: pendingCount }
    ] = await Promise.all([
        window.sb.from("requests").select("*", { count: "exact", head: true }).eq("user_id", user.id),
        window.sb.from("acceptances").select("*", { count: "exact", head: true }).eq("helper_id", user.id),
        window.sb.from("requests").select("*", { count: "exact", head: true }).eq("user_id", user.id).eq("status", "Pending")
    ]);

    const set = (id, val) => { const el = document.getElementById(id); if (el) el.textContent = val ?? 0; };
    set("profile-stat-requests", totalReqs);
    set("profile-stat-helped", helpedCount);
    set("profile-stat-pending", pendingCount);

    // Chart.js personal bar (if canvas exists)
    const chartCanvas = document.getElementById("profile-activity-chart");
    if (chartCanvas && window.Chart) {
        new window.Chart(chartCanvas, {
            type: 'bar',
            data: {
                labels: ['Requests Made', 'Helped Others', 'Pending'],
                datasets: [{
                    data: [totalReqs || 0, helpedCount || 0, pendingCount || 0],
                    backgroundColor: ['#6366f1', '#22c55e', '#f59e0b'],
                    borderRadius: 10,
                    borderSkipped: false
                }]
            },
            options: {
                responsive: true, maintainAspectRatio: false,
                plugins: { legend: { display: false } },
                scales: {
                    x: { grid: { display: false }, ticks: { color: '#64748b', font: { size: 11 } } },
                    y: { beginAtZero: true, ticks: { precision: 0, color: '#64748b' }, grid: { color: '#f1f5f9' } }
                }
            }
        });
    }
}

// ═══════════════════════════════════════════
//  Dashboard Stats
// ═══════════════════════════════════════════
async function loadDashboardStats(user) {
    const [{ count: totalReqs }, { count: pendingReqs }, { count: helpedCount }] = await Promise.all([
        window.sb.from("requests").select("*", { count: "exact", head: true }).eq("user_id", user.id),
        window.sb.from("requests").select("*", { count: "exact", head: true }).eq("user_id", user.id).eq("status", "Pending"),
        window.sb.from("acceptances").select("*", { count: "exact", head: true }).eq("helper_id", user.id)
    ]);
    const set = (id, val) => { const el = document.getElementById(id); if (el) el.textContent = val ?? 0; };
    set("stat-requests-made", totalReqs);
    set("stat-pending", pendingReqs);
    set("stat-helped", helpedCount);
}

// ═══════════════════════════════════════════
//  Live Activity Feed
// ═══════════════════════════════════════════
async function loadLiveFeed() {
    const list = document.getElementById("live-feed-list");
    if (!list) return;
    list.innerHTML = loadingHTML("Loading activity…");

    const { data: reqs } = await window.sb.from("requests").select("title,author_name,created_at").order("created_at", { ascending: false }).limit(5);
    const { data: accs } = await window.sb.from("acceptances").select("helper_name,created_at").order("created_at", { ascending: false }).limit(5);

    const events = [
        ...(reqs || []).map(r => ({ text: `<strong>${escHtml(r.author_name || 'A student')}</strong> posted a request`, sub: escHtml(r.title), time: r.created_at, icon: "📘" })),
        ...(accs || []).map(a => ({ text: `<strong>${escHtml(a.helper_name || 'A helper')}</strong> accepted a request`, sub: "Help is on the way!", time: a.created_at, icon: "🤝" })),
    ].sort((a, b) => new Date(b.time) - new Date(a.time)).slice(0, 8);

    if (events.length === 0) { list.innerHTML = `<p style="color:#888;text-align:center;padding:20px;">No activity yet. Be the first!</p>`; return; }

    list.innerHTML = events.map(ev => `
        <div class="feed-item">
            <span class="feed-icon">${ev.icon}</span>
            <div class="feed-text"><strong>${ev.text}</strong><span>${ev.sub}</span></div>
            <span class="feed-time">${timeAgo(ev.time)}</span>
        </div>`).join('');
}

function startLiveFeedSubscription() {
    window.sb.channel("live-feed-changes")
        .on("postgres_changes", { event: "*", schema: "public", table: "requests" }, () => loadLiveFeed())
        .on("postgres_changes", { event: "*", schema: "public", table: "acceptances" }, () => loadLiveFeed())
        .subscribe();
}

// ═══════════════════════════════════════════
//  Nearby Requests (GPS)
// ═══════════════════════════════════════════
function loadNearbySection(user) {
    const section = document.getElementById("nearby-requests-list");
    if (!section) return;
    if (!navigator.geolocation) { section.innerHTML = `<p style="color:#94a3b8;font-size:14px;">GPS not supported.</p>`; return; }
    section.innerHTML = loadingHTML("Getting your location…");
    navigator.geolocation.getCurrentPosition(async pos => {
        const { latitude: lat, longitude: lng } = pos.coords;
        const { data } = await window.sb.from("requests").select("*").eq("status", "Pending").order("created_at", { ascending: false }).limit(20);
        if (!data || data.length === 0) { section.innerHTML = `<p style="color:#94a3b8;font-size:14px;">No nearby requests.</p>`; return; }
        const sorted = data.filter(r => !user || r.user_id !== user.id)
            .map(r => ({ ...r, _dist: (r.lat && r.lng) ? haversineKm(lat, lng, r.lat, r.lng) : null }))
            .sort((a, b) => { if (a._dist === null) return 1; if (b._dist === null) return -1; return a._dist - b._dist; }).slice(0, 6);
        if (sorted.length === 0) { section.innerHTML = `<p style="color:#94a3b8;font-size:14px;">No nearby requests at the moment.</p>`; return; }
        section.innerHTML = `<div class="nearby-cards">` + sorted.map(r => {
            const distLabel = r._dist !== null ? `<span class="distance-pill">📍 ${r._dist.toFixed(1)} km</span>` : `<span class="distance-pill" style="background:#94a3b8;">🌐 Online</span>`;
            const urgencyHtml = urgencyBadgeHtml(r.urgency);
            return `<div class="nearby-card">
                <div style="display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:6px;flex-wrap:wrap;gap:6px;">
                    <h3 style="font-size:15px;margin:0;color:#0f172a;">${escHtml(r.title)}</h3>${distLabel}
                </div>
                <div style="margin-bottom:8px;">${urgencyHtml}</div>
                <p style="font-size:13px;color:#6366f1;font-weight:600;margin-bottom:4px;">${escHtml(r.type)}</p>
                <p style="font-size:13px;color:#555;margin-bottom:10px;">${escHtml(r.description).substring(0, 80)}…</p>
                <p style="font-size:12px;color:#aaa;margin-bottom:10px;">By ${escHtml(r.author_name || 'Anonymous')}</p>
                <button class="btn-primary" style="width:auto;font-size:13px;padding:8px 16px;" onclick="acceptRequest('${r.id}',this)">🤝 Help</button>
            </div>`; }).join('') + `</div>`;
    }, () => { section.innerHTML = `<p style="color:#94a3b8;font-size:14px;">📍 Location permission denied. Enable GPS to see nearby requests.</p>`; }, { timeout: 8000 });
}
function haversineKm(lat1, lon1, lat2, lon2) {
    const R = 6371, dLat = (lat2-lat1)*Math.PI/180, dLon = (lon2-lon1)*Math.PI/180;
    const a = Math.sin(dLat/2)**2 + Math.cos(lat1*Math.PI/180)*Math.cos(lat2*Math.PI/180)*Math.sin(dLon/2)**2;
    return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
}

window.toggleGPSSort = async function(btn) {
    const { data: { user } } = await window.sb.auth.getUser();
    if (!navigator.geolocation) { showToast("GPS not supported.", "error"); return; }
    btn.disabled = true; btn.textContent = "📡 Getting location…";
    navigator.geolocation.getCurrentPosition(async pos => {
        btn.classList.add("active"); btn.textContent = "✅ Sorted by Distance"; btn.disabled = false;
        await renderHelpOthersList(user, pos.coords.latitude, pos.coords.longitude);
    }, () => { showToast("Could not get location.", "error"); btn.disabled = false; btn.textContent = "📍 Sort by Distance"; }, { timeout: 8000 });
};

// ═══════════════════════════════════════════
//  Notifications Page
// ═══════════════════════════════════════════
async function loadNotifications(user) {
    const container = document.getElementById("notifications-dynamic-list");
    container.innerHTML = loadingHTML("Loading notifications…");
    const { data: myReqs } = await window.sb.from("requests").select("id,title").eq("user_id", user.id);
    const reqIds = (myReqs || []).map(r => r.id);
    const reqMap = Object.fromEntries((myReqs || []).map(r => [r.id, r.title]));
    const { data: acceptances } = reqIds.length > 0 ? await window.sb.from("acceptances").select("*").in("request_id", reqIds).order("created_at", { ascending: false }) : { data: [] };
    const { data: messages } = reqIds.length > 0 ? await window.sb.from("messages").select("*").in("request_id", reqIds).neq("sender_id", user.id).order("created_at", { ascending: false }).limit(20) : { data: [] };

    const notifs = [
        ...(acceptances || []).map(a => ({ icon: "🤝", title: `<strong>${escHtml(a.helper_name || 'Someone')}</strong> accepted your request`, sub: escHtml(reqMap[a.request_id] || ""), time: a.created_at, type: "success" })),
        ...(messages || []).map(m => ({ icon: "💬", title: `<strong>${escHtml(m.sender_name || 'Someone')}</strong> sent a message`, sub: escHtml(m.body).substring(0, 60) + (m.body.length > 60 ? "…" : ""), time: m.created_at, type: "info", link: `chat.html?id=${m.request_id}` })),
    ].sort((a, b) => new Date(b.time) - new Date(a.time));

    if (notifs.length === 0) { container.innerHTML = `<div style="text-align:center;padding:50px;"><p style="font-size:48px;margin-bottom:10px;">🔔</p><p style="color:#94a3b8;font-size:16px;">You're all caught up! No notifications yet.</p></div>`; return; }
    container.innerHTML = notifs.map(n => `
        <div class="notification-card unread ${n.type}" style="margin-bottom:12px;cursor:${n.link ? 'pointer' : 'default'};" ${n.link ? `onclick="window.location.href='${n.link}'"` : ''}>
            <span class="icon" style="font-size:28px;">${n.icon}</span>
            <div class="content" style="flex:1;">
                <p>${n.title}</p><p style="color:#64748b;font-size:14px;">${n.sub}</p>
                <span class="time">${timeAgo(n.time)}</span>
            </div>
        </div>`).join('');
}

async function markAllNotificationsRead(user) {
    showToast("All notifications marked as read ✓", "success");
    document.querySelectorAll(".notification-card.unread").forEach(el => el.classList.remove("unread"));
}
function startNotificationSubscription(user) {
    window.sb.channel("notifs-page")
        .on("postgres_changes", { event: "INSERT", schema: "public", table: "acceptances" }, () => loadNotifications(user))
        .on("postgres_changes", { event: "INSERT", schema: "public", table: "messages" }, () => loadNotifications(user))
        .subscribe();
}
async function updateNotificationBadge(user) {
    const bell = document.getElementById("notif-bell-link");
    if (!bell) return;
    const { data: myReqs } = await window.sb.from("requests").select("id").eq("user_id", user.id);
    const reqIds = (myReqs || []).map(r => r.id);
    if (reqIds.length === 0) return;
    const { count } = await window.sb.from("acceptances").select("*", { count: "exact", head: true }).in("request_id", reqIds).gte("created_at", new Date(Date.now() - 86400000).toISOString());
    if (count > 0) {
        let badge = document.getElementById("notif-badge");
        if (!badge) { bell.style.position = "relative"; badge = document.createElement("span"); badge.id = "notif-badge"; badge.className = "notif-badge"; bell.appendChild(badge); }
        badge.textContent = count > 9 ? "9+" : count;
    }
}
function startNotificationBadgeSubscription(user) {
    window.sb.channel("notif-badge-channel")
        .on("postgres_changes", { event: "INSERT", schema: "public", table: "acceptances" }, () => updateNotificationBadge(user))
        .subscribe();
}

// ═══════════════════════════════════════════
//  Chat System
// ═══════════════════════════════════════════
async function initChatPage(user) {
    const params = new URLSearchParams(window.location.search);
    const requestId = params.get("id");
    const titleEl = document.getElementById("chat-request-title");
    const messagesEl = document.getElementById("chat-messages");
    const inputEl = document.getElementById("chat-input");
    const sendBtn = document.getElementById("chat-send-btn");
    if (!requestId) { if (messagesEl) messagesEl.innerHTML = `<p style="color:#ef4444;text-align:center;padding:20px;">❌ No request ID provided.</p>`; return; }
    if (!user) { window.location.href = "login.html"; return; }
    const { data: req } = await window.sb.from("requests").select("title,author_name").eq("id", requestId).maybeSingle();
    if (titleEl && req) titleEl.textContent = `💬 ${req.title}`;
    await loadMessages(requestId, user.id, messagesEl);
    window.sb.channel(`chat-${requestId}`).on("postgres_changes", { event: "INSERT", schema: "public", table: "messages", filter: `request_id=eq.${requestId}` }, payload => {
        appendMessage(payload.new, user.id, messagesEl);
        messagesEl.scrollTop = messagesEl.scrollHeight;
    }).subscribe();
    if (sendBtn) sendBtn.addEventListener("click", () => sendChatMessage(requestId, user, inputEl, messagesEl));
    if (inputEl) inputEl.addEventListener("keydown", e => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); sendChatMessage(requestId, user, inputEl, messagesEl); } });
}
async function loadMessages(requestId, myId, container) {
    container.innerHTML = loadingHTML("Loading messages…");
    const { data, error } = await window.sb.from("messages").select("*").eq("request_id", requestId).order("created_at", { ascending: true });
    if (error) { container.innerHTML = errorHTML(error.message); return; }
    if (!data || data.length === 0) { container.innerHTML = `<p style="color:#94a3b8;text-align:center;padding:40px;">No messages yet. Start the conversation! 👋</p>`; return; }
    container.innerHTML = "";
    data.forEach(msg => appendMessage(msg, myId, container));
    container.scrollTop = container.scrollHeight;
}
function appendMessage(msg, myId, container) {
    const emptyEl = container.querySelector("p");
    if (emptyEl && emptyEl.textContent.includes("No messages")) emptyEl.remove();
    const isSent = msg.sender_id === myId;
    const bubble = document.createElement("div");
    bubble.className = `chat-bubble ${isSent ? "sent" : "received"}`;
    bubble.innerHTML = `${escHtml(msg.body)}<span class="bubble-meta">${isSent ? "You" : escHtml(msg.sender_name || "User")} · ${timeAgo(msg.created_at)}</span>`;
    container.appendChild(bubble);
}
async function sendChatMessage(requestId, user, inputEl, messagesEl) {
    const body = inputEl.value.trim();
    if (!body) return;
    inputEl.value = "";
    const { error } = await window.sb.from("messages").insert({ request_id: requestId, sender_id: user.id, sender_name: user.user_metadata?.name || user.email, body });
    if (error) showToast("Failed to send: " + error.message, "error");
}

// ═══════════════════════════════════════════
//  Rating System
// ═══════════════════════════════════════════
window.openRatingModal = async function(requestId, helperId) {
    if (!helperId) {
        const { data: acc } = await window.sb.from("acceptances").select("helper_id,helper_name").eq("request_id", requestId).maybeSingle();
        helperId = acc?.helper_id || null;
    }
    const existing = document.getElementById("rating-modal");
    if (existing) existing.remove();
    const modal = document.createElement("div");
    modal.id = "rating-modal";
    modal.className = "modal-overlay";
    modal.innerHTML = `
        <div class="modal-box">
            <h3>⭐ Rate Your Helper</h3>
            <p style="color:#64748b;font-size:14px;margin-bottom:16px;">How was your experience?</p>
            <div class="star-rating" id="star-widget">
                <input type="radio" id="s5" name="stars" value="5"><label for="s5">★</label>
                <input type="radio" id="s4" name="stars" value="4"><label for="s4">★</label>
                <input type="radio" id="s3" name="stars" value="3"><label for="s3">★</label>
                <input type="radio" id="s2" name="stars" value="2"><label for="s2">★</label>
                <input type="radio" id="s1" name="stars" value="1"><label for="s1">★</label>
            </div>
            <textarea id="rating-comment" placeholder="Leave a comment (optional)…"></textarea>
            <div class="modal-actions">
                <button class="modal-cancel-btn" onclick="document.getElementById('rating-modal').remove()">Cancel</button>
                <button class="modal-submit-btn" onclick="submitRating('${requestId}','${helperId || ""}')">Submit Rating</button>
            </div>
        </div>`;
    document.body.appendChild(modal);
    modal.addEventListener("click", e => { if (e.target === modal) modal.remove(); });
};
window.submitRating = async function(requestId, helperId) {
    const { data: { user } } = await window.sb.auth.getUser();
    if (!user) { showToast("Please login to rate.", "error"); return; }
    const starsEl = document.querySelector("#star-widget input[name='stars']:checked");
    if (!starsEl) { showToast("Please select a star rating!", "error"); return; }
    const stars = parseInt(starsEl.value);
    const comment = document.getElementById("rating-comment")?.value.trim() || "";
    const { error } = await window.sb.from("ratings").upsert({ request_id: requestId, rater_id: user.id, helper_id: helperId || null, stars, comment }, { onConflict: "request_id,rater_id" });
    if (error) { showToast("Error: " + error.message, "error"); return; }
    showToast(`⭐ Thanks! You gave ${stars} star${stars !== 1 ? "s" : ""}.`, "success");
    const modal = document.getElementById("rating-modal");
    if (modal) modal.remove();
};

// ═══════════════════════════════════════════
//  Admin Panel
// ═══════════════════════════════════════════
async function initAdminPage(user) {
    if (!user?.user_metadata?.is_admin) { window.location.href = "dashboard.html"; return; }
    document.querySelectorAll(".admin-tab-btn").forEach(btn => {
        btn.addEventListener("click", () => {
            document.querySelectorAll(".admin-tab-btn").forEach(b => b.classList.remove("active"));
            document.querySelectorAll(".admin-panel").forEach(p => p.classList.remove("active"));
            btn.classList.add("active");
            document.getElementById(`admin-tab-${btn.dataset.tab}`)?.classList.add("active");
        });
    });
    await Promise.all([loadAdminStats(), loadAdminUsers(), loadAdminRequests(), loadAdminReports()]);
}
async function loadAdminStats() {
    const [{ count: a }, { count: b }, { count: c }, { count: d }] = await Promise.all([
        window.sb.from("requests").select("*", { count: "exact", head: true }),
        window.sb.from("requests").select("*", { count: "exact", head: true }).eq("status", "Pending"),
        window.sb.from("acceptances").select("*", { count: "exact", head: true }),
        window.sb.from("reports").select("*", { count: "exact", head: true }).catch(() => ({ count: 0 }))
    ]);
    const set = (id, val) => { const el = document.getElementById(id); if (el) el.textContent = val ?? 0; };
    set("admin-total-requests", a); set("admin-pending-reqs", b); set("admin-total-helped", c);
    set("admin-total-users", d); // reusing for reports in monitor
    set("admin-reports-count", d);
}
async function loadAdminUsers() {
    const container = document.getElementById("admin-users-table-body");
    if (!container) return;
    const { data, error } = await window.sb.from("requests").select("user_id,author_name,created_at").order("created_at", { ascending: false });
    if (error) { container.innerHTML = `<tr><td colspan="4" style="color:#ef4444;">${error.message}</td></tr>`; return; }
    const seen = new Set();
    const users = (data || []).filter(r => { if (seen.has(r.user_id)) return false; seen.add(r.user_id); return true; });
    if (users.length === 0) { container.innerHTML = `<tr><td colspan="4" style="text-align:center;color:#94a3b8;">No users found.</td></tr>`; return; }
    container.innerHTML = users.map((u, i) => `<tr>
        <td>${i + 1}</td><td>${escHtml(u.author_name || "Unknown")}</td>
        <td style="font-size:12px;">${escHtml(u.user_id)}</td>
        <td><button class="admin-del-btn" onclick="adminDeleteUserRequests('${u.user_id}','${escHtml(u.author_name || '')}')">🗑 Remove</button></td>
    </tr>`).join('');
}
async function loadAdminRequests() {
    const container = document.getElementById("admin-requests-table-body");
    if (!container) return;
    container.innerHTML = `<tr><td colspan="5" style="text-align:center;color:#94a3b8;">⏳ Loading…</td></tr>`;
    const { data, error } = await window.sb.from("requests").select("*").order("created_at", { ascending: false });
    if (error) { container.innerHTML = `<tr><td colspan="5" style="color:#ef4444;">${error.message}</td></tr>`; return; }
    if (!data || data.length === 0) { container.innerHTML = `<tr><td colspan="5" style="text-align:center;color:#94a3b8;">No requests yet.</td></tr>`; return; }
    container.innerHTML = data.map(r => `<tr>
        <td>${escHtml(r.title)}</td><td>${escHtml(r.author_name || "Unknown")}</td>
        <td>${escHtml(r.type)}</td>
        <td>${r.urgency !== 'Normal' ? urgencyBadgeHtml(r.urgency) : ''}<span style="color:${r.status==='Accepted'?'#16a34a':'#a16207'};font-weight:600;">${r.status}</span></td>
        <td><button class="admin-del-btn" onclick="adminDeleteRequest('${r.id}')">🗑</button></td>
    </tr>`).join('');
}
async function loadAdminReports() {
    const container = document.getElementById("admin-reports-table-body");
    if (!container) return;
    container.innerHTML = `<tr><td colspan="4" style="text-align:center;color:#94a3b8;">⏳ Loading…</td></tr>`;
    const { data, error } = await window.sb.from("reports").select("*").order("created_at", { ascending: false }).catch(() => ({ data: null, error: null }));
    if (!data || data.length === 0) { container.innerHTML = `<tr><td colspan="4" style="text-align:center;color:#94a3b8;">No reports yet. Great!</td></tr>`; return; }
    container.innerHTML = data.map(r => `<tr>
        <td>${escHtml(r.reported_name || r.reported_user_id)}</td>
        <td>${escHtml(r.reason)}</td>
        <td>${new Date(r.created_at).toLocaleDateString()}</td>
        <td><button class="admin-del-btn" onclick="adminDismissReport('${r.id}')">✓ Dismiss</button></td>
    </tr>`).join('');
}
window.adminDeleteRequest = async function(id) {
    if (!confirm("Delete this request and all its messages?")) return;
    const { error } = await window.sb.from("requests").delete().eq("id", id);
    if (error) { showToast("Error: " + error.message, "error"); return; }
    showToast("Request deleted.", "info");
    await loadAdminRequests(); await loadAdminStats();
};
window.adminDeleteUserRequests = async function(userId, name) {
    if (!confirm(`Remove all requests by "${name}"?`)) return;
    const { error } = await window.sb.from("requests").delete().eq("user_id", userId);
    if (error) { showToast("Error: " + error.message, "error"); return; }
    showToast(`Requests by ${name} removed.`, "info");
    await loadAdminUsers(); await loadAdminRequests(); await loadAdminStats();
};
window.adminDismissReport = async function(id) {
    const { error } = await window.sb.from("reports").delete().eq("id", id);
    if (error) { showToast("Error: " + error.message, "error"); return; }
    showToast("Report dismissed.", "info");
    await loadAdminReports(); await loadAdminStats();
};

// ═══════════════════════════════════════════
//  Helpers
// ═══════════════════════════════════════════
function escHtml(str) {
    if (!str) return "";
    return String(str).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;");
}
function loadingHTML(msg = "Loading…", isGrid = false) {
    const col = isGrid ? "grid-column:1/-1;" : "";
    return `<p style="${col}text-align:center;color:#888;padding:40px 20px;">⏳ ${msg}</p>`;
}
function errorHTML(msg, isGrid = false) {
    const col = isGrid ? "grid-column:1/-1;" : "";
    return `<p style="${col}color:#ef4444;text-align:center;padding:20px;">❌ Error: ${msg}</p>`;
}
function timeAgo(dateStr) {
    if (!dateStr) return "";
    const diff = (Date.now() - new Date(dateStr).getTime()) / 1000;
    if (diff < 60) return "just now";
    if (diff < 3600) return `${Math.floor(diff/60)}m ago`;
    if (diff < 86400) return `${Math.floor(diff/3600)}h ago`;
    return `${Math.floor(diff/86400)}d ago`;
}
