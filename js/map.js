// =============================================
// StudentsHelper — map.js (Leaflet.js)
// =============================================
// Loaded only on map.html — Leaflet CSS + JS must be loaded first

let mapInstance = null;
let markersLayer = null;
let currentUser  = null;
let mapChannelSub = null;

async function initMap() {
    const { data: { user } } = await window.sb.auth.getUser();
    if (!user) { window.location.href = 'login.html'; return; }
    currentUser = user;

    // Default center: India (fallback if GPS denied)
    const DEFAULT_LAT = 20.5937;
    const DEFAULT_LNG = 78.9629;
    const DEFAULT_ZOOM = 12;

    // Init Leaflet map
    mapInstance = L.map('map', {
        zoomControl: true,
        attributionControl: true
    }).setView([DEFAULT_LAT, DEFAULT_LNG], 5);

    // Tile layer — OpenStreetMap (free)
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '© <a href="https://openstreetmap.org/copyright">OpenStreetMap</a> contributors',
        maxZoom: 19
    }).addTo(mapInstance);

    markersLayer = L.layerGroup().addTo(mapInstance);

    // Try GPS
    document.getElementById('map-status').textContent = '📡 Getting your location…';
    navigator.geolocation?.getCurrentPosition(
        pos => {
            const { latitude: lat, longitude: lng } = pos.coords;
            mapInstance.setView([lat, lng], DEFAULT_ZOOM);
            // Add "You are here" marker
            L.circleMarker([lat, lng], {
                radius: 10,
                fillColor: '#6366f1',
                fillOpacity: 1,
                color: '#fff',
                weight: 3
            }).addTo(mapInstance).bindPopup('<strong>📍 You are here</strong>');
            document.getElementById('map-status').textContent = '✅ Location found';
        },
        () => {
            document.getElementById('map-status').textContent = '📍 Using default location (GPS denied)';
        },
        { timeout: 6000 }
    );

    // Load markers
    await loadRequestMarkers();

    // Real-time: reload markers on new request
    mapChannelSub = window.sb.channel('map-requests')
        .on('postgres_changes', { event: '*', schema: 'public', table: 'requests' }, async () => {
            await loadRequestMarkers();
        })
        .subscribe();
}

