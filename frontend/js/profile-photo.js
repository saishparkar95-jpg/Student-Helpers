// =============================================
// StudentsHelper — profile-photo.js
// Complete Profile Photo Management System
// Upload · Validate · Preview · LocalStorage
// =============================================

const AVATAR_KEY_PREFIX  = 'sh_avatar_';
const MAX_BYTES          = 2 * 1024 * 1024; // 2 MB
const ALLOWED_MIME       = ['image/jpeg','image/jpg','image/png'];

let _avatarUserId = null;

// ── Init (called on profile page) ────────────
async function initProfilePhoto() {
    try {
        const { data: { user } } = await window.sb.auth.getUser();
        _avatarUserId = user?.id || 'guest';
    } catch (_) { _avatarUserId = 'guest'; }

    _loadSavedAvatar();
    _wireFileInput();
    _wireDragDrop();
}

// ── Load stored photo ─────────────────────────
function _loadSavedAvatar() {
    const photo = _getStoredPhoto();
    const removeBtn = document.getElementById('avatar-remove-btn');

    if (photo) {
        _renderAvatarImg(photo);
        if (removeBtn) removeBtn.style.display = 'inline-flex';
    } else {
        _renderAvatarDefault();
        if (removeBtn) removeBtn.style.display = 'none';
    }
}

// ── File input change ─────────────────────────
function _wireFileInput() {
    const input = document.getElementById('avatar-file-input');
    if (!input) return;
    input.addEventListener('change', e => {
        const file = e.target.files[0];
        if (file) _processFile(file);
        input.value = ''; // allow re-selecting same file
    });
}

// ── Drag & Drop ───────────────────────────────
function _wireDragDrop() {
    const display = document.getElementById('avatar-display');
    if (!display) return;

    display.addEventListener('click', () => document.getElementById('avatar-file-input')?.click());

    display.addEventListener('dragover', e => {
        e.preventDefault();
        display.classList.add('drag-over');
    });
    display.addEventListener('dragleave', () => display.classList.remove('drag-over'));
    display.addEventListener('drop', e => {
        e.preventDefault();
        display.classList.remove('drag-over');
        const file = e.dataTransfer.files[0];
        if (file) _processFile(file);
    });
}

// ── Process uploaded file ─────────────────────
async function _processFile(file) {
    // Validate type
    if (!ALLOWED_MIME.includes(file.type)) {
        _avatarError('Only JPG and PNG images are allowed.');
        return;
    }
    // Validate size
    if (file.size > MAX_BYTES) {
        const mb = (file.size / 1024 / 1024).toFixed(1);
        _avatarError(`File is too large (${mb} MB). Maximum size is 2 MB.`);
        return;
    }

    _showLoading(true);

    try {
        const dataUrl = await _readAsDataURL(file);

        // Simulate brief processing for smooth UX
        await _delay(500);

        // Save to localStorage
        try {
            localStorage.setItem(AVATAR_KEY_PREFIX + _avatarUserId, dataUrl);
        } catch (storageErr) {
            _showLoading(false);
            _avatarError('Cannot save photo — browser storage is full. Try a smaller image.');
            return;
        }

        _showLoading(false);
        _renderAvatarImg(dataUrl);

        // Show remove button
        const removeBtn = document.getElementById('avatar-remove-btn');
        if (removeBtn) removeBtn.style.display = 'inline-flex';

        // Success pulse animation
        const display = document.getElementById('avatar-display');
        display?.classList.add('avatar-pulse-success');
        setTimeout(() => display?.classList.remove('avatar-pulse-success'), 800);

        // Sync sidebar avatar
        _syncSidebarAvatar(dataUrl);

        window.showToast?.('✅ Profile photo updated!', 'success');

    } catch (err) {
        _showLoading(false);
        _avatarError('Failed to process image. Please try again.');
    }
}

// ── Remove photo ──────────────────────────────
window.removeProfilePhoto = function() {
    if (!confirm('Remove your profile photo and restore the default avatar?')) return;
    localStorage.removeItem(AVATAR_KEY_PREFIX + _avatarUserId);
    _renderAvatarDefault();
    document.getElementById('avatar-remove-btn').style.display = 'none';
    _syncSidebarAvatar(null);
    window.showToast?.('Profile photo removed.', 'info');
};

