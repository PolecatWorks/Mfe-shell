import { Component, inject, OnInit } from '@angular/core';
import { BreakpointObserver, Breakpoints } from '@angular/cdk/layout';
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

@Component({
  selector: 'app-home',
  templateUrl: './home.component.html',
  styleUrl: './home.component.scss',
  standalone: true,
  imports: [MatSidenavModule, MatListModule, MatButtonModule, MatMenuModule, MatIconModule, MatTooltipModule, RouterOutlet, RouterLink, RouterLinkActive],
  animations: [fadeAnimation]
})
export class HomeComponent implements OnInit {
  private breakpointObserver = inject(BreakpointObserver);
  readonly config = inject(MFE_CONFIG);

  isHandset$: Observable<boolean> = this.breakpointObserver.observe(Breakpoints.Handset).pipe(
    map(result => result.matches),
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
