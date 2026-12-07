import { Component, inject, OnInit } from '@angular/core';
import { BreakpointObserver, Breakpoints } from '@angular/cdk/layout';
import { CommonModule } from '@angular/common';
import { MatSidenavModule } from '@angular/material/sidenav';
import { MatListModule } from '@angular/material/list';
import { MatButtonModule } from '@angular/material/button';
import { MatMenuModule } from '@angular/material/menu';
import { MatIconModule } from '@angular/material/icon';
import { MatTooltipModule } from '@angular/material/tooltip';
import { Observable } from 'rxjs';
import { map, shareReplay } from 'rxjs/operators';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { MFE_CONFIG, MenuConfig } from '../../mfe-config';
import { fadeAnimation } from '../../route-animations';

export interface LaunchpadCard {
  title: string;
  subtitle: string;
  icon: string;
  route: string;
  accentClass: string;
}

export const LAUNCHPAD_CARDS: readonly LaunchpadCard[] = [
  {
    title: 'AI Chat',
    subtitle: 'Conversational AI with live shared canvas',
    icon: 'smart_toy',
    route: '/home/angry-agent/chat',
    accentClass: 'accent-sky',
  },
  {
    title: 'Agents Registry',
    subtitle: 'Inspect, author & test declarative AI agents',
    icon: 'psychology',
    route: '/home/aad/agents',
    accentClass: 'accent-indigo',
  },
  {
    title: 'Skills Registry',
    subtitle: 'Browse & edit reusable agent skills',
    icon: 'extension',
    route: '/home/aad/skills',
    accentClass: 'accent-violet',
  },
  {
    title: 'Traits & Guardrails',
    subtitle: 'Manage certified roles & safety contracts',
    icon: 'verified',
    route: '/home/aad/traits',
    accentClass: 'accent-emerald',
  },
  {
    title: 'Tools & MCP',
    subtitle: 'Configure MCP servers & tool bindings',
    icon: 'dns',
    route: '/home/aad/tools',
    accentClass: 'accent-rose',
  },
  {
    title: 'Agent Studio',
    subtitle: 'Full Agent-as-Data Studio & Knowledge Base',
    icon: 'auto_awesome',
    route: '/home/aad/home',
    accentClass: 'accent-amber',
  },
  {
    title: 'Data Explorer',
    subtitle: 'Visual dataset exploration & charts',
    icon: 'analytics',
    route: '/home/data-engine/explore',
    accentClass: 'accent-pink',
  },
  {
    title: 'Data Topology',
    subtitle: 'Semantic & structural data topology',
    icon: 'hub',
    route: '/home/data-engine/topology',
    accentClass: 'accent-cyan',
  },
  {
    title: 'Settings',
    subtitle: 'Portal & workspace preferences',
    icon: 'settings',
    route: '/home/settings',
    accentClass: 'accent-slate',
  },
];

const EXACT_NAV_ROUTES = new Set<string>(['/home', '/home/aad/home']);

export function isNavRouteExact(route: string): boolean {
  return EXACT_NAV_ROUTES.has(route);
}

@Component({
  selector: 'app-home',
  templateUrl: './home.component.html',
  styleUrl: './home.component.scss',
  standalone: true,
  imports: [
    MatSidenavModule,
    MatListModule,
    MatButtonModule,
    MatMenuModule,
    MatIconModule,
    MatTooltipModule,
    RouterOutlet,
    RouterLink,
    RouterLinkActive,
    CommonModule,
  ],
  animations: [fadeAnimation],
})
export class HomeComponent implements OnInit {
  private breakpointObserver = inject(BreakpointObserver);
  readonly config = inject(MFE_CONFIG);
  readonly launchpadCards = LAUNCHPAD_CARDS;
  readonly isNavRouteExact = isNavRouteExact;

  isHandset$: Observable<boolean> = this.breakpointObserver.observe(Breakpoints.Handset).pipe(
    map((result) => result.matches),
    shareReplay()
  );

  menuItems: MenuConfig[] = [];
  dashboardItems: MenuConfig[] = [];
  animationState = 'default';

  ngOnInit() {
    if (this.config && this.config.menu) {
      this.menuItems = this.config.menu;
      this.dashboardItems = this.config.menu.filter(item => item.route !== '/home');
    }
  }

  reload() {
    window.location.reload();
  }

  updateAnimationState(outlet: RouterOutlet) {
    if (outlet && outlet.isActivated) {
      this.animationState = outlet.activatedRoute.routeConfig?.path || 'default';
    } else {
      this.animationState = 'none';
    }
  }
}
