import '../../test-setup';
import { TestBed } from '@angular/core/testing';
import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { OAuthService } from 'angular-oauth2-oidc';
import { authInterceptor } from './auth.interceptor';

describe('authInterceptor', () => {
  let http: HttpClient;
  let httpTestingController: HttpTestingController;
  let mockOAuthService: { getAccessToken: ReturnType<typeof vi.fn> };

  beforeEach(() => {
    mockOAuthService = {
      getAccessToken: vi.fn().mockReturnValue('oidc-access-token'),
    };

    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([authInterceptor])),
        provideHttpClientTesting(),
        { provide: OAuthService, useValue: mockOAuthService },
      ],
    });

    http = TestBed.inject(HttpClient);
    httpTestingController = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpTestingController.verify();
  });

  it('attaches Bearer token for /api/* requests', () => {
    http.get('/api/data-engine/v1/health').subscribe();
    const req = httpTestingController.expectOne('/api/data-engine/v1/health');
    expect(req.request.headers.get('Authorization')).toBe('Bearer oidc-access-token');
    req.flush({});
  });

  it('does not attach Bearer token for static assets or external origins', () => {
    http.get('/assets/contents/auth-config.json').subscribe();
    const assetReq = httpTestingController.expectOne('/assets/contents/auth-config.json');
    expect(assetReq.request.headers.has('Authorization')).toBe(false);
    assetReq.flush({});

    http.get('https://other-origin.example.com/api/secret').subscribe();
    const extReq = httpTestingController.expectOne('https://other-origin.example.com/api/secret');
    expect(extReq.request.headers.has('Authorization')).toBe(false);
    extReq.flush({});
  });
});
