import { applyJsonPatches, JsonPatchOp, MfeMountProps } from '@polecatworks/mfe-shared';
import { createCanvasWrapper } from '../canvas-wrapper.factory';
import { DataShow } from './data-show';

export interface DataShowPayload {
  title?: string;
  datasets?: unknown[];
  content?: unknown;
  x_axis_type?: string;
  xType?: string;
}

type DataShowProps = MfeMountProps<DataShowPayload> & DataShowPayload;

const wrapper = createCanvasWrapper<DataShow, DataShowProps, DataShowPayload, JsonPatchOp[] | DataShowProps>(
  DataShow,
  {
    init: (componentRef, props) => {
      let currentState: DataShowPayload = (props?.content as DataShowPayload) ?? props ?? {};

      const applyProps = (inputProps?: DataShowProps) => {
        const data = (
          inputProps && inputProps.content !== undefined ? inputProps.content : inputProps
        ) as DataShowPayload | undefined;
        currentState = data ?? {};
        if (data && typeof data === 'object' && !Array.isArray(data)) {
          if (data.title) componentRef.setInput('title', data.title);
          if (data.datasets) componentRef.setInput('content', data.datasets);
          if (data.x_axis_type ?? data.xType) {
            componentRef.setInput('xType', data.x_axis_type ?? data.xType);
          }
        } else if (inputProps) {
          if (inputProps.title) componentRef.setInput('title', inputProps.title);
          if (inputProps.content) componentRef.setInput('content', inputProps.content);
          if (inputProps.xType) componentRef.setInput('xType', inputProps.xType);
        }
      };

      applyProps(props);

      return {
        applyPatch: (patches) => {
          if (Array.isArray(patches)) {
            const nextState = applyJsonPatches(currentState ?? {}, patches);
            applyProps({ content: nextState });
          } else {
            applyProps(patches);
          }
        },
        getState: () => currentState,
        getSchema: () => ({
          $schema: 'http://json-schema.org/draft-07/schema#',
          title: 'DataShow',
          type: 'object',
          properties: {
            title: { type: 'string' },
            x_axis_type: { type: 'string' },
            datasets: { type: 'array' },
          },
        }),
      };
    },
  }
);

export const mount = wrapper.mount;
export const unmount = wrapper.unmount;
