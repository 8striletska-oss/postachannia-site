// Сповіщення в браузері через Firebase. Підключається на сайті й в адмінці.
(function () {
  const BASE = new URL('.', document.currentScript.src).href;   // .../arm/
  let messaging = null, registration = null, listening = false;

  function supported() {
    return window.isSecureContext && 'serviceWorker' in navigator && 'Notification' in window && 'PushManager' in window
      && typeof firebase !== 'undefined' && self.FIREBASE_CONFIG;
  }

  async function setup() {
    if (!registration) {
      registration = await navigator.serviceWorker.register(BASE + 'sw.js', { scope: BASE });
      await navigator.serviceWorker.ready;
    }
    if (!messaging) {
      if (!firebase.apps.length) firebase.initializeApp(self.FIREBASE_CONFIG);
      messaging = firebase.messaging();
    }
  }

  window.WebPush = {
    supported,
    /** 'granted' | 'default' | 'denied' | 'unsupported' */
    state() { return supported() ? Notification.permission : 'unsupported'; },

    /**
     * Увімкнути сповіщення й передати токен серверу через register(token).
     * ask=false: нічого не питати, лише оновити токен, якщо дозвіл уже є.
     */
    async enable(register, ask) {
      if (!supported()) return 'unsupported';
      if (Notification.permission === 'denied') return 'denied';
      if (Notification.permission !== 'granted') {
        if (!ask) return 'default';
        const p = await Notification.requestPermission();
        if (p !== 'granted') return p;
      }
      await setup();
      const token = await messaging.getToken({ vapidKey: self.FIREBASE_VAPID_KEY, serviceWorkerRegistration: registration });
      if (!token) return 'error';
      await register(token);
      return 'granted';
    },

    /** Сповіщення, що прийшло, коли сторінка відкрита. */
    async onMessage(handler) {
      if (listening || !supported() || Notification.permission !== 'granted') return;
      await setup();
      listening = true;
      messaging.onMessage(payload => {
        const n = payload.notification || {};
        if (document.hidden) {
          registration.showNotification(n.title || 'Постачання', { body: n.body || '', data: { url: location.href } });
        }
        handler(n.title || '', n.body || '', payload.data || {});
      });
    }
  };
})();
