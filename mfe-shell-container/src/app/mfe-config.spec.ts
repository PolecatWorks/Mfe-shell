import * as fs from 'node:fs';
import * as path from 'node:path';
import { describe, it, expect } from 'vitest';
import { parseShellConfig, parseOidcClaims } from './mfe-config';
import { validateAuthConfig } from './auth.config';

describe('parseShellConfig', () => {
  const validPayload = {
    remotes: {
      mfe1: '/mfe/mfe1/remoteEntry.json',
      'angry-agent': '/mfe/angry-agent/remoteEntry.json',
    },
    mfeRoutes: [
      {
        path: 'mfe1',
        displayName: 'MFE 1',
        remoteName: 'mfe1',
        exposedModule: './routes',
        componentName: 'remoteRoutes',
      },
    ],
    menu: [
      { name: 'Home', route: '/home', icon: 'home' },
      { name: 'MFE 1', route: '/home/mfe1' },
    ],
    otel: {
      collectorUrl: 'http://localhost:4318/v1/logs',
      logLevel: 'error',
    },
  };

  it('parses a valid shell-config payload with optional otel block', () => {
    const parsed = parseShellConfig(validPayload);
    expect(parsed).toEqual(validPayload);
  });

  it('parses a valid shell-config payload without optional otel block', () => {
    const { otel: _, ...withoutOtel } = validPayload;
    const parsed = parseShellConfig(withoutOtel);
    expect(parsed).toEqual(withoutOtel);
    expect(parsed.otel).toBeUndefined();
  });

  it('rejects null, primitive, or array root payloads', () => {
    expect(() => parseShellConfig(null)).toThrow(/root payload must be a JSON object/);
    expect(() => parseShellConfig('invalid')).toThrow(/root payload must be a JSON object/);
    expect(() => parseShellConfig([])).toThrow(/root payload must be a JSON object/);
  });

  it('rejects missing or non-record remotes', () => {
    expect(() => parseShellConfig({ ...validPayload, remotes: undefined })).toThrow(/"remotes"/);
    expect(() => parseShellConfig({ ...validPayload, remotes: [] })).toThrow(/"remotes"/);
    expect(() => parseShellConfig({ ...validPayload, remotes: { mfe1: 123 } })).toThrow(
      /remotes\.mfe1/
    );
    expect(() => parseShellConfig({ ...validPayload, remotes: { mfe1: '   ' } })).toThrow(
      /remotes\.mfe1/
    );
  });

  it('rejects missing or invalid mfeRoutes entries', () => {
    expect(() => parseShellConfig({ ...validPayload, mfeRoutes: 'not-an-array' })).toThrow(
      /"mfeRoutes"/
    );
    expect(() => parseShellConfig({ ...validPayload, mfeRoutes: [null] })).toThrow(
      /mfeRoutes\[0\]/
    );
    expect(() =>
      parseShellConfig({
        ...validPayload,
        mfeRoutes: [
          {
            path: 'mfe1',
            displayName: 'MFE 1',
            remoteName: 'mfe1',
            exposedModule: './routes',
            componentName: '',
          },
        ],
      })
    ).toThrow(/mfeRoutes\[0\]\.componentName/);
  });

  it('rejects missing or invalid menu entries', () => {
    expect(() => parseShellConfig({ ...validPayload, menu: {} })).toThrow(/"menu"/);
    expect(() => parseShellConfig({ ...validPayload, menu: [{ name: 'Home' }] })).toThrow(
      /menu\[0\]\.route/
    );
    expect(() =>
      parseShellConfig({
        ...validPayload,
        menu: [{ name: 'Home', route: '/home', icon: '' }],
      })
    ).toThrow(/menu\[0\]\.icon/);
  });

  it('rejects malformed otel config when provided', () => {
    expect(() => parseShellConfig({ ...validPayload, otel: 'bad' })).toThrow(/"otel"/);
    expect(() =>
      parseShellConfig({
        ...validPayload,
        otel: { collectorUrl: '', logLevel: 'info' },
      })
    ).toThrow(/otel\.collectorUrl/);
    expect(() =>
      parseShellConfig({
        ...validPayload,
        otel: { collectorUrl: 'http://localhost:4318/v1/logs', logLevel: 'trace' },
      })
    ).toThrow(/otel\.logLevel/);
  });
});

describe('validateAuthConfig', () => {
  const validAuth = {
    issuer: 'https://auth.example.com/realms/demo',
    clientId: 'mfe-shell',
    redirectUri: '/home',
    scope: 'openid profile email',
  };

  it('accepts valid OIDC configuration', () => {
    expect(validateAuthConfig(validAuth)).toEqual(validAuth);
  });

  it('rejects non-object payloads', () => {
    expect(() => validateAuthConfig(null)).toThrow(/JSON object/);
    expect(() => validateAuthConfig([])).toThrow(/JSON object/);
  });

  it('rejects missing or empty required OIDC fields', () => {
    expect(() => validateAuthConfig({ ...validAuth, issuer: '' })).toThrow(/issuer/);
    expect(() => validateAuthConfig({ ...validAuth, clientId: undefined })).toThrow(/clientId/);
    expect(() => validateAuthConfig({ ...validAuth, redirectUri: '   ' })).toThrow(/redirectUri/);
    expect(() => validateAuthConfig({ ...validAuth, scope: 42 })).toThrow(/scope/);
  });
});

