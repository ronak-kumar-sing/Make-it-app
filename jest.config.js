// Date bugs only show up away from UTC, so the tests run in India time.
process.env.TZ = 'Asia/Kolkata';

module.exports = {
  preset: 'jest-expo',
  setupFiles: ['./jest.setup.js'],
  testMatch: ['<rootDir>/__tests__/**/*.test.ts?(x)'],
};
