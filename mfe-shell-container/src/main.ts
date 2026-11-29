import { initFederation } from '@angular-architects/native-federation';
import { parseShellConfig } from './app/config-parser';
import { renderFatalError } from './app/fatal-error';

async function startShell(): Promise<void> {
  const res = await fetch('/assets/contents/shell-config.json');
  if (!res.ok) {
    throw new Error(`Failed to fetch /assets/contents/shell-config.json: HTTP ${res.status} ${res.statusText}`);
  }

  const rawConfig: unknown = await res.json();
  const config = parseShellConfig(rawConfig);

  await initFederation(config.remotes);

  const bootstrapModule = await import('./bootstrap');
  await bootstrapModule.default(config);
}

startShell().catch((err: unknown) => {
  console.error('Fatal shell bootstrap error:', err);
  renderFatalError(
    'Configuration Error',
    'Failed to load shell configuration or initialize application.',
    err
  );
});
