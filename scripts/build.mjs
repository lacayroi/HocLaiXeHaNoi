import esbuild from 'esbuild'; import { cp, mkdir, rm } from 'node:fs/promises';
const serve = process.argv.includes('--serve'); await rm('dist', { recursive: true, force: true }); await mkdir('dist', { recursive: true });
await cp('src/index.html', 'dist/index.html'); await cp('public', 'dist', { recursive: true });
const o = { entryPoints: { app: 'src/main.js' }, bundle: true, outdir: 'dist', minify: !serve, sourcemap: serve, format: 'iife', target: 'es2022', loader: { '.woff2': 'file', '.woff': 'empty' }, assetNames: 'fonts/[name]', external: ['img/*'], logLevel: 'warning' };
if (serve) { const c = await esbuild.context(o); await c.watch(); const { port } = await c.serve({ servedir: 'dist', port: +process.env.PORT || 5178, host: '127.0.0.1' }); console.log('Mở http://127.0.0.1:' + port); } else { await esbuild.build(o); console.log('Đã build vào dist/'); }
