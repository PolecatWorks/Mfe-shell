import { HttpClient } from '@angular/common/http';
import { AuthConfig, OAuthService } from 'angular-oauth2-oidc';
import { lastValueFrom, tap, catchError, throwError } from 'rxjs';
import { renderFatalError } from './fatal-error';

const REQUIRED_OIDC_FIELDS = ['issuer', 'clientId', 'redirectUri', 'scope'] as const;

export function validateAuthConfig(raw: unknown): AuthConfig {
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) {
    throw new Error('Invalid auth-config.json: payload must be a JSON object');
  }

  const record = raw as Record<string, unknown>;
  const missingFields = REQUIRED_OIDC_FIELDS.filter((field) => {
    const value = record[field];
    return typeof value !== 'string' || value.trim().length === 0;
  });

  if (missingFields.length > 0) {
    throw new Error(
      `Invalid auth-config.json: missing or empty required OIDC field(s): ${missingFields.join(', ')}`
    );
  }

  return { ...(record as AuthConfig) };
}

export function initializeAuthConfig(
  httpClient: HttpClient,
  oauthService: OAuthService
): () => Promise<void> {
  return () => {
    return lastValueFrom(
      httpClient.get<unknown>('/assets/contents/auth-config.json').pipe(
        tap((rawConfig) => {
          const config = validateAuthConfig(rawConfig);
          if (config.redirectUri && !config.redirectUri.startsWith('http')) {
            config.redirectUri = window.location.origin + config.redirectUri;
          }
          oauthService.configure(config);
        }),
        catchError((error: unknown) => {
          console.error('Failed to load or validate auth config', error);
          renderFatalError(
            'Configuration Error',
            'Failed to load authentication configuration.',
            error
          );
          return throwError(() => error);
        })
      )
    ).then(() => {
      return Promise.resolve();
    });
  };
}
