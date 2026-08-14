// =============================================
// StudentsHelper — google-auth.js
// Google OAuth via Supabase + Profile Photo Sync
// =============================================

// ── 1. Google Sign-In ─────────────────────────
window.loginWithGoogle = async function() {
    const btn      = document.getElementById('google-signin-btn');
    const spinner  = document.getElementById('google-spinner');
    const iconWrap = btn?.querySelector('.google-icon-wrap');
    const errBar   = document.getElementById('login-error-msg');

    // --- Loading state ---
    if (btn) {
        btn.disabled = true;
        btn.classList.add('loading');
    }
    if (spinner)  spinner.style.display  = 'flex';
    if (iconWrap) iconWrap.style.opacity = '0.5';
    if (errBar)   errBar.style.display   = 'none';

    try {
        const { data, error } = await window.sb.auth.signInWithOAuth({
            provider: 'google',
            options: {
                redirectTo: `${window.location.origin}/dashboard.html`,
                queryParams: {
                    access_type: 'offline',
                    prompt: 'select_account',   // always show account picker
                }
            }
        });

        if (error) throw error;
        // Supabase will redirect to Google — no further action needed here.
        // The user comes BACK to dashboard.html after OAuth completes.

    } catch (err) {
        // Reset button
        if (btn)     { btn.disabled = false; btn.classList.remove('loading'); }
        if (spinner)  spinner.style.display  = 'none';
        if (iconWrap) iconWrap.style.opacity = '1';

        // Show error
        const msg = err?.message || 'Google sign-in failed. Please try again.';
        showLoginError('⚠️ ' + msg);
    }
};

// ── 2. Handle OAuth callback (runs on dashboard) ──
// After Google redirects back, Supabase automatically restores the session.
// We listen for the auth state change and store the user's Google photo.
window.addEventListener('DOMContentLoaded', async () => {
    if (!window.sb) return;

    // Listen for auth state (fires on OAuth redirect return)
    window.sb.auth.onAuthStateChange(async (event, session) => {
        if ((event === 'SIGNED_IN' || event === 'TOKEN_REFRESHED') && session?.user) {
            await _syncGoogleProfile(session.user);
        }
    });

    // Also check current session (handles page reload after login)
    try {
        const { data: { user } } = await window.sb.auth.getUser();
        if (user) await _syncGoogleProfile(user);
    } catch (_) {}
});

// ── 3. Sync Google profile photo + name to localStorage ──
async function _syncGoogleProfile(user) {
    if (!user) return;

    // Google provides the photo in user_metadata
    const googlePhoto = user.user_metadata?.avatar_url
                     || user.user_metadata?.picture
                     || null;

    const googleName  = user.user_metadata?.full_name
                     || user.user_metadata?.name
                     || null;

    // ── Save photo to localStorage (used by avatar system) ──
    if (googlePhoto) {
        try {
            // Only overwrite if user hasn't manually set a custom photo
            const existingCustom = localStorage.getItem('sh_avatar_custom_' + user.id);
            if (!existingCustom) {
                // Fetch the photo as base64 (to avoid CORS on profile page)
                const b64 = await _fetchImageAsBase64(googlePhoto);
                if (b64) {
                    localStorage.setItem('sh_avatar_' + user.id, b64);
                } else {
                    // Fallback: just store the URL directly
                    localStorage.setItem('sh_avatar_' + user.id, googlePhoto);
                }
            }
        } catch (_) {
            // Non-critical: skip if localStorage fails
        }
    }

    // ── Update sidebar avatar immediately if it's visible ──
    const sidebarAvatar = document.querySelector('.sidebar-user-avatar');
    if (sidebarAvatar && googlePhoto) {
        sidebarAvatar.style.background = 'none';
        sidebarAvatar.innerHTML = `
            <img src="${googlePhoto}"
                 alt="Google profile"
                 style="width:100%;height:100%;object-fit:cover;border-radius:50%;display:block;"
                 onerror="this.style.display='none'">`;
    }

    // ── Update profile avatar img if on profile page ──
    const avatarImg = document.getElementById('avatar-img');
    if (avatarImg && googlePhoto && avatarImg.style.display === 'none') {
        avatarImg.src = googlePhoto;
        avatarImg.style.display = 'block';
        document.getElementById('avatar-initials')?.style.setProperty('display', 'none');
        document.getElementById('avatar-wrap')?.classList.add('has-photo');
    }

    // ── Display Google name in dashboard title ──
    if (googleName) {
        const title = document.querySelector('.dashboard-title');
        if (title) title.textContent = `Welcome, ${googleName.split(' ')[0]}! 👋`;
    }

    // ── Show a welcome toast on first Google login ──
    if (sessionStorage.getItem('google_login_welcomed')) return;
    if (window.location.pathname.includes('dashboard')) {
        await _delay(800);
        window.showToast?.(
            `👋 Welcome${googleName ? ', ' + googleName.split(' ')[0] : ''}! Logged in with Google.`,
            'success'
        );
        sessionStorage.setItem('google_login_welcomed', '1');
    }
}

// ── 4. Fetch Google photo as base64 ──────────
async function _fetchImageAsBase64(url) {
    try {
        const resp = await fetch(url, { mode: 'cors' });
        if (!resp.ok) return null;
        const blob = await resp.blob();
        return new Promise((resolve) => {
            const reader = new FileReader();
            reader.onloadend = () => resolve(reader.result);
            reader.onerror  = () => resolve(null);
            reader.readAsDataURL(blob);
        });
    } catch (_) {
        return null;
    }
}

// ── 5. Login-page helpers ─────────────────────
window.showLoginError = function(msg) {
    const bar = document.getElementById('login-error-msg');
    if (!bar) { alert(msg); return; }
    bar.textContent = msg;
    bar.style.display = 'flex';
    // Auto-hide after 6s
    clearTimeout(bar._timeout);
    bar._timeout = setTimeout(() => { bar.style.display = 'none'; }, 6000);
};

window.togglePasswordVisibility = function() {
    const input  = document.getElementById('loginPassword');
    const toggle = document.getElementById('pwd-toggle');
    if (!input) return;
    const isPass = input.type === 'password';
    input.type   = isPass ? 'text' : 'password';
    if (toggle) toggle.textContent = isPass ? '🙈' : '👁';
};

// ── Utilities ─────────────────────────────────
function _delay(ms) { return new Promise(r => setTimeout(r, ms)); }