// ── Trigger file picker (exposed for button) ──
window.triggerAvatarUpload = function() {
    document.getElementById('avatar-file-input')?.click();
};

// ── Render helpers ────────────────────────────
function _renderAvatarImg(src) {
    const img      = document.getElementById('avatar-img');
    const initials = document.getElementById('avatar-initials');
    const wrap     = document.getElementById('avatar-wrap');

    if (img)      { img.src = src; img.style.display = 'block'; }
    if (initials) initials.style.display = 'none';
    if (wrap)     wrap.classList.add('has-photo');
}

function _renderAvatarDefault() {
    const img      = document.getElementById('avatar-img');
    const initials = document.getElementById('avatar-initials');
    const wrap     = document.getElementById('avatar-wrap');

    if (img)      { img.src = ''; img.style.display = 'none'; }
    if (initials) initials.style.display = 'flex';
    if (wrap)     wrap.classList.remove('has-photo');
}

// ── Loading state ─────────────────────────────
function _showLoading(on) {
    const loading = document.getElementById('avatar-loading');
    const overlay = document.getElementById('avatar-overlay');
    const wrap    = document.getElementById('avatar-wrap');
    const hints   = document.getElementById('avatar-hint-text');

    if (loading) loading.style.display = on ? 'flex' : 'none';
    if (overlay) overlay.style.opacity = on ? '0' : '';
    if (hints)   hints.style.opacity   = on ? '0.4' : '1';
    if (wrap)    wrap.classList.toggle('loading', on);
}

// ── Error feedback ────────────────────────────
function _avatarError(msg) {
    window.showToast?.(msg, 'error');
    const display = document.getElementById('avatar-display');
    display?.classList.add('avatar-shake');
    setTimeout(() => display?.classList.remove('avatar-shake'), 500);
}

// ── Sidebar avatar sync ───────────────────────
function _syncSidebarAvatar(src) {
    const sidebarAvatar = document.querySelector('.sidebar-user-avatar');
    if (!sidebarAvatar) return;
    sidebarAvatar.style.background = src ? 'none' : '';
    sidebarAvatar.innerHTML = src
        ? `<img src="${src}" alt="Avatar" style="width:100%;height:100%;object-fit:cover;border-radius:50%;display:block;">`
        : sidebarAvatar.dataset.initials || '';
}

// ── Utilities ─────────────────────────────────
function _readAsDataURL(file) {
    return new Promise((res, rej) => {
        const r = new FileReader();
        r.onload  = e => res(e.target.result);
        r.onerror = rej;
        r.readAsDataURL(file);
    });
}
function _delay(ms) { return new Promise(r => setTimeout(r, ms)); }
function _getStoredPhoto() {
    try { return localStorage.getItem(AVATAR_KEY_PREFIX + _avatarUserId); }
    catch(_) { return null; }
}

// ── Global: update sidebar on every page after login ──
window.syncSidebarAvatarFromStorage = async function() {
    try {
        const { data: { user } } = await window.sb.auth.getUser();
        if (!user) return;
        const photo = localStorage.getItem(AVATAR_KEY_PREFIX + user.id);
        if (!photo) return;
        // Wait up to 1.5s for sidebar injection
        let tries = 0;
        const interval = setInterval(() => {
            const el = document.querySelector('.sidebar-user-avatar');
            if (el) {
                el.style.background = 'none';
                el.innerHTML = `<img src="${photo}" alt="Avatar" style="width:100%;height:100%;object-fit:cover;border-radius:50%;display:block;">`;
                clearInterval(interval);
            }
            if (++tries > 15) clearInterval(interval);
        }, 100);
    } catch(_) {}
};

// ── Boot ──────────────────────────────────────
window.addEventListener('DOMContentLoaded', () => {
    // Profile page: full init
    if (document.getElementById('avatar-wrap')) {
        initProfilePhoto();
    }
    // All pages: sync sidebar avatar from storage
    window.syncSidebarAvatarFromStorage?.();
});
