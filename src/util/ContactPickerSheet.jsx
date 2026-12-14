import React from 'react';
import {
  ActivityIndicator,
  FlatList,
  Image,
  Platform,
  StyleSheet,
  Text,
  TouchableOpacity,
  TouchableWithoutFeedback,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useResponsiveLayout } from './responsive';

/**
 * Responsive bottom-sheet contact picker matching the "Select Contact" design.
 */
const ContactPickerSheet = ({
  title = 'Select Contact',
  subtitle = 'Choose a contact',
  contacts = [],
  numberKey = 'phoneNumber',
  selectedId,
  selectedNumber,
  onSelectContact,
  onConfirm,
  onClose,
  confirmLabel = 'Confirm Selection',
  confirmIconSource,
  confirmIconText,
  emptyText = 'No contacts available.',
  loading = false,
  confirmLoading = false,
  inModal = false,
}) => {
  const insets = useSafeAreaInsets();
  const { height: screenHeight, isSmallScreen, isTablet } =
    useResponsiveLayout();

  const filteredContacts = (contacts || []).filter(item =>
    String(item?.[numberKey] || '').trim(),
  );

  const isContactSelected = item => {
    if (selectedId !== undefined && selectedId !== null && selectedId !== '') {
      return String(selectedId) === String(item?.id);
    }
    if (selectedNumber) {
      return (
        String(selectedNumber).trim() ===
        String(item?.[numberKey] || '').trim()
      );
    }
    return false;
  };

  const hasSelection = filteredContacts.some(isContactSelected);

  return (
    <View style={[styles.overlay, inModal && styles.inModalOverlay]}>
      <TouchableWithoutFeedback onPress={onClose}>
        <View style={styles.backdrop} />
      </TouchableWithoutFeedback>

      <View
        style={[
          styles.container,
          {
            maxHeight: Math.round(screenHeight * 0.78),
            paddingBottom: Math.max(
              insets.bottom + 8,
              Platform.OS === 'ios' ? 28 : 20,
            ),
          },
          isSmallScreen && styles.containerCompact,
          isTablet && styles.containerTablet,
        ]}
      >
        <View style={styles.header}>
          <View style={styles.headerTextWrap}>
            <Text
              style={[styles.title, isSmallScreen && styles.titleCompact]}
              numberOfLines={1}
            >
              {title}
            </Text>
            {!!subtitle && (
              <Text
                style={[
                  styles.subtitle,
                  isSmallScreen && styles.subtitleCompact,
                ]}
                numberOfLines={1}
              >
                {subtitle}
              </Text>
            )}
          </View>

          <TouchableOpacity
            onPress={onClose}
            style={styles.closeButton}
            activeOpacity={0.7}
          >
            <Text style={styles.closeText}>✕</Text>
          </TouchableOpacity>
        </View>

        {loading ? (
          <ActivityIndicator
            size="large"
            color="#76577F"
            style={styles.loader}
          />
        ) : (
          <FlatList
            data={filteredContacts}
            keyExtractor={(item, index) =>
              String(item?.id ?? `${item?.[numberKey]}-${index}`)
            }
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode="on-drag"
            showsVerticalScrollIndicator={false}
            ListEmptyComponent={
              <Text style={styles.emptyText}>{emptyText}</Text>
            }
            renderItem={({ item }) => {
              const isSelected = isContactSelected(item);
              const displayNumber = String(item?.[numberKey] || '').trim();

              return (
                <TouchableOpacity
                  style={[
                    styles.contactItem,
                    isSmallScreen && styles.contactItemCompact,
                    isSelected && styles.contactItemSelected,
                  ]}
                  onPress={() => onSelectContact?.(item)}
                  activeOpacity={0.75}
                >
                  <View
                    style={[
                      styles.avatar,
                      isSmallScreen && styles.avatarCompact,
                    ]}
                  >
                    <Text
                      style={[
                        styles.avatarText,
                        isSmallScreen && styles.avatarTextCompact,
                      ]}
                    >
                      {(item?.name || 'C').charAt(0).toUpperCase()}
                    </Text>
                  </View>

                  <View style={styles.contactInfo}>
                    <Text
                      style={[
                        styles.contactName,
                        isSmallScreen && styles.contactNameCompact,
                      ]}
                      numberOfLines={1}
                    >
                      {item?.name || 'Unnamed Contact'}
                    </Text>

                    {!!item?.role && (
                      <Text style={styles.contactRole} numberOfLines={1}>
                        {item.role}
                      </Text>
                    )}

                    <Text
                      style={[
                        styles.contactNumber,
                        isSmallScreen && styles.contactNumberCompact,
                      ]}
                      numberOfLines={1}
                    >
                      {displayNumber}
                    </Text>
                  </View>

                  <View style={styles.radioOuter}>
                    {isSelected && <View style={styles.radioInner} />}
                  </View>
                </TouchableOpacity>
              );
            }}
          />
        )}

        <TouchableOpacity
          style={[
            styles.confirmButton,
            (!hasSelection || loading || confirmLoading) &&
              styles.confirmButtonDisabled,
          ]}
          onPress={onConfirm}
          disabled={!hasSelection || loading || confirmLoading}
          activeOpacity={0.8}
        >
          {confirmLoading ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <>
              {confirmIconSource ? (
                <Image
                  source={confirmIconSource}
                  style={styles.confirmIconImage}
                />
              ) : confirmIconText ? (
                <Text style={styles.confirmIconText}>{confirmIconText}</Text>
              ) : null}
              <Text
                style={[
                  styles.confirmButtonText,
                  isSmallScreen && styles.confirmButtonTextCompact,
                ]}
                numberOfLines={1}
              >
                {confirmLabel}
              </Text>
            </>
          )}
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(0, 0, 0, 0.45)',
  },
  inModalOverlay: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 9999,
    elevation: 9999,
  },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
  },
  container: {
    width: '100%',
    alignSelf: 'center',
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: 20,
    paddingTop: 24,
  },
  containerCompact: {
    paddingHorizontal: 14,
    paddingTop: 18,
  },
  containerTablet: {
    maxWidth: 560,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 12,
    marginBottom: 18,
  },
  headerTextWrap: {
    flex: 1,
    minWidth: 0,
  },
  title: {
    fontSize: 20,
    fontWeight: '700',
    color: '#222222',
  },
  titleCompact: {
    fontSize: 18,
  },
  subtitle: {
    fontSize: 13,
    color: '#777777',
    marginTop: 4,
  },
  subtitleCompact: {
    fontSize: 12,
  },
  closeButton: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: '#F1F1F5',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  closeText: {
    fontSize: 17,
    color: '#444444',
  },
  loader: {
    marginVertical: 30,
  },
  contactItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: '#E8E8EE',
    borderRadius: 12,
    backgroundColor: '#FFFFFF',
  },
  contactItemCompact: {
    padding: 10,
  },
  contactItemSelected: {
    borderColor: '#76577F',
    backgroundColor: '#F7F2FA',
  },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#E9DFF0',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
    flexShrink: 0,
  },
  avatarCompact: {
    width: 38,
    height: 38,
    borderRadius: 19,
    marginRight: 10,
  },
  avatarText: {
    fontSize: 17,
    fontWeight: '700',
    color: '#76577F',
  },
  avatarTextCompact: {
    fontSize: 15,
  },
  contactInfo: {
    flex: 1,
    minWidth: 0,
  },
  contactName: {
    fontSize: 15,
    fontWeight: '600',
    color: '#252525',
  },
  contactNameCompact: {
    fontSize: 14,
  },
  contactRole: {
    fontSize: 12,
    color: '#777777',
    marginTop: 3,
  },
  contactNumber: {
    fontSize: 13,
    color: '#555555',
    marginTop: 4,
  },
  contactNumberCompact: {
    fontSize: 12,
  },
  radioOuter: {
    width: 21,
    height: 21,
    borderRadius: 11,
    borderWidth: 2,
    borderColor: '#76577F',
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 10,
    flexShrink: 0,
  },
  radioInner: {
    width: 11,
    height: 11,
    borderRadius: 6,
    backgroundColor: '#76577F',
  },
  emptyText: {
    textAlign: 'center',
    color: '#777777',
    paddingVertical: 30,
  },
  confirmButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#76577F',
    paddingVertical: 15,
    paddingHorizontal: 16,
    borderRadius: 12,
    marginTop: 12,
    gap: 9,
  },
  confirmButtonDisabled: {
    opacity: 0.5,
  },
  confirmIconImage: {
    width: 18,
    height: 18,
    resizeMode: 'contain',
  },
  confirmIconText: {
    fontSize: 19,
    color: '#FFFFFF',
  },
  confirmButtonText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
  confirmButtonTextCompact: {
    fontSize: 14,
  },
});

export default ContactPickerSheet;
