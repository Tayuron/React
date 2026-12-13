import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.js'],
    include: ['src/**/*.test.{js,jsx}'],
    restoreMocks: true,
    // конфігуратор рендерить сотні елементів — на повільних машинах стандартних 5 с може не вистачити
    testTimeout: 15000,
    coverage: {
      provider: 'v8',
      reporter: ['text', 'html', 'lcov'],
      reportsDirectory: './coverage',
      include: ['src/**/*.{js,jsx}'],
      exclude: [
        'src/**/*.test.{js,jsx}',
        'src/**/*.cy.{js,jsx}',
        'src/test/**',
        // точка входу лише монтує застосунок у DOM, логіки в ній немає
        'src/main.jsx',
        // застарілі копії компонентів, які ніде не імпортуються (актуальні — у src/modules/core)
        'src/components/**',
      ],
      thresholds: { statements: 90, branches: 85, functions: 90, lines: 90 },
    },
  },
});
