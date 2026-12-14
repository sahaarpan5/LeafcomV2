import { Dimensions, useWindowDimensions } from 'react-native';

export const getResponsiveMetrics = (width, height) => {
  const safeWidth = Number.isFinite(width) && width > 0 ? width : 390;
  const safeHeight = Number.isFinite(height) && height > 0 ? height : 844;

  const isSmallScreen = safeWidth < 375;
  const isCompactScreen = safeWidth < 400;
  const isTablet = safeWidth >= 768;
  const isLandscape = safeWidth > safeHeight;

  const scale = Math.min(1.15, Math.max(0.84, safeWidth / 390));
  const moderateScale = (size, factor = 0.5) =>
    Math.round(size + (size * scale - size) * factor);

  return {
    width: safeWidth,
    height: safeHeight,
    isSmallScreen,
    isCompactScreen,
    isTablet,
    isLandscape,
    scale,
    ms: moderateScale,
    drawerWidth: Math.min(Math.round(safeWidth * 0.9), 420),
    sideNavWidth: Math.min(Math.round(safeWidth * 0.82), 340),
    bottomSheetMaxHeight: Math.round(safeHeight * 0.92),
    modalMaxWidth: isTablet ? 560 : safeWidth,
    emailBubbleMinWidth: Math.min(
      220,
      Math.max(165, Math.round(safeWidth * 0.54)),
    ),
    messageMaxWidth: isTablet ? '66%' : isSmallScreen ? '84%' : '78%',
  };
};

export const useResponsiveLayout = () => {
  const { width, height } = useWindowDimensions();
  return getResponsiveMetrics(width, height);
};

export const getInitialResponsiveMetrics = () => {
  const { width, height } = Dimensions.get('window');
  return getResponsiveMetrics(width, height);
};
