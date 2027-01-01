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
  libraryCount: (muscles) => `근육 ${muscles}개가 등록되어 있습니다`,
};
