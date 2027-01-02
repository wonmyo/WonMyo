import { REST_STEP_SEC, type RestTimer } from '@wonmyo/core';
import { useTheme } from 'expo-router';
import { StyleSheet, Text, View, type StyleProp, type TextStyle } from 'react-native';

import { useRestSeconds, useRestTimer } from '@/hooks/use-rest-timer';
import { useStrings } from '@/strings';
import { formatElapsed } from '@/strings/format-duration';
import { changeRest, endRest } from '@/use-cases/rest';

import { Button } from './button';

/** The running rest at the bottom of the workout, docs/design/screens.md §3.3. */
export function RestBar() {
  const timer = useRestTimer();
  return timer && <RunningRest timer={timer} />;
}

function RunningRest({ timer }: { timer: RestTimer }) {
  const { colors } = useTheme();
  const { rest, common } = useStrings();
  const isOver = useRestSeconds(timer) <= 0;
  return (
    <View
      style={[
        styles.bar,
        { borderColor: colors.border, backgroundColor: isOver ? colors.text : colors.background },
      ]}
    >
      <RestTime
        timer={timer}
        style={[styles.time, { color: isOver ? colors.background : colors.text }]}
      />
      <View style={styles.buttons}>
        {!isOver && (
          <Button
            label={`−${REST_STEP_SEC}`}
            accessibilityLabel={rest.less(REST_STEP_SEC)}
            onPress={() => changeRest(-REST_STEP_SEC)}
          />
        )}
        <Button
          label={`+${REST_STEP_SEC}`}
          accessibilityLabel={rest.more(REST_STEP_SEC)}
          onPress={() => changeRest(REST_STEP_SEC)}
        />
        <Button label={isOver ? common.close : rest.skip} onPress={endRest} />
      </View>
    </View>
  );
}

/** Counts down to the end of the rest, and up after it. */
export function RestTime({ timer, style }: { timer: RestTimer; style?: StyleProp<TextStyle> }) {
  const { rest } = useStrings();
  const seconds = useRestSeconds(timer);
  const time = formatElapsed(Math.abs(seconds) * 1000);
  return (
    <Text style={[styles.digits, style]}>{seconds > 0 ? rest.left(time) : rest.overFor(time)}</Text>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    paddingHorizontal: 20,
    paddingVertical: 8,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  time: { fontSize: 17, fontWeight: '700' },
  digits: { fontVariant: ['tabular-nums'] },
  buttons: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
});
