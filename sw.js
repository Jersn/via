// 휴대폰 알림을 받아 보여 주고, 누르면 앱의 그 화면을 엽니다. 파일을 저장해 두지는 않습니다.
addEventListener('install', () => skipWaiting());
addEventListener('activate', e => e.waitUntil(clients.claim()));
addEventListener('push', e => {
  let d = {}; try { d = e.data.json(); } catch { /* 내용 없는 알림 */ }
  e.waitUntil(registration.showNotification(d.title || '비아', { body: d.body || '새 소식이 있어요.', tag: d.tag, renotify: !!d.tag, icon: 'icon-192.png', data: d.go || {} }));
});
addEventListener('notificationclick', e => {
  e.notification.close();
  const go = e.notification.data;
  e.waitUntil((async () => {
    const [w] = await clients.matchAll({ type: 'window' });
    if (w) { await w.focus(); w.postMessage({ go }); }
    else await clients.openWindow('./#go=' + encodeURIComponent(JSON.stringify(go)));
  })());
});
