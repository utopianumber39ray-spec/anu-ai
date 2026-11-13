import { useState } from 'react';
import { Pressable, type PressableProps, type StyleProp, type ViewStyle } from 'react-native';
import { useTheme } from '../theme';

export function HoverPressable({ style, onHoverIn, onHoverOut, onFocus, onBlur, ...props }: Omit<PressableProps, 'style'> & {
  style?: StyleProp<ViewStyle> | ((state: { pressed: boolean; hovered: boolean; focused: boolean }) => StyleProp<ViewStyle>);
}) {
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const { colors } = useTheme();
  return <Pressable {...props} onHoverIn={event => { setHovered(true); onHoverIn?.(event); }}
    onHoverOut={event => { setHovered(false); onHoverOut?.(event); }}
    onFocus={event => { setFocused(true); onFocus?.(event); }} onBlur={event => { setFocused(false); onBlur?.(event); }}
    style={state => [{ outlineStyle: focused ? 'solid' : 'none', outlineColor: colors.focus, outlineWidth: 2, outlineOffset: 3 } as ViewStyle,
      typeof style === 'function' ? style({ ...state, hovered, focused }) : style]} />;
}
