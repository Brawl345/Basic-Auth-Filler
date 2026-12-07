<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { browser } from 'wxt/browser';
import PasswordInput from '../../components/PasswordInput.vue';
import { t } from '../../lib/i18n';
import {
  isInsecure,
  type Logins,
  normalizeOrigin,
  permissionPattern,
  STORAGE_KEY,
} from '../../lib/logins';

document.title = t('optionsTitle');

const logins = ref<Logins>({});
const missingAccess = ref(new Set<string>());

const site = ref('');
const username = ref('');
const password = ref('');
const error = ref('');
const usernameInput = ref<HTMLInputElement>();
const passwordInput = ref<InstanceType<typeof PasswordInput>>();

const dialog = ref<HTMLDialogElement>();
const editOrigin = ref('');
const editUsername = ref('');
const editPassword = ref('');
const editUsernameInput = ref<HTMLInputElement>();
const editPasswordInput = ref<InstanceType<typeof PasswordInput>>();

const origins = computed(() => Object.keys(logins.value).toSorted());
const formOrigin = computed(() => normalizeOrigin(site.value));
const insecure = computed(() => formOrigin.value !== undefined && isInsecure(formOrigin.value));

async function load(): Promise<void> {
  const stored = await browser.storage.local.get(STORAGE_KEY);
  logins.value = (stored[STORAGE_KEY] ?? {}) as Logins;
  const missing = new Set<string>();
  await Promise.all(
    Object.keys(logins.value).map(async (origin) => {
      const granted = await browser.permissions.contains({ origins: [permissionPattern(origin)] });
      if (!granted) missing.add(origin);
    }),
  );
  missingAccess.value = missing;
}

async function write(next: Logins): Promise<void> {
  const plain: Logins = Object.fromEntries(
    Object.entries(next).map(([origin, login]) => [
      origin,
      { username: login.username, password: login.password },
    ]),
  );
  await browser.storage.local.set({ [STORAGE_KEY]: plain });
  await load();
}

function add(): void {
  error.value = '';
  const origin = formOrigin.value;
  if (origin === undefined) {
    error.value = t('invalidSite');
    return;
  }
  if (Object.hasOwn(logins.value, origin)) {
    error.value = t('alreadySaved');
    return;
  }
  const credentials = { username: username.value, password: password.value };
  // permissions.request needs the user gesture, so it must run before the first await.
  void browser.permissions
    .request({ origins: [permissionPattern(origin)] })
    .then(async (granted) => {
      if (!granted) {
        error.value = t('permissionDenied');
        return;
      }
      await write({ ...logins.value, [origin]: credentials });
      site.value = '';
      username.value = '';
      password.value = '';
      passwordInput.value?.hide();
    })
    .catch((e: unknown) => {
      error.value = String(e);
    });
}

function grant(origin: string): void {
  void browser.permissions.request({ origins: [permissionPattern(origin)] }).then(load);
}

function openEdit(origin: string): void {
  const login = logins.value[origin];
  if (login === undefined) return;
  editOrigin.value = origin;
  editUsername.value = login.username;
  editPassword.value = login.password;
  editPasswordInput.value?.hide();
  dialog.value?.showModal();
  editUsernameInput.value?.select();
}

async function saveEdit(): Promise<void> {
  await write({
    ...logins.value,
    [editOrigin.value]: { username: editUsername.value, password: editPassword.value },
  });
  dialog.value?.close();
}

function closeEdit(): void {
  dialog.value?.close();
}

function clearEdit(): void {
  editPassword.value = '';
  editPasswordInput.value?.hide();
}

async function remove(origin: string): Promise<void> {
  const next = { ...logins.value };
  delete next[origin];
  const pattern = permissionPattern(origin);
  if (!Object.keys(next).some((other) => permissionPattern(other) === pattern)) {
    await browser.permissions.remove({ origins: [pattern] });
  }
  await write(next);
}

onMounted(async () => {
  const fromTab = new URLSearchParams(location.search).get('url');
  const origin = fromTab === null ? undefined : normalizeOrigin(fromTab);
  await load();
  if (origin === undefined) return;
  if (Object.hasOwn(logins.value, origin)) {
    openEdit(origin);
  } else {
    site.value = origin;
    usernameInput.value?.focus();
  }
});
</script>

