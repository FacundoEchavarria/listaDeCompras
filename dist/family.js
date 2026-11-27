import { connectFamilyDriver } from './family-driver.js';
import { familyPath, id, copy, write, check, bumpRevision, byPosition, itemData, visibleItems, recordChanges, templateChanges, shoppingChanges, applyWrites } from './family-core.js';
import { templateItems } from './saved-data.js';

const allowKey = 'mi-compra.family-account';
const ownerPath = 'setup/family';
const receiptsPerPage = 12;
const denied = (error) => (error?.code ?? error?.message)?.includes('permission-denied');

function storedAccount() {
  try { return localStorage.getItem(allowKey); } catch { return null; }
}

function rememberAccount(uid) {
  try {
    if (uid) localStorage.setItem(allowKey, uid);
    else localStorage.removeItem(allowKey);
  } catch { /* The current session still works. */ }
}

export class Family {
  constructor(notify) {
    this.notify = notify;
    this.phase = 'loading';
    this.snapshots = new Map();
    this.watches = new Map();
    this.pending = new Map();
    this.members = [];
    this.showHistory = false;
    this.historyLimit = receiptsPerPage;
  }

  async initialize() {
    if (this.initialized) return;
    if (this.initializing) return this.initializing;
    this.phase = 'loading';
    this.needsReconnect = false;
    this.message = '';
    this.refresh();
    this.initializing = (async () => {
      try {
        this.driver ??= await connectFamilyDriver();
        const config = await this.driver?.init((account) => this.accountChanged(account), () => this.report('No pudimos entrar con Google. Volvé a intentar.'));
        if (!config) {
          this.phase = 'unconfigured';
        } else {
          this.webUrl = config.webUrl;
        }
        this.initialized = true;
        this.refresh();
      } catch {
        this.phase = 'error';
        this.needsReconnect = true;
        this.report('No pudimos abrir el grupo familiar.');
      }
    })().finally(() => { this.initializing = null; });
    return this.initializing;
  }

  reconnect() {
    if (!this.needsReconnect || this.busy || this.closing) return;
    if (!this.initialized) return this.initialize();
    this.accountChanged(this.account, true);
  }

  refresh() {
    if (this.refreshQueued) return;
    this.refreshQueued = true;
    queueMicrotask(() => {
      this.refreshQueued = false;
      this.notify();
    });
  }

  report(message) {
    this.message = message;
    this.refresh();
  }

  stop(prefix = '') {
    for (const [key, registration] of this.watches) {
      if (!key.startsWith(prefix)) continue;
      this.watches.delete(key);
      this.snapshots.delete(key);
      registration.stop?.();
    }
  }

  watch(path, many, onChange, onError = (error) => this.listenerError(error)) {
    if (this.watches.has(path)) return;
    const registration = {};
    const isCurrent = () => this.watches.get(path) === registration;
    const failed = (error) => {
      if (!isCurrent()) return;
      this.watches.delete(path);
      this.snapshots.delete(path);
      registration.stop?.();
      onError(error);
    };
    this.watches.set(path, registration);
    try {
      registration.stop = this.driver.watch(path, many, (snapshot) => {
        if (!isCurrent()) return;
        this.snapshots.set(path, snapshot);
        onChange?.(snapshot);
        this.refresh();
      }, failed);
      if (!isCurrent()) registration.stop?.();
    } catch (error) {
      failed(error);
    }
  }

  listenerError(error) {
    if (denied(error)) this.restrict();
    else {
      this.needsReconnect = true;
      this.base = null;
      this.report('No pudimos actualizar Familia. Revisá tu conexión y volvé a intentar.');
    }
  }

  restrict(watchMembership = true) {
    this.stop(familyPath);
    this.pending.clear();
    this.group = null;
    this.space = null;
    this.base = null;
    this.owner = false;
    this.members = [];
    this.phase = 'denied';
    this.needsReconnect = false;
    this.message = '';
    rememberAccount(null);
    if (watchMembership && this.account?.verified && this.memberPath) this.watchMembership();
    this.refresh();
  }

