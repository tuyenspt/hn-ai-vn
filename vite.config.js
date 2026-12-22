import { defineConfig } from 'vite';

// base tương đối: chạy được cả ở tên miền riêng lẫn thư mục con của GitHub Pages
export default defineConfig({ base: './', build: { chunkSizeWarningLimit: 1500 } });
