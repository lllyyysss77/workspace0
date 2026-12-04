// 在已打开的页面里执行的渲染体检脚本（由 agent-browser eval 调用，返回 JSON 字符串）。
// 目的：在无法直接看图的情况下，用可量化的证据确认页面"真的渲染出来了"。
(() => {
  const vis = (el) => el.offsetWidth > 0 && el.offsetHeight > 0;
  const buttons = [...document.querySelectorAll('button')];
  const firstButton = buttons.find(vis);
  const cs = firstButton ? getComputedStyle(firstButton) : null;
  const sheets = [...document.styleSheets];
  let cssRules = 0;
  const sheetHosts = {};
  for (const s of sheets) {
    try {
      const n = s.cssRules.length;
      cssRules += n;
    } catch (e) {
      /* 跨域样式表读不到规则，忽略 */
    }
    try {
      const host = s.href ? new URL(s.href).host : '(inline)';
      sheetHosts[host] = (sheetHosts[host] || 0) + 1;
    } catch (e) {
      /* 忽略非法 href */
    }
  }
  const canvases = [...document.querySelectorAll('canvas')].map((c) => ({
    w: c.width,
    h: c.height,
    cssW: c.offsetWidth,
    cssH: c.offsetHeight,
  }));
  const sample = [...document.querySelectorAll('h1,h2,h3,input,textarea,select')].slice(0, 12).map((el) => ({
    tag: el.tagName.toLowerCase(),
    text: (el.innerText || el.placeholder || '').replace(/\s+/g, ' ').slice(0, 24),
    visible: vis(el),
    font: Math.round(parseFloat(getComputedStyle(el).fontSize)),
    color: getComputedStyle(el).color,
  }));
  return JSON.stringify(
    {
      title: document.title,
      styleSheets: sheets.length,
      cssRules,
      sheetHosts,
      inlineStyleTags: document.querySelectorAll('style').length,
      bodyBg: getComputedStyle(document.body).backgroundColor,
      bodyFont: getComputedStyle(document.body).fontFamily.slice(0, 80),
      fontsLoaded: [...document.fonts].filter((f) => f.status === 'loaded').map((f) => f.family),
      fontsLoading: [...document.fonts].filter((f) => f.status === 'loading').length,
      buttonsTotal: buttons.length,
      buttonsVisible: buttons.filter(vis).length,
      firstVisibleButton: cs && {
        text: firstButton.innerText.replace(/\s+/g, ' ').slice(0, 20),
        bg: cs.backgroundColor,
        radius: cs.borderRadius,
        height: firstButton.offsetHeight,
        cursor: cs.cursor,
      },
      canvases,
      images: [...document.images].map((i) => ({
        src: i.currentSrc.split('/').pop().slice(0, 40),
        ok: i.complete && i.naturalWidth > 0,
      })),
      viewport: { clientW: document.documentElement.clientWidth, clientH: document.documentElement.clientHeight },
      document: { scrollW: document.documentElement.scrollWidth, scrollH: document.documentElement.scrollHeight },
      horizontalOverflow: document.documentElement.scrollWidth > document.documentElement.clientWidth,
      textLength: document.body.innerText.length,
      elementCount: document.querySelectorAll('*').length,
      sample,
    },
    null,
    1
  );
})();
