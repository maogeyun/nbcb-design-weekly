// 测试用的轻量加载器：解析 @/ 别名与无扩展名导入，用 TypeScript 转译 src 下的模块。
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';

export const WEB_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const SRC = path.join(WEB_ROOT, 'src');

const nodeRequire = createRequire(import.meta.url);
const cache = new Map();

function resolveFile(base) {
  for (const candidate of [base, `${base}.ts`, `${base}.tsx`, `${base}.mjs`, `${base}.json`, path.join(base, 'index.ts')]) {
    if (fs.existsSync(candidate) && fs.statSync(candidate).isFile()) return candidate;
  }
  throw new Error(`找不到模块 ${base}`);
}

function loadFile(file) {
  const hit = cache.get(file);
  if (hit) return hit.exports;
  if (file.endsWith('.json')) {
    const json = JSON.parse(fs.readFileSync(file, 'utf8'));
    cache.set(file, { exports: json });
    return json;
  }
  const mod = { exports: {} };
  cache.set(file, mod);
  const { outputText } = ts.transpileModule(fs.readFileSync(file, 'utf8'), {
    fileName: file.replace(/\.mjs$/, '.js'),
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
      esModuleInterop: true,
      allowJs: true,
    },
  });
  const localRequire = (spec) => {
    if (spec.startsWith('@/')) return loadFile(resolveFile(path.join(SRC, spec.slice(2))));
    if (spec.startsWith('.')) return loadFile(resolveFile(path.resolve(path.dirname(file), spec)));
    return nodeRequire(spec);
  };
  new Function('exports', 'require', 'module', outputText)(mod.exports, localRequire, mod);
  return mod.exports;
}

/** load('lib/i18n/locale') */
export const load = (id) => loadFile(resolveFile(path.join(SRC, id)));
