// MMKV comes with its own stand-in for tests, but it still loads this native
// module.
jest.mock('react-native-nitro-modules', () => ({ NitroModules: {} }));
