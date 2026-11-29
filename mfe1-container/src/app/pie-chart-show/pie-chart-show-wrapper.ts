import { applyJsonPatches, JsonPatchOp, MfeMountProps } from '@polecatworks/mfe-shared';
import { createCanvasWrapper } from '../canvas-wrapper.factory';
import { PieChartShow } from './pie-chart-show';

export interface PieChartShowState {
  title: string;
  content: unknown[];
}

const wrapper = createCanvasWrapper<
  PieChartShow,
  MfeMountProps<unknown[]>,
  PieChartShowState,
  JsonPatchOp[] | Partial<PieChartShowState>
>(PieChartShow, {
  init: (componentRef, props) => {
    let currentState: PieChartShowState = {
      title: props?.title ?? '',
      content: props?.content ?? [],
    };
    if (props) {
      if (props.title) componentRef.setInput('title', props.title);
      if (props.content) componentRef.setInput('content', props.content);
    }

    return {
      applyPatch: (patches) => {
        currentState = applyJsonPatches(currentState, patches);
        if (currentState.title) componentRef.setInput('title', currentState.title);
        if (currentState.content) componentRef.setInput('content', currentState.content);
      },
      getState: () => currentState,
      getSchema: () => ({
        $schema: 'http://json-schema.org/draft-07/schema#',
        title: 'PieChartShow',
        type: 'object',
        properties: {
          title: { type: 'string' },
          content: { type: 'array' },
        },
      }),
    };
  },
});

export const mount = wrapper.mount;
export const unmount = wrapper.unmount;
