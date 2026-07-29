import editorWorker from 'monaco-editor/esm/vs/editor/editor.worker?worker';
import type * as Monaco from 'monaco-editor';

let isConfigured = false;

export async function loadMonaco(): Promise<typeof Monaco> {
  if (!isConfigured) {
    (globalThis as typeof globalThis & { MonacoEnvironment?: unknown }).MonacoEnvironment = {
      getWorker() {
        return new editorWorker();
      },
    };
    isConfigured = true;
  }

  return import('monaco-editor');
}
