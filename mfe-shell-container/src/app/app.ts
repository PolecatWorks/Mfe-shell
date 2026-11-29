import { Component, Inject, OnDestroy, OnInit } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { OAuthService, OAuthEvent } from 'angular-oauth2-oidc';
import { Subscription } from 'rxjs';
import { SharedContextService, SharedOtelService } from '@polecatworks/mfe-shared';
import { MFE_CONFIG, MfeConfig, parseOidcClaims } from './mfe-config';

const TOKEN_UPDATE_EVENTS = new Set<string>(['token_received', 'token_refreshed']);
const SESSION_CLEAR_EVENTS = new Set<string>(['logout', 'session_terminated', 'token_expires']);

@Component({
  selector: 'app-root',
  imports: [RouterOutlet],
  templateUrl: './app.html',
  styleUrl: './app.scss',
})
export class App implements OnInit, OnDestroy {
  title = 'mfe-shell-container';
  private oauthEventsSub: Subscription | null = null;

  constructor(
    private sharedContext: SharedContextService,
    private oauthService: OAuthService,
    private otelService: SharedOtelService,
    @Inject(MFE_CONFIG) private mfeConfig: MfeConfig
  ) {}

  ngOnInit(): void {
    if (this.mfeConfig.otel) {
      this.otelService.initialize(this.mfeConfig.otel);
    }

    // Always trigger OIDC login flow via Keycloak discovery document (zero mock/dev-only bypass)
    this.oauthService.loadDiscoveryDocumentAndLogin().catch((err) => {
      console.error('Failed to load Keycloak discovery document or execute login', err);
    });

    // Setup automatic silent refresh when configured
    this.oauthService.setupAutomaticSilentRefresh();

    // Listen to token lifecycle events (update on refresh/receipt, clear on logout/expiry)
    this.oauthEventsSub = this.oauthService.events.subscribe((e: OAuthEvent) => {
      if (TOKEN_UPDATE_EVENTS.has(e.type)) {
        this.updateUserContext();
      } else if (SESSION_CLEAR_EVENTS.has(e.type)) {
        this.sharedContext.clearContext();
      }
    });

    // Check existing valid token on boot
    if (this.oauthService.hasValidAccessToken()) {
      this.updateUserContext();
    }
  }

  ngOnDestroy(): void {
    this.oauthEventsSub?.unsubscribe();
    this.oauthEventsSub = null;
  }

  private updateUserContext(): void {
    const context = parseOidcClaims(
      this.oauthService.getIdentityClaims(),
      this.oauthService.getAccessToken()
    );
    this.sharedContext.setContext(context);
  }
}
