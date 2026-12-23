self.addEventListener('install', event => event.waitUntil(self.skipWaiting()))
self.addEventListener('push', event => {
  let payload
  try { payload = event.data?.json() } catch { return }
  if (!['practice', 'school'].includes(payload?.kind)) return
  const school = payload.kind === 'school'
  event.waitUntil(self.registration.showNotification(payload.title, {
    body: payload.body,
    ...(school ? {} : { tag: 'vrrg-practice-maths', renotify: true }),
    data: { remote: true, school },
  }))
})

// Practice and real WebUntis alerts share this worker.
self.addEventListener('activate', event => event.waitUntil(self.clients.claim()))
self.addEventListener('notificationclick', event => {
  if (event.notification.data?.remote) {
    event.notification.close()
    const href = new URL(event.notification.data.school ? './' : './?alerts=1', self.registration.scope).href
    event.waitUntil(self.clients.openWindow(href))
    return
  }
  const day = event.notification.data?.schoolDay
  if (!day && event.notification.tag !== 'vrrg-practice-maths') return
  event.notification.close()
  event.waitUntil((async () => {
    const url = new URL(self.registration.scope)
    const windows = await self.clients.matchAll({ type: 'window', includeUncontrolled: true })
    const app = windows.find(client => {
      const page = new URL(client.url)
      return page.origin === url.origin && page.pathname === url.pathname &&
        (!day || !page.searchParams.has('practice'))
    })
    if (app) {
      if (day) app.postMessage({ schoolDay: day })
      return app.focus()
    }
    if (day) return self.clients.openWindow(new URL('?schoolDay=' + encodeURIComponent(day), url).href)
    return self.clients.openWindow(new URL('?practice=math', url).href)
  })())
})
