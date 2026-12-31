export default {
  build: {
    target: 'es2022',
    chunkSizeWarningLimit: 1200,
    rollupOptions: { input: { main: 'index.html', school: 'school.html', guide: 'guide.html', dash: 'dash.html' } }
  }
};
