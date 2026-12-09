import { Keyboard, TextInput } from 'react-native';

export const isTouchInsideTextInput = event => {
  const target = event?.target;
  if (target != null && TextInput.State.currentlyFocusedInput() === target) {
    return true;
  }

  let inst = event?._targetInst;
  for (let depth = 0; inst && depth < 12; depth += 1) {
    const elementType = inst.elementType || inst.type;
    if (elementType === TextInput) {
      return true;
    }
    if (typeof elementType === 'string' && elementType.includes('TextInput')) {
      return true;
    }
    const displayName = elementType?.displayName || elementType?.name || '';
    if (typeof displayName === 'string' && displayName.includes('TextInput')) {
      return true;
    }
    inst = inst.return;
  }

  return false;
};

export const dismissKeyboardIfOutsideInput = event => {
  const isKeyboardActive =
    Keyboard.isVisible() || TextInput.State.currentlyFocusedInput() != null;
  if (!isKeyboardActive) {
    return false;
  }

  if (!isTouchInsideTextInput(event)) {
    Keyboard.dismiss();
  }

  return false;
};
