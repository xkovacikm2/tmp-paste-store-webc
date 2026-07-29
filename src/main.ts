import { LitElement, html } from 'lit';
import { customElement } from 'lit/decorators.js';
import './app-shell.js';

@customElement('app-root')
export class AppRoot extends LitElement {
  render() {
    return html`<app-shell></app-shell>`;
  }
}
