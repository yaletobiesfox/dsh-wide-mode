// dsh-wide-mode —— Node 半
//
// 宽屏逻辑全部在浏览器半（./client），这里只做声明并在 Loader 里占位，
// 让前端扫描到本包的 dsh.client 声明后把浏览器半注入页面。
// 注意：Cordis 要求插件必须导出 apply()，缺了会被判为 "failed to import"。
export const name = 'dsh-wide-mode'
export const inject = []

export function apply() {
  // 无 Node 侧行为
}
