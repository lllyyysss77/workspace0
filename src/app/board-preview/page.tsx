import type { Metadata } from "next";
import BoardPreviewApp from "@/components/teaching/BoardPreviewApp";


// 原 MPA 入口 board-preview.html 已删除；本页即 /board-preview 唯一入口，
// Step1「全屏预览」直接 window.open('/board-preview')，不再依赖 shim。
export const metadata: Metadata = {
  title: "画布预览 · 全屏",
};

export default function Page() {
  return <BoardPreviewApp />;
}
