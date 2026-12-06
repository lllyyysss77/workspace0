import path from "path";
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // 沙箱适配：上级目录 /home/z/uv.lock 与本项目 bun.lock 形成多锁文件歧义，
  // Turbopack 会把 workspace root 推断错（找不到 next/package.json）导致编译失败。
  // 显式锚定到项目根目录（2026-12-06 起项目已整体迁至开发服务器根目录 /home/z/my-project，
  // next 进程 cwd = 项目根，由在项目根执行 npm run dev 保证；dev/build 均走 --webpack，
  // 此锚点仅防未来切回 Turbopack 时复发）。
  turbopack: {
    root: path.resolve(),
  },
  output: "standalone",
  typescript: {
    ignoreBuildErrors: true,
  },
  reactStrictMode: false,

  // 背景：Next.js 生产/standalone 模式只服务构建时清单内的 public 静态文件，
  // TTS 等运行期写入 public/audio-cache 的新文件一律 404——这是发布域名
  // 「TTS 合成成功但音频永远加载失败」的根因。
  // 重写保持 URL 形状不变（/audio-cache/x.mp3 等被前端播放器、row-player、
  // 交付 JSON 序列化引用，改 URL 形状会破坏离线交付契约），dev / 本地
  // standalone / 发布部署三种运行形态行为完全一致。

  // 域名零限制（2026-12-06 实锤 next 源码 block-cross-site.js）：
  // allowedDevOrigins 不配置 → dev 跨域只告警不拦截（mode='warn'）；
  // 一旦配置 → 变黑名单模式，列表外域名全 403（旧列表就是"换个域名打不开"的元凶）。
  // 故整体移除该配置：任何预览网关/反代/本机域名均可访问 dev 资源。
  // 此检查仅 dev router 存在，生产（Vercel/Bolt 部署）不受影响。

  // 无服务器部署（Vercel/Bolt）适配（2026-12-06）：这些 repo 只读资产在运行期被
  // API/页面路由读盘（字体打包与 /deliverable/fonts 服务、播放器模板、知识库、
  // package.json 署名），构建器静态分析看不见 fs 动态读 → 必须显式随函数包分发，
  // 否则 Vercel 函数包里没有这些文件，运行期缺字体/缺模板。
  // （picomatch contains 语义：'/api/**' 命中全部 API 路由，含 [...path] 形态）
  outputFileTracingIncludes: {
    "/api/**": [
      "./public/fonts/**",
      "./public/row-player.html",
      "./doc/knowledge-a*.json",
      "./package.json",
    ],
    "/deliverable/**": ["./public/fonts/**", "./public/row-player.html"],
  },
  async rewrites() {
    return {
      beforeFiles: [
        { source: "/audio-cache/:path*", destination: "/api/asset/audio-cache/:path*" },
        { source: "/audio/:path*", destination: "/api/asset/audio/:path*" },
        { source: "/pic/:path*", destination: "/api/asset/pic/:path*" },
        { source: "/board-result/:path*", destination: "/api/asset/board-result/:path*" },
      ],
    };
  },
};

export default nextConfig;
