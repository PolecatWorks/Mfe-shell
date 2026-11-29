import { Component, ElementRef, OnDestroy, OnInit, ViewChild, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { loadRemoteModule } from '@angular-architects/native-federation';
import { SharedContextService } from '@polecatworks/mfe-shared';
import { ActivatedRoute } from '@angular/router';

@Component({
  selector: 'app-generic-mfe-wrapper',
  standalone: true,
  imports: [CommonModule],
  template: '<div #mfeContainer></div>',
})
export class GenericMfeWrapperComponent implements OnInit, OnDestroy {
  @ViewChild('mfeContainer', { static: true }) container!: ElementRef;
  private sharedContext = inject(SharedContextService);
  private route = inject(ActivatedRoute);
  private unmount: (() => void) | undefined;
  private destroyed = false;

  async ngOnInit(): Promise<void> {
    const data = this.route.snapshot.data;
    const remoteName = data['remoteName'];
    const exposedModule = data['exposedModule'];

    if (!remoteName || !exposedModule) {
      console.error('GenericMfeWrapperComponent: Missing remoteName or exposedModule in route data.');
      return;
    }

    try {
      const userContext = this.sharedContext.getContext();
      const m = await loadRemoteModule(remoteName, exposedModule);
      if (this.destroyed) {
        return;
      }

      if (typeof m.mount === 'function') {
        const unmountFn = await m.mount(this.container.nativeElement, { userContext });
        if (this.destroyed) {
          if (typeof unmountFn === 'function') {
            unmountFn();
          }
          return;
        }
        this.unmount = typeof unmountFn === 'function' ? unmountFn : undefined;
      } else {
        console.error(`Remote module ${remoteName}/${exposedModule} does not export mount function.`);
        if (this.container && this.container.nativeElement) {
          this.container.nativeElement.innerText = `Module ${remoteName} does not export mount function.`;
        }
      }
    } catch (err) {
      console.error(`Error loading MFE ${remoteName}:`, err);
      if (this.container && this.container.nativeElement) {
        this.container.nativeElement.innerText = `Failed to load ${remoteName}.`;
      }
    }
  }

  ngOnDestroy(): void {
    this.destroyed = true;
    if (this.unmount) {
      this.unmount();
      this.unmount = undefined;
    }
  }
}
