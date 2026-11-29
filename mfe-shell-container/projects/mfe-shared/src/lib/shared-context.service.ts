import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable } from 'rxjs';

export interface UserContext {
  userId?: string;
  username: string;
  roles: string[];
  name: string;
  email?: string;
  groups?: string[];
  clientRoles?: Record<string, string[]>;
  claims?: Record<string, unknown>;
  accessToken?: string;
}

const ADMIN_GROUP_NAMES = new Set([
  'dataagentadmins',
  'data-agent-admins',
  '/dataagentadmins',
  '/data-agent-admins',
]);

@Injectable({
  providedIn: 'root'
})
export class SharedContextService {
  private contextSubject = new BehaviorSubject<UserContext | null>(null);
  public context$: Observable<UserContext | null> = this.contextSubject.asObservable();

  constructor() {}

  setContext(context: UserContext): void {
    this.contextSubject.next(context);
  }

  clearContext(): void {
    this.contextSubject.next(null);
  }

  getContext(): UserContext | null {
    return this.contextSubject.getValue();
  }

  getAccessToken(): string | undefined {
    return this.contextSubject.getValue()?.accessToken;
  }

  getClientRoles(clientId: string): string[] {
    return this.contextSubject.getValue()?.clientRoles?.[clientId] ?? [];
  }

  hasRole(clientId: string, role: string): boolean {
    return this.getClientRoles(clientId).includes(role);
  }

  hasClientRole(clientId: string, role: string): boolean {
    return this.hasRole(clientId, role);
  }

  isDataAgentAdmin(): boolean {
    const ctx = this.contextSubject.getValue();
    if (!ctx) {
      return false;
    }

    const inAdminGroup = (ctx.groups ?? []).some((group) =>
      ADMIN_GROUP_NAMES.has(group.trim().toLowerCase())
    );
    if (inAdminGroup) {
      return true;
    }

    const hasAdminRealmRole = (ctx.roles ?? []).some((role) =>
      ADMIN_GROUP_NAMES.has(role.trim().toLowerCase())
    );
    if (hasAdminRealmRole) {
      return true;
    }

    return Object.values(ctx.clientRoles ?? {}).some((roles) =>
      roles.some((r) => r.endsWith(':admin'))
    );
  }
}
