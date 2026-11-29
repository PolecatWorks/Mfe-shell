import { inject, Injectable, InjectionToken } from '@angular/core';
import { HttpClient, HttpErrorResponse, HttpHeaders, HttpParams } from '@angular/common/http';
import { Observable, Subject, throwError } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { trace } from '@opentelemetry/api';
import { SharedContextService } from './shared-context.service';

export interface SharedHttpConfig {
  /**
   * Relative URL path prefixes eligible for automatic Bearer token attachment.
   * Defaults to `['/api/']`. External origins are never sent credentials.
   */
  apiPrefixes: string[];
}

export const DEFAULT_API_PREFIXES: readonly string[] = ['/api/'];

export const SHARED_HTTP_CONFIG = new InjectionToken<SharedHttpConfig>('SHARED_HTTP_CONFIG');

export interface SharedAuthError {
  status: 401 | 403;
  url: string;
  message: string;
}

export interface SharedHttpOptions {
  headers?: HttpHeaders | { [header: string]: string | string[] };
  observe?: 'body';
  params?: HttpParams | { [param: string]: string | string[] };
  reportProgress?: boolean;
  responseType?: 'json';
  withCredentials?: boolean;
}

export interface SseStreamOptions {
  method?: 'GET' | 'POST';
  body?: unknown;
  headers?: Record<string, string>;
  signal?: AbortSignal;
}

/**
 * Determines whether a request URL is eligible for automatic Bearer token attachment.
 * Only relative URLs or same-origin URLs whose path starts with an allowed API prefix match.
 */
export function isApiAuthUrl(url: string, apiPrefixes: readonly string[] = DEFAULT_API_PREFIXES): boolean {
  if (!url) {
    return false;
  }

  if (url.startsWith('/')) {
    return apiPrefixes.some((prefix) => url.startsWith(prefix));
  }

  if (typeof window !== 'undefined' && window.location?.origin) {
    try {
      const parsed = new URL(url);
      if (parsed.origin !== window.location.origin) {
        return false;
      }
      return apiPrefixes.some((prefix) => parsed.pathname.startsWith(prefix));
    } catch {
      return false;
    }
  }

  return false;
}

@Injectable({
  providedIn: 'root',
})
export class SharedHttpService {
  private readonly http = inject(HttpClient);
  private readonly sharedContext = inject(SharedContextService);
  private readonly config = inject(SHARED_HTTP_CONFIG, { optional: true });

  private readonly authErrorSubject = new Subject<SharedAuthError>();
  public readonly authError$: Observable<SharedAuthError> = this.authErrorSubject.asObservable();

  private get apiPrefixes(): readonly string[] {
    return this.config?.apiPrefixes?.length ? this.config.apiPrefixes : DEFAULT_API_PREFIXES;
  }

  get<T>(url: string, options?: SharedHttpOptions): Observable<T> {
    return this.http
      .get<T>(url, this.withAuthOptions(url, options))
      .pipe(catchError((err) => this.handleHttpError(url, err)));
  }

  post<T>(url: string, body: unknown, options?: SharedHttpOptions): Observable<T> {
    return this.http
      .post<T>(url, body, this.withAuthOptions(url, options))
      .pipe(catchError((err) => this.handleHttpError(url, err)));
  }

  put<T>(url: string, body: unknown, options?: SharedHttpOptions): Observable<T> {
    return this.http
      .put<T>(url, body, this.withAuthOptions(url, options))
      .pipe(catchError((err) => this.handleHttpError(url, err)));
  }

  patch<T>(url: string, body: unknown, options?: SharedHttpOptions): Observable<T> {
    return this.http
      .patch<T>(url, body, this.withAuthOptions(url, options))
      .pipe(catchError((err) => this.handleHttpError(url, err)));
  }

  delete<T>(url: string, options?: SharedHttpOptions & { body?: unknown }): Observable<T> {
    return this.http
      .delete<T>(url, this.withAuthOptions(url, options))
      .pipe(catchError((err) => this.handleHttpError(url, err)));
  }