// ── Load pending request markers ───────────
async function loadRequestMarkers() {
    if (!markersLayer) return;
    markersLayer.clearLayers();

    const { data, error } = await window.sb
        .from('requests')
        .select('*')
        .eq('status', 'Pending')
        .order('created_at', { ascending: false });

    if (error || !data) return;

    const sidebarList = document.getElementById('map-sidebar-list');
    const withCoords  = data.filter(r => r.lat && r.lng);
    const noCoords    = data.filter(r => !r.lat && !r.lng).filter(r => !currentUser || r.user_id !== currentUser.id);

    // Pin markers for requests with GPS coords
    withCoords.forEach(r => {
        const urgencyColor = r.urgency === 'Critical' ? '#ef4444' : r.urgency === 'Urgent' ? '#f59e0b' : '#6366f1';
        const icon = L.divIcon({
            className: '',
            html: `<div style="
                background:${urgencyColor};
                color:white;
                border-radius:50%;
                width:36px;height:36px;
                display:flex;align-items:center;justify-content:center;
                font-size:18px;
                border:3px solid white;
                box-shadow:0 4px 12px rgba(0,0,0,0.3);
                cursor:pointer;
            ">📘</div>`,
            iconSize: [36, 36],
            iconAnchor: [18, 18]
        });

        const expiry = r.expires_at ? `<br><small style="color:#f59e0b;">⏳ ${getMapExpiryLabel(r.expires_at)}</small>` : '';
        const urgencyBadge = r.urgency !== 'Normal'
            ? `<span style="background:${urgencyColor};color:white;padding:2px 8px;border-radius:10px;font-size:11px;">${r.urgency}</span><br>`
            : '';

        const popup = `
            <div style="min-width:200px;font-family:monospace;">
                <strong style="font-size:15px;">${escHtml(r.title)}</strong><br>
                ${urgencyBadge}
                <span style="color:#6366f1;font-weight:600;">${escHtml(r.type)}</span><br>
                <p style="margin:6px 0;color:#555;font-size:13px;">${escHtml(r.description).substring(0,100)}…</p>
                <small style="color:#aaa;">By ${escHtml(r.author_name || 'Anonymous')}</small>
                ${expiry}
                <br><br>
                <button onclick="mapAcceptRequest('${r.id}')"
                    style="background:linear-gradient(135deg,#2563eb,#4f46e5);color:white;border:none;padding:8px 16px;border-radius:8px;cursor:pointer;width:100%;font-family:monospace;">
                    🤝 Help This Student
                </button>
            </div>`;

        L.marker([r.lat, r.lng], { icon })
            .addTo(markersLayer)
            .bindPopup(popup, { maxWidth: 260 });
    });

    // Sidebar: requests without GPS coords
    if (sidebarList) {
        if (noCoords.length === 0 && withCoords.length === 0) {
            sidebarList.innerHTML = '<p style="color:#94a3b8;font-size:14px;padding:20px;text-align:center;">No pending requests right now.</p>';
        } else {
            sidebarList.innerHTML = noCoords.map(r => {
                const urgencyColor = r.urgency === 'Critical' ? '#ef4444' : r.urgency === 'Urgent' ? '#f59e0b' : '#6366f1';
                return `
                <div style="background:white;border-radius:12px;padding:14px;margin-bottom:12px;
                    box-shadow:0 4px 12px rgba(0,0,0,0.07);border-left:4px solid ${urgencyColor};">
                    <strong style="font-size:14px;">${escHtml(r.title)}</strong><br>
                    <span style="color:#6366f1;font-size:12px;font-weight:600;">${escHtml(r.type)}</span>
                    ${r.urgency !== 'Normal' ? `<span style="background:${urgencyColor};color:white;padding:1px 8px;border-radius:8px;font-size:11px;margin-left:6px;">${r.urgency}</span>` : ''}
                    <p style="color:#555;font-size:13px;margin:6px 0;">${escHtml(r.description).substring(0,80)}…</p>
                    <small style="color:#aaa;">By ${escHtml(r.author_name || 'Anonymous')} · 🌐 Online</small><br>
                    <button onclick="mapAcceptRequest('${r.id}')"
                        style="margin-top:8px;background:linear-gradient(135deg,#2563eb,#4f46e5);color:white;border:none;
                        padding:7px 14px;border-radius:8px;cursor:pointer;font-size:13px;width:auto;font-family:monospace;">
                        🤝 Help
                    </button>
                </div>`;
            }).join('');
        }

        // Total count
        const countEl = document.getElementById('map-request-count');
        if (countEl) countEl.textContent = `${data.length} pending request${data.length !== 1 ? 's' : ''}`;
    }
}

// ── Accept from map ──────────────────────
window.mapAcceptRequest = async function(requestId) {
    const { data: { user } } = await window.sb.auth.getUser();
    if (!user) { window.location.href = 'login.html'; return; }

    const { error } = await window.sb.from('acceptances').insert({
        request_id:  requestId,
        helper_id:   user.id,
        helper_name: user.user_metadata?.name || user.email
    });

    if (error && !error.message.includes('duplicate')) {
        alert('Error: ' + error.message); return;
    }

    await window.sb.from('requests').update({ status: 'Accepted' }).eq('id', requestId);
    mapInstance.closePopup();
    await loadRequestMarkers();
    window.showToast?.('🎉 Request accepted! Great job!', 'success');
};

function getMapExpiryLabel(expiresAt) {
    if (!expiresAt) return '';
    const diff = new Date(expiresAt) - Date.now();
    if (diff <= 0) return 'Expired';
    const hrs = Math.floor(diff / 3600000);
    const mins = Math.floor((diff % 3600000) / 60000);
    return hrs > 0 ? `Expires in ${hrs}h ${mins}m` : `Expires in ${mins}m`;
}

function escHtml(str) {
    if (!str) return '';
    return String(str).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}

// Auto-init
window.addEventListener('DOMContentLoaded', initMap);
