import { TestBed } from '@angular/core/testing';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { SharedHttpService } from './shared-http.service';
import { SharedContextService } from './shared-context.service';
import { HttpHeaders, HttpParams, provideHttpClient } from '@angular/common/http';
import { vi } from 'vitest';
describe('SharedHttpService', () => {
  let service: SharedHttpService;
  let httpTestingController: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        SharedHttpService,
        provideHttpClient(),
        provideHttpClientTesting()
      ]
    });
    service = TestBed.inject(SharedHttpService);
    httpTestingController = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpTestingController.verify();
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  it('should perform a GET request', () => {
    const testData = { name: 'Test Data' };
    const url = '/api/data';

    service.get(url).subscribe(data => {
      expect(data).toEqual(testData);
    });

    const req = httpTestingController.expectOne(url);
    expect(req.request.method).toEqual('GET');
    req.flush(testData);
  });

  it('should perform a GET request with options', () => {
    const testData = { name: 'Test Data' };
    const url = '/api/data';
    const options = {
      headers: new HttpHeaders({ 'Authorization': 'Bearer test-token' }),
      params: new HttpParams().set('page', '1')
    };

    service.get(url, options).subscribe(data => {
      expect(data).toEqual(testData);
    });

    const req = httpTestingController.expectOne(request => request.url === url);
    expect(req.request.method).toEqual('GET');
    expect(req.request.headers.get('Authorization')).toEqual('Bearer test-token');
    expect(req.request.params.get('page')).toEqual('1');
    req.flush(testData);
  });

  it('should perform a POST request', () => {
    const testData = { id: 1, name: 'New Data' };
    const url = '/api/data';
    const body = { name: 'New Data' };

    service.post(url, body).subscribe(data => {
      expect(data).toEqual(testData);
    });

    const req = httpTestingController.expectOne(url);
    expect(req.request.method).toEqual('POST');
    expect(req.request.body).toEqual(body);
    req.flush(testData);
  });

  it('should perform a PUT request', () => {
    const testData = { id: 1, name: 'Updated Data' };
    const url = '/api/data/1';
    const body = { name: 'Updated Data' };

    service.put(url, body).subscribe(data => {
      expect(data).toEqual(testData);
    });

    const req = httpTestingController.expectOne(url);
    expect(req.request.method).toEqual('PUT');
    expect(req.request.body).toEqual(body);
    req.flush(testData);
  });

  it('should perform a PATCH request', () => {
    const testData = { id: 1, name: 'Patched Data' };
    const url = '/api/data/1';
    const body = { name: 'Patched Data' };

    service.patch(url, body).subscribe(data => {
      expect(data).toEqual(testData);
    });

    const req = httpTestingController.expectOne(url);
    expect(req.request.method).toEqual('PATCH');
    expect(req.request.body).toEqual(body);
    req.flush(testData);
  });

  it('should perform a DELETE request', () => {
    const url = '/api/data/1';

    service.delete(url).subscribe();

    const req = httpTestingController.expectOne(url);
    expect(req.request.method).toEqual('DELETE');
    req.flush(null);
  });

  it('should perform a DELETE request with body', () => {
    const url = '/api/data/1';
    const options = {
      body: { reason: 'Obsolete' }
    };

    service.delete(url, options).subscribe();

    const req = httpTestingController.expectOne(url);
    expect(req.request.method).toEqual('DELETE');
    expect(req.request.body).toEqual(options.body);
    req.flush(null);
  });

  it('should attach Bearer token for /api/* requests and omit it for non-API or external URLs', () => {
    const context = TestBed.inject(SharedContextService);
    context.setContext({
      username: 'alice',
      name: 'Alice',
      roles: [],
      accessToken: 'secret-jwt',
    });

    service.get('/api/angry-agent/v1/threads').subscribe();
    const apiReq = httpTestingController.expectOne('/api/angry-agent/v1/threads');
    expect(apiReq.request.headers.get('Authorization')).toBe('Bearer secret-jwt');
    apiReq.flush([]);

    service.get('/assets/contents/shell-config.json').subscribe();
    const assetReq = httpTestingController.expectOne('/assets/contents/shell-config.json');
    expect(assetReq.request.headers.has('Authorization')).toBe(false);
    assetReq.flush({});

    service.get('https://external.example.com/api/leak-check').subscribe();
    const extReq = httpTestingController.expectOne('https://external.example.com/api/leak-check');
    expect(extReq.request.headers.has('Authorization')).toBe(false);
    extReq.flush({});
  });

  it('should emit on authError$ and re-throw on HTTP 401/403', () => {
    const errors: Array<{ status: number; url: string; message: string }> = [];
    service.authError$.subscribe((e) => errors.push(e));

    let caughtStatus = 0;
    service.get('/api/graphrag/v1/nodes').subscribe({
      error: (err) => {
        caughtStatus = err.status;
      },
    });

    const req = httpTestingController.expectOne('/api/graphrag/v1/nodes');
    req.flush({ error: 'Token expired' }, { status: 401, statusText: 'Unauthorized' });

    expect(caughtStatus).toBe(401);
    expect(errors).toHaveLength(1);
    expect(errors[0].status).toBe(401);
    expect(errors[0].message).toBe('Token expired');
  });

  it('should stream SSE JSON events via streamSse() with scoped Bearer header', async () => {
    const context = TestBed.inject(SharedContextService);
    context.setContext({
      username: 'alice',
      name: 'Alice',
      roles: [],
      accessToken: 'sse-jwt',
    });

    const encoder = new TextEncoder();
    const chunks = [
      encoder.encode('data: {"type":"TEXT_MESSAGE_CONTENT","delta":"Hello"}\n\n'),
      encoder.encode('data: {"type":"TEXT_MESSAGE_CONTENT","delta":" world"}\n\ndata: [DONE]\n\n'),
    ];
    let idx = 0;
    const mockResponse = {
      ok: true,
      status: 200,
      statusText: 'OK',
      body: {
        getReader: () => ({
          read: async () => {
            if (idx < chunks.length) {
              return { value: chunks[idx++], done: false };
            }
            return { value: undefined, done: true };
          },
        }),
      },
    } as unknown as Response;

    let capturedHeaders: Record<string, string> | undefined;
    const originalFetch = globalThis.fetch;
    globalThis.fetch = vi.fn(async (_input: unknown, init?: RequestInit) => {
      capturedHeaders = init?.headers as Record<string, string>;
      return mockResponse;
    }) as typeof fetch;

    try {
      const received: Array<{ type: string; delta: string }> = [];
      await new Promise<void>((resolve, reject) => {
        service
          .streamSse<{ type: string; delta: string }>('/api/agent/run', {
            method: 'POST',
            body: { threadId: 't-1' },
          })
          .subscribe({
            next: (ev) => received.push(ev),
            error: reject,
            complete: resolve,
          });
      });

      expect(capturedHeaders?.['Authorization']).toBe('Bearer sse-jwt');
      expect(capturedHeaders?.['Accept']).toBe('text/event-stream');
      expect(received).toEqual([
        { type: 'TEXT_MESSAGE_CONTENT', delta: 'Hello' },
        { type: 'TEXT_MESSAGE_CONTENT', delta: ' world' },
      ]);
    } finally {
      globalThis.fetch = originalFetch;
    }
  });
});
