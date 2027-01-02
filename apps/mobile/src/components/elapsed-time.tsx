import { useEffect, useState } from 'react';
import { Text, type StyleProp, type TextStyle } from 'react-native';

import { useStrings } from '@/strings';
import { formatElapsed } from '@/strings/format-duration';

/** The time since the start of a workout, counting up. */
export function ElapsedTime({ since, style }: { since: number; style?: StyleProp<TextStyle> }) {
  const { workout } = useStrings();
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  const time = formatElapsed(now - since);
  return (
    <Text
      accessibilityLabel={workout.elapsed(time)}
      style={[{ fontVariant: ['tabular-nums'] }, style]}
    >
      {time}
    </Text>
  );
}
