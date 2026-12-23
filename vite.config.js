import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  base: '/assignment-13-attendance-management/',
  plugins: [react()],
  test: {
    environment: 'node',
    globals: false,
  },
});
