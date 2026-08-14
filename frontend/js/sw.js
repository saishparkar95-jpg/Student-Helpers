// =============================================
// StudentsHelper — Service Worker (PWA)
// =============================================
const CACHE_NAME = 'studentshelper-v2';
const STATIC_ASSETS = [
    '/',
    '/index.html',
    '/dashboard.html',
    '/login.html',
    '/register.html',
    '/help-others.html',
    '/view-requests.html',
    '/my-requests.html',
    '/request-help.html',
    '/notifications.html',
    '/profile.html',
    '/analytics.html',
    '/map.html',
    '/css/style.css',
    '/js/script.js',
    '/js/supabase.js',
    '/js/theme.js',
    '/icon-192.svg',
    '/manifest.json'
];

// ── Install: cache static assets ──────────
self.addEventListener('install', event => {
    self.skipWaiting();
    event.waitUntil(
        caches.open(CACHE_NAME).then(cache => {
            return cache.addAll(STATIC_ASSETS.map(url => new Request(url, { cache: 'reload' })));
        }).catch(() => {}) // non-fatal if some assets fail
    );
});

// ── Activate: clear old caches ────────────
self.addEventListener('activate', event => {
    event.waitUntil(
        caches.keys().then(keys =>
            Promise.all(keys.filter(k => k !== CACHE_NAME).map(k => caches.delete(k)))
        ).then(() => self.clients.claim())
    );
});

// ── Fetch: cache-first for static, network for API ──
self.addEventListener('fetch', event => {
    const url = new URL(event.request.url);

    // Skip Supabase API calls — always network
    if (url.hostname.includes('supabase.co') || url.hostname.includes('supabase.io')) {
        return;
    }

    // Skip CDN calls — always network
    if (url.hostname !== self.location.hostname) {
        return;
    }

    event.respondWith(
        caches.match(event.request).then(cached => {
            if (cached) return cached;
            return fetch(event.request).then(response => {
                // Cache successful GET responses
                if (response.ok && event.request.method === 'GET') {
                    const clone = response.clone();
                    caches.open(CACHE_NAME).then(cache => cache.put(event.request, clone));
                }
                return response;
            }).catch(() => {
                // Offline fallback — return cached index
                if (event.request.destination === 'document') {
                    return caches.match('/index.html');
                }
            });
        })
    );
});

// ── Push Notifications ───────────────────
self.addEventListener('push', event => {
    const data = event.data?.json().catch(() => null) || {
        title: '📚 StudentsHelper',
        body: 'You have a new notification!'
    };

    event.waitUntil(
        self.registration.showNotification(data.title, {
            body: data.body,
            icon: '/icon-192.svg',
            badge: '/icon-192.svg',
            vibrate: [200, 100, 200],
            tag: 'studentshelper-notification',
            renotify: true,
            data: { url: data.url || '/dashboard.html' }
        })
    );
});

// ── Notification Click ───────────────────
self.addEventListener('notificationclick', event => {
    event.notification.close();
    const targetUrl = event.notification.data?.url || '/dashboard.html';
    event.waitUntil(
        clients.matchAll({ type: 'window' }).then(clientList => {
            for (const client of clientList) {
                if (client.url.includes(self.location.origin) && 'focus' in client) {
                    client.navigate(targetUrl);
                    return client.focus();
                }
            }
            if (clients.openWindow) return clients.openWindow(targetUrl);
        })
    );
});
