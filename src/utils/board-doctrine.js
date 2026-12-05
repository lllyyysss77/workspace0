/**
 * board-doctrine.js — 板书符号教义 · 单一真源（★ 2026-10-25 归一化，2026-10-31 板教义正统版）
 *
 * 夏夏拍板：「归一化简化……合并提取文件统一管理」——分数/除号/长横闭合的版式常数
 * 此前散落在 row-player.html（measureLine/rowImage 多处字面量）与 src/utils/superFilter.js
 * （DIV_HTML/分数 em 档），改一处漏一处。现全部收敛到本文件，统一管理：
 *
 *   消费端①（DOM 端）src/utils/superFilter.js — `import { SYM }` 构建 DIV_HTML/分数/长横 HTML；
 *   消费端②（画布端）row-player.html — 顶部 `const SYM=Object.freeze({...})` 镜像块（播放器是
 *     单文件离线三胞胎，无法 import src/，按既有镜像惯例内嵌同值块）；
 *   哨兵 scripts/test-board-doctrine.mjs A/B/C/D 四组对拍——真源↔镜像逐值对拍、三端禁字面、旧档绝迹。
 *
 * 各常数出处（实测记档见 superFilter.js / row-player.html 注释）：
 *   - FRAC_SCALE 1        v9 定档 2026-10-25 夏夏「分子的字号是板书字体的（原来 3/5），分母也是
 *                         板书字体的」——分数行按 2 行自然行高，全尺寸填满=老师讲解观感（旧 0.667/0.6/.82em 全退役）
 *   - FRAC_MARGIN 0.28  同日「token 两侧余量收紧，治稀稀拉拉」（旧 0.45 废止）
 *   - FRAC_GAP 0.10     分子/分母墨芯与杆的间隙（×分数字号，墨芯锚定版式）
 *   - DIV_STEP 0.5      除号 token 步进（×板书字号；measureLine/rowImage/boardCharPool 同口径）
 *   - DIV_GAP 0.06      除号上下点与杆的间隙（×板书字号，墨芯锚定）
 *   - DIV_DOT_*         除号 DOM 端墨芯解算常数（em；栗壳坚坚体 40px 浏览器栅格实测：
 *                        上=-(barAs+gap+dotDe)、下=barDe+gap+dotAs、left=barC-dotC；
 *                        随默认字体换代须重测——上次换栗坚实测页 scripts/div-v7-lijian-test.html）
 *   - DASH_CLOSE_*      「——」负距闭合：原生两连断两截，第二根拉回拼接成一根连续长横
 *                        （画布 0.775×adv 与 DOM -0.173em 为同一墨芯跨段的两种单位表达，非相等）
 *   - DOT_SCALE 1.57    中点乘号用句点放大居中（fontTools 黄金校准：栗坚真·字形墨芯 0.144em ÷ 句点 '.' 墨芯 0.092em ≈ 1.57）
 *   - DOT_STACK_Y 0.254 中点乘号基线相对行基线上移 ×板书字号（画布端行内对齐墨芯中心带；
 *                        2026-11-01 用户实锤「点太高应在中间」，由旧 0.349 下调，画布/DOM 两端同值）
 *   - DOT_BASE_Y 0.011  句点 '.' 墨芯中心在自身基线下方 ×凑点字号（fontTools 轮廓常数）
 *   - DOT_STEP 0.28     · token 步进 ×板书字号（点径 0.144 + 两侧余量；measureLine/boardCharPool/rowImage 三处同口径）
 *   - SUP_SCALE 0.6      平方/立方上标字号 ×板书字号（2026-11-01 拍板；40px 板书 → 24px 上标「2」「3」）
 *   - SUP_BASE_Y 0.35   上标基线相对行基线上移 ×板书字号（右上角纵向落位；旧名 SUP_RISE 已退役）
 *
 * ⚠ 改这里的值 = 画布/DOM 两端同时生效；改完必跑 node scripts/test-board-doctrine.mjs（A/B/C/D 四组哨兵）。
 */
