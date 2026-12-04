const STORAGE_KEY = 'qinghuabu.live-board-preview'


const LAYOUT_REVISION_KEY = 'qinghuabu.layout-revision'

export function saveLayoutRevision({ problemText, projectCode, boardPlan, savedAt }) {
  localStorage.setItem(LAYOUT_REVISION_KEY, JSON.stringify({ problemText, projectCode, boardPlan, savedAt }))
}

export function readLayoutRevision() {
  try {
    return JSON.parse(localStorage.getItem(LAYOUT_REVISION_KEY) || 'null')
  } catch {
    return null
  }
}

export function clearLayoutRevision() {
  localStorage.removeItem(LAYOUT_REVISION_KEY)
}

export function loadLiveBoardPreview() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null')
  } catch {
    return null
  }
}

export function saveLiveBoardPreview(state) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
}

export function isLiveBoardPreviewUpdate(event) {
  return event.key === STORAGE_KEY && event.storageArea === localStorage
}
