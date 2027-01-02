import { Equipment, searchLibrary } from '@wonmyo/core';
import { muscles } from '@wonmyo/exercises';
import { useFocusEffect, useTheme } from 'expo-router';
import { useCallback, useState, type ReactElement } from 'react';
import { SectionList, StyleSheet, Text, TextInput } from 'react-native';

import { listExercises, type ListedExercise } from '@/repositories/exercises';
import { useLanguage, useStrings } from '@/strings';

import { FilterChips } from './filter-chips';

interface Props {
  renderExercise: (exercise: ListedExercise) => ReactElement;
}

/** Search, filters and the list, for the Exercises tab and the picker. */
export function ExerciseLibrary({ renderExercise }: Props) {
  const { colors, dark } = useTheme();
  const language = useLanguage();
  const strings = useStrings();

  const [exercises, setExercises] = useState<ListedExercise[] | null>(null);
  const [text, setText] = useState('');
  const [chosenMuscles, setChosenMuscles] = useState<string[]>([]);
  const [chosenEquipment, setChosenEquipment] = useState<Equipment[]>([]);

  // Workouts change the order and the dates, so read again on every visit.
  useFocusEffect(useCallback(() => setExercises(listExercises()), []));

  const { matches, secondaryMatches } = searchLibrary(exercises ?? [], {
    text,
    muscles: chosenMuscles,
    equipment: chosenEquipment,
    language,
  });
  const sections: { title: string | null; data: ListedExercise[] }[] = [
    { title: null, data: matches },
    { title: strings.library.secondaryMatches, data: secondaryMatches },
  ].filter((section) => section.data.length > 0);

  return (
    <>
      <TextInput
        value={text}
        onChangeText={setText}
        placeholder={strings.library.search}
        placeholderTextColor={dark ? '#8e8e93' : '#6c6c70'}
        accessibilityLabel={strings.library.search}
        autoCorrect={false}
        autoCapitalize="none"
        returnKeyType="search"
        clearButtonMode="always"
        style={[
          styles.search,
          { color: colors.text, backgroundColor: colors.card, borderColor: colors.border },
        ]}
      />
      <FilterChips
        label={strings.library.muscleFilter}
        options={muscles.map((muscle) => ({
          value: muscle.id,
          label: language === 'ko' ? muscle.name_ko : muscle.name_en,
        }))}
        selected={chosenMuscles}
        onChange={setChosenMuscles}
      />
      <FilterChips
        label={strings.library.equipmentFilter}
        options={Equipment.options.map((value) => ({ value, label: strings.equipment[value] }))}
        selected={chosenEquipment}
        onChange={setChosenEquipment}
      />
      <SectionList
        sections={sections}
        keyExtractor={(exercise) => exercise.id}
        renderItem={({ item }) => renderExercise(item)}
        renderSectionHeader={({ section }) =>
          section.title === null ? null : (
            <Text
              accessibilityRole="header"
              style={[
                styles.sectionTitle,
                { color: colors.text, backgroundColor: colors.background },
              ]}
            >
              {section.title}
            </Text>
          )
        }
        ListEmptyComponent={
          exercises === null ? undefined : (
            <Text style={[styles.empty, { color: colors.text }]}>{strings.library.noMatch}</Text>
          )
        }
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        contentInsetAdjustmentBehavior="automatic"
      />
    </>
  );
}

const styles = StyleSheet.create({
  search: {
    minHeight: 48,
    marginHorizontal: 20,
    marginVertical: 8,
    paddingHorizontal: 14,
    borderWidth: 1,
    borderRadius: 12,
    fontSize: 17,
  },
  sectionTitle: { fontSize: 15, fontWeight: '600', paddingHorizontal: 20, paddingVertical: 10 },
  empty: { fontSize: 17, padding: 20 },
});