export const SYM = Object.freeze({
  // —— 分数（\frac 上下堆叠）——
  FRAC_SCALE: 1,          
  FRAC_MARGIN: 0.28,      // 分数 token 两侧余量 ×板书字号
  FRAC_STACK_Y: 0.28,     // 分数栈中心相对基线上移 ×板书字号
  FRAC_GAP: 0.10,         // 分子/分母墨芯与横杆的间隙 ×分数字号

  DIV_STEP: 0.5,          // 除号 token 步进 ×板书字号
  DIV_GAP: 0.06,          // 上下点墨芯与杆的间隙 ×板书字号
  DIV_DOT_TOP_UP: -0.510, // DOM 上点 top（em，墨芯解算）
  DIV_DOT_TOP_DOWN: -0.165,// DOM 下点 top（em，墨芯解算）
  DIV_DOT_LEFT: 0.125,    // DOM 点 left（em，墨芯解算）

  DASH_CLOSE_STEP: 0.775, // 画布第二根步进 ×adv
  DASH_CLOSE_DOM: -0.173, // DOM 第二根 margin-left（em）
  // —— 中点乘号 · 用句点 '.' 放大居中，避免切换手写字体时缺字（fontTools 黄金校准）——
  DOT_SCALE: 1.57,
  DOT_STACK_Y: 0.254,
  DOT_BASE_Y: 0.011,      // 句点 '.' 墨芯中心在自身基线下方 ×凑点字号（fontTools 轮廓常数）
  DOT_STEP: 0.28,         // · token 步进 ×板书字号（measureLine/boardCharPool/rowImage 三处同口径）
  // —— 平方/立方上标（² ³ → 上标字号「2」「3」画右上角，不取 ² ³ 字形）——

  //     DOM 端 superFilter.js：font-size:24px / top:-14px / margin-left:4px
  //     画布端 row-player：0.6 × size（40×0.6=24），SUP_BASE_Y 0.35（上移 14px @40px）
  SUP_SCALE: 0.6,          // 上标字号 ×板书字号（40px 板书 → 24px 上标「2」「3」）
  SUP_BASE_Y: 0.35,        // 上标基线相对行基线上移 ×板书字号（40×0.35=14px，≈ top:-14px）

  PM_STEP: 0.45,           // ± token 步进 ×板书字号（measureLine/boardCharPool 佔宽口径；rowImage 实画取 max(plusW,barW,PM_STEP)）
  PM_GAP: 0.06,            // ± 两字形墨芯间隙 ×板书字号（画布运行时按墨芯边界定位）
  PM_PLUS_Y: 0.08,         // 保留旧播放器镜像兼容值；新绘制使用 PM_GAP 墨芯定位
  PM_BAR_Y: 0.16,          // 保留旧播放器镜像兼容值；新绘制使用 PM_GAP 墨芯定位

  // —— ± DOM 端墨芯解算常数（em，仅 superFilter PM_HTML 消费；画布端运行时 measureText 墨芯定位，无需 row-player 镜像，同 DIV_DOT_* 惯例）——
  //     栗壳坚坚体 200px 浏览器墨芯实测（2026-12-02，scripts/measure_pm.js + validate_pm_theory.js）：
  //     '+' 墨芯 [基线-0.545, 基线-0.135]、'_' 墨芯 [基线+0.075, 基线+0.175]（挂自身基线下）、
  //     字体行度量 fAs/fDe=0.9/0.3 → line-height:1 行盒内字形基线偏移 = (1-1.2)/2+0.9 = 0.8em。
  //     解算（与除号 v6「先正常写减号」同法——「先正常写加号」）：
  //     PM_PLUS_TOP = 1-0.8 = 0.2   + 行盒顶偏：+ 字形基线=主行基线（与行内加号一字不差，墨芯落数字带）
  //     PM_BAR_TOP  = 0.05          _ 行盒顶偏：_ 墨顶(基线-0.075) = + 墨底(基线-0.135)+PM_GAP(0.06)
  //     PM_PLUS_DX  = 0.242         + 墨芯中心水平补正（步进中心 0.4145 - 墨芯中心 0.1725）
  //     PM_BAR_DX   = 0.045         _ 墨芯中心水平补正（步进中心 0.2875 - 墨芯中心 0.2425）
  //     PM_DOM_W    = 0.83          DOM 外盒宽 = '+' 墨芯全宽 0.785em+两侧余量，与画布 rowImage 实画
  //                                  步进 max(plusW 0.829, barW, PM_STEP) 同口径（旧 0.45em 盒宽墨芯叠邻字）
  //     旧 DOM 裸字面量 top:-0.48em/0.06em 把 '+' 墨芯顶到基线上方 0.82~1.23em、两字形间隙 0.75em
  //     （40px 板书=30px 空白，「+ 与一上下分离」坏象根因，用户截图+浏览器 100px 实测 gap=75px 实锤），
  //     2026-12-02 拔除归一。切乔木/韶华档点位有档位差，属既有行为（同 DIV_DOT_*）。
  PM_PLUS_TOP: 0.2,
  PM_BAR_TOP: 0.05,
  PM_PLUS_DX: 0.242,
  PM_BAR_DX: 0.045,
  PM_DOM_W: 0.83,
})
