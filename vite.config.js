import {defineConfig} from 'vite';
import {webPolicy} from './scripts/policy.mjs';

export default defineConfig({
  base: './',
  plugins: [{
    name: 'static-content-policy',
    apply: 'build',
    transformIndexHtml(html) {
      return html.replace('<head>','<head>\n  <meta http-equiv="Content-Security-Policy" content="'+webPolicy+'">');
    },
  }],
  server: {host:'127.0.0.1'},
  preview: {host:'127.0.0.1'},
});
