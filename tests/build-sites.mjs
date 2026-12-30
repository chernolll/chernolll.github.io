// 用测试文章和空目录各构建一次，产物在 tests/.out/。两次共用缓存目录，所以依次运行。
import { spawnSync } from 'node:child_process';

export function build(fixture) {
  return spawnSync(process.execPath, ['node_modules/astro/bin/astro.mjs', 'build', '--outDir', `tests/.out/${fixture}`], {
    encoding: 'utf8',
    env: { ...process.env, NOTES_DIR: `./tests/fixtures/${fixture}`, ASTRO_TELEMETRY_DISABLED: '1' },
  });
}

if (process.argv[1] === import.meta.filename) {
  for (const fixture of ['notes', 'empty']) {
    const { status, stdout, stderr } = build(fixture);
    if (status !== 0) {
      console.error(stdout, stderr);
      process.exit(1);
    }
  }
}
