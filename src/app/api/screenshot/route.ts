import { handleApi } from '@/server-node/compat'
import { handleScreenshotStoreRequest } from '@server/screenshotStoreHandler.js'

export const dynamic = 'force-dynamic'

// [TAG:ROUTE] /api/screenshot | POST 题目截图存档 | handler: server/screenshotStoreHandler.js | 写: public/pic | 无外呼

/**
 * POST /api/screenshot — 截图存档（public/pic/）；不提供 GET（handler 只处理 POST，旧 GET 导出恒 404，已删）
 * 原中间件挂载在 /api/screenshot，handler 内部期望剥前缀后的 path = '/'
 */
export async function POST(request: Request) {
  return handleApi(request, (req, res) => handleScreenshotStoreRequest(req, res), { urlPath: '/' })
}

export async function OPTIONS(request: Request) {
  return handleApi(request, (req, res) => handleScreenshotStoreRequest(req, res), { urlPath: '/' })
}
