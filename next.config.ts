import path from "path";
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // 沙箱适配：上级目录 /home/z/uv.lock 与本项目 bun.lock 形成多锁文件歧义，
  // Turbopack 会把 workspace root 推断错（找不到 next/package.json）导致编译失败。
  // 显式锚定到项目根目录（next 进程 cwd 须为项目根，由在项目根执行 `bun run dev` 保证）。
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

  // Next 16 默认拦截跨域 dev 资源（/_next/hmr、RSC、客户端运行时等）。
  // 项目习惯用 127.0.0.1 访问，而 dev server 认为自身源是 localhost，
  // 于是把 127.0.0.1 的 dev 资源请求当跨域拦截 → 客户端水合被破坏，
  // 而 antd 样式依赖客户端注入（项目未配 SSR 样式提取）→ 组件只剩裸结构。
  allowedDevOrigins: [
    "127.0.0.1",
    "localhost",
    "*.run.app",
    "*.asia-northeast1.run.app",
    "ais-dev-akucdztx25e7fs5pmzjjar-351886439541.asia-northeast1.run.app",
    "ais-pre-akucdztx25e7fs5pmzjjar-351886439541.asia-northeast1.run.app",
    "*.google.com",
    "*.googleusercontent.com",
    // 沙箱预览网关域名（Caddy 反代到 dev server，浏览器侧源是 *.space-z.ai）
    "*.space-z.ai",
  ],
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
