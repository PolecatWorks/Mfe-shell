import { applyJsonPatches, JsonPatchOp, MfeMountProps } from '@polecatworks/mfe-shared';
import { createCanvasWrapper } from '../canvas-wrapper.factory';
import { MermaidShow } from './mermaid-show';

export interface MermaidShowState {
  title: string;
  content: string;
}

const wrapper = createCanvasWrapper<
  MermaidShow,
  MfeMountProps<string>,
  MermaidShowState,
  JsonPatchOp[] | Partial<MermaidShowState> | string
>(MermaidShow, {
  init: (componentRef, props) => {
    let currentState: MermaidShowState = {
      title: props?.title ?? '',
      content: props?.content ?? '',
    };
    if (props && props.content) {
      if (props.title) componentRef.setInput('title', props.title);
      componentRef.setInput('content', props.content);
    }

    return {
      applyPatch: (patches) => {
        currentState =
          typeof patches === 'string'
            ? { ...currentState, content: patches }
            : applyJsonPatches(currentState, patches);
        if (currentState.title) componentRef.setInput('title', currentState.title);
        if (currentState.content) componentRef.setInput('content', currentState.content);
      },
      getState: () => currentState,
      getSchema: () => ({
        $schema: 'http://json-schema.org/draft-07/schema#',
        title: 'MermaidShow',
        type: 'object',
        properties: {
          title: { type: 'string' },
          content: { type: 'string', description: 'Mermaid diagram definition' },
        },
      }),
    };
  },
});

export const mount = wrapper.mount;
export const unmount = wrapper.unmount;
