import { HttpInterceptorFn, HttpRequest } from '@angular/common/http';
import { inject } from '@angular/core';
import { OAuthService } from 'angular-oauth2-oidc';
import { isApiAuthUrl, SHARED_HTTP_CONFIG } from '@polecatworks/mfe-shared';

export const authInterceptor: HttpInterceptorFn = (req: HttpRequest<unknown>, next) => {
  const oauthService = inject(OAuthService);
  const httpConfig = inject(SHARED_HTTP_CONFIG, { optional: true });
  const accessToken = oauthService.getAccessToken();

  if (
    accessToken &&
    !req.headers.has('Authorization') &&
    isApiAuthUrl(req.url, httpConfig?.apiPrefixes)
  ) {
    const cloned = req.clone({
      headers: req.headers.set('Authorization', `Bearer ${accessToken}`),
    });
    return next(cloned);
  }

  return next(req);
};
