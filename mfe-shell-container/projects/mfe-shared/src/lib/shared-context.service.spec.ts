import { TestBed } from '@angular/core/testing';
import { SharedContextService, UserContext } from './shared-context.service';

describe('SharedContextService', () => {
  let service: SharedContextService;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [SharedContextService]
    });
    service = TestBed.inject(SharedContextService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  it('should have initial context as null', () => {
    expect(service.getContext()).toBeNull();
  });

  it('should set and get context correctly', () => {
    const mockUser: UserContext = {
      username: 'testuser',
      roles: ['admin'],
      name: 'Test User',
      accessToken: 'test-token'
    };

    service.setContext(mockUser);
    expect(service.getContext()).toEqual(mockUser);
  });

  it('should get access token correctly when context is set', () => {
    const mockUser: UserContext = {
      userId: 'usr-123',
      username: 'testuser',
      roles: ['admin'],
      name: 'Test User',
      email: 'test@example.com',
      clientRoles: {
        'angry-agent-api': ['agent:execute'],
        'graphrag-api': ['graph:read']
      },
      accessToken: 'test-token'
    };

    service.setContext(mockUser);
    expect(service.getAccessToken()).toBe('test-token');
    expect(service.getClientRoles('angry-agent-api')).toEqual(['agent:execute']);
    expect(service.hasClientRole('angry-agent-api', 'agent:execute')).toBe(true);
    expect(service.hasClientRole('angry-agent-api', 'agent:admin')).toBe(false);
    expect(service.getClientRoles('unknown-client')).toEqual([]);
  });

  it('should return undefined for access token when context is null', () => {
    expect(service.getAccessToken()).toBeUndefined();
  });

  it('should emit context via context$ observable', () => {
    return new Promise<void>((resolve) => {
      const mockUser: UserContext = {
        username: 'testuser',
        roles: ['admin'],
        name: 'Test User'
      };

      let emissionCount = 0;
      service.context$.subscribe(context => {
        emissionCount++;
        if (emissionCount === 1) {
          expect(context).toBeNull();
        } else if (emissionCount === 2) {
          expect(context).toEqual(mockUser);
          resolve();
        }
      });

      service.setContext(mockUser);
    });
  });

  it('should clear context back to null via clearContext()', () => {
    service.setContext({
      username: 'alice',
      roles: ['user'],
      name: 'Alice',
      accessToken: 'tok-1',
    });
    expect(service.getContext()).not.toBeNull();

    service.clearContext();
    expect(service.getContext()).toBeNull();
    expect(service.getAccessToken()).toBeUndefined();
  });

  it('should support hasRole(clientId, role) and isDataAgentAdmin()', () => {
    expect(service.isDataAgentAdmin()).toBe(false);

    service.setContext({
      userId: 'u-1',
      username: 'regular',
      name: 'Regular User',
      roles: ['user'],
      groups: ['/DataAgentUsers'],
      clientRoles: {
        'angry-agent-api': ['agent:execute'],
        'graphrag-api': ['graph:read'],
      },
      accessToken: 'tok-regular',
    });

    expect(service.hasRole('angry-agent-api', 'agent:execute')).toBe(true);
    expect(service.hasRole('angry-agent-api', 'agent:admin')).toBe(false);
    expect(service.isDataAgentAdmin()).toBe(false);

    service.setContext({
      userId: 'u-2',
      username: 'admin-group',
      name: 'Admin Group User',
      roles: [],
      groups: ['DataAgentAdmins'],
      clientRoles: {},
      accessToken: 'tok-admin',
    });
    expect(service.isDataAgentAdmin()).toBe(true);

    service.setContext({
      userId: 'u-3',
      username: 'admin-role',
      name: 'Admin Client Role User',
      roles: [],
      groups: [],
      clientRoles: { 'data-engine-api': ['dataset:admin'] },
      accessToken: 'tok-admin-role',
    });
    expect(service.isDataAgentAdmin()).toBe(true);
  });
});
