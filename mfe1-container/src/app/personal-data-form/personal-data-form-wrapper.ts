import {
  AiFieldAttribution,
  CanvasSelection,
  JsonPatchOp,
  MfeMountProps,
} from '@polecatworks/mfe-shared';
import { createCanvasWrapper } from '../canvas-wrapper.factory';
import { PersonalDataForm } from './personal-data-form';

export interface PersonalDataPayload {
  first_name?: string;
  firstName?: string;
  last_name?: string;
  lastName?: string;
  email?: string;
  phone_number?: string;
  phoneNumber?: string;
  address?: string;
  actions?: string[];
}

type PersonalDataProps = MfeMountProps<PersonalDataPayload> & PersonalDataPayload;

const wrapper = createCanvasWrapper<
  PersonalDataForm,
  PersonalDataProps,
  Record<string, unknown>,
  JsonPatchOp[] | Record<string, unknown>
>(PersonalDataForm, {
  init: (componentRef, props) => {
    if (props?.id) {
      componentRef.setInput('canvasId', props.id);
    }

    const data: PersonalDataPayload | undefined =
      props && (props.content || props.initialState) ? props.content || props.initialState : props;
    if (data && typeof data === 'object') {
      if (data.first_name ?? data.firstName) {
        componentRef.setInput('firstName', data.first_name ?? data.firstName);
      }
      if (data.last_name ?? data.lastName) {
        componentRef.setInput('lastName', data.last_name ?? data.lastName);
      }
      if (data.email) componentRef.setInput('email', data.email);
      if (data.phone_number ?? data.phoneNumber) {
        componentRef.setInput('phoneNumber', data.phone_number ?? data.phoneNumber);
      }
      if (data.address) componentRef.setInput('address', data.address);
      if (data.actions) componentRef.setInput('actions', data.actions);
    }

    if (props?.onAction) {
      const onAction = props.onAction;
      componentRef.instance.actionEvent.subscribe((payload: Record<string, unknown>) => {
        onAction('submit', payload);
      });
    }

    if (props?.onStateChange) {
      const onStateChange = props.onStateChange;
      componentRef.instance.stateChange.subscribe(
        (evt: { state: Record<string, unknown>; patches: JsonPatchOp[] }) => {
          onStateChange(evt.state as PersonalDataPayload, evt.patches);
        }
      );
    }

    if (props?.onSelectionChange) {
      const onSelectionChange = props.onSelectionChange;
      componentRef.instance.selectionChange.subscribe((selection: CanvasSelection | null) => {
        onSelectionChange(selection);
      });
    }

    return {
      applyPatch: (patches, attributions?: AiFieldAttribution[]) => {
        componentRef.instance.applyPatch(patches, attributions || []);
      },
      getState: () => componentRef.instance.getState(),
      getSchema: () => componentRef.instance.getSchema(),
    };
  },
});

export const mount = wrapper.mount;
export const unmount = wrapper.unmount;