  /**
   * Streams Server-Sent Events (SSE) using native `fetch()` with scoped Bearer token
   * attachment, OTel trace propagation, and automatic AbortController cleanup on unsubscribe.
   */
  streamSse<T = unknown>(url: string, options: SseStreamOptions = {}): Observable<T> {
    return new Observable<T>((subscriber) => {
      const controller = new AbortController();
      const externalSignal = options.signal;

      const onExternalAbort = () => controller.abort();
      if (externalSignal) {
        if (externalSignal.aborted) {
          controller.abort();
        } else {
          externalSignal.addEventListener('abort', onExternalAbort, { once: true });
        }
      }

      const headers: Record<string, string> = {
        Accept: 'text/event-stream',
        ...(options.body !== undefined ? { 'Content-Type': 'application/json' } : {}),
        ...(options.headers ?? {}),
      };

      const token = this.sharedContext.getAccessToken();
      if (token && isApiAuthUrl(url, this.apiPrefixes) && !headers['Authorization']) {
        headers['Authorization'] = `Bearer ${token}`;
      }

      const traceparent = this.buildTraceparent();
      if (traceparent && !headers['traceparent']) {
        headers['traceparent'] = traceparent;
      }

      const method = options.method ?? (options.body !== undefined ? 'POST' : 'GET');
      const body =
        options.body !== undefined
          ? typeof options.body === 'string'
            ? options.body
            : JSON.stringify(options.body)
          : undefined;

      (async () => {
        try {
          const response = await fetch(url, {
            method,
            headers,
            body,
            signal: controller.signal,
          });

          if (!response.ok) {
            if (response.status === 401 || response.status === 403) {
              this.authErrorSubject.next({
                status: response.status,
                url,
                message: `HTTP ${response.status} ${response.statusText}`,
              });
            }
            throw new Error(`SSE request failed: HTTP ${response.status} ${response.statusText}`);
          }

          if (!response.body) {
            subscriber.complete();
            return;
          }

          const reader = response.body.getReader();
          const decoder = new TextDecoder();
          let buffer = '';

          while (true) {
            const { value, done } = await reader.read();
            if (done) {
              break;
            }
            buffer += decoder.decode(value, { stream: true });

            const events = buffer.split(/\r?\n\r?\n/);
            buffer = events.pop() ?? '';

            for (const rawEvent of events) {
              const dataLines = rawEvent
                .split(/\r?\n/)
                .filter((line) => line.startsWith('data:'))
                .map((line) => line.slice(5).trimStart());

              if (dataLines.length === 0) {
                continue;
              }

              const payloadText = dataLines.join('\n');
              if (payloadText === '[DONE]') {
                subscriber.complete();
                return;
              }

              try {
                subscriber.next(JSON.parse(payloadText) as T);
              } catch {
                subscriber.next(payloadText as unknown as T);
              }
            }
          }

          subscriber.complete();
        } catch (err: unknown) {
          if (controller.signal.aborted) {
            subscriber.complete();
          } else {
            subscriber.error(err);
          }
        }
      })();

      return () => {
        if (externalSignal) {
          externalSignal.removeEventListener('abort', onExternalAbort);
        }
        controller.abort();
      };
    });
  }

  private withAuthOptions<O extends SharedHttpOptions>(url: string, options?: O): O {
    let headers =
      options?.headers instanceof HttpHeaders
        ? options.headers
        : new HttpHeaders(options?.headers ?? {});

    const token = this.sharedContext.getAccessToken();
    if (token && isApiAuthUrl(url, this.apiPrefixes) && !headers.has('Authorization')) {
      headers = headers.set('Authorization', `Bearer ${token}`);
    }

    const traceparent = this.buildTraceparent();
    if (traceparent && !headers.has('traceparent')) {
      headers = headers.set('traceparent', traceparent);
    }

    return {
      ...(options ?? ({} as O)),
      headers,
    };
  }

  private buildTraceparent(): string | undefined {
    const activeSpan = trace.getActiveSpan();
    if (!activeSpan) {
      return undefined;
    }
    const spanCtx = activeSpan.spanContext();
    if (!spanCtx.traceId || !spanCtx.spanId) {
      return undefined;
    }
    const flags = (spanCtx.traceFlags ?? 1).toString(16).padStart(2, '0');
    return `00-${spanCtx.traceId}-${spanCtx.spanId}-${flags}`;
  }

  private handleHttpError(url: string, err: unknown): Observable<never> {
    if (err instanceof HttpErrorResponse && (err.status === 401 || err.status === 403)) {
      const serverMsg =
        typeof err.error === 'object' && err.error !== null && 'error' in err.error
          ? String((err.error as { error: unknown }).error)
          : err.message;
      this.authErrorSubject.next({
        status: err.status,
        url,
        message: serverMsg || `HTTP ${err.status}`,
      });
    }
    return throwError(() => err);
  }
}
