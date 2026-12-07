import { describe, it, expect } from 'vitest';
import * as fs from 'node:fs';
import * as path from 'node:path';
import { LAUNCHPAD_CARDS, isNavRouteExact } from './home.component';

describe('HomeComponent launchpad & federated styling (Spec 04)', () => {
  it('exposes direct launchpad cards for Agents, Skills, Traits, Tools, AI Chat, Data Engine, and Settings', () => {
    const routes = LAUNCHPAD_CARDS.map((card) => card.route);
    expect(routes).toContain('/home/aad/agents');
    expect(routes).toContain('/home/aad/skills');
    expect(routes).toContain('/home/aad/traits');
    expect(routes).toContain('/home/aad/tools');
    expect(routes).toContain('/home/aad/home');
    expect(routes).toContain('/home/angry-agent/chat');
    expect(routes).toContain('/home/data-engine/explore');
    expect(routes).toContain('/home/data-engine/topology');
    expect(routes).toContain('/home/settings');

    for (const card of LAUNCHPAD_CARDS) {
      expect(card.title.trim().length).toBeGreaterThan(0);
      expect(card.subtitle.trim().length).toBeGreaterThan(0);
      expect(card.icon.trim().length).toBeGreaterThan(0);
    }
  });

  it('uses exact matching only for /home and /home/aad/home so nested entity editor routes stay highlighted', () => {
    expect(isNavRouteExact('/home')).toBe(true);
    expect(isNavRouteExact('/home/aad/home')).toBe(true);
    expect(isNavRouteExact('/home/aad/agents')).toBe(false);
    expect(isNavRouteExact('/home/aad/skills')).toBe(false);
    expect(isNavRouteExact('/home/angry-agent/chat')).toBe(false);
  });

  it('removes non-functional Favorites and Share buttons from home.component.html', () => {
    const html = fs.readFileSync(path.resolve(__dirname, 'home.component.html'), 'utf-8');
    expect(html).not.toContain('matTooltip="Favorites"');
    expect(html).not.toContain('matTooltip="Share"');
    expect(html).not.toContain('favorite_border');
  });

  it('does not override Tailwind borderRadius to non-standard values in index.html', () => {
    const indexHtml = fs.readFileSync(path.resolve(__dirname, '../../../index.html'), 'utf-8');
    expect(indexHtml).not.toContain('"full": "0.75rem"');
  });

  it('includes Angular Material + Tailwind compatibility resets in styles.scss', () => {
    const styles = fs.readFileSync(path.resolve(__dirname, '../../../styles.scss'), 'utf-8');
    expect(styles).toContain('.mdc-notched-outline__leading');
    expect(styles).toContain('.mat-mdc-form-field input.mat-mdc-input-element');
    expect(styles).toContain('router-outlet + *');
  });
});
