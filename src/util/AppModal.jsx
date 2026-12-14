import React, { useEffect, useRef, useState } from 'react';
import {
  Animated,
  Keyboard,
  Modal,
  Platform,
  StyleSheet,
  View,
  useWindowDimensions,
} from 'react-native';
import { dismissKeyboardIfOutsideInput } from './keyboardUtils';

const IOSOverlayModal = ({
  visible = false,
  transparent = false,
  animationType = 'none',
  backdropColor,
  onShow,
  onDismiss,
  children,
}) => {
  const { height: windowHeight } = useWindowDimensions();
  const isVisible = Boolean(visible);
  const [shouldRender, setShouldRender] = useState(isVisible);
  const progress = useRef(new Animated.Value(isVisible ? 1 : 0)).current;
  const isVisibleRef = useRef(isVisible);
  const prevVisibleRef = useRef(isVisible);
  const onShowRef = useRef(onShow);
  const onDismissRef = useRef(onDismiss);

  isVisibleRef.current = isVisible;
  onShowRef.current = onShow;
  onDismissRef.current = onDismiss;

  useEffect(() => {
    const wasVisible = prevVisibleRef.current;
    prevVisibleRef.current = isVisible;

    if (isVisible) {
      setShouldRender(true);

      if (animationType === 'none') {
        progress.stopAnimation();
        progress.setValue(1);
        if (!wasVisible) {
          onShowRef.current?.();
        }
        return;
      }

      if (!wasVisible) {
        progress.stopAnimation();
        progress.setValue(0);
        Animated.timing(progress, {
          toValue: 1,
          duration: animationType === 'slide' ? 240 : 180,
          useNativeDriver: true,
        }).start(({ finished }) => {
          if (finished && isVisibleRef.current) {
            onShowRef.current?.();
          }
        });
      }
      return;
    }

    if (!wasVisible) {
      return;
    }

    if (animationType === 'none') {
      progress.stopAnimation();
      progress.setValue(0);
      setShouldRender(false);
      onDismissRef.current?.();
      return;
    }

    progress.stopAnimation();
    Animated.timing(progress, {
      toValue: 0,
      duration: animationType === 'slide' ? 200 : 150,
      useNativeDriver: true,
    }).start(({ finished }) => {
      if (finished && !isVisibleRef.current) {
        setShouldRender(false);
        onDismissRef.current?.();
      }
    });
  }, [isVisible, animationType, progress]);

  useEffect(() => {
    return () => {
      progress.stopAnimation();
    };
  }, [progress]);

  if (!shouldRender) {
    return null;
  }

  const containerBackground =
    transparent === true ? 'transparent' : backdropColor ?? '#FFFFFF';

  const animatedStyle =
    animationType === 'slide'
      ? {
          transform: [
            {
              translateY: progress.interpolate({
                inputRange: [0, 1],
                outputRange: [windowHeight || 800, 0],
              }),
            },
          ],
        }
      : animationType === 'fade'
      ? { opacity: progress }
      : null;

  return (
    <View
      pointerEvents={isVisible ? 'auto' : 'none'}
      accessibilityViewIsModal={isVisible}
      style={styles.iosOverlayRoot}
    >
      <Animated.View
        onStartShouldSetResponderCapture={dismissKeyboardIfOutsideInput}
        style={[
          styles.iosOverlayContainer,
          { backgroundColor: containerBackground },
          animatedStyle,
        ]}
      >
        {children}
      </Animated.View>
    </View>
  );
};

const AppModal = ({
  visible = false,
  transparent = false,
  animationType = 'none',
  backdropColor,
  onShow,
  onDismiss,
  onRequestClose,
  children,
  ...rest
}) => {
  useEffect(() => {
    if (visible) {
      Keyboard.dismiss();
    }
  }, [visible]);

  if (Platform.OS !== 'ios') {
    return (
      <Modal
        visible={visible}
        transparent={transparent}
        animationType={animationType}
        backdropColor={backdropColor}
        onShow={onShow}
        onDismiss={onDismiss}
        onRequestClose={onRequestClose}
        {...rest}
      >
        <View
          style={styles.iosOverlayContainer}
          onStartShouldSetResponderCapture={dismissKeyboardIfOutsideInput}
        >
          {children}
        </View>
      </Modal>
    );
  }

  return (
    <IOSOverlayModal
      visible={visible}
      transparent={transparent}
      animationType={animationType}
      backdropColor={backdropColor}
      onShow={onShow}
      onDismiss={onDismiss}
    >
      {children}
    </IOSOverlayModal>
  );
};

const styles = StyleSheet.create({
  iosOverlayRoot: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 99999,
  },
  iosOverlayContainer: {
    flex: 1,
  },
});

export default AppModal;