describe('parseOidcClaims', () => {
  it('parses full Keycloak OIDC identity claims with realm and client roles', () => {
    const rawClaims = {
      sub: 'user-123',
      preferred_username: 'alice',
      name: 'Alice Smith',
      email: 'alice@example.com',
      realm_access: { roles: ['admin', 'user'] },
      resource_access: {
        'mfe-shell': { roles: ['portal-viewer'] },
        'data-engine': { roles: ['analyst', 42] },
      },
    };

    const ctx = parseOidcClaims(rawClaims, 'jwt-token-xyz');
    expect(ctx).toEqual({
      userId: 'user-123',
      username: 'alice',
      name: 'Alice Smith',
      email: 'alice@example.com',
      roles: ['admin', 'user'],
      groups: [],
      clientRoles: {
        'mfe-shell': ['portal-viewer'],
        'data-engine': ['analyst'],
      },
      claims: rawClaims,
      accessToken: 'jwt-token-xyz',
    });
  });

  it('extracts resource_access client roles and groups from the access token JWT payload', () => {
    const header = btoa(JSON.stringify({ alg: 'RS256', typ: 'JWT' }));
    const payload = btoa(
      JSON.stringify({
        sub: 'user-456',
        groups: ['DataAgentAdmins'],
        realm_access: { roles: ['offline_access'] },
        resource_access: {
          'angry-agent-api': { roles: ['agent:execute', 'agent:admin'] },
          'graphrag-api': { roles: ['graph:read', 'graph:write'] },
        },
      })
    );
    const fakeJwt = `${header}.${payload}.signature`;

    const idClaims = {
      sub: 'user-456',
      preferred_username: 'bob',
      name: 'Bob Admin',
      email: 'bob@example.com',
    };

    const ctx = parseOidcClaims(idClaims, fakeJwt);
    expect(ctx.userId).toBe('user-456');
    expect(ctx.username).toBe('bob');
    expect(ctx.groups).toEqual(['DataAgentAdmins']);
    expect(ctx.clientRoles).toEqual({
      'angry-agent-api': ['agent:execute', 'agent:admin'],
      'graphrag-api': ['graph:read', 'graph:write'],
    });
  });

  it('falls back safely when claims payload is null or missing optional properties', () => {
    const ctx = parseOidcClaims(null, '');
    expect(ctx).toEqual({
      userId: '',
      username: 'Anonymous',
      name: 'User',
      email: undefined,
      roles: [],
      groups: [],
      clientRoles: {},
      claims: {},
      accessToken: undefined,
    });
  });
});

describe('published shell-config.json integrity (Spec 04)', () => {
  const localConfigPath = path.resolve(
    __dirname,
    '../../public/assets/contents/shell-config.json'
  );
  const fluxManifestPath = path.resolve(__dirname, '../../../fluxcd-dev/mfe-shell.yaml');

  it('registers aad and data-engine remotes and routes in local shell-config.json with 100% explicit icons', () => {
    const raw = JSON.parse(fs.readFileSync(localConfigPath, 'utf-8'));
    const config = parseShellConfig(raw);

    expect(config.remotes['aad']).toBeTruthy();
    expect(config.remotes['data-engine']).toBeTruthy();
    expect(config.remotes['angry-agent']).toBeTruthy();

    const routePaths = config.mfeRoutes.map((r) => r.path);
    expect(routePaths).toContain('aad');
    expect(routePaths).toContain('data-engine');
    expect(routePaths).toContain('angry-agent');

    expect(config.menu.length).toBeGreaterThan(0);
    for (const item of config.menu) {
      expect(item.icon, `Menu item "${item.name}" is missing an explicit icon`).toBeTruthy();
    }

    const menuRoutes = config.menu.map((m) => m.route);
    expect(menuRoutes).toContain('/home/aad/agents');
    expect(menuRoutes).toContain('/home/aad/skills');
    expect(menuRoutes).toContain('/home/aad/traits');
    expect(menuRoutes).toContain('/home/aad/tools');
  });

  it('registers aad and data-engine remotes and 100% explicit icons in fluxcd-dev/mfe-shell.yaml', () => {
    const yamlContent = fs.readFileSync(fluxManifestPath, 'utf-8');
    const match = yamlContent.match(/shell-config\.json:\s*\|\n([\s\S]*?)\n\s+auth-config\.json:/);
    expect(match, 'shell-config.json block must exist in fluxcd-dev/mfe-shell.yaml').toBeTruthy();

    const jsonText = match![1]
      .split('\n')
      .map((line) => line.replace(/^\s{10}/, ''))
      .join('\n');
    const config = parseShellConfig(JSON.parse(jsonText));

    expect(config.remotes['aad']).toBe('/mfe/aad/remoteEntry.json');
    expect(config.remotes['data-engine']).toBe('/mfe/data-engine/remoteEntry.json');
    expect(config.remotes['angry-agent']).toBe('/mfe/angry-agent/remoteEntry.json');

    for (const item of config.menu) {
      expect(item.icon, `FluxCD menu item "${item.name}" is missing an explicit icon`).toBeTruthy();
    }

    const menuRoutes = config.menu.map((m) => m.route);
    expect(menuRoutes).toContain('/home/aad/agents');
    expect(menuRoutes).toContain('/home/aad/skills');
    expect(menuRoutes).toContain('/home/aad/traits');
    expect(menuRoutes).toContain('/home/aad/tools');
  });
});


