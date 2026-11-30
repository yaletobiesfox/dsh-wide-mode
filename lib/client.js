// dsh-wide-mode —— 客户端半（自动适应版）
//
// 作用：手机横过来时，自动切换成「电脑式宽屏布局」：
//   · 左侧栏常驻展开，并按屏幕尺寸自适应缩放；
//   · 正文 / 输入框铺满剩余宽度；
//   · 顶部标题区与输入框上下高度收紧；
//   · 正文字号按屏幕短边自动缩放。
// 竖屏时完全不动，和官方原样一模一样。
//
// 自动适应：所有尺寸不写死，而是由 metrics() 按当前视口算出来，
//   写进 html 的 CSS 变量（--dwm-*），样式表只引用变量。
//   换手机、换分辨率、分屏、折叠屏，都会在 resize 时重算。
//
// 注意：动态环境会拦截 setTimeout/setInterval，这里一律用 ctx.timeout / ctx.interval，
//      并在 inject 里声明 'timer'。
window.__ModuleLoader__.load({
  id: 'dsh-wide-mode',
  factory: (require) => {
    var module = { exports: {} };
    var exports = module.exports;
    Object.defineProperty(exports, Symbol.toStringTag, { value: 'Module' });

    var STYLE_ID = 'dsh-wide-mode-style';
    var MODE = 'landscape';
    // 官方侧栏的设计宽度（内部按这个宽度排版，我们用 zoom 缩到实际宽度）
    var SIDEBAR_DESIGN = 280;
    // CSS 变量前缀
    var V = '--dwm-';
    // 需要写入/清除的变量清单
    var VARS = ['fs', 'sidebar', 'zoom', 'inset', 'gutter', 'btn', 'tab', 'icon'];

    var P = 'html[data-dsh-wide="' + MODE + '"] ';
    // 注意：本样式表里一律不能出现英文尖括号，否则会提前结束本脚本。
    var CSS =
      // ---- 0. 字号整体按屏幕缩放 + 压掉 App 外壳注入的移动顶栏高度 ----
      P + '{' +
        'font-size:var(--dwm-fs)!important;' +
        '--mp-hdr-h:0px!important;' +
      '}' +
      P + 'body{' +
        'font-size:var(--dwm-fs)!important;' +
      '}' +

      // ---- 1. 输入框两侧内边距在窄屏下会挤掉可用宽度，横屏时清掉 ----
      P + '.centerCol [class*="composerSide"]{' +
        'padding-left:0!important;padding-right:0!important;' +
      '}' +

      // ---- 2. 左侧栏展开成常驻（像电脑那样），内容区吃掉剩余宽度 ----
      //    官方收起状态是 grid-template-columns: 0px 1fr 0px + 侧栏 inert。
      P + '[data-slot="root"] > div[class*="frame"]{' +
        'grid-template-columns:var(--dwm-sidebar) minmax(0,1fr) 0!important;' +
      '}' +
      // 侧栏宽给设计宽度（280px），再用 zoom 缩到实际视觉宽度。
      // 这样里面所有内容（字号、按钮、缩进）都按同一比例缩小，
      // 不会出现「容器变窄、内容还被截断」的情况。
      P + '[class*="sidebarCol"]{' +
        'width:' + SIDEBAR_DESIGN + 'px!important;min-width:0!important;' +
        'zoom:var(--dwm-zoom)!important;' +
        'position:static!important;transform:none!important;' +
        'opacity:1!important;visibility:visible!important;' +
      '}' +
      P + '[class*="sidebarCol"] [class*="root"]{' +
        'width:' + SIDEBAR_DESIGN + 'px!important;' +
      '}' +
      // 抽屉遮罩在常驻模式下不该挡住内容
      P + '[class*="drawerMask"]{' +
        'display:none!important;' +
      '}' +
      // 侧栏内部行距收紧（缩放交给 zoom 统一处理）
      P + '[class*="sidebarCol"] [class*="logoRow"]{' +
        'min-height:0!important;padding-top:4px!important;padding-bottom:4px!important;' +
      '}' +
      P + '[class*="sidebarCol"] [class*="navItem"],' +
      P + '[class*="sidebarCol"] [class*="row"]{' +
        'padding-top:2px!important;padding-bottom:2px!important;' +
        'min-height:0!important;' +
      '}' +

      // ---- 3. 正文与输入框宽度：铺满剩余区域，只留自适应边距 ----
      //    注意：不能用 100vw —— 手机上 vw 是「竖屏时的视口宽」，不随旋转变化。
      P + '[data-conversation-content]{' +
        '--dsh-chat-content-width:calc(100% - (var(--dwm-inset) * 2))!important;' +
        '--dsh-composer-card-max-width:calc(100% - (var(--dwm-inset) * 2))!important;' +
      '}' +
      P + '.centerCol{' +
        '--dsh-chat-user-width:calc(100% - (var(--dwm-inset) * 2))!important;' +
      '}' +

      // ---- 4. 顶部标题区瘦身：横屏垂直空间宝贵，别让 header 吃掉半屏 ----
      P + '[class*="header"]{' +
        'min-height:0!important;height:auto!important;' +
        'padding:0 var(--dwm-inset)!important;' +
        'grid-template-columns:auto minmax(0,1fr)!important;' +
        'line-height:1.2!important;' +
      '}' +
      P + '[class*="header"] [class*="titleRow"]{' +
        'min-height:0!important;padding:0!important;' +
      '}' +
      P + '[class*="header"] [class*="titleCluster"]{' +
        'margin:0!important;padding:0!important;' +
      '}' +
      P + '[class*="header"] [class*="tabs"]{' +
        'margin:0!important;min-height:0!important;padding-left:0!important;' +
      '}' +
      P + '[class*="header"] [class*="tab"]{' +
        'min-height:var(--dwm-tab)!important;margin:0!important;' +
        'padding:0 4px!important;line-height:1.1!important;' +
      '}' +
      P + '[class*="header"] [class*="headerActions"],' +
      P + '[class*="header"] [class*="headerUtilities"]{' +
        'gap:4px!important;margin-left:4px!important;' +
      '}' +
      // header 里的按钮：只限高度、宽度自适应，
      // 否则文字按钮（如「费用明细」）会被压成正方形、截断成「费‥」。
      P + '[class*="header"] button{' +
        'height:calc(var(--dwm-fs) * 1.85)!important;min-height:0!important;' +
        'width:auto!important;padding:0 5px!important;line-height:1.1!important;' +
      '}' +
      P + '[class*="header"] button:has(svg):not(:has(span)),' +
      P + '[class*="header"] button[aria-label]{' +
        'width:calc(var(--dwm-fs) * 2)!important;padding:0!important;' +
      '}' +
      P + '[class*="header"] button svg{' +
        'width:var(--dwm-icon)!important;height:var(--dwm-icon)!important;' +
      '}' +

      // ---- 5. 正文与输入框：收紧，把中间那块内容区撑大 ----
      P + '[data-conversation-scroll]{' +
        'padding-left:var(--dwm-gutter)!important;' +
        'padding-right:var(--dwm-gutter)!important;' +
      '}' +
      P + '[data-conversation-content] [class*="markdown"]{' +
        'line-height:1.42;' +
      '}' +
      P + '[data-conversation-content] [class*="composerSeat"]{' +
        '--dsh-composer-text-max-height:calc(var(--dwm-fs) * 3.1);' +
        'padding:0!important;' +
      '}' +
      P + '[data-conversation-content] [class*="composerStack"]{' +
        '--dsh-composer-stack-gap:0px;' +
        'gap:0!important;' +
      '}' +
      // ---- 输入框那个圆角大框本体：压扁它的上下高度 ----
      P + '[data-composer-card]{' +
        'padding:2px 8px!important;' +
        'border-radius:10px!important;' +
      '}' +
      P + '[data-composer-card] [data-input-scroll],' +
      P + '[data-composer-card] [class*="scroll"],' +
      P + '[data-composer-card] [class*="grow"]{' +
        'padding-top:0!important;padding-bottom:0!important;' +
        'min-height:0!important;' +
      '}' +
      // 文字区（contenteditable / textarea）：行高与上下内边距是框高的主要来源
      P + '[data-composer-card] [contenteditable],' +
      P + '[data-composer-card] textarea,' +
      P + '[data-composer-card] [class*="input"]{' +
        'padding-top:0!important;padding-bottom:0!important;' +
        'min-height:0!important;line-height:1.35!important;' +
        'font-size:inherit!important;' +
      '}' +
      P + '[data-composer-card] [class*="overlayAnchor"],' +
      P + '[data-composer-card] [class*="attachments"]{' +
        'padding:0!important;margin:0!important;min-height:0!important;' +
      '}' +
      // 输入框内的按钮：只限制高度，宽度保持自适应。
      // 千万不能锁死 width ——「识图」和模型选择器都是带文字的按钮，
      // 锁成正方形会互相挤压重叠。
      P + '[data-conversation-content] [class*="composerSeat"] button{' +
        'height:var(--dwm-btn)!important;min-height:0!important;width:auto!important;' +
        'padding:0 6px!important;' +
      '}' +
      P + '[data-conversation-content] [class*="composerSeat"] button svg{' +
        'width:calc(var(--dwm-icon) * 1.08)!important;' +
        'height:calc(var(--dwm-icon) * 1.08)!important;' +
        'flex:0 0 auto!important;' +
      '}' +
      P + '[data-conversation-content] [class*="composerSeat"] [class*="composerBar"],' +
      P + '[data-conversation-content] [class*="composerSeat"] [class*="row"]{' +
        'flex-wrap:nowrap!important;gap:4px!important;min-width:0!important;' +
      '}' +
      P + '[data-conversation-content] [class*="composerSeat"] [class*="model"],' +
      P + '[data-conversation-content] [class*="composerSeat"] [class*="picker"]{' +
        'min-width:0!important;overflow:hidden!important;text-overflow:ellipsis!important;' +
        'white-space:nowrap!important;' +
      '}' +
      P + '[data-conversation-content] [class*="composer"] [class*="input"],' +
      P + '[data-composer-input]{' +
        'padding-top:2px!important;padding-bottom:2px!important;' +
        'min-height:0!important;' +
      '}' +
      P + '[data-conversation-content] [class*="composerBar"],' +
      P + '[data-conversation-content] [class*="composerRow"],' +
      P + '[data-conversation-content] [class*="composerTools"]{' +
        'min-height:0!important;padding-top:0!important;padding-bottom:0!important;' +
        'margin-top:0!important;margin-bottom:0!important;' +
      '}' +
      // 新会话时的欢迎 hero 区别撑太高
      P + '[data-conversation-content] [class*="composerHero"]{' +
        'padding-bottom:0!important;gap:2px!important;' +
      '}' +
      // 输入框下方统计条（轮次/用量/缓存）压一压
      P + '[data-conversation-content] [class*="composerMeta"],' +
      P + '[data-conversation-content] [class*="metrics"]{' +
        'padding-top:0!important;padding-bottom:0!important;line-height:1.1!important;' +
      '}' +

      // ---- 6. 浮层类挂件（桌宠 / 头像气泡）缩小，别盖住正文 ----
      P + '[class*="petRoot"], [class*="whale"][class*="root"]{' +
        'transform:scale(.7);transform-origin:left bottom;' +
      '}' +

      // ---- 7. 输入框上方的弹出列表（/ 指令、@ 文件等）：只露一部分，可上下滑动 ----
      //    横屏高度只有 300 多，整列表铺开会把正文挤没，也会因为空间不足显得挤在一起。
      //    这些类名来自 @deepseek-ai/dsh-client-ui-input-trigger（*_menu / *_viewport / *_item）。
      P + '[class*="_menu"]{' +
        'max-height:42vh!important;overflow:hidden!important;' +
      '}' +
      P + '[class*="_viewport"]{' +
        'max-height:calc(42vh - 6px)!important;' +
        'overflow-y:auto!important;overflow-x:hidden!important;' +
        '-webkit-overflow-scrolling:touch;' +
        'overscroll-behavior:contain;' +
      '}' +
      // 列表项：上下间距要够（主人一直强调的「上下挤」），横向保持并排不换行。
      // 注意：display 不要设 block，否则名/别名/描述会各占一行。
      P + '[class*="_item"]{' +
        'min-height:34px!important;' +
        'padding:8px 10px!important;' +
        'line-height:1.5!important;' +
        'gap:8px!important;' +
        'align-items:center!important;' +
      '}' +
      P + '[class*="_itemName"]{' +
        'white-space:nowrap!important;flex-shrink:0!important;' +
        'line-height:1.5!important;' +
      '}' +
      P + '[class*="_itemAlias"]{' +
        'white-space:nowrap!important;flex-shrink:0!important;' +
        'line-height:1.5!important;' +
      '}' +
      // 描述占剩余宽度，过长就省略号，不要撑破弹层
      P + '[class*="_itemDescription"]{' +
        'min-width:0!important;flex:1 1 auto!important;' +
        'overflow:hidden!important;text-overflow:ellipsis!important;' +
        'white-space:nowrap!important;line-height:1.5!important;' +
      '}' +
      P + '[class*="_itemIcon"]{' +
        'flex:0 0 auto!important;width:18px!important;height:18px!important;' +
      '}' +
      // 这种弹层别继承正文的超小字号，否则行距会挤到看不清
      P + '[class*="_menu"]{' +
        'font-size:max(12px, var(--dwm-fs))!important;' +
      '}' +
      P + '[class*="_groupTitle"],' +
      P + '[class*="_sectionTitle"]{' +
        'line-height:1.5!important;padding:6px 10px 2px!important;' +
      '}';

    function clamp(value, lo, hi) {
      return Math.max(lo, Math.min(hi, value));
    }

    // 屏幕是否横置：宽 > 高 即视为横屏
    function isLandscape() {
      return window.innerWidth > window.innerHeight;
    }

    // 按当前视口算出全部尺寸 —— 自动适应的核心。
    // 短边决定字号（横向时短边就是屏幕高度），长边决定侧栏宽度。
    function metrics() {
      var vw = window.innerWidth || 360;
      var vh = window.innerHeight || 748;
      var short = Math.min(vw, vh);
      var long = Math.max(vw, vh);

      var fs = clamp(short / 30, 9.5, 14);            // 正文字号 px
      var sidebar = clamp(long * 0.26, 150, SIDEBAR_DESIGN); // 侧栏视觉宽

      return {
        fs: +fs.toFixed(2),
        sidebar: Math.round(sidebar),
        zoom: +(sidebar / SIDEBAR_DESIGN).toFixed(4),
        inset: Math.round(fs * 1.1),    // 正文/输入框左右边距
        gutter: Math.round(fs * 0.95),  // 滚动区左右边距
        btn: Math.round(fs * 2.4),      // 输入框内按钮高度
        tab: Math.round(fs * 1.65),     // 顶部标签高度
        icon: Math.round(fs * 1.2)      // 图标尺寸
      };
    }

    function applyMetrics() {
      var m = metrics();
      var s = document.documentElement.style;
      s.setProperty(V + 'fs', m.fs + 'px');
      s.setProperty(V + 'sidebar', m.sidebar + 'px');
      s.setProperty(V + 'zoom', String(m.zoom));
      s.setProperty(V + 'inset', m.inset + 'px');
      s.setProperty(V + 'gutter', m.gutter + 'px');
      s.setProperty(V + 'btn', m.btn + 'px');
      s.setProperty(V + 'tab', m.tab + 'px');
      s.setProperty(V + 'icon', m.icon + 'px');
    }

    function clearMetrics() {
      var s = document.documentElement.style;
      for (var i = 0; i < VARS.length; i++) s.removeProperty(V + VARS[i]);
    }

    // 官方收起侧栏时会给 sidebarCol 加 inert（禁止交互），
    // CSS 的 !important 对 inert 无效，必须用 JS 摘掉。
    function syncSidebarInert(landscape) {
      var col = document.querySelector('[class*="sidebarCol"]');
      if (col === null) return;
      if (landscape) {
        if (col.hasAttribute('inert')) col.removeAttribute('inert');
      } else if (!col.hasAttribute('inert')) {
        // 竖屏还原：官方收起状态下本应有 inert
        var frame = document.querySelector('[data-slot="root"] > div[class*="frame"]');
        if (frame !== null && frame.getAttribute('data-sidebar-collapsed') === 'true') {
          col.setAttribute('inert', '');
        }
      }
    }

    // 根据当前屏幕方向设置/清除标记，并重算自适应尺寸
    function sync() {
      var html = document.documentElement;
      var landscape = isLandscape();
      if (landscape) {
        applyMetrics();
        html.setAttribute('data-dsh-wide', MODE);
      } else {
        html.removeAttribute('data-dsh-wide');
        clearMetrics();
      }
      syncSidebarInert(landscape);
    }

    exports.inject = ['timer'];
    exports.apply = function apply(ctx) {
      if (typeof document === 'undefined') return;

      // 冷启动第一帧就上，避免闪
      sync();

      var style = null;
      var offs = [];

      function cleanup() {
        for (var i = 0; i < offs.length; i++) { offs[i](); }
        offs = [];
        if (style !== null) { style.remove(); style = null; }
        document.documentElement.removeAttribute('data-dsh-wide');
        clearMetrics();
      }

      function install() {
        if (style !== null) cleanup();
        style = document.createElement('style');
        style.id = STYLE_ID;
        style.textContent = CSS;
        document.head.appendChild(style);

        // 屏幕旋转 / 键盘收展 / 分屏拖动都会触发 resize
        var onResize = function () { sync(); };
        window.addEventListener('resize', onResize);
        offs.push(function () { window.removeEventListener('resize', onResize); });
        if (typeof window.orientationchange !== 'undefined') {
          window.addEventListener('orientationchange', onResize);
          offs.push(function () { window.removeEventListener('orientationchange', onResize); });
        }
        if (typeof screen !== 'undefined' && screen.orientation !== undefined) {
          var onChange = function () { sync(); };
          screen.orientation.addEventListener('change', onChange);
          offs.push(function () { screen.orientation.removeEventListener('change', onChange); });
        }

        sync();
        // 兜底：个别机型 resize 不及时，低频复核一次方向与尺寸
        var tick = ctx.interval(sync, 1000);
        offs.push(tick);
      }

      ctx.effect(function () {
        if (document.body === null) {
          var once = ctx.timeout(install, 50);
          return function () { once(); cleanup(); };
        }
        install();
        return cleanup;
      }, 'wide-mode: adaptive landscape layout');
    };

    return module.exports;
  }
});
