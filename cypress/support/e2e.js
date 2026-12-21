import './commands';

beforeEach(() => {
  globalThis.__testStamp = `${Date.now()}${Math.floor(Math.random() * 1000)}`;
});