  accountChanged(account, keepPending = false) {
    if (this.closing && account) return;
    this.session = {};
    this.stop();
    this.snapshots.clear();
    if (!keepPending) this.pending.clear();
    this.account = account;
    this.group = null;
    this.space = null;
    this.base = null;
    this.owner = false;
    this.members = [];
    this.message = '';
    this.needsReconnect = false;
    this.memberPath = null;
    this.phase = account ? 'loading' : 'signed-out';
    if (!account?.verified || !/^[^\s@/]+@[^\s@/]+\.[^\s@/]+$/.test(account.email ?? '')) {
      if (account) this.phase = 'denied';
      else rememberAccount(null);
      this.refresh();
      return;
    }
    this.memberPath = familyPath + '/members/' + account.email.toLowerCase();
    this.watchMembership();
    this.refresh();
  }

  checkOwner(session, address) {
    this.driver.get(ownerPath).then((doc) => {
      if (session === this.session && doc?.owner === address && !this.owner) {
        this.owner = true;
        rememberAccount(this.account.uid);
        this.join();
        this.watch(familyPath + '/members', true, ({ data }) => { this.members = data; });
        this.refresh();
      }
    }).catch(() => {});
  }

  watchMembership() {
    this.watch(this.memberPath, false, (snapshot) => {
      if (!snapshot.cached) {
        if (!this.owner) this.checkOwner(this.session, this.account.email.toLowerCase());
        if (snapshot.data) {
          rememberAccount(this.account.uid);
          this.join();
        } else if (!this.owner) {
          if (this.phase !== 'denied') this.restrict();
        }
      } else if (snapshot.data && storedAccount() === this.account.uid) {
        this.join();
      }
    }, (error) => {
      if (denied(error)) this.restrict(false);
      else this.listenerError(error);
    });
  }

  join() {
    this.watch(familyPath, false, (snapshot) => {
      if (snapshot.cached && !snapshot.data) return;
      const group = snapshot.data;
      const nextSpace = group?.ready ? familyPath + '/spaces/' + group.space : null;
      if (this.space && this.space !== nextSpace) this.stop(this.space + '/');
      this.group = group;
      this.space = nextSpace;
      this.phase = this.space ? 'ready' : 'waiting';
      if (!nextSpace) return;
      for (const kind of ['categories', 'catalog', 'templates']) this.watch(nextSpace + '/' + kind, true);
      this.watch(nextSpace + '/lists', true, () => this.watchLists());
      this.watchLists();
    });
  }

  watchLists() {
    if (!this.space) return;
    const listPath = this.space + '/lists';
    const completed = this.showHistory ? this.completedLists.slice(0, this.historyLimit).map(({ id }) => id) : [];
    const wanted = new Set([this.group.active, ...completed]);
    for (const path of this.watches.keys()) {
      if (path.startsWith(listPath + '/') && !wanted.has(path.split('/').slice(-2)[0])) this.stop(path);
    }
    for (const list of wanted) this.watch(listPath + '/' + list + '/items', true);
  }

  showPurchases(visible) {
    if (this.showHistory === visible) return;
    this.showHistory = visible;
    this.historyLimit = receiptsPerPage;
    this.watchLists();
    this.refresh();
  }

  showMorePurchases() {
    this.historyLimit += receiptsPerPage;
    this.watchLists();
    this.refresh();
  }

  get completedLists() {
    return (this.snapshots.get(this.space + '/lists')?.data ?? [])
      .filter(({ status, completedAt }) => status === 'completed' && completedAt)
      .sort((a, b) => b.completedAt.localeCompare(a.completedAt));
  }

  records(path) {
    return applyWrites(this.snapshots.get(path)?.data ?? [], path, [...this.pending.values()].flat()).sort(byPosition);
  }

  get currentList() {
    if (!this.space || !this.group) return null;
    return this.snapshots.get(this.space + '/lists')?.data.find(({ id }) => id === this.group.active) ?? null;
  }

  get currentPath() {
    return this.space + '/lists/' + this.group.active;
  }

