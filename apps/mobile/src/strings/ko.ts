import type { Strings } from './en';

export const ko: Strings = {
  tabs: {
    workout: '운동',
    history: '기록',
    exercises: '종목',
    settings: '설정',
  },
  databaseError: {
    title: '데이터를 열지 못했습니다',
    text: '앱이 데이터를 바꾸거나 지우지는 않았습니다.',
    retry: '다시 시도',
  },
  comingSoon: '아직 만들지 않았습니다',
  library: {
    search: '종목 검색',
    muscleFilter: '근육으로 거르기',
    equipmentFilter: '장비로 거르기',
    secondaryMatches: '보조로 쓰이는 종목',
    noMatch: '찾는 종목이 없습니다',
    lastDone: (date) => `마지막 ${date}`,
  },
  equipment: {
    barbell: '바벨',
    dumbbell: '덤벨',
    machine: '머신',
    cable: '케이블',
    bodyweight: '맨몸',
    other: '기타',
  },
};
