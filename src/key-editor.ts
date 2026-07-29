import { LitElement, html, unsafeCSS } from 'lit';
import { customElement, property, state } from 'lit/decorators.js';
import keyEditorCss from './key-editor.css?inline';
import monacoEditorCss from 'monaco-editor/min/vs/editor/editor.main.css?inline';
import { getKey, deleteKey, ApiError } from './api-client.js';
import { loadMonaco } from './monaco-loader.js';
import type * as Monaco from 'monaco-editor';

@customElement('key-editor')
export class KeyEditor extends LitElement {
  static styles = [unsafeCSS(keyEditorCss), unsafeCSS(monacoEditorCss)];

  @property({ type: String }) key: string = '';
  @state() private value: string = '';
  @state() private isLoading = true;
  @state() private error: string | null = null;
  @state() private success: string | null = null;
  private monaco: typeof Monaco | null = null;
  private editor: Monaco.editor.IStandaloneCodeEditor | null = null;

  async connectedCallback() {
    super.connectedCallback();
    await this.loadKey();
  }

  disconnectedCallback() {
    this.disposeEditor();
    super.disconnectedCallback();
  }

  async updated(changedProperties: Map<string, unknown>) {
    if (changedProperties.has('key')) {
      this.error = null;
      this.success = null;
      await this.loadKey();
    }

    if ((changedProperties.has('value') || changedProperties.has('isLoading')) && !this.isLoading) {
      void this.ensureEditor();
    }
  }

  private disposeEditor() {
    if (this.editor) {
      this.editor.dispose();
      this.editor = null;
    }
  }

  private async ensureEditor() {
    await this.updateComplete;

    const container = this.renderRoot.querySelector('#key-value-editor') as HTMLDivElement | null;
    if (!container) {
      return;
    }

    if (!this.monaco) {
      this.monaco = await loadMonaco();
    }

    if (!this.editor) {
      this.editor = this.monaco.editor.create(container, {
        value: this.value,
        language: 'plaintext',
        readOnly: true,
        minimap: { enabled: false },
        automaticLayout: true,
        scrollBeyondLastLine: false,
        wordWrap: 'on',
        lineNumbers: 'on',
        theme: 'vs',
      });
      return;
    }

    if (this.editor.getValue() !== this.value) {
      this.editor.setValue(this.value);
    }
  }

  private async loadKey() {
    this.isLoading = true;
    this.error = null;
    this.disposeEditor();
    try {
      this.value = await getKey(this.key);
    } catch (err) {
      const error = err as ApiError;
      this.error = error.message || 'Failed to load key value';
    } finally {
      this.isLoading = false;
    }
  }

  async reloadKey() {
    await this.loadKey();
  }

  private handleEditWithModal() {
    this.dispatchEvent(
      new CustomEvent('open-edit-modal', {
        detail: { keyName: this.key, value: this.value },
        bubbles: true,
        composed: true,
      })
    );
  }

  private async handleDelete() {
    if (!confirm(`Delete key "${this.key}"? This cannot be undone.`)) {
      return;
    }

    this.isLoading = true;
    this.error = null;
    try {
      await deleteKey(this.key);
      this.dispatchEvent(
        new CustomEvent('key-deleted', {
          bubbles: true,
          composed: true,
        })
      );
    } catch (err) {
      const error = err as ApiError;
      this.error = error.message || 'Failed to delete key';
    } finally {
      this.isLoading = false;
    }
  }

  render() {
    return html`
      <div class="editor-header">
        <div class="editor-title">Key: ${this.key}</div>
        <div class="button-group">
          <button @click=${this.handleEditWithModal}>Edit</button>
          <button class="danger" @click=${this.handleDelete}>Delete</button>
        </div>
      </div>

      ${this.error ? html`<div class="error">${this.error}</div>` : ''}
      ${this.success ? html`<div class="success-message">${this.success}</div>` : ''}

      <div class="editor-container">
        ${this.isLoading
          ? html`<div class="loading">Loading...</div>`
          : html`
              <div class="view-mode">
                <div id="key-value-editor" class="monaco-container" aria-label="Key value viewer"></div>
              </div>
            `}
      </div>
    `;
  }
}