  get version() {
    const list = this.currentList;
    return list && { active: list.id, revision: list.revision, status: list.status, space: this.group.space };
  }

  get pendingChanges() {
    return this.pending.size > 0 || [...this.snapshots.values()].some(({ pending }) => pending);
  }

  get cached() {
    return globalThis.navigator?.onLine === false
      || Boolean(this.snapshots.get(familyPath)?.cached)
      || Boolean(this.space && this.snapshots.get(this.space + '/lists')?.cached);
  }

  view(order) {
    const list = this.currentList;
    if (this.phase !== 'ready' || this.needsReconnect || !list) return null;
    const activeItems = this.snapshots.get(this.currentPath + '/items');
    if (['catalog', 'categories', 'templates'].some((kind) => !this.snapshots.has(this.space + '/' + kind))
        || !activeItems || (list.status === 'completed' && activeItems.pending)) return null;
    const categories = this.records(this.space + '/categories');
    if (!categories.length) return null;
    const catalog = this.records(this.space + '/catalog');
    const history = this.completedLists
      .flatMap(({ id, completedAt }) => {
        const items = this.snapshots.get(this.space + '/lists/' + id + '/items');
        if (!items || items.pending || (items.cached && !items.data.length)) return [];
        return [{ id, date: completedAt, products: visibleItems(items.data) }];
      });
    const result = {
      categories,
      catalog,
      templates: this.records(this.space + '/templates')
        .filter(({ removed }) => !removed)
        .map((template) => ({ ...template, items: templateItems(template.items) })),
      products: visibleItems(list.status === 'completed' ? activeItems.data : this.records(this.currentPath + '/items')),
      completedAt: list.status === 'completed' ? list.completedAt ?? new Date().toISOString() : null,
      history,
      order: { ...order },
    };
    this.base = copy(result);
    return result;
  }

  save(next) {
    const before = this.base;
    if (!before || !this.currentList || this.busy) return;
    const categories = recordChanges(this.space + '/categories', before.categories, next.categories, true);
    const templatePath = this.space + '/templates';
    const visibleTemplates = new Set(before.templates.map(({ id }) => id));
    const retired = this.records(templatePath).filter(({ id, removed }) => removed && !visibleTemplates.has(id));
    const shared = [
      ...recordChanges(this.space + '/catalog', before.catalog, next.catalog),
      ...templateChanges(templatePath, [...before.templates, ...retired], next.templates),
    ];
    const items = this.currentList.status === 'open' ? shoppingChanges(this.currentPath, before.products, next.products) : [];
    this.base = copy(next);
    if (categories.length) this.queue(categories);
    if (shared.length) {
      for (let index = 0; index < shared.length; index += 100) this.queue(shared.slice(index, index + 100));
    }
    for (const item of items) {
      this.queue([item, bumpRevision(this.currentPath)], item.action === 'set' ? item.path : null);
    }
  }

  queue(writes, possibleDuplicate) {
    const operation = id();
    const account = this.account;
    this.pending.set(operation, writes);
    this.refresh();
    this.driver.commit(writes).catch(async (error) => {
      if (account !== this.account || this.phase === 'denied') return;
      if (possibleDuplicate && denied(error)) {
        const existing = await this.driver.get(possibleDuplicate).catch(() => null);
        if (existing && !existing.removed) return;
      }
      this.report('No se guardó un cambio en Familia. Revisá los datos actualizados.');
    }).finally(() => {
      this.pending.delete(operation);
      this.refresh();
    });
  }

  async signIn() {
    if (this.closing) return;
    this.message = '';
    try { await this.driver.signIn(); }
    catch (error) {
      this.report(error.message === 'no-credentials'
        ? 'No encontramos una cuenta de Google en este celular. Agregá una y volvé a intentar.'
        : 'No pudimos entrar con Google. Volvé a intentar.');
    }
  }

