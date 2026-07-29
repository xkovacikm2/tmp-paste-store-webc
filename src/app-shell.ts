import { LitElement, html, unsafeCSS } from 'lit';
import { customElement, state, query } from 'lit/decorators.js';
import appShellCss from './app-shell.css?inline';
import { listKeys, createKey, updateKey, ApiError } from './api-client.js';
import './key-list.js';
import './key-editor.js';
import './key-modal.js';
import type { KeyModal } from './key-modal.js';

@customElement('app-shell')
export class AppShell extends LitElement {
  static styles = [unsafeCSS(appShellCss)];

  @query('key-modal') private modal!: KeyModal;

  @state() private selectedKey: string | null = null;
  @state() private keys: string[] = [];
  @state() private loading = true;
  @state() private error: string | null = null;

  connectedCallback() {
    super.connectedCallback();
    this.loadKeys();
    this.setupRouting();
  }

  private setupRouting() {
    // Handle initial URL navigation
    const path = window.location.pathname;
    if (path !== '/' && path.length > 1) {
      const key = path.slice(1);
      this.selectKey(key);
    }

    // Listen for popstate events (back/forward navigation)
    window.addEventListener('popstate', () => {
      const path = window.location.pathname;
      if (path === '/') {
        this.selectedKey = null;
      } else if (path.length > 1) {
        this.selectKey(path.slice(1));
      }
    });
  }

  private async loadKeys() {
    this.loading = true;
    this.error = null;
    try {
      const keyEntries = await listKeys();
      this.keys = keyEntries.map((entry) => entry.key);
    } catch (err) {
      const error = err as ApiError;
      this.error = error.message || 'Failed to load keys';
    } finally {
      this.loading = false;
    }
  }

  private selectKey(key: string) {
    this.selectedKey = key;
    // Update URL without reloading
    window.history.pushState(null, '', `/${encodeURIComponent(key)}`);
  }

  private handleKeySelect(event: CustomEvent<string>) {
    this.selectKey(event.detail);
  }

  private handleOpenCreateModal() {
    this.modal.openCreate();
  }

  private handleOpenEditModal(event: CustomEvent<{ keyName: string; value: string }>) {
    const { keyName, value } = event.detail;
    this.modal.openEdit(keyName, value);
  }

  private async handleModalSubmit(event: CustomEvent<{ keyName: string; value: string }>) {
    const { value } = event.detail;
    this.modal.setLoading(true);
    this.error = null;

    try {
      if (this.modal.mode === 'create') {
        const { keyName } = event.detail;
        await createKey(keyName, value);
        await this.loadKeys();
        this.selectKey(keyName);
      } else {
        // Edit mode - use the currently selected key
        if (this.selectedKey) {
          await updateKey(this.selectedKey, value);
          // Refresh the key-editor to show updated value
          const keyEditor = this.shadowRoot?.querySelector('key-editor') as any;
          if (keyEditor) {
            await keyEditor.reloadKey();
          }
        }
      }
      this.modal.close();
    } catch (err) {
      const error = err as ApiError;
      this.error = error.message || 'Failed to save key';
      this.modal.setError(error.message || 'Failed to save key');
    } finally {
      this.modal.setLoading(false);
    }
  }

  private handleKeyDeleted() {
    this.loadKeys();
    this.selectedKey = null;
    window.history.pushState(null, '', '/');
  }

  private handleRefresh() {
    this.loadKeys();
  }

  render() {
    return html`
      <div class="container">
        <div class="left-pane">
          <div class="pane-header">
            <span>Keys</span>
            <button @click=${this.handleRefresh} title="Refresh list">↻</button>
          </div>
          ${this.error
            ? html`<div class="error-message">${this.error}</div>`
            : ''}
          <div class="pane-content">
            ${this.loading
              ? html`<div class="loading">Loading...</div>`
              : html`<key-list
                  .keys=${this.keys}
                  .selectedKey=${this.selectedKey}
                  @key-select=${this.handleKeySelect}
                  @open-create-modal=${this.handleOpenCreateModal}
                ></key-list>`}
          </div>
        </div>

        <div class="right-pane">
          ${this.selectedKey
            ? html`<key-editor
                .key=${this.selectedKey}
                @key-deleted=${this.handleKeyDeleted}
                @open-edit-modal=${this.handleOpenEditModal}
              ></key-editor>`
            : html`<div class="empty-state">
                <div>Select a key from the list to view or edit its value</div>
              </div>`}
        </div>
      </div>
      <key-modal @key-modal-submit=${this.handleModalSubmit}></key-modal>
    `;
  }
}
