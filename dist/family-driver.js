function nativeDriver(channel) {
  let sequence = 0;
  let accountChanged;
  let authError;
  const requests = new Map();
  const listeners = new Map();

  channel.onmessage = (message) => {
    const data = JSON.parse(message.data);
    if (data.event === 'auth') accountChanged(data.value);
    else if (data.event === 'authError') authError(new Error(data.error));
    else if (data.event === 'watch') {
      const listener = listeners.get(data.id);
      if (data.error) listener?.fail(new Error(data.error));
      else listener?.next(data.value);
    } else {
      const request = requests.get(data.id);
      requests.delete(data.id);
      if (data.error) request?.reject(new Error(data.error));
      else request?.resolve(data.value);
    }
  };

  function call(method, fields = {}) {
    const id = String(++sequence);
    return new Promise((resolve, reject) => {
      requests.set(id, { resolve, reject });
      try {
        channel.postMessage(JSON.stringify({ id, method, ...fields }));
      } catch (error) {
        requests.delete(id);
        reject(error);
      }
    });
  }

  return {
    init(onAccount, onError) {
      accountChanged = onAccount;
      authError = onError;
      return call('init');
    },
    signIn: () => call('signIn'),
    signOut: () => call('signOut'),
    get: (path, many = false) => call('get', { path, many }),
    commit: (changes, checks = []) => call('commit', { changes, checks }),
    watch(path, many, next, fail) {
      const id = String(++sequence);
      listeners.set(id, { next, fail });
      try {
        channel.postMessage(JSON.stringify({ id, method: 'watch', path, many }));
      } catch (error) {
        listeners.delete(id);
        throw error;
      }
      return () => {
        listeners.delete(id);
        try { channel.postMessage(JSON.stringify({ id, method: 'unwatch' })); }
        catch { /* The local callback has been removed. */ }
      };
    },
  };
}

export async function connectFamilyDriver() {
  if (window.MiCompraFamily) return nativeDriver(window.MiCompraFamily);
  if (location.hostname === 'appassets.androidplatform.net') return null;
  const response = await fetch('./family-config.json');
  if (!response.ok) throw new Error('config');
  const config = await response.json();
  if (!config.projectId) return null;
  const { createWebDriver } = await import('./assets/family-web.js');
  return createWebDriver(config);
}
