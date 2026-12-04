// 重建版 postbuild：把 .next/static 与 public 拷进 standalone（交付说明第三节所述原脚本随 scripts/ 目录一并缺失，此为按同职责重建的最小实现）
import { cpSync, existsSync, mkdirSync } from 'node:fs'
import { join } from 'node:path'

const root = process.cwd()
const standalone = join(root, '.next', 'standalone')

if (!existsSync(standalone)) {
  console.error('[postbuild] .next/standalone 不存在，跳过（可能未产出 standalone）')
  process.exit(0)
}

mkdirSync(join(standalone, '.next'), { recursive: true })
cpSync(join(root, '.next', 'static'), join(standalone, '.next', 'static'), { recursive: true })
cpSync(join(root, 'public'), join(standalone, 'public'), { recursive: true })

console.log('[postbuild] 已拷贝 .next/static 与 public → .next/standalone/')
