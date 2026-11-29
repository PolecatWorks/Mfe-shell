import '../test-setup';
import { TestBed } from '@angular/core/testing';
import { App } from './app';
import { provideRouter } from '@angular/router';
import { provideAnimationsAsync } from '@angular/platform-browser/animations/async';
import { OAuthEvent, OAuthService } from 'angular-oauth2-oidc';
import { Subject } from 'rxjs';
import { SharedContextService } from '@polecatworks/mfe-shared';
import { MFE_CONFIG, MfeConfig } from './mfe-config';

describe('App', () => {
  let events$: Subject<OAuthEvent>;
  let sharedContext: SharedContextService;
  let mockOAuthService: {
    loadDiscoveryDocumentAndLogin: ReturnType<typeof vi.fn>;
    setupAutomaticSilentRefresh: ReturnType<typeof vi.fn>;
    events: Subject<OAuthEvent>;
    getIdentityClaims: ReturnType<typeof vi.fn>;
    getAccessToken: ReturnType<typeof vi.fn>;
    hasValidAccessToken: ReturnType<typeof vi.fn>;
  };

  const mockConfig: MfeConfig = {
    remotes: {},
    mfeRoutes: [],
    menu: [],
  };

  beforeEach(async () => {
    events$ = new Subject<OAuthEvent>();
    mockOAuthService = {
      loadDiscoveryDocumentAndLogin: vi.fn().mockResolvedValue(true),
      setupAutomaticSilentRefresh: vi.fn(),
      events: events$,
      getIdentityClaims: vi.fn().mockReturnValue({
        sub: 'u-1',
        preferred_username: 'test',
        name: 'Test User',
        roles: ['user'],
      }),
      getAccessToken: vi.fn().mockReturnValue('dummy-token'),
      hasValidAccessToken: vi.fn().mockReturnValue(true),
    };

    await TestBed.configureTestingModule({
      imports: [App],
      providers: [
        provideRouter([]),
        provideAnimationsAsync(),
        { provide: OAuthService, useValue: mockOAuthService },
        { provide: MFE_CONFIG, useValue: mockConfig },
      ],
    }).compileComponents();

    sharedContext = TestBed.inject(SharedContextService);
  });

  it('should create the app', () => {
    const fixture = TestBed.createComponent(App);
    const app = fixture.componentInstance;
    expect(app).toBeTruthy();
  });

  it(`should have as title 'mfe-shell-container'`, () => {
    const fixture = TestBed.createComponent(App);
    const app = fixture.componentInstance;
    expect(app.title).toEqual('mfe-shell-container');
  });

  it('should populate SharedContextService on init and clear on logout/session_terminated', () => {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();

    expect(mockOAuthService.loadDiscoveryDocumentAndLogin).toHaveBeenCalledTimes(1);
    expect(mockOAuthService.setupAutomaticSilentRefresh).toHaveBeenCalledTimes(1);
    expect(sharedContext.getContext()?.username).toBe('test');
    expect(sharedContext.getAccessToken()).toBe('dummy-token');

    events$.next({ type: 'logout' } as OAuthEvent);
    expect(sharedContext.getContext()).toBeNull();

    events$.next({ type: 'token_received' } as OAuthEvent);
    expect(sharedContext.getContext()?.username).toBe('test');

    events$.next({ type: 'session_terminated' } as OAuthEvent);
    expect(sharedContext.getContext()).toBeNull();

    fixture.destroy();
    events$.next({ type: 'token_received' } as OAuthEvent);
    expect(sharedContext.getContext()).toBeNull();
  });
});
