/* @qh-core 板书符号口径共享真源（提示词层逐字复用，禁止各 prompt 手抄副本）
 * ★ π 与几何公式对照表：Agent B 契约 §4.2 与 Check Agent §4 同表引用，唯一真源在此。
 * 改表 = 同时改两份提示词（Agent B 契约 §4.2 / Check Agent §4）的渲染结果。原哨兵 test-prompt-cleanliness
 * 已于 2026-12-02 删除——改表后必须跑 node scripts/export-agentb-prompts.mjs 复检两套提示词，并实测一轮生成与校对。
 */
export const PI_FORMULA_TABLE = `  | 字母公式 | 板书中文写法 |
  |---|---|
  | c=πd=2πr | 圆的周长=圆周率x直径=圆周率x半径x2 |
  | S=πr² | 圆的面积=圆周率x半径² |
  | V=abh | 长方体的体积=长x宽x高 |
  | V=Sh | 长方体（或正方体）的体积=底面积x高 |
  | V=aaa=a³ | 正方体的体积=棱长x棱长x棱长 |
  | S=ch=πdh=2πrh | 圆柱的侧面积=底面周长x高 |
  | S=ch+2s=2πrh+2πr² | 圆柱的表面积=底面周长x高+底面积x2 |
  | V=Sh | 圆柱的体积=底面积x高 |`
