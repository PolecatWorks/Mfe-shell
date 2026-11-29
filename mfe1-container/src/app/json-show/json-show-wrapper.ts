import { applyJsonPatches, JsonPatchOp, MfeMountProps } from '@polecatworks/mfe-shared';
import { createCanvasWrapper } from '../canvas-wrapper.factory';
import { JsonShow } from './json-show';

type JsonShowProps = MfeMountProps<Record<string, unknown>> | Record<string, unknown>;

const wrapper = createCanvasWrapper<
  JsonShow,
  JsonShowProps,
  Record<string, unknown>,
  JsonPatchOp[] | Record<string, unknown>
>(JsonShow, {
  init: (componentRef, props) => {
    const mountProps = props as MfeMountProps<Record<string, unknown>> | undefined;
    let currentState: Record<string, unknown> =
      (mountProps?.content !== undefined ? mountProps.content : (props as Record<string, unknown>)) ?? {};
    if (mountProps && mountProps.content !== undefined) {
      componentRef.setInput('content', mountProps.content);
    }

    return {
      applyPatch: (patches) => {
        if (Array.isArray(patches)) {
          const baseState = typeof currentState === 'object' && currentState !== null ? currentState : {};
          currentState = applyJsonPatches(baseState, patches);
        } else {
          const recordPatch = patches as Record<string, unknown> | undefined;
          currentState = (
            recordPatch?.['content'] !== undefined ? recordPatch['content'] : recordPatch
          ) as Record<string, unknown>;
        }
        componentRef.setInput('content', currentState);
      },
      getState: () => currentState,
      getSchema: () => ({
        $schema: 'http://json-schema.org/draft-07/schema#',
        title: 'JsonShow',
        type: 'object',
        additionalProperties: true,
      }),
    };
  },
});

export const mount = wrapper.mount;
export const unmount = wrapper.unmount;
