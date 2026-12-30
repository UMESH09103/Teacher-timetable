import React from 'react';
import { Text, TextInput, StyleSheet } from 'react-native';

const WEIGHT_TO_FONT = {
  '100': 'NotoSansDevanagari_400Regular',
  '200': 'NotoSansDevanagari_400Regular',
  '300': 'NotoSansDevanagari_400Regular',
  '400': 'NotoSansDevanagari_400Regular',
  normal: 'NotoSansDevanagari_400Regular',
  '500': 'NotoSansDevanagari_500Medium',
  '600': 'NotoSansDevanagari_600SemiBold',
  '700': 'NotoSansDevanagari_700Bold',
  bold: 'NotoSansDevanagari_700Bold',
  '800': 'NotoSansDevanagari_800ExtraBold',
  '900': 'NotoSansDevanagari_900Black'
};

let patched = false;

function mapFontStyle(style) {
  const flat = StyleSheet.flatten(style) || {};
  // Respect explicit custom fontFamily if someone already picked another font
  if (flat.fontFamily && !String(flat.fontFamily).startsWith('NotoSansDevanagari')) {
    return style;
  }
  const weightKey = flat.fontWeight != null ? String(flat.fontWeight) : '400';
  const mappedFamily = WEIGHT_TO_FONT[weightKey] || 'NotoSansDevanagari_400Regular';
  return [style, { fontFamily: mappedFamily, fontWeight: 'normal' }];
}

/**
 * Globally applies Noto Sans Devanagari to all <Text> and <TextInput> components,
 * mapping each numeric fontWeight to its exact TTF face so Android renders
 * Marathi matras, conjuncts, and bold weights cleanly without falling back to Roboto.
 */
export function applyMarathiFont() {
  if (patched) return;
  patched = true;

  try {
    if (Text && typeof Text.render === 'function') {
      const originalTextRender = Text.render;
      Text.render = function patchedTextRender(props, ref) {
        const nextProps = {
          ...props,
          style: mapFontStyle(props?.style)
        };
        return originalTextRender.call(this, nextProps, ref);
      };
    }

    if (TextInput && typeof TextInput.render === 'function') {
      const originalInputRender = TextInput.render;
      TextInput.render = function patchedTextInputRender(props, ref) {
        const nextProps = {
          ...props,
          style: mapFontStyle(props?.style)
        };
        return originalInputRender.call(this, nextProps, ref);
      };
    }
  } catch {
    // Graceful fallback to system font if React Native internals differ
  }
}

export const MARATHI_FONTS = {
  regular: 'NotoSansDevanagari_400Regular',
  medium: 'NotoSansDevanagari_500Medium',
  semiBold: 'NotoSansDevanagari_600SemiBold',
  bold: 'NotoSansDevanagari_700Bold',
  extraBold: 'NotoSansDevanagari_800ExtraBold',
  black: 'NotoSansDevanagari_900Black'
};
