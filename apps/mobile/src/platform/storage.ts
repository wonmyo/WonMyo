import { createMMKV } from 'react-native-mmkv';

/** Small values that belong to this device and are neither synced nor exported. */
export const storage = createMMKV();
