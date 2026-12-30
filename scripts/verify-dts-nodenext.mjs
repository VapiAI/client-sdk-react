import { execFileSync } from 'node:child_process';
import {
  mkdtempSync,
  mkdirSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const tscBin = join(repoRoot, 'node_modules', '.bin', 'tsc');
const tmpDir = mkdtempSync(join(tmpdir(), 'vapi-dts-nodenext-'));

try {
  mkdirSync(join(tmpDir, 'node_modules', '@vapi-ai'), { recursive: true });
  symlinkSync(
    repoRoot,
    join(tmpDir, 'node_modules', '@vapi-ai', 'client-sdk-react'),
    'dir'
  );
  symlinkSync(
    join(repoRoot, 'node_modules', 'react'),
    join(tmpDir, 'node_modules', 'react'),
    'dir'
  );
  symlinkSync(
    join(repoRoot, 'node_modules', '@types'),
    join(tmpDir, 'node_modules', '@types'),
    'dir'
  );
  symlinkSync(
    join(repoRoot, 'node_modules', '@vapi-ai', 'web'),
    join(tmpDir, 'node_modules', '@vapi-ai', 'web'),
    'dir'
  );

  writeFileSync(
    join(tmpDir, 'package.json'),
    JSON.stringify({ name: 'repro', private: true, type: 'module' }, null, 2) +
      '\n'
  );
  writeFileSync(
    join(tmpDir, 'tsconfig.json'),
    JSON.stringify(
      {
        compilerOptions: {
          module: 'nodenext',
          moduleResolution: 'nodenext',
          jsx: 'react-jsx',
          strict: true,
          noEmit: true,
          skipLibCheck: false,
          types: [],
        },
        files: ['repro.tsx'],
      },
      null,
      2
    ) + '\n'
  );
  writeFileSync(
    join(tmpDir, 'repro.tsx'),
    [
      'import { VapiWidget, useVapiCall, useVapiWidget } from "@vapi-ai/client-sdk-react";',
      '',
      'export const hooks = [useVapiCall, useVapiWidget];',
      '',
      'export function App() {',
      '  return (',
      '    <VapiWidget',
      '      publicKey="pk_test"',
      '      assistantId="asst_123"',
      '      onError={(err) => console.error(err.message)}',
      '    />',
      '  );',
      '}',
      '',
    ].join('\n')
  );

  execFileSync(tscBin, ['-p', join(tmpDir, 'tsconfig.json')], {
    stdio: 'inherit',
  });
  console.log('verify-dts-nodenext: ok');
} finally {
  rmSync(tmpDir, { recursive: true, force: true });
}
