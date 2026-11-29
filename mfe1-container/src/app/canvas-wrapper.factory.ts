import {
  ApplicationRef,
  ComponentRef,
  createComponent,
  EnvironmentInjector,
  Type,
} from '@angular/core';
import { createApplication } from '@angular/platform-browser';
import { AiFieldAttribution, JsonPatchOp } from '@polecatworks/mfe-shared';

export interface CanvasWrapperMountHandle<TState, TPatch> {
  (): void;
  applyPatch: (patches: TPatch, attributions?: AiFieldAttribution[]) => void;
  getState: () => TState;
  getSchema: () => Record<string, unknown>;
  unmount: () => void;
}

export interface CanvasWrapperHooks<TComponent, TProps, TState, TPatch> {
  init: (
    componentRef: ComponentRef<TComponent>,
    props?: TProps
  ) => {
    applyPatch: (patches: TPatch, attributions?: AiFieldAttribution[]) => void;
    getState: () => TState;
    getSchema: () => Record<string, unknown>;
  };
}

export interface CanvasWrapperModule<TProps, TState, TPatch> {
  mount: (
    container: HTMLElement,
    props?: TProps
  ) => Promise<CanvasWrapperMountHandle<TState, TPatch>>;
  unmount: (container: HTMLElement) => void;
}

/**
 * Creates a standardized Native Federation `mount`/`unmount` canvas wrapper
 * around an Angular standalone component, eliminating boilerplate duplication
 * across `mfe1` widget wrappers.
 */
export function createCanvasWrapper<
  TComponent,
  TProps,
  TState,
  TPatch = JsonPatchOp[] | Partial<TState>,
>(
  componentType: Type<TComponent>,
  hooks: CanvasWrapperHooks<TComponent, TProps, TState, TPatch>
): CanvasWrapperModule<TProps, TState, TPatch> {
  const appRefs = new Map<HTMLElement, ApplicationRef>();
  const componentRefs = new Map<HTMLElement, ComponentRef<TComponent>>();

  const unmount = (container: HTMLElement): void => {
    const componentRef = componentRefs.get(container);
    if (componentRef) {
      componentRef.destroy();
      componentRefs.delete(container);
    }

    const appRef = appRefs.get(container);
    if (appRef) {
      appRef.destroy();
      appRefs.delete(container);
    }
  };

  const mount = async (
    container: HTMLElement,
    props?: TProps
  ): Promise<CanvasWrapperMountHandle<TState, TPatch>> => {
    if (appRefs.has(container)) {
      console.warn('Angular app already mounted on this container, unmounting first.');
      unmount(container);
    }

    const appRef = await createApplication();
    const environmentInjector = appRef.injector.get(EnvironmentInjector);
    const componentRef = createComponent(componentType, {
      environmentInjector,
      hostElement: container,
    });

    appRef.attachView(componentRef.hostView);
    const controller = hooks.init(componentRef, props);
    componentRef.changeDetectorRef.detectChanges();

    appRefs.set(container, appRef);
    componentRefs.set(container, componentRef);

    const cleanup = () => unmount(container);
    return Object.assign(cleanup, {
      applyPatch: (patches: TPatch, attributions?: AiFieldAttribution[]) => {
        controller.applyPatch(patches, attributions);
        componentRef.changeDetectorRef.detectChanges();
      },
      getState: controller.getState,
      getSchema: controller.getSchema,
      unmount: cleanup,
    });
  };

  return { mount, unmount };
}
