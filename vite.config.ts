import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import dts from 'vite-plugin-dts';
import { dependencies } from './package.json';

const SRC = fileURLToPath(new URL('./src', import.meta.url));

/**
 * src直下の.tsを1つずつエントリにする。
 * サブパスで個別に読み込めるようにするため
 */
const entries: Record<string, string> = {};
for (const fileName of readdirSync(SRC).filter((name) => name.endsWith('.ts')).sort()) {
  entries[fileName.replace(/\.ts$/, '')] = `src/${fileName}`;
}

/**
 * ESM/CJS両対応にする設定
 */
const writeCjsDeclarations = () => {
  for (const fileName of readdirSync('lib').filter((name) => name.endsWith('.d.ts'))) {
    const source = readFileSync(join('lib', fileName), 'utf8');
    const output = source.replace(/(['"])(\.\.?\/[^'"]+)\1/g, '$1$2.cjs$1');
    writeFileSync(join('lib', fileName.replace(/\.d\.ts$/, '.d.cts')), output);
  }
};

export default defineConfig({
  // tsconfigのpathsはビルドに効かないため、同じ対応をここでも与える
  resolve: {
    alias: { '@': SRC }
  },
  plugins: [
    dts({
      tsconfigPath: 'tsconfig.build.json',
      outDirs: ['lib'],
      afterBuild: writeCjsDeclarations
    })
  ],
  build: {
    outDir: 'lib',
    // 出力する構文を固定する。バンドラの既定値に引きずられないように
    target: 'es2022',
    emptyOutDir: true,
    sourcemap: true,
    lib: { entry: entries },
    rollupOptions: {
      // dependenciesは利用側でインストールされるため、バンドルに含めない
      external: Object.keys(dependencies),
      output: [
        { format: 'es', entryFileNames: '[name].js' },
        { format: 'cjs', entryFileNames: '[name].cjs', exports: 'named' }
      ]
    }
  }
});
