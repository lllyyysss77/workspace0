/**
 * message 兼容层 —— 用 sonner 实现 antd message API
 * 迁移期使用，后续逐步替换为原生 toast 调用
 *
 * 支持 API:
 *   message.success(content, duration?)
 *   message.success({ content, duration })
 *   message.error(content, duration?)
 *   message.warning(content, duration?)
 *   message.info(content, duration?)
 *   message.loading(content, duration?)
 *   message.config(...)  // 空实现，兼容旧代码
 */
import { toast } from "sonner";

type MessageContent = string | { content: string; duration?: number };

function resolveArgs(arg: MessageContent, durationArg?: number): { content: string; duration?: number } {
  if (typeof arg === "string") {
    return { content: arg, duration: durationArg };
  }
  return { content: arg.content, duration: arg.duration };
}

const message = {
  config(_options: { top?: number; duration?: number; maxCount?: number }) {
    // sonner 配置在 <Toaster /> 组件上统一设置，这里空实现兼容
  },

  success(content: MessageContent, duration?: number) {
    const { content: text, duration: dur } = resolveArgs(content, duration);
    return toast.success(text, { duration: dur });
  },

  error(content: MessageContent, duration?: number) {
    const { content: text, duration: dur } = resolveArgs(content, duration);
    return toast.error(text, { duration: dur });
  },

  warning(content: MessageContent, duration?: number) {
    const { content: text, duration: dur } = resolveArgs(content, duration);
    return toast.warning(text, { duration: dur });
  },

  info(content: MessageContent, duration?: number) {
    const { content: text, duration: dur } = resolveArgs(content, duration);
    return toast.info(text, { duration: dur });
  },

  loading(content: MessageContent, duration?: number) {
    const { content: text, duration: dur } = resolveArgs(content, duration);
    return toast.loading(text, { duration: dur });
  },
};

export { message };
export default message;
