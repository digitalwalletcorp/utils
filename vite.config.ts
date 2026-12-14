import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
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
 * .d.cts から参照する相対パスにする。
 * ディレクトリへの参照は、その中の index を指すようにする。同名のファイルがあれば、TypeScript と同じくファイルを優先する
 */
const toCjsSpecifier = (filePath: string, specifier: string): string => {
  const target = join(dirname(filePath), specifier);
  if (!existsSync(`${target}.d.ts`) && existsSync(join(target, 'index.d.ts'))) {
    return `${specifier}/index.cjs`;
  }
  return `${specifier}.cjs`;
};

/**
 * ESM/CJS両対応にする設定
 */
const writeCjsDeclarations = () => {
  for (const fileName of readdirSync('lib', { recursive: true }).filter((name) => String(name).endsWith('.d.ts'))) {
    const filePath = join('lib', String(fileName));
    const source = readFileSync(filePath, 'utf8');
    const output = source.replace(/(['"])(\.\.?\/[^'"]+)\1/g, (_, quote: string, specifier: string) => `${quote}${toCjsSpecifier(filePath, specifier)}${quote}`);
    writeFileSync(filePath.replace(/\.d\.ts$/, '.d.cts'), output);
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