  async signOut() {
    this.closing = true;
    this.session = null;
    this.stop();
    this.snapshots.clear();
    this.pending.clear();
    this.account = null;
    this.base = null;
    this.group = null;
    this.space = null;
    this.members = [];
    this.owner = false;
    this.phase = 'signed-out';
    this.needsReconnect = false;
    this.message = '';
    rememberAccount(null);
    this.refresh();
    try { await this.driver.signOut(); }
    catch (error) {
      if (error.message === 'cache') this.report('Cerraste sesión. No pudimos borrar la copia sin conexión de Familia.');
      else {
        this.initialized = false;
        this.phase = 'error';
        this.needsReconnect = true;
        this.report('No pudimos confirmar el cierre de sesión. Volvé a intentar la conexión.');
      }
    }
    finally {
      this.closing = false;
      this.refresh();
    }
  }

  async invite(address) {
    const email = address.trim().toLowerCase();
    if (!/^[^\s@/]+@[^\s@/]+\.[^\s@/]+$/.test(email)) throw new Error('correo');
    await this.driver.get(ownerPath);
    await this.driver.commit([write(familyPath + '/members/' + email, 'set', { email })]);
  }

  async revoke(address) {
    await this.driver.get(ownerPath);
    await this.driver.commit([write(familyPath + '/members/' + address, 'delete')]);
  }

  async commitChunks(writes) {
    for (let index = 0; index < writes.length; index += 100) await this.driver.commit(writes.slice(index, index + 100));
  }

  async draft(space, products) {
    const list = id();
    const path = space + '/lists/' + list;
    await this.driver.commit([write(path, 'set', { status: 'draft', revision: 0, createdBy: this.account.uid, completedAt: null })]);
    const unique = new Map(products.map((product) => [product.catalogId, product]));
    await this.commitChunks([...unique.values()].map((product, index) =>
      write(path + '/items/' + product.catalogId, 'set', itemData(product, index))));
    return { list, path };
  }

  async importPersonal(personal) {
    if (!this.owner || this.busy) return;
    const snapshot = copy(personal);
    await this.run(async () => {
      const existing = await this.driver.get(familyPath);
      if (existing?.ready) throw new Error('conflict');
      const space = id();
      const path = familyPath + '/spaces/' + space;
      const expected = existing ? { ready: false, active: '', space: existing.space } : null;
      await this.driver.commit([write(familyPath, 'set', { ready: false, active: '', space })], [check(familyPath, expected)]);
      for (const kind of ['catalog', 'categories', 'templates']) {
        await this.commitChunks(snapshot[kind].map(({ id: record, ...data }, position) =>
          write(path + '/' + kind + '/' + record, 'set', { ...data, position })));
      }
      const { list, path: listPath } = await this.draft(path, snapshot.products);
      await this.driver.commit([
        write(listPath, 'update', { status: 'open' }),
        write(familyPath, 'update', { active: list, ready: true }),
      ], [check(familyPath, { space, ready: false, active: '' })]);
    });
  }

  async purchase(action, expected, products) {
    if (this.pendingChanges || !expected || this.busy) throw new Error('pending');
    await this.run(async () => {
      const space = familyPath + '/spaces/' + expected.space;
      const path = space + '/lists/' + expected.active;
      const checks = [
        check(familyPath, { active: expected.active, space: expected.space, ready: true }),
        check(path, { status: expected.status, revision: expected.revision }),
      ];
      const server = await this.driver.get(path);
      if (!server || server.revision !== expected.revision || server.status !== expected.status) throw new Error('conflict');
      if (action === 'finish') {
        await this.driver.commit([write(path, 'update', { status: 'completed', completedAt: { $now: true } })], checks);
      } else {
        const { list, path: listPath } = await this.draft(space, products);
        const changes = [
          write(listPath, 'update', { status: 'open' }),
          write(familyPath, 'update', { active: list }),
        ];
        if (expected.status === 'open') changes.push(write(path, 'update', { status: 'discarded' }));
        await this.driver.commit(changes, checks);
      }
    });
  }

  async run(action) {
    this.busy = true;
    this.message = '';
    this.refresh();
    try { return await action(); }
    finally {
      this.busy = false;
      this.refresh();
    }
  }
}
