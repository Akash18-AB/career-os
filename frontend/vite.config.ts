import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig(({ mode }) => {
  const target = loadEnv(mode, '.', 'CAREEROS_').CAREEROS_API_TARGET
    || 'http://localhost:8080';
  const proxy = {
    '/api': target,
    '/actuator/health': target,
  };

  return {
    plugins: [react()],
    server: { proxy },
    preview: { proxy },
  };
});
