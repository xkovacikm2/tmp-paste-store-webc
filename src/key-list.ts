import { LitElement, html, unsafeCSS } from 'lit';
import { customElement, property } from 'lit/decorators.js';
import keyListCss from './key-list.css?inline';

@customElement('key-list')
export class KeyList extends LitElement {
  static styles = [unsafeCSS(keyListCss)];

  @property({ type: Array }) keys: string[] = [];
  @property({ type: String }) selectedKey: string | null = null;

  private handleKeyClick(key: string) {
    this.dispatchEvent(
      new CustomEvent('key-select', {
        detail: key,
        bubbles: true,
        composed: true,
      })
    );
  }

  private handleNewKey() {
    this.dispatchEvent(
      new CustomEvent('open-create-modal', {
        bubbles: true,
        composed: true,
      })
    );
  }

  render() {
    if (this.keys.length === 0) {
      return html`
        <button class="new-key-button" @click=${this.handleNewKey}>+ New Key</button>
        <div class="empty-state">
          <div>
            <p>No keys yet</p>
          </div>
        </div>
      `;
    }

    return html`
      <button class="new-key-button" @click=${this.handleNewKey}>+ New Key</button>
      <ul class="keys-list">
        ${this.keys.map(
          (key) => html`
            <li
              class="key-item ${this.selectedKey === key ? 'selected' : ''}"
              @click=${() => this.handleKeyClick(key)}
            >
              ${key}
            </li>
          `
        )}
      </ul>
    `;
  }
}
