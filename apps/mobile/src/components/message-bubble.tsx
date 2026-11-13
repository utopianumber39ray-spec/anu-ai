import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { useTheme } from '../theme';

export function MessageBubble({ side, children, testID }: { side: 'incoming' | 'outgoing'; children: ReactNode; testID?: string }) {
  const { colors } = useTheme();
  const outgoing = side === 'outgoing';
  const fill = outgoing ? colors.userBubble : colors.agentBubble;
  return <View testID={testID} style={[styles.bubble, outgoing ? styles.outgoing : styles.incoming, { backgroundColor: fill }]}>
    {children}
    <Svg pointerEvents="none" width={10} height={13} viewBox="0 0 10 13" style={[styles.tail, outgoing ? styles.outgoingTail : styles.incomingTail]}>
      <Path d={outgoing ? 'M0 0C1 7 5 11 10 13V0Z' : 'M10 0C9 7 5 11 0 13V0Z'} fill={fill} />
    </Svg>
  </View>;
}

const styles = StyleSheet.create({
  bubble: { position: 'relative', maxWidth: '85%', borderRadius: 20, paddingHorizontal: 14, paddingVertical: 8 },
  incoming: { alignSelf: 'flex-start', borderBottomLeftRadius: 5 },
  outgoing: { alignSelf: 'flex-end', borderBottomRightRadius: 5 },
  tail: { position: 'absolute', bottom: 0 },
  incomingTail: { left: -8 },
  outgoingTail: { right: -8 },
});