<template>
  <main class="options">
    <h1>{{ t('optionsTitle') }}</h1>

    <form class="form" autocomplete="off" @submit.prevent="add">
      <label class="field site">
        <span>{{ t('siteLabel') }}</span>
        <input
          v-model="site"
          type="text"
          inputmode="url"
          placeholder="https://example.com"
          spellcheck="false"
          required
        />
      </label>
      <label class="field">
        <span>{{ t('usernameLabel') }}</span>
        <input ref="usernameInput" v-model="username" type="text" spellcheck="false" />
      </label>
      <label class="field">
        <span>{{ t('passwordLabel') }}</span>
        <PasswordInput ref="passwordInput" v-model="password" />
      </label>
      <button type="submit" class="primary">{{ t('add') }}</button>
    </form>
    <p v-if="error" class="message error" role="alert">{{ error }}</p>
    <p v-else-if="insecure" class="message warning">{{ t('insecureWarning') }}</p>

    <p v-if="origins.length === 0" class="empty">{{ t('emptyList') }}</p>
    <ul v-else class="list">
      <li v-for="origin in origins" :key="origin">
        <div class="entry">
          <span class="origin">{{ origin }}</span>
          <span class="user">{{ logins[origin]?.username }}</span>
        </div>
        <template v-if="missingAccess.has(origin)">
          <span class="badge">{{ t('noAccess') }}</span>
          <button type="button" @click="grant(origin)">{{ t('grantAccess') }}</button>
        </template>
        <button type="button" @click="openEdit(origin)">{{ t('edit') }}</button>
        <button type="button" class="danger" @click="remove(origin)">{{ t('delete') }}</button>
      </li>
    </ul>

    <dialog ref="dialog" class="dialog" aria-labelledby="edit-title" @close="clearEdit">
      <form autocomplete="off" @submit.prevent="saveEdit">
        <h2 id="edit-title">{{ editOrigin }}</h2>
        <label class="field">
          <span>{{ t('usernameLabel') }}</span>
          <input ref="editUsernameInput" v-model="editUsername" type="text" spellcheck="false" />
        </label>
        <label class="field">
          <span>{{ t('passwordLabel') }}</span>
          <PasswordInput ref="editPasswordInput" v-model="editPassword" />
        </label>
        <div class="actions">
          <button type="button" @click="closeEdit">{{ t('cancel') }}</button>
          <button type="submit" class="primary">{{ t('save') }}</button>
        </div>
      </form>
    </dialog>
  </main>
</template>

<style scoped>
.options {
  max-width: 760px;
  margin: 0 auto;
}

h1 {
  margin: 0 0 20px;
  font-size: 22px;
}

.form {
  display: grid;
  grid-template-columns: 1fr 1fr auto;
  gap: 12px;
  align-items: end;
}

.site {
  grid-column: 1 / -1;
}

.field {
  display: flex;
  flex-direction: column;
  gap: 4px;
  font-size: 12px;
  color: var(--muted);
}

.field input,
.field :deep(input) {
  font-size: 14px;
}

.primary {
  border-color: var(--accent);
  background: var(--accent);
  color: var(--accent-fg);
}

.primary:hover {
  background: var(--accent);
  filter: brightness(1.1);
}

.message {
  margin: 10px 0 0;
}

.error {
  color: var(--danger);
}

.warning {
  color: var(--muted);
}

.empty {
  margin: 32px 0 0;
  color: var(--muted);
}

.list {
  margin: 32px 0 0;
  padding: 0;
  list-style: none;
  border-top: 1px solid var(--line);
}

.list li {
  display: flex;
  gap: 8px;
  align-items: center;
  padding: 10px 0;
  border-bottom: 1px solid var(--line);
}

.entry {
  display: flex;
  flex: 1;
  flex-direction: column;
  min-width: 0;
}

.origin,
.user {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.user {
  color: var(--muted);
  font-size: 13px;
}

.badge {
  padding: 2px 8px;
  border-radius: 999px;
  background: var(--soft);
  color: var(--danger);
  font-size: 12px;
}

.danger {
  color: var(--danger);
}

.dialog {
  width: min(420px, calc(100vw - 40px));
  padding: 20px;
  border: 1px solid var(--line);
  border-radius: 12px;
  background: var(--card);
  color: var(--fg);
  box-shadow: 0 12px 40px rgba(0, 0, 0, 0.25);
}

.dialog::backdrop {
  background: rgba(0, 0, 0, 0.35);
}

.dialog form {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.dialog h2 {
  margin: 0;
  overflow: hidden;
  font-size: 16px;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.actions {
  display: flex;
  gap: 8px;
  justify-content: flex-end;
  margin-top: 6px;
}
</style>
