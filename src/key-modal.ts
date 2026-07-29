import { LitElement, html, unsafeCSS } from 'lit';
import { customElement, property, state } from 'lit/decorators.js';
import keyModalCss from './key-modal.css?inline';
import monacoEditorCss from 'monaco-editor/min/vs/editor/editor.main.css?inline';
import { loadMonaco } from './monaco-loader.js';
import type * as Monaco from 'monaco-editor';

export type ModalMode = 'create' | 'edit';

@customElement('key-modal')
export class KeyModal extends LitElement {
  static styles = [unsafeCSS(keyModalCss), unsafeCSS(monacoEditorCss)];

  @property({ type: String }) mode: ModalMode = 'create';
  @property({ type: String }) title: string = 'Create New Key';
  @property({ type: Boolean }) open = false;
  @state() private keyName = '';
  @state() private keyValue = '';
  @state() private error: string | null = null;
  @state() private isLoading = false;
  private monaco: typeof Monaco | null = null;
  private editor: Monaco.editor.IStandaloneCodeEditor | null = null;

  connectedCallback() {
    super.connectedCallback();
    // Ensure modal starts hidden
    this.setAttribute('hidden', '');
  }

  disconnectedCallback() {
    this.disposeEditor();
    super.disconnectedCallback();
  }

  private handleBackdropClick(event: MouseEvent) {
    if (event.target === event.currentTarget) {
      this.close();
    }
  }

  private handleKeyNameChange(event: Event) {
    const target = event.target as HTMLInputElement;
    this.keyName = target.value;
    this.error = null;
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
    if (!container || this.editor) {
      return;
    }

    if (!this.monaco) {
      this.monaco = await loadMonaco();
    }
    this.editor = this.monaco.editor.create(container, {
      value: this.keyValue,
      language: 'plaintext',
      automaticLayout: true,
      minimap: { enabled: false },
      scrollBeyondLastLine: false,
      wordWrap: 'on',
      lineNumbers: 'on',
      tabSize: 2,
      theme: 'vs',
      readOnly: this.isLoading,
    });

    this.editor.onDidChangeModelContent(() => {
      this.keyValue = this.editor?.getValue() ?? '';
    });

    this.editor.addCommand(this.monaco.KeyMod.CtrlCmd | this.monaco.KeyCode.Enter, () => {
      this.handleSubmit();
    });

    this.editor.addCommand(this.monaco.KeyCode.Escape, () => {
      this.close();
    });
  }

  private handleKeyDown(event: KeyboardEvent) {
    if (event.key === 'Escape') {
      this.close();
    } else if (event.key === 'Enter' && event.ctrlKey) {
      this.handleSubmit();
    }
  }

  private handleSubmit() {
    if (!this.keyName.trim()) {
      this.error = 'Key name cannot be empty';
      return;
    }

    if (this.mode === 'create' && !this.keyValue.trim()) {
      this.error = 'Value cannot be empty';
      return;
    }

    this.dispatchEvent(
      new CustomEvent('key-modal-submit', {
        detail: { keyName: this.keyName.trim(), value: this.keyValue },
        bubbles: true,
        composed: true,
      })
    );
  }

  private handleCancel() {
    this.close();
  }

  close() {
    this.open = false;
    this.setAttribute('hidden', '');
    this.reset();
    this.disposeEditor();
  }

  reset() {
    this.keyName = '';
    this.keyValue = '';
    this.error = null;
    this.isLoading = false;
  }

  openCreate() {
    this.mode = 'create';
    this.title = 'Create New Key';
    this.reset();
    this.open = true;
    this.removeAttribute('hidden');
    void this.ensureEditor();
  }

  openEdit(keyName: string, value: string) {
    this.mode = 'edit';
    this.title = `Edit Key: ${keyName}`;
    this.keyName = keyName;
    this.keyValue = value;
    this.error = null;
    this.isLoading = false;
    this.open = true;
    this.removeAttribute('hidden');
    void this.ensureEditor();
  }

  setLoading(loading: boolean) {
    this.isLoading = loading;
    this.editor?.updateOptions({ readOnly: loading });
  }

  setError(error: string | null) {
    this.error = error;
  }

  render() {
    return html`
      <div class="modal-backdrop" @click=${this.handleBackdropClick}>
        <div class="modal-content" @keydown=${this.handleKeyDown}>
          <div class="modal-header">${this.title}</div>
          <div class="modal-body">
            ${this.error ? html`<div class="error-message">${this.error}</div>` : ''}
            <div class="form-group">
              <label for="key-name">Key Name</label>
              <input
                id="key-name"
                type="text"
                .value=${this.keyName}
                placeholder="Enter key name"
                @input=${this.handleKeyNameChange}
                ?disabled=${this.isLoading || this.mode === 'edit'}
              />
            </div>
            <div class="form-group">
              <label for="key-value">Value</label>
              <div id="key-value-editor" class="value-editor" aria-label="Value editor"></div>
              <div class="editor-hint">Ctrl+Enter to save, Esc to cancel</div>
            </div>
          </div>
          <div class="modal-footer">
            ${this.isLoading
              ? html`<div class="loading">Saving...</div>`
              : html`
                  <button @click=${this.handleCancel}>Cancel</button>
                  <button class="btn-primary" @click=${this.handleSubmit}>
                    ${this.mode === 'create' ? 'Create' : 'Update'}
                  </button>
                `}
          </div>
        </div>
      </div>
    `;
  }
}
