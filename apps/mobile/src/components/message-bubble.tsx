import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { radius, space, useTheme } from '../theme';

export function MessageBubble({ side, children, testID }: { side: 'incoming' | 'outgoing'; children: ReactNode; testID?: string }) {
  const { colors } = useTheme();
  const outgoing = side === 'outgoing';
  return <View testID={testID} style={[styles.bubble, outgoing ? styles.outgoing : styles.incoming, { backgroundColor: outgoing ? colors.userBubble : colors.agentBubble }]}>
    {children}
  </View>;
}

const styles = StyleSheet.create({
  bubble: { borderRadius: radius.message, paddingHorizontal: space.md, paddingVertical: space.sm },
  incoming: { alignSelf: 'flex-start', maxWidth: '100%' },
  outgoing: { alignSelf: 'flex-end', maxWidth: '82%' },
});
