import { applyJsonPatches, JsonPatchOp, MfeMountProps } from '@polecatworks/mfe-shared';
import { createCanvasWrapper } from '../canvas-wrapper.factory';
import { TextShow } from './text-show';

type TextShowProps = MfeMountProps<string> | string;

const wrapper = createCanvasWrapper<
  TextShow,
  TextShowProps,
  TextShowProps | undefined,
  JsonPatchOp[] | Partial<MfeMountProps<string>> | string
>(TextShow, {
  init: (componentRef, props) => {
    let currentState: TextShowProps | undefined = props;
    if (props) {
      componentRef.setInput('content', props);
    }

    return {
      applyPatch: (patches) => {
        const baseState: MfeMountProps<string> =
          typeof currentState === 'object' && currentState !== null
            ? currentState
            : { content: typeof currentState === 'string' ? currentState : '' };
        currentState =
          typeof patches === 'string'
            ? { ...baseState, content: patches }
            : applyJsonPatches(baseState, patches);
        componentRef.setInput('content', currentState);
      },
      getState: () => currentState,
      getSchema: () => ({
        $schema: 'http://json-schema.org/draft-07/schema#',
        title: 'TextShow',
        type: 'object',
        properties: {
          content: { type: 'string' },
        },
      }),
    };
  },
});

export const mount = wrapper.mount;
export const unmount = wrapper.unmount;
