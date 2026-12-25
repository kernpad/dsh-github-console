window.__ModuleLoader__.load({
  id: 'dsh-github-console',
  factory(require) {
    const React = require('react');
    const { useState, useEffect, useRef, useMemo, useCallback, Fragment } = React;
    const h = React.createElement;
    const RPC = '/dsh-github-console/rpc';
    const CSS = `
.ghc-overlay{position:fixed;inset:0;z-index:2147483000;display:flex;align-items:center;justify-content:center;padding:18px;pointer-events:auto;background:rgba(8,12,18,.56);backdrop-filter:blur(5px);font-family:inherit;--ghc-bg:var(--dsw-alias-bg-base,#fff);--ghc-l1:var(--dsw-alias-bg-layer-1,#f6f8fa);--ghc-l2:var(--dsw-alias-bg-layer-2,#eef1f4);--ghc-overlay:var(--dsw-alias-bg-overlay,#fff);--ghc-border:var(--dsw-alias-border-l1,rgba(127,127,127,.25));--ghc-border2:var(--dsw-alias-border-l2,rgba(127,127,127,.38));--ghc-text:var(--dsw-alias-label-primary,#1f2328);--ghc-text2:var(--dsw-alias-label-secondary,#59636e);--ghc-text3:var(--dsw-alias-label-tertiary,#818b98);--ghc-brand:var(--dsw-alias-brand-primary,#2f6feb);--ghc-ok:var(--dsw-alias-state-success,#1a7f37);--ghc-warn:var(--dsw-alias-state-warn,#9a6700);--ghc-err:var(--dsw-alias-state-error,#cf222e);--ghc-purple:var(--dsw-alias-state-idle-primary,#8250df);color:var(--ghc-text);font-size:13px;line-height:1.5}
.ghc-overlay *,.ghc-overlay *::before,.ghc-overlay *::after{box-sizing:border-box}
.ghc-shell{width:min(1420px,calc(100vw - 36px));height:min(920px,calc(100vh - 36px));min-height:480px;display:flex;flex-direction:column;overflow:hidden;border-radius:16px;border:1px solid var(--ghc-border2);background:var(--ghc-bg);box-shadow:0 28px 90px rgba(0,0,0,.36),0 2px 8px rgba(0,0,0,.18)}
.ghc-header{flex:none;display:flex;align-items:center;gap:18px;min-height:64px;padding:10px 18px;color:#fff;background:linear-gradient(120deg,#0d1117 0%,#161b22 55%,#1d2733 100%);border-bottom:1px solid rgba(255,255,255,.08)}
.ghc-brand{display:flex;align-items:center;gap:10px;min-width:0;margin-right:4px}
.ghc-brand-mark{display:grid;place-items:center;width:36px;height:36px;border-radius:10px;background:linear-gradient(145deg,#30363d,#0d1117);border:1px solid rgba(255,255,255,.16);color:#f0f6fc;flex:none}
.ghc-brand-title{font-size:15px;font-weight:700;letter-spacing:.1px;line-height:1.2;white-space:nowrap}
.ghc-brand-sub{font-size:11px;color:#9ba7b4;white-space:nowrap;margin-top:2px}
.ghc-header-nav{display:flex;align-items:center;gap:4px;padding:3px;border-radius:10px;background:rgba(255,255,255,.06);align-self:center}
.ghc-navbtn{appearance:none;border:0;border-radius:8px;background:transparent;color:#aeb9c5;font:inherit;font-weight:600;padding:7px 12px;cursor:pointer;display:flex;align-items:center;gap:6px;white-space:nowrap}
.ghc-navbtn:hover{color:#fff;background:rgba(255,255,255,.07)}
.ghc-navbtn.on{color:#fff;background:rgba(255,255,255,.15);box-shadow:inset 0 0 0 1px rgba(255,255,255,.1)}
.ghc-header-right{display:flex;align-items:center;gap:8px;margin-left:auto;min-width:0}
.ghc-conn-pill{display:flex;align-items:center;gap:6px;max-width:220px;padding:4px 10px;border-radius:999px;border:1px solid rgba(255,255,255,.13);background:rgba(255,255,255,.05);font-size:12px;color:#d7e0ea;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.ghc-dot{width:7px;height:7px;border-radius:50%;background:#8b98a5;flex:none}
.ghc-dot.ok{background:#3fb950;box-shadow:0 0 0 3px rgba(63,185,80,.18)}.ghc-dot.err{background:#f85149}
.ghc-hbtn{appearance:none;border:1px solid rgba(255,255,255,.13);border-radius:8px;background:rgba(255,255,255,.05);color:#dde5ed;cursor:pointer;font:inherit;font-size:12px;font-weight:600;padding:6px 10px;white-space:nowrap}
.ghc-hbtn:hover{background:rgba(255,255,255,.12);color:#fff}
.ghc-close{display:grid;place-items:center;width:34px;height:34px;padding:0}
.ghc-body{position:relative;flex:1;min-height:0;display:flex;flex-direction:column;background:var(--ghc-bg);overflow:hidden}
.ghc-banner{flex:none;display:flex;align-items:flex-start;gap:8px;padding:9px 18px;border-bottom:1px solid var(--ghc-border);font-size:12.5px}
.ghc-banner.ok{background:color-mix(in srgb,var(--ghc-ok) 10%,var(--ghc-bg));color:var(--ghc-ok)}
.ghc-banner.err{background:color-mix(in srgb,var(--ghc-err) 10%,var(--ghc-bg));color:var(--ghc-err)}
.ghc-banner.info{background:color-mix(in srgb,var(--ghc-brand) 9%,var(--ghc-bg));color:var(--ghc-text)}
.ghc-banner-x{margin-left:auto;appearance:none;border:0;background:transparent;color:inherit;cursor:pointer;opacity:.7;padding:0 3px;display:grid;place-items:center}
.ghc-btn{appearance:none;display:inline-flex;align-items:center;justify-content:center;gap:6px;border:1px solid var(--ghc-border2);border-radius:8px;background:var(--ghc-bg);color:var(--ghc-text);font:inherit;font-weight:600;font-size:12.5px;line-height:1.25;padding:7px 12px;cursor:pointer;white-space:nowrap;text-decoration:none;transition:background .12s,border-color .12s,opacity .12s}
.ghc-btn:hover:not(:disabled){background:var(--ghc-l1);border-color:var(--ghc-text3)}
.ghc-btn:disabled{opacity:.48;cursor:not-allowed}
.ghc-btn.primary{background:#238636;border-color:rgba(31,35,40,.15);color:#fff}
.ghc-btn.primary:hover:not(:disabled){background:#2ea043;border-color:rgba(31,35,40,.15)}
.ghc-btn.blue{background:var(--ghc-brand);border-color:transparent;color:#fff}
.ghc-btn.blue:hover:not(:disabled){background:color-mix(in srgb,var(--ghc-brand) 86%,#000);border-color:transparent}
.ghc-btn.danger{background:var(--ghc-err);border-color:transparent;color:#fff}
.ghc-btn.danger:hover:not(:disabled){background:color-mix(in srgb,var(--ghc-err) 85%,#000);border-color:transparent}
.ghc-btn.ghost{background:transparent;border-color:transparent;color:var(--ghc-text2)}
.ghc-btn.ghost:hover:not(:disabled){background:var(--ghc-l2);border-color:transparent;color:var(--ghc-text)}
.ghc-btn.small{padding:4px 8px;font-size:11.5px;border-radius:6px}
.ghc-btn.link{padding:0;border:0;background:none;color:var(--ghc-brand);font-weight:500}
.ghc-btn:focus-visible,.ghc-navbtn:focus-visible,.ghc-hbtn:focus-visible,.ghc-tab:focus-visible,.ghc-repo-item:focus-visible,.ghc-row:focus-visible{outline:2px solid var(--ghc-brand);outline-offset:2px}
.ghc-input,.ghc-textarea,.ghc-select{width:100%;min-width:0;border:1px solid var(--ghc-border2);border-radius:8px;background:var(--ghc-bg);color:var(--ghc-text);font:inherit;font-size:13px;padding:7px 9px;outline:none}
.ghc-input:focus,.ghc-textarea:focus,.ghc-select:focus{border-color:var(--ghc-brand);box-shadow:0 0 0 3px color-mix(in srgb,var(--ghc-brand) 16%,transparent)}
.ghc-textarea{resize:vertical;min-height:74px;line-height:1.5;font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,"Liberation Mono",monospace;font-size:12.5px}
.ghc-select{appearance:auto}
.ghc-field{display:flex;flex-direction:column;gap:5px;min-width:0}
.ghc-field>span,.ghc-label{font-size:12px;font-weight:650;color:var(--ghc-text2)}
.ghc-hint{font-size:11.5px;color:var(--ghc-text3);line-height:1.45}
.ghc-card{border:1px solid var(--ghc-border);border-radius:12px;background:var(--ghc-bg);padding:16px}
.ghc-card.soft{background:var(--ghc-l1)}
.ghc-card-title{display:flex;align-items:center;gap:8px;font-weight:700;font-size:14px;margin:0 0 5px}
.ghc-section-title{font-size:11px;font-weight:750;letter-spacing:.07em;text-transform:uppercase;color:var(--ghc-text3);margin:0}
.ghc-muted{color:var(--ghc-text2)}.ghc-faint{color:var(--ghc-text3)}.ghc-mono{font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,"Liberation Mono",monospace;font-size:12px}
.ghc-rowflex{display:flex;align-items:center;gap:8px;flex-wrap:wrap;min-width:0}
.ghc-between{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap}
.ghc-badge{display:inline-flex;align-items:center;gap:4px;padding:2px 7px;border-radius:999px;border:1px solid transparent;font-size:11px;font-weight:650;line-height:1.45;white-space:nowrap}
.ghc-badge.ok{color:var(--ghc-ok);background:color-mix(in srgb,var(--ghc-ok) 12%,transparent)}
.ghc-badge.err{color:var(--ghc-err);background:color-mix(in srgb,var(--ghc-err) 12%,transparent)}
.ghc-badge.warn{color:var(--ghc-warn);background:color-mix(in srgb,var(--ghc-warn) 14%,transparent)}
.ghc-badge.info{color:var(--ghc-brand);background:color-mix(in srgb,var(--ghc-brand) 12%,transparent)}
.ghc-badge.purple{color:var(--ghc-purple);background:color-mix(in srgb,var(--ghc-purple) 13%,transparent)}
.ghc-badge.muted{color:var(--ghc-text2);background:var(--ghc-l2)}
.ghc-label-chip{display:inline-flex;align-items:center;padding:1px 7px;border-radius:999px;font-size:10.5px;font-weight:600;border:1px solid var(--ghc-border);background:var(--ghc-l2);color:var(--ghc-text2);white-space:nowrap}
.ghc-pre{margin:0;padding:12px 13px;border-radius:10px;border:1px solid var(--ghc-border);background:var(--ghc-l1);color:var(--ghc-text);font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,"Liberation Mono",monospace;font-size:12px;line-height:1.6;white-space:pre-wrap;overflow-wrap:anywhere;word-break:break-word;max-width:100%}
.ghc-error{color:var(--ghc-err);background:color-mix(in srgb,var(--ghc-err) 9%,transparent);border:1px solid color-mix(in srgb,var(--ghc-err) 28%,transparent);border-radius:8px;padding:8px 10px;font-size:12px;overflow-wrap:anywhere}
.ghc-info{padding:9px 11px;border:1px solid color-mix(in srgb,var(--ghc-brand) 24%,var(--ghc-border));background:color-mix(in srgb,var(--ghc-brand) 8%,transparent);border-radius:8px;color:var(--ghc-text);font-size:12px;line-height:1.5}
.ghc-warnbox{padding:9px 11px;border:1px solid color-mix(in srgb,var(--ghc-warn) 35%,var(--ghc-border));background:color-mix(in srgb,var(--ghc-warn) 9%,transparent);border-radius:8px;color:var(--ghc-text);font-size:12px;line-height:1.5}
.ghc-loading{display:flex;align-items:center;gap:8px;color:var(--ghc-text2);font-size:12.5px;padding:10px 0}
.ghc-spinner{width:14px;height:14px;border-radius:50%;border:2px solid color-mix(in srgb,var(--ghc-text3) 35%,transparent);border-top-color:var(--ghc-brand);animation:ghc-spin .8s linear infinite;flex:none}
@keyframes ghc-spin{to{transform:rotate(360deg)}}
@media(prefers-reduced-motion:reduce){.ghc-spinner{animation-duration:2s}.ghc-overlay *{scroll-behavior:auto}}
.ghc-empty{display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;gap:8px;min-height:160px;padding:28px 20px;color:var(--ghc-text2)}
.ghc-empty-icon{width:46px;height:46px;display:grid;place-items:center;border-radius:13px;border:1px solid var(--ghc-border);background:var(--ghc-l1);color:var(--ghc-text3)}
.ghc-empty strong{color:var(--ghc-text);font-size:14px}
.ghc-empty p{margin:0;max-width:380px;font-size:12.5px}
/* Repositories */
.ghc-repos{flex:1;min-height:0;display:grid;grid-template-columns:318px minmax(0,1fr)}
.ghc-repos-side{min-height:0;display:flex;flex-direction:column;border-right:1px solid var(--ghc-border);background:var(--ghc-l1)}
.ghc-side-head{padding:14px 14px 10px;display:flex;flex-direction:column;gap:9px;flex:none}
.ghc-search{position:relative;display:flex;align-items:center}
.ghc-search>svg{position:absolute;left:9px;color:var(--ghc-text3);pointer-events:none}
.ghc-search .ghc-input{padding-left:30px;background:var(--ghc-bg)}
.ghc-repo-list{flex:1;min-height:0;overflow-y:auto;padding:2px 8px 10px;display:flex;flex-direction:column;gap:3px}
.ghc-repo-item{appearance:none;width:100%;text-align:left;border:1px solid transparent;border-radius:10px;background:transparent;color:var(--ghc-text);padding:10px;cursor:pointer;display:flex;flex-direction:column;gap:4px;font:inherit}
.ghc-repo-item:hover{background:color-mix(in srgb,var(--ghc-bg) 65%,transparent)}
.ghc-repo-item.on{background:var(--ghc-bg);border-color:var(--ghc-border2);box-shadow:0 1px 2px rgba(0,0,0,.05)}
.ghc-repo-item-top{display:flex;align-items:center;gap:6px;font-weight:650;min-width:0}
.ghc-repo-item-name{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;flex:1}
.ghc-repo-item-desc{font-size:11.5px;color:var(--ghc-text2);display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;line-height:1.45}
.ghc-repo-item-meta{display:flex;align-items:center;gap:9px;font-size:10.5px;color:var(--ghc-text3);flex-wrap:wrap}
.ghc-pager{flex:none;display:flex;align-items:center;justify-content:center;gap:8px;padding:8px;border-top:1px solid var(--ghc-border);font-size:11.5px;color:var(--ghc-text2)}
.ghc-side-foot{flex:none;padding:9px 12px;border-top:1px solid var(--ghc-border);font-size:11px;color:var(--ghc-text3);display:flex;align-items:center;gap:6px}
.ghc-workspace{min-width:0;min-height:0;display:flex;flex-direction:column;background:var(--ghc-bg)}
.ghc-repo-head{flex:none;padding:14px 20px 0;border-bottom:1px solid var(--ghc-border);background:var(--ghc-bg)}
.ghc-repo-top{display:flex;align-items:flex-start;gap:12px;min-width:0}
.ghc-repo-avatar{width:34px;height:34px;border-radius:9px;flex:none;display:grid;place-items:center;background:var(--ghc-l2);border:1px solid var(--ghc-border);color:var(--ghc-text2);font-weight:700}
.ghc-repo-headmain{flex:1;min-width:0}
.ghc-repo-name{font-size:16px;font-weight:700;line-height:1.3;overflow-wrap:anywhere}
.ghc-repo-name span{color:var(--ghc-text3);font-weight:500}
.ghc-repo-desc{margin:4px 0 0;color:var(--ghc-text2);font-size:12.5px;overflow-wrap:anywhere;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.ghc-repo-tools{display:flex;align-items:center;gap:6px;flex:none}
.ghc-stats{display:flex;align-items:center;gap:16px;flex-wrap:wrap;margin-top:9px;font-size:11.5px;color:var(--ghc-text2)}
.ghc-stat{display:inline-flex;align-items:center;gap:5px;white-space:nowrap}
.ghc-readme{margin:10px 0 0;max-height:210px;overflow:auto;border-radius:10px}
.ghc-tabs{display:flex;align-items:center;gap:3px;margin-top:10px;overflow-x:auto}
.ghc-tab{appearance:none;position:relative;border:0;background:transparent;color:var(--ghc-text2);font:inherit;font-size:12.5px;font-weight:600;padding:9px 11px 10px;border-radius:7px 7px 0 0;cursor:pointer;display:flex;align-items:center;gap:6px;white-space:nowrap}
.ghc-tab:hover{color:var(--ghc-text);background:var(--ghc-l1)}
.ghc-tab.on{color:var(--ghc-text)}
.ghc-tab.on::after{content:"";position:absolute;left:9px;right:9px;bottom:-1px;height:2px;border-radius:2px;background:#fd8c73}
.ghc-repo-content{flex:1;min-height:0;min-width:0;overflow:hidden;display:flex;flex-direction:column}
.ghc-scroll{flex:1;min-height:0;overflow-y:auto;padding:16px 20px 22px}
.ghc-readonly{display:flex;align-items:center;gap:7px;padding:8px 20px;flex:none;font-size:11.5px;color:var(--ghc-text2);background:var(--ghc-l1);border-bottom:1px solid var(--ghc-border)}
.ghc-repo-notice{padding:9px 20px;flex:none;border-bottom:1px solid var(--ghc-border);font-size:12px}
.ghc-repo-notice.ok{color:var(--ghc-ok);background:color-mix(in srgb,var(--ghc-ok) 8%,var(--ghc-bg))}
.ghc-repo-notice.err{color:var(--ghc-err);background:color-mix(in srgb,var(--ghc-err) 8%,var(--ghc-bg))}
/* Split lists and details */
.ghc-split{flex:1;min-height:0;display:grid;grid-template-columns:minmax(250px,38%) minmax(0,1fr);height:100%}
.ghc-list-pane{min-height:0;display:flex;flex-direction:column;border-right:1px solid var(--ghc-border);background:var(--ghc-l1)}
.ghc-pane-head{flex:none;display:flex;align-items:center;gap:7px;padding:11px 12px;border-bottom:1px solid var(--ghc-border);background:var(--ghc-l1)}
.ghc-pane-head .ghc-select{width:auto;min-width:84px;padding:5px 7px;font-size:12px}
.ghc-pane-head .ghc-btn{margin-left:auto}
.ghc-list{flex:1;min-height:0;overflow-y:auto;padding:6px;display:flex;flex-direction:column;gap:3px}
.ghc-row{appearance:none;width:100%;text-align:left;border:1px solid transparent;border-radius:9px;background:transparent;color:var(--ghc-text);font:inherit;padding:9px 10px;cursor:pointer;display:flex;flex-direction:column;gap:5px}
.ghc-row:hover{background:var(--ghc-bg)}
.ghc-row.on{background:var(--ghc-bg);border-color:var(--ghc-border2);box-shadow:0 1px 2px rgba(0,0,0,.04)}
.ghc-row-title{font-weight:650;font-size:12.5px;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;overflow-wrap:anywhere;line-height:1.45}
.ghc-row-meta{display:flex;align-items:center;gap:6px;flex-wrap:wrap;font-size:10.5px;color:var(--ghc-text3)}
.ghc-detail-pane{min-width:0;min-height:0;overflow-y:auto;padding:16px 18px 24px;background:var(--ghc-bg)}
.ghc-detail-head{display:flex;align-items:flex-start;gap:8px;margin-bottom:8px}
.ghc-detail-head h3{margin:0;font-size:16px;line-height:1.4;flex:1;min-width:0;overflow-wrap:anywhere}
.ghc-detail-sub{display:flex;align-items:center;gap:7px;flex-wrap:wrap;font-size:11.5px;color:var(--ghc-text2);margin-bottom:12px}
.ghc-avatar{width:22px;height:22px;border-radius:50%;background:var(--ghc-l2);border:1px solid var(--ghc-border);display:inline-grid;place-items:center;object-fit:cover;color:var(--ghc-text2);font-size:10px;font-weight:700;flex:none}
.ghc-bodytext{font-size:13px;line-height:1.65;white-space:pre-wrap;overflow-wrap:anywhere;margin:10px 0 14px}
.ghc-detail-actions{display:flex;align-items:center;gap:7px;flex-wrap:wrap;margin:0 0 13px}
.ghc-divider{height:1px;background:var(--ghc-border);margin:14px 0;border:0}
.ghc-comment{border:1px solid var(--ghc-border);border-radius:10px;background:var(--ghc-bg);margin-bottom:8px;overflow:hidden}
.ghc-comment-head{padding:7px 10px;background:var(--ghc-l1);border-bottom:1px solid var(--ghc-border);display:flex;align-items:center;gap:6px;flex-wrap:wrap;font-size:11.5px;color:var(--ghc-text2)}
.ghc-comment-body{padding:9px 10px;font-size:12.5px;line-height:1.6;white-space:pre-wrap;overflow-wrap:anywhere}
.ghc-form{display:flex;flex-direction:column;gap:10px}
.ghc-form-row{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}
.ghc-form-actions{display:flex;align-items:center;justify-content:flex-end;gap:8px;margin-top:2px;flex-wrap:wrap}
.ghc-check{display:flex;align-items:center;gap:6px;font-size:12.5px;color:var(--ghc-text2)}
.ghc-subtabs{display:flex;gap:2px;border-bottom:1px solid var(--ghc-border);margin:6px 0 12px;overflow-x:auto}
.ghc-subtab{appearance:none;border:0;border-bottom:2px solid transparent;background:transparent;color:var(--ghc-text2);font:inherit;font-size:12px;font-weight:650;padding:6px 9px;cursor:pointer;white-space:nowrap}
.ghc-subtab:hover{color:var(--ghc-text)}
.ghc-subtab.on{color:var(--ghc-text);border-bottom-color:var(--ghc-brand)}
.ghc-statgrid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:7px;margin:10px 0 12px}
.ghc-statcard{border:1px solid var(--ghc-border);border-radius:9px;padding:8px 9px;background:var(--ghc-l1);min-width:0}
.ghc-statcard b{display:block;font-size:15px;line-height:1.3}.ghc-statcard span{font-size:10.5px;color:var(--ghc-text3)}
.ghc-file{border:1px solid var(--ghc-border);border-radius:10px;overflow:hidden;margin-bottom:8px;background:var(--ghc-bg)}
.ghc-file-head{display:flex;align-items:center;gap:7px;flex-wrap:wrap;padding:8px 10px;background:var(--ghc-l1);font-size:12px;font-weight:600}
.ghc-file-head .ghc-mono{overflow-wrap:anywhere;min-width:0;flex:1}
.ghc-diffstat{font-size:11px;font-weight:600;white-space:nowrap}.ghc-diffstat .add{color:var(--ghc-ok)}.ghc-diffstat .del{color:var(--ghc-err)}
.ghc-file .ghc-pre{border:0;border-top:1px solid var(--ghc-border);border-radius:0;max-height:320px;overflow:auto;white-space:pre;font-size:11.5px}
/* Code */
.ghc-code-top{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:10px}
.ghc-code-top .ghc-select{width:auto;max-width:280px}
.ghc-breadcrumbs{display:flex;align-items:center;gap:3px;flex-wrap:wrap;min-width:0;font-size:12px;font-weight:600;flex:1}
.ghc-crumb{appearance:none;border:0;background:transparent;color:var(--ghc-brand);font:inherit;font-weight:600;padding:3px 5px;border-radius:5px;cursor:pointer;max-width:240px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.ghc-crumb:hover{background:var(--ghc-l1)}
.ghc-crumb.current{color:var(--ghc-text);cursor:default}
.ghc-tree{border:1px solid var(--ghc-border);border-radius:10px;overflow:hidden;margin-bottom:16px}
.ghc-tree-row{appearance:none;width:100%;border:0;border-bottom:1px solid var(--ghc-border);background:var(--ghc-bg);color:var(--ghc-text);display:flex;align-items:center;gap:8px;padding:8px 10px;font:inherit;font-size:12.5px;text-align:left;cursor:pointer;min-width:0}
.ghc-tree-row:last-child{border-bottom:0}
.ghc-tree-row:hover{background:var(--ghc-l1)}
.ghc-tree-row svg{color:var(--ghc-text3);flex:none}.ghc-tree-row.dir svg{color:var(--ghc-brand)}
.ghc-tree-name{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.ghc-tree-size{color:var(--ghc-text3);font-size:11px;flex:none}
.ghc-commit{display:flex;align-items:flex-start;gap:8px;padding:7px 0;border-bottom:1px solid var(--ghc-border);font-size:12px;min-width:0}
.ghc-commit:last-child{border-bottom:0}
.ghc-commit-main{flex:1;min-width:0}.ghc-commit-title{font-weight:600;overflow-wrap:anywhere}.ghc-commit-meta{font-size:11px;color:var(--ghc-text3);margin-top:2px;display:flex;gap:7px;flex-wrap:wrap}
.ghc-section-head{display:flex;align-items:center;gap:8px;justify-content:space-between;margin:16px 0 8px}
.ghc-section-head h4{margin:0;font-size:13px;font-weight:700}
/* Actions */
.ghc-actions-left{min-height:0;display:flex;flex-direction:column;border-right:1px solid var(--ghc-border);background:var(--ghc-l1)}
.ghc-workflow-strip{flex:none;max-height:150px;overflow-y:auto;padding:9px 10px;border-bottom:1px solid var(--ghc-border);display:flex;flex-direction:column;gap:5px}
.ghc-workflow{display:flex;align-items:center;gap:6px;min-width:0;font-size:11.5px;color:var(--ghc-text2);padding:2px 0}
.ghc-workflow b{font-weight:600;color:var(--ghc-text);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;min-width:0;flex:1}
.ghc-run-meta{display:flex;align-items:center;gap:7px;flex-wrap:wrap;margin:7px 0 12px;font-size:11.5px;color:var(--ghc-text2)}
.ghc-job{border:1px solid var(--ghc-border);border-radius:10px;overflow:hidden;margin-bottom:8px;background:var(--ghc-bg)}
.ghc-job-head{display:flex;align-items:center;gap:7px;flex-wrap:wrap;padding:8px 10px;background:var(--ghc-l1);font-size:12px;font-weight:650}
.ghc-job-head .ghc-badge{margin-left:auto}
.ghc-steps{padding:4px 10px 7px}
.ghc-step{display:flex;align-items:center;gap:7px;padding:3px 0;font-size:11.5px;color:var(--ghc-text2);min-width:0}
.ghc-step-name{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;flex:1}
.ghc-log{max-height:360px;overflow:auto;font-size:11.5px;line-height:1.55;padding:11px 12px}
.ghc-log-actions{display:flex;align-items:center;gap:7px;flex-wrap:wrap;margin-bottom:8px}
/* Connection and policy */
.ghc-conn-scroll{flex:1;min-height:0;overflow-y:auto;padding:22px 24px 30px}
.ghc-conn-wrap{max-width:1020px;margin:0 auto;display:flex;flex-direction:column;gap:16px}
.ghc-conn-hero{display:flex;align-items:center;gap:13px;min-width:0}
.ghc-avatar-lg{width:52px;height:52px;border-radius:14px;display:grid;place-items:center;background:var(--ghc-l2);border:1px solid var(--ghc-border);overflow:hidden;font-size:20px;font-weight:750;color:var(--ghc-text2);flex:none}
.ghc-avatar-lg img,.ghc-avatar img{width:100%;height:100%;object-fit:cover;display:block}
.ghc-conn-title{font-size:18px;font-weight:750;line-height:1.3;margin:0;overflow-wrap:anywhere}
.ghc-conn-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:16px;align-items:start}
.ghc-conn-grid .ghc-card{padding:18px}
.ghc-card-lead{color:var(--ghc-text2);font-size:12.5px;margin:0 0 13px;line-height:1.55}
.ghc-token-row{position:relative;display:flex;align-items:center}
.ghc-token-row .ghc-input{padding-right:58px;font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:12.5px}
.ghc-token-toggle{position:absolute;right:4px;appearance:none;border:0;background:var(--ghc-l2);color:var(--ghc-text2);font:inherit;font-size:11px;font-weight:600;border-radius:6px;padding:4px 7px;cursor:pointer}
.ghc-meter{height:6px;border-radius:999px;background:var(--ghc-l2);overflow:hidden;margin:5px 0}
.ghc-meter-fill{height:100%;border-radius:inherit;background:var(--ghc-ok)}
.ghc-meter-fill.low{background:var(--ghc-warn)}.ghc-meter-fill.critical{background:var(--ghc-err)}
.ghc-scopewrap{display:flex;flex-wrap:wrap;gap:5px;margin-top:7px}
.ghc-switchrow{display:flex;align-items:flex-start;gap:10px;padding:11px 12px;border:1px solid var(--ghc-border);border-radius:10px;background:var(--ghc-l1);cursor:pointer}
.ghc-switchrow input{margin-top:2px;accent-color:var(--ghc-ok);width:16px;height:16px;flex:none}
.ghc-switchrow b{display:block;font-size:12.5px}.ghc-switchrow small{display:block;color:var(--ghc-text2);font-size:11.5px;line-height:1.5;margin-top:2px}
.ghc-policy-foot{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-top:14px}
.ghc-steps-list{margin:8px 0 0;padding:0 0 0 18px;color:var(--ghc-text2);font-size:12px;line-height:1.75}
.ghc-kv{display:flex;justify-content:space-between;gap:12px;padding:7px 0;border-bottom:1px solid var(--ghc-border);font-size:12px}
.ghc-kv:last-child{border-bottom:0}.ghc-kv span{color:var(--ghc-text2)}.ghc-kv b{font-weight:600;text-align:right;overflow-wrap:anywhere}
/* Confirmation modal */
.ghc-backdrop{position:fixed;inset:0;z-index:40;display:flex;align-items:center;justify-content:center;padding:24px;background:rgba(0,0,0,.52);backdrop-filter:blur(2px)}
.ghc-modal{width:min(500px,100%);max-height:100%;overflow-y:auto;border:1px solid var(--ghc-border2);border-radius:14px;background:var(--ghc-bg);box-shadow:0 20px 60px rgba(0,0,0,.35);padding:20px}
.ghc-modal-icon{width:38px;height:38px;border-radius:10px;display:grid;place-items:center;background:color-mix(in srgb,var(--ghc-err) 12%,transparent);color:var(--ghc-err);flex:none}
.ghc-modal-head{display:flex;gap:11px;align-items:flex-start;margin-bottom:12px}
.ghc-modal-head h3{margin:0;font-size:16px;line-height:1.4}
.ghc-modal-head p{margin:4px 0 0;color:var(--ghc-text2);font-size:12px;line-height:1.5}
.ghc-confirm-box{border:1px solid var(--ghc-border);background:var(--ghc-l1);border-radius:10px;padding:11px 12px;margin-bottom:11px}
.ghc-modal-actions{display:flex;justify-content:flex-end;gap:8px;margin-top:15px;flex-wrap:wrap}
/* Sidebar entry */
.ghc-entry{appearance:none;display:flex;align-items:center;gap:8px;width:100%;min-height:34px;padding:7px 9px;border:1px solid transparent;border-radius:8px;background:transparent;color:var(--dsw-alias-label-secondary,inherit);font:inherit;font-size:12.5px;font-weight:550;cursor:pointer;text-align:left;transition:background .12s,color .12s}
.ghc-entry:hover{background:var(--dsw-alias-bg-layer-2,rgba(127,127,127,.12));color:var(--dsw-alias-label-primary,inherit)}
.ghc-entry:focus-visible{outline:2px solid var(--dsw-alias-brand-primary,#2f6feb);outline-offset:1px}
.ghc-entry-icon{width:18px;height:18px;display:grid;place-items:center;flex:none}
.ghc-entry-label{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;flex:1}
.ghc-entry-dot{width:6px;height:6px;border-radius:50%;background:var(--dsw-alias-state-success,#1a7f37);flex:none}
@media(max-width:1120px){.ghc-brand-sub{display:none}.ghc-repos{grid-template-columns:278px minmax(0,1fr)}.ghc-split{grid-template-columns:minmax(220px,36%) minmax(0,1fr)}.ghc-detail-pane{padding:14px}}
@media(max-width:920px){.ghc-overlay{padding:8px}.ghc-shell{width:calc(100vw - 16px);height:calc(100vh - 16px);min-height:0;border-radius:12px}.ghc-header{gap:8px;padding:8px 10px;min-height:56px;flex-wrap:wrap}.ghc-brand-sub{display:none}.ghc-brand-title{font-size:13px}.ghc-conn-pill{display:none}.ghc-repos{grid-template-columns:230px minmax(0,1fr)}.ghc-split{grid-template-columns:1fr;overflow-y:auto}.ghc-list-pane{border-right:0;border-bottom:1px solid var(--ghc-border);max-height:300px;min-height:170px}.ghc-actions-left{border-right:0;border-bottom:1px solid var(--ghc-border);max-height:320px}.ghc-detail-pane{overflow:visible}.ghc-conn-grid{grid-template-columns:1fr}.ghc-body{overflow-y:auto}.ghc-repos-side{min-height:220px}.ghc-repo-head{padding:12px 14px 0}.ghc-scroll{padding:13px 14px 20px}.ghc-conn-scroll{padding:14px}.ghc-repo-tools .ghc-btn span{display:none}}
@media(max-width:680px){.ghc-brand-text{display:none}.ghc-repos{grid-template-columns:1fr;grid-template-rows:230px minmax(0,1fr)}.ghc-repos-side{border-right:0;border-bottom:1px solid var(--ghc-border)}.ghc-side-head{padding:10px 12px 8px}.ghc-form-row{grid-template-columns:1fr}.ghc-statgrid{grid-template-columns:repeat(2,minmax(0,1fr))}.ghc-repo-tools{display:none}.ghc-navbtn{padding:6px 8px}.ghc-header-nav{gap:1px}.ghc-repo-content{overflow-y:auto}.ghc-workspace{min-height:0}}
.ghc-shell{width:calc(100vw - 36px);height:calc(100vh - 36px);max-width:none;max-height:none}
.ghc-navbtn:disabled{opacity:.36;cursor:not-allowed;background:transparent}
.ghc-conn-pill{appearance:none;cursor:pointer;font-family:inherit}
.ghc-conn-pill:hover{background:rgba(255,255,255,.1);color:#fff}
.ghc-conn-pill span:last-child{overflow:hidden;text-overflow:ellipsis}
.ghc-standalone{flex:1;min-height:0;display:flex;align-items:center;justify-content:center;padding:28px;background:var(--ghc-bg);overflow:auto}
.ghc-standalone-body{max-width:470px;text-align:center;display:flex;flex-direction:column;align-items:center;gap:12px}
.ghc-standalone-body h3{margin:0;font-size:20px;line-height:1.35}
.ghc-standalone-body p{margin:0;color:var(--ghc-text2);line-height:1.7;max-width:430px}
.ghc-standalone-icon{width:68px;height:68px;border-radius:18px;display:grid;place-items:center;background:var(--ghc-l1);border:1px solid var(--ghc-border);margin-bottom:4px;color:var(--ghc-text2)}
.ghc-toast-wrap{position:absolute;right:16px;bottom:16px;z-index:60;display:flex;flex-direction:column;align-items:flex-end;gap:8px;pointer-events:none;max-width:min(470px,calc(100% - 32px))}
.ghc-toast{display:flex;align-items:flex-start;gap:8px;padding:10px 13px;border-radius:10px;border:1px solid var(--ghc-border2);background:var(--ghc-overlay);color:var(--ghc-text);box-shadow:0 8px 28px rgba(0,0,0,.18);font-size:12.5px;line-height:1.55;overflow-wrap:anywhere;animation:ghc-toast-in .18s ease-out}
.ghc-toast.ok{border-color:color-mix(in srgb,var(--ghc-ok) 45%,var(--ghc-border))}.ghc-toast.ok svg{color:var(--ghc-ok)}
.ghc-toast.err{border-color:color-mix(in srgb,var(--ghc-err) 45%,var(--ghc-border))}.ghc-toast.err svg{color:var(--ghc-err)}
.ghc-toast svg{flex:none;margin-top:2px}
@keyframes ghc-toast-in{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:none}}
.ghc-help{font-size:12px;color:var(--ghc-text2);line-height:1.65}
.ghc-help summary{cursor:pointer;font-weight:600;color:var(--ghc-text2);user-select:none;outline-offset:3px}
.ghc-help summary:hover{color:var(--ghc-text)}
.ghc-help[open] summary{margin-bottom:6px}
.ghc-help p{margin:0 0 6px}
.ghc-help code{font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,"Liberation Mono",monospace;font-size:11px;padding:1px 4px;border-radius:4px;background:var(--ghc-l1);border:1px solid var(--ghc-border)}
.ghc-fatal{padding:26px;display:flex;flex-direction:column;align-items:center;gap:12px;text-align:center;color:var(--ghc-text2)}
.ghc-overlay button:focus-visible,.ghc-overlay a:focus-visible,.ghc-overlay select:focus-visible,.ghc-overlay summary:focus-visible,.ghc-overlay [tabindex]:focus-visible{outline:2px solid var(--ghc-brand);outline-offset:2px}
.ghc-header .ghc-navbtn:focus-visible,.ghc-header .ghc-hbtn:focus-visible,.ghc-header .ghc-conn-pill:focus-visible{outline-color:#79c0ff}
.ghc-hbtn.ghc-iconbtn{display:grid;place-items:center;width:34px;height:34px;padding:0}
.ghc-hbtn:disabled{opacity:.5;cursor:not-allowed}
@media(max-width:920px){.ghc-shell{width:calc(100vw - 16px);height:calc(100vh - 16px)}}
.ghc-header-nav{flex-wrap:wrap;justify-content:center}
`;

    function installStyle() {
      try {
        let tag = document.getElementById('dsh-github-console-style');
        if (!tag) { tag = document.createElement('style'); tag.id = 'dsh-github-console-style'; document.head.appendChild(tag); }
        tag.textContent = CSS;
      } catch { /* non-browser rendering */ }
    }

    const STORE = { open: false, lang: (() => { try { const saved = window.localStorage.getItem('dsh-github-console.lang'); if (saved === 'zh' || saved === 'en') return saved; } catch {} return String((typeof navigator !== 'undefined' && (navigator.languages?.[0] || navigator.language)) || 'en').toLowerCase().startsWith('zh') ? 'zh' : 'en'; })() };
    const listeners = new Set();
    function setStore(patch) {
      Object.assign(STORE, patch);
      if (Object.hasOwn(patch, 'lang')) { try { window.localStorage.setItem('dsh-github-console.lang', STORE.lang); } catch {} }
      for (const listener of Array.from(listeners)) listener();
    }
    function useStore() {
      const [, bump] = useState(0);
      useEffect(() => { const listener = () => bump((n) => n + 1); listeners.add(listener); return () => listeners.delete(listener); }, []);
      return STORE;
    }
    const L = (lang, en, zh) => lang === 'zh' ? zh : en;

    class RpcError extends Error {
      constructor(code, message, extra = {}) { super(message); this.code = code; Object.assign(this, extra); }
    }
    async function rpc(method, params = {}) {
      let response;
      try {
        response = await fetch(RPC, { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json', 'X-DSH-GitHub-Console': '1' }, body: JSON.stringify({ method, params }) });
      } catch { throw new RpcError('network', 'Could not reach the DSH host. Check that the app is running and try again.'); }
      let payload = null;
      try { payload = await response.json(); } catch {}
      if (!response.ok || !payload?.ok) {
        const err = payload?.error ?? {};
        throw new RpcError(err.code ?? (response.status === 401 ? 'unauthorized' : 'http_error'), err.message ?? `Request failed (${response.status}).`, { kind: err.kind, status: err.status, retryAfter: err.retryAfter });
      }
      return payload.result;
    }
    function localizeError(lang, error) {
      if (!error) return '';
      const code = error.code;
      if (lang === 'zh') {
        if (code === 'network') return '无法连接到 DSH 宿主，请确认应用正在运行后重试。';
        if (code === 'auth_required') return '尚未连接 GitHub，请先在「连接与设置」中添加令牌。';
        if (code === 'write_disabled') return '写入已关闭。请先在「连接与设置」中启用写入开关。';
        if (code === 'repo_not_allowed') return '此仓库不在本地写入白名单中，操作已被阻止。';
        if (code === 'confirmation_invalid') return '确认已过期或已失效，请重新核对并操作。';
        if (code === 'invalid_request') return `请求校验未通过：${error.message}`;
        if (code === 'rate_limited') return `已触发 GitHub 限流${error.retryAfter != null ? `，约 ${error.retryAfter} 秒后可重试` : ''}。请稍后手动重试。`;
        if (code === 'not_found') return 'GitHub 返回 404：资源不存在，或当前令牌无权查看。';
        if (code === 'auth') return 'GitHub 拒绝了当前凭据，请重新连接有效的令牌。';
        if (code === 'forbidden') return `GitHub 拒绝了此操作（403）：请检查令牌权限与仓库访问权。${error.message ? ' ' + error.message : ''}`;
        if (code === 'conflict' || code === 'github_error' && error.kind === 'conflict') return error.message || 'GitHub 报告状态冲突，请刷新后重试。';
        if (code === 'timeout') return '请求超时，请检查网络后重试。';
        if (code === 'policy_save_failed') return `策略保存失败：${error.message}`;
      }
      return error.message || L(lang, 'The request failed.', '请求失败。');
    }

    const ICONS = {
      search: <><circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/></>,
      star: <path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2-5.6-3-5.6 3 1.1-6.2L3 9.6l6.2-.9L12 3Z"/>,
      lock: <><rect x="5" y="10" width="14" height="10" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/></>,
      globe: <><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a15 15 0 0 1 0 18M12 3a15 15 0 0 0 0 18"/></>,
      settings: <><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.9l.1.1-2.8 2.8-.1-.1a1.7 1.7 0 0 0-1.9-.3 1.7 1.7 0 0 0-1 1.6v.2h-4V21a1.7 1.7 0 0 0-1-1.6 1.7 1.7 0 0 0-1.9.3l-.1.1L4.2 17l.1-.1a1.7 1.7 0 0 0 .3-1.9A1.7 1.7 0 0 0 3 14H2.8v-4H3a1.7 1.7 0 0 0 1.6-1 1.7 1.7 0 0 0-.3-1.9L4.2 7 7 4.2l.1.1a1.7 1.7 0 0 0 1.9.3A1.7 1.7 0 0 0 10 3V2.8h4V3a1.7 1.7 0 0 0 1 1.6 1.7 1.7 0 0 0 1.9-.3l.1-.1L19.8 7l-.1.1a1.7 1.7 0 0 0-.3 1.9 1.7 1.7 0 0 0 1.6 1h.2v4H21a1.7 1.7 0 0 0-1.6 1Z"/></>,
      close: <><path d="m6 6 12 12M18 6 6 18"/></>,
      refresh: <><path d="M20 11a8 8 0 0 0-14.9-4M4 4v5h5"/><path d="M4 13a8 8 0 0 0 14.9 4M20 20v-5h-5"/></>,
      folder: <path d="M3 6a2 2 0 0 1 2-2h5l2 2h7a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6Z"/>,
      file: <><path d="M6 3h8l4 4v14H6V3Z"/><path d="M14 3v4h4"/></>,
      branch: <><circle cx="6" cy="5" r="2"/><circle cx="6" cy="19" r="2"/><circle cx="18" cy="8" r="2"/><path d="M6 7v10M18 10c0 4-12 2-12 7"/></>,
      commit: <><circle cx="12" cy="12" r="3"/><path d="M3 12h6M15 12h6"/></>,
      issue: <><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="1.2" fill="currentColor"/></>,
      pull: <><circle cx="6" cy="5" r="2"/><circle cx="6" cy="19" r="2"/><circle cx="18" cy="19" r="2"/><path d="M6 7v10M18 17V9a4 4 0 0 0-4-4h-3M13 2 10 5l3 3"/></>,
      play: <><circle cx="12" cy="12" r="9"/><path d="m10 8 6 4-6 4V8Z"/></>,
      external: <><path d="M14 4h6v6M20 4l-9 9"/><path d="M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/></>,
      plus: <path d="M12 5v14M5 12h14"/>,
      check: <path d="m5 12 4 4L19 6"/>,
      warning: <><path d="M12 3 2.7 19h18.6L12 3Z"/><path d="M12 9v4M12 16.5v.1"/></>,
      comment: <path d="M4 5h16v12H9l-5 4V5Z"/>,
      terminal: <><path d="m5 7 5 5-5 5M12 17h7"/></>,
      user: <><circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/></>,
      clock: <><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></>,
      book: <><path d="M4 5a2 2 0 0 1 2-2h14v16H6a2 2 0 0 0-2 2V5Z"/><path d="M4 19a2 2 0 0 1 2-2h14"/></>,
      chevron: <path d="m9 6 6 6-6 6"/>,
      shield: <><path d="M12 3 4 6v6c0 5 3.4 8.3 8 9 4.6-.7 8-4 8-9V6l-8-3Z"/><path d="m8.5 12 2.5 2.5 4.5-5"/></>,
    };
    function Icon({ name, size = 16, strokeWidth = 1.8, ...rest }) {
      return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...rest}>{ICONS[name] ?? null}</svg>;
    }
    function BrandMark({ size = 22 }) {
      return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true"><circle cx="6" cy="5" r="2.2" stroke="currentColor" strokeWidth="1.8"/><circle cx="6" cy="19" r="2.2" stroke="currentColor" strokeWidth="1.8"/><circle cx="18" cy="8" r="2.2" stroke="currentColor" strokeWidth="1.8"/><path d="M6 7.2v9.6M18 10.2c0 4-12 2-12 6.6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"/></svg>;
    }
    function Spinner() { return <span className="ghc-spinner" aria-hidden="true"/>; }
    function Loading({ lang, label }) { return <div className="ghc-loading" role="status"><Spinner/>{label ?? L(lang, 'Loading…', '加载中…')}</div>; }
    function ErrorBox({ lang, error }) { return error ? <div className="ghc-error" role="alert">{localizeError(lang, error)}</div> : null; }
    function Empty({ icon = 'book', title, children }) { return <div className="ghc-empty"><div className="ghc-empty-icon"><Icon name={icon} size={23}/></div><strong>{title}</strong>{children ? <p>{children}</p> : null}</div>; }
    function Avatar({ user, size = 22, className = 'ghc-avatar' }) {
      const [broken, setBroken] = useState(false);
      const login = user?.login ?? '?';
      const style = { width: size, height: size };
      if (user?.avatarUrl && !broken) return <img className={className} style={style} src={user.avatarUrl} alt="" referrerPolicy="no-referrer" loading="lazy" onError={() => setBroken(true)}/>;
      return <span className={className} style={style} aria-hidden="true">{login.slice(0, 1).toUpperCase()}</span>;
    }
    function fmtDate(value, lang, withTime = false) {
      if (!value) return '—';
      const date = new Date(value); if (Number.isNaN(date.getTime())) return String(value);
      try { return date.toLocaleString(lang === 'zh' ? 'zh-CN' : 'en-US', withTime ? { year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' } : { year: 'numeric', month: 'short', day: 'numeric' }); }
      catch { return date.toISOString(); }
    }
    const shortSha = (sha) => sha ? String(sha).slice(0, 7) : '—';
    const splitList = (value) => String(value ?? '').split(/[\n,]+/).map((s) => s.trim()).filter(Boolean);
    function stateTone(value) {
      const v = String(value ?? '').toLowerCase();
      if (['open', 'success', 'completed', 'merged', 'approved'].includes(v)) return 'ok';
      if (['failure', 'failed', 'cancelled', 'timed_out', 'changes_requested', 'dismissed', 'startup_failure'].includes(v)) return 'err';
      if (['in_progress', 'queued', 'pending', 'requested', 'waiting', 'action_required'].includes(v)) return 'warn';
      if (['closed', 'skipped', 'neutral', 'stale'].includes(v)) return 'muted';
      return 'purple';
    }
    function Badge({ tone = 'muted', children, ...rest }) { return <span className={`ghc-badge ${tone}`} {...rest}>{children}</span>; }
    function Labels({ labels }) { return labels?.length ? <div className="ghc-rowflex">{labels.map((l) => <span className="ghc-label-chip" key={l.name}>{l.name}</span>)}</div> : null; }
    function RepoStat({ icon, children }) { return <span className="ghc-stat"><Icon name={icon} size={14}/>{children}</span>; }

    function ExternalLink({ href, children, className = 'ghc-btn small ghost', title }) {
      if (!href) return null;
      let safe = null;
      try { const u = new URL(href); if (u.protocol === 'https:' || u.protocol === 'http:') safe = u.href; } catch {}
      if (!safe) return null;
      return <a className={className} href={safe} target="_blank" rel="noopener noreferrer" title={title}>{children}<Icon name="external" size={13}/></a>;
    }
    function fmtBytes(n) {
      const value = Number(n) || 0;
      if (value < 1024) return `${value} B`;
      if (value < 1024 * 1024) return `${(value / 1024).toFixed(1)} KB`;
      return `${(value / (1024 * 1024)).toFixed(1)} MB`;
    }
    function splitRepo(fullName) {
      const i = String(fullName).indexOf('/');
      return i < 0 ? { owner: '', repo: '' } : { owner: fullName.slice(0, i), repo: fullName.slice(i + 1) };
    }
    function getQueryParam(name) {
      try { return new URLSearchParams(window.location.search).get(name) || ''; } catch { return ''; }
    }

    function ReposView({ lang, status, repoKey, setRepoKey, onOpenConnection, onRetryStatus, refreshStatus, refreshKey = 0, notify, askConfirm, initialTab = 'code', onTabChange }) {
      const connected = !!status.data?.connected;
      const [draft, setDraft] = useState('');
      const [query, setQuery] = useState('');
      const [page, setPage] = useState(1);
      const [reloadTick, setReloadTick] = useState(0);
      const [list, setList] = useState({ loading: false, items: [], page: 1, perPage: 30, hasMore: false, error: null, loaded: false });

      useEffect(() => {
        if (!connected) { setList({ loading: false, items: [], page: 1, perPage: 30, hasMore: false, error: null, loaded: false }); return undefined; }
        let alive = true;
        setList((current) => ({ ...current, loading: true, error: null }));
        rpc('listRepos', { query, page }).then((result) => {
          if (!alive) return;
          setList({ loading: false, items: result.items ?? [], page: result.page ?? page, perPage: result.perPage ?? 30, hasMore: !!result.hasMore, totalCount: result.totalCount, incompleteResults: !!result.incompleteResults, error: null, loaded: true });
        }).catch((error) => { if (alive) setList((current) => ({ ...current, loading: false, error, loaded: true })); });
        return () => { alive = false; };
      }, [connected, query, page, reloadTick, refreshKey]);

      useEffect(() => {
        if (!repoKey && list.loaded && !list.error && list.items.length > 0) setRepoKey(list.items[0].fullName);
      }, [repoKey, list.loaded, list.error, list.items, setRepoKey]);

      const submitSearch = (event) => {
        event.preventDefault();
        setPage(1);
        setQuery(draft.trim());
      };
      const clearSearch = () => { setDraft(''); setPage(1); setQuery(''); };
      const retry = () => { setReloadTick((n) => n + 1); if (status.error) onRetryStatus(); };

      if (!connected) {
        if (status.loading && !status.data) return <Loading lang={lang}/>;
        return <div className="ghc-standalone"><div className="ghc-standalone-body">
          {status.error ? <div className="ghc-scroll"><ErrorBox lang={lang} error={status.error}/><div style={{ marginTop: 10 }}><button className="ghc-btn" onClick={onRetryStatus}><Icon name="refresh" size={14}/>{L(lang, 'Retry', '重试')}</button></div></div> : <Empty icon={status.data?.tokenConfigured ? 'warning' : 'lock'} title={status.data?.tokenConfigured ? L(lang, 'Saved credential could not be verified', '已保存的凭据暂未通过验证') : L(lang, 'GitHub is not connected', '尚未连接 GitHub')}>
            {status.data?.tokenConfigured ? (status.data.connectionError || L(lang, 'Check your network or replace the token in Connection & settings.', '请检查网络，或前往「连接与设置」更换令牌。')) : L(lang, 'Add a personal access token to browse your repositories, issues, pull requests, and Actions runs.', '添加个人访问令牌后，即可浏览你的仓库、Issue、Pull Request 和 Actions 运行。')}
            <div className="ghc-rowflex" style={{ marginTop: 8 }}><button className="ghc-btn primary" onClick={onOpenConnection}><Icon name="shield" size={15}/>{L(lang, 'Open Connection & settings', '前往连接与设置')}</button></div>
          </Empty>}
        </div></div>;
      }

      return <div className="ghc-repos">
        <aside className="ghc-repos-side">
          <div className="ghc-side-head">
            <form className="ghc-search" onSubmit={submitSearch} role="search">
              <Icon name="search" size={15}/>
              <input className="ghc-input" value={draft} onChange={(e) => setDraft(e.target.value)} placeholder={L(lang, 'Search repositories by name…', '按仓库名搜索…')} aria-label={L(lang, 'Search repositories', '搜索仓库')} maxLength={200} spellCheck="false"/>
            </form>
            <div className="ghc-between">
              <span className="ghc-hint">{query ? L(lang, `Results for “${query}”`, `“${query}” 的搜索结果`) : L(lang, 'Repositories you can access', '你有权访问的仓库')}</span>
              <div className="ghc-rowflex" style={{ gap: 3 }}>
                {query || draft ? <button className="ghc-btn ghost small" onClick={clearSearch}>{L(lang, 'Clear', '清除')}</button> : null}
                <button className="ghc-btn small" onClick={() => { setPage(1); setQuery(draft.trim()); setReloadTick((n) => n + 1); }} disabled={list.loading} title={L(lang, 'Search', '搜索')}><Icon name="search" size={12}/></button>
              </div>
            </div>
          </div>
          <div className="ghc-repo-list" role="list" aria-busy={list.loading}>
            {list.loading && list.items.length === 0 ? <Loading lang={lang}/> : null}
            {list.error && list.items.length === 0 ? <div style={{ padding: 6 }}><ErrorBox lang={lang} error={list.error}/><div style={{ marginTop: 8 }}><button className="ghc-btn small" onClick={retry}><Icon name="refresh" size={12}/>{L(lang, 'Retry', '重试')}</button></div></div> : null}
            {!list.loading && !list.error && list.loaded && list.items.length === 0 ? <Empty icon="search" title={L(lang, 'No repositories found', '没有找到仓库')}>{query ? L(lang, 'Try a shorter repository name, or clear the search.', '试试更短的仓库名，或清除搜索条件。') : L(lang, 'This token cannot see any repositories. Check its repository access.', '当前令牌看不到任何仓库，请检查它的仓库访问范围。')}</Empty> : null}
            {list.items.map((item) => <button type="button" role="listitem" key={item.fullName} className={`ghc-repo-item ${repoKey === item.fullName ? 'on' : ''}`} onClick={() => setRepoKey(item.fullName)} title={item.fullName}>
              <div className="ghc-repo-item-top"><Icon name={item.private ? 'lock' : 'book'} size={14}/><span className="ghc-repo-item-name">{item.name}</span>{item.archived ? <span className="ghc-label-chip">{L(lang, 'archived', '已归档')}</span> : null}</div>
              <div className="ghc-repo-item-meta"><span>{item.owner?.login ?? item.fullName.split('/')[0]}</span><span>·</span><span><Icon name="star" size={10} style={{ verticalAlign: -1 }}/> {item.stars}</span>{item.language ? <><span>·</span><span>{item.language}</span></> : null}</div>
              {item.description ? <div className="ghc-repo-item-desc">{item.description}</div> : null}
            </button>)}
            {list.loading && list.items.length > 0 ? <div className="ghc-loading" role="status"><Spinner/>{L(lang, 'Updating…', '正在更新…')}</div> : null}
          </div>
          {list.items.length > 0 && (list.hasMore || page > 1) ? <div className="ghc-pager">
            <button className="ghc-btn small" onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page <= 1 || list.loading} aria-label={L(lang, 'Previous page', '上一页')}>‹</button>
            <span>{list.totalCount != null ? L(lang, `${list.totalCount} results · page ${page}`, `共 ${list.totalCount} 个 · 第 ${page} 页`) : L(lang, `Page ${page}`, `第 ${page} 页`)}</span>
            <button className="ghc-btn small" onClick={() => setPage((p) => p + 1)} disabled={!list.hasMore || list.loading} aria-label={L(lang, 'Next page', '下一页')}>›</button>
          </div> : null}
          <div className="ghc-side-foot"><Icon name="shield" size={13}/><span>{L(lang, 'Reads use your saved token. Writes follow the local policy.', '读取使用已保存令牌；写入受本地策略控制。')}</span></div>
        </aside>
        {repoKey ? <RepoWorkspace key={repoKey} lang={lang} fullName={repoKey} refreshStatus={refreshStatus} refreshKey={refreshKey} notify={notify} askConfirm={askConfirm} initialTab={initialTab} onTabChange={onTabChange}/> : <div className="ghc-workspace"><Empty icon="book" title={L(lang, 'Choose a repository', '选择一个仓库')}>{L(lang, 'Pick a repository on the left to inspect its code, issues, pull requests, and Actions.', '从左侧选择仓库，查看代码、Issue、Pull Request 与 Actions。')}</Empty></div>}
      </div>;
    }

    function RepoWorkspace({ lang, fullName, refreshStatus, refreshKey = 0, notify, askConfirm, initialTab = 'code', onTabChange }) {
      const { owner, repo } = splitRepo(fullName);
      const [tab, setTab] = useState(initialTab);
      const [tick, setTick] = useState(0);
      const [detail, setDetail] = useState({ loading: true, data: null, error: null });
      const [reopen, setReopen] = useState(false);

      // The header navigation controls the active section. Keep the workspace
      // tab in sync when that navigation changes without remounting the repo.
      useEffect(() => { setTab(initialTab); }, [initialTab]);
      useEffect(() => { if (refreshKey > 0) setTick((n) => n + 1); }, [refreshKey]);

      useEffect(() => {
        let alive = true;
        setDetail({ loading: true, data: null, error: null });
        rpc('repo', { owner, repo }).then((data) => { if (alive) setDetail({ loading: false, data, error: null }); }).catch((error) => { if (alive) setDetail({ loading: false, data: null, error }); });
        return () => { alive = false; };
      }, [owner, repo, tick]);

      const info = detail.data?.repo;
      const canWrite = !!detail.data?.canWrite;
      const tabs = [
        { id: 'code', icon: 'book', label: L(lang, 'Code', '代码') },
        { id: 'issues', icon: 'issue', label: 'Issues' },
        { id: 'pulls', icon: 'pull', label: 'Pull requests' },
        { id: 'actions', icon: 'play', label: 'Actions' },
      ];
      if (detail.error) return <div className="ghc-workspace"><div className="ghc-scroll"><ErrorBox lang={lang} error={detail.error}/><div style={{ marginTop: 10 }}><button className="ghc-btn" onClick={() => setTick((n) => n + 1)}><Icon name="refresh" size={14}/>{L(lang, 'Retry', '重试')}</button></div></div></div>;
      return <section className="ghc-workspace" aria-label={fullName}>
        <div className="ghc-repo-head">
          <div className="ghc-repo-top">
            <div className="ghc-repo-avatar" aria-hidden="true">{repo.slice(0, 1).toUpperCase()}</div>
            <div className="ghc-repo-headmain">
              <div className="ghc-repo-name">{info ? <>{info.owner?.login ?? owner}<span> / </span>{info.name}</> : fullName}</div>
              {info?.description ? <p className="ghc-repo-desc" title={info.description}>{info.description}</p> : info ? <p className="ghc-repo-desc">{L(lang, 'No description provided.', '该仓库没有简介。')}</p> : null}
              {info ? <div className="ghc-stats">
                <Badge tone={info.private ? 'warn' : 'muted'}>{info.private ? <><Icon name="lock" size={11}/>{L(lang, 'Private', '私有')}</> : <><Icon name="globe" size={11}/>{L(lang, 'Public', '公开')}</>}</Badge>
                {info.archived ? <Badge tone="warn">{L(lang, 'Archived', '已归档')}</Badge> : null}
                <RepoStat icon="star">{info.stars}</RepoStat>
                <RepoStat icon="branch">{L(lang, `${info.forks} forks`, `${info.forks} 分支派生`)}</RepoStat>
                <RepoStat icon="issue">{L(lang, `${info.openIssues} open issues`, `${info.openIssues} 个开放 Issue`)}</RepoStat>
                {info.language ? <RepoStat icon="file">{info.language}</RepoStat> : null}
                <span className="ghc-muted">{info.defaultBranch}</span>
              </div> : null}
            </div>
            <div className="ghc-repo-tools">
              <button className="ghc-btn small ghost" onClick={() => { setTick((n) => n + 1); refreshStatus(true); }} disabled={detail.loading} title={L(lang, 'Refresh repository', '刷新仓库')} aria-label={L(lang, 'Refresh repository', '刷新仓库')}><Icon name="refresh" size={14}/><span>{L(lang, 'Refresh', '刷新')}</span></button>
              <ExternalLink href={info?.htmlUrl} title={L(lang, 'Open on github.com', '在 github.com 打开')}>GitHub</ExternalLink>
            </div>
          </div>
          {detail.data?.readme ? <pre className="ghc-pre ghc-readme" aria-label="README">{detail.data.readme.text || L(lang, '(README is empty)', '（README 为空）')}{detail.data.readme.truncated ? `\n\n${L(lang, '… README truncated by the local size limit.', '…… README 已按本地长度限制截断。')}` : ''}</pre> : null}
          <div className="ghc-tabs" role="tablist" aria-label={L(lang, 'Repository sections', '仓库栏目')}>
            {tabs.map((item) => <button key={item.id} type="button" role="tab" aria-selected={tab === item.id} className={`ghc-tab ${tab === item.id ? 'on' : ''}`} onClick={() => { setTab(item.id); onTabChange?.(item.id); }}><Icon name={item.icon} size={14}/>{item.label}</button>)}
          </div>
        </div>
        <div className="ghc-repo-content">
          {detail.loading && !detail.data ? <div className="ghc-scroll"><Loading lang={lang}/></div> : <>
            <div className={`ghc-readonly`} style={canWrite ? { color: 'var(--ghc-ok)' } : undefined}>
              <Icon name={canWrite ? 'shield' : 'lock'} size={13}/>
              <span>{canWrite ? L(lang, 'Writes allowed by local policy for this repository. Your token permissions and GitHub branch rules still apply.', '本地策略允许向此仓库写入；实际仍受令牌权限与 GitHub 分支保护规则限制。') : L(lang, 'Read-only: writes are disabled or this repository is not on the local allowlist.', '只读模式：写入已关闭，或此仓库不在本机写入白名单中。')}</span>
            </div>
            {tab === 'code' && detail.data ? <CodeTab owner={owner} repo={repo} lang={lang} repoData={info} refreshKey={tick}/> : null}
            {tab === 'issues' && detail.data ? <IssuesView owner={owner} repo={repo} lang={lang} canWrite={canWrite} refreshKey={tick} notify={notify}/> : null}
            {tab === 'pulls' && detail.data ? <PullsView owner={owner} repo={repo} lang={lang} canWrite={canWrite} refreshKey={tick} notify={notify} askConfirm={askConfirm} defaultBranch={info?.defaultBranch}/> : null}
            {tab === 'actions' && detail.data ? <ActionsView owner={owner} repo={repo} lang={lang} canWrite={canWrite} refreshKey={tick} notify={notify} askConfirm={askConfirm}/> : null}
          </>}
        </div>
      </section>;
    }

    function CodeTab({ owner, repo, lang, repoData, refreshKey }) {
      const [branches, setBranches] = useState({ loading: true, items: [], error: null });
      const [branch, setBranch] = useState(repoData?.defaultBranch || '');
      const [segments, setSegments] = useState([]);
      const [dir, setDir] = useState({ loading: true, items: [], error: null });
      const [selected, setSelected] = useState(null);
      const [file, setFile] = useState({ loading: false, data: null, error: null });
      const [commits, setCommits] = useState({ loading: true, items: [], error: null, hasMore: false });
      const [dirTick, setDirTick] = useState(0);
      const pathKey = segments.join('/');

      useEffect(() => {
        let alive = true;
        setBranches((b) => ({ ...b, loading: true, error: null }));
        rpc('branches', { owner, repo, perPage: 100, page: 1 }).then((res) => { if (alive) setBranches({ loading: false, items: res.items ?? [], error: null }); }).catch((error) => { if (alive) setBranches({ loading: false, items: [], error }); });
        return () => { alive = false; };
      }, [owner, repo, refreshKey]);

      useEffect(() => {
        let alive = true;
        setDir({ loading: true, items: [], error: null });
        rpc('contents', { owner, repo, path: pathKey, ref: branch }).then((res) => { if (alive) setDir({ loading: false, items: res.items ?? [], error: null }); }).catch((error) => { if (alive) setDir({ loading: false, items: [], error }); });
        return () => { alive = false; };
      }, [owner, repo, pathKey, branch, refreshKey, dirTick]);

      useEffect(() => {
        let alive = true;
        setCommits((c) => ({ ...c, loading: true, error: null }));
        rpc('commits', { owner, repo, ref: branch, ...(pathKey ? { path: pathKey } : {}), perPage: 10, page: 1 }).then((res) => { if (alive) setCommits({ loading: false, items: res.items ?? [], error: null, hasMore: !!res.hasMore }); }).catch((error) => { if (alive) setCommits({ loading: false, items: [], error, hasMore: false }); });
        return () => { alive = false; };
      }, [owner, repo, pathKey, branch, refreshKey]);

      const chooseBranch = (value) => {
        setBranch(value); setSegments([]); setSelected(null); setFile({ loading: false, data: null, error: null });
      };
      const navigateTo = (next) => {
        setSegments(next); setSelected(null); setFile({ loading: false, data: null, error: null });
      };
      const openFile = (entry) => {
        setSelected(entry.path);
        setFile({ loading: true, data: null, error: null });
        rpc('file', { owner, repo, path: entry.path, ref: branch }).then((data) => setFile({ loading: false, data, error: null })).catch((error) => setFile({ loading: false, data: null, error }));
      };
      const branchNames = branches.items.map((b) => b.name);
      if (branch && !branchNames.includes(branch)) branchNames.unshift(branch);
      const dirLabel = pathKey || L(lang, 'Repository root', '仓库根目录');

      return <div className="ghc-scroll">
        <div className="ghc-code-top">
          <div className="ghc-breadcrumbs" aria-label={L(lang, 'Current path', '当前路径')}>
            <button type="button" className={`ghc-crumb ${segments.length === 0 ? 'current' : ''}`} onClick={() => navigateTo([])} disabled={segments.length === 0}>{repo}</button>
            {segments.map((seg, i) => <Fragment key={`${i}-${seg}`}><Icon name="chevron" size={12} style={{ color: 'var(--ghc-text3)', flex: 'none' }}/><button type="button" className={`ghc-crumb ${i === segments.length - 1 ? 'current' : ''}`} onClick={() => navigateTo(segments.slice(0, i + 1))} disabled={i === segments.length - 1}>{seg}</button></Fragment>)}
          </div>
          <label className="ghc-rowflex" style={{ gap: 5 }}>
            <span className="ghc-hint"><Icon name="branch" size={12} style={{ verticalAlign: -2 }}/></span>
            <select className="ghc-select" style={{ width: 'auto', maxWidth: 230 }} value={branch} onChange={(e) => chooseBranch(e.target.value)} aria-label={L(lang, 'Branch', '分支')} disabled={branches.loading && branches.items.length === 0}>
              {branchNames.length === 0 ? <option value={branch}>{branch || L(lang, 'No branch', '无分支')}</option> : branchNames.map((name) => <option key={name} value={name}>{name}</option>)}
            </select>
          </label>
          <button className="ghc-btn small" onClick={() => { setDirTick((n) => n + 1); if (selected) { const entry = { path: selected }; setSelected(selected); setFile((f) => ({ ...f, loading: true, error: null })); rpc('file', { owner, repo, path: selected, ref: branch }).then((data) => setFile({ loading: false, data, error: null })).catch((error) => setFile({ loading: false, data: null, error })); } }} title={L(lang, 'Refresh files', '刷新文件')}><Icon name="refresh" size={12}/>{L(lang, 'Refresh', '刷新')}</button>
        </div>
        {branches.error ? <div className="ghc-warnbox" style={{ marginBottom: 9 }}>{L(lang, 'Branches could not be loaded. Showing the default branch only. ', '分支列表加载失败，当前仅显示默认分支。')}<button className="ghc-btn link" onClick={() => setDirTick((n) => n + 1)}>{L(lang, 'Retry', '重试')}</button></div> : null}
        {branches.items.length >= 100 ? <div className="ghc-hint" style={{ marginBottom: 8 }}>{L(lang, 'Showing the first 100 branches. Use the Agent tool github_repo for more pages.', '仅显示前 100 个分支；更多分页可通过 Agent 工具 github_repo 获取。')}</div> : null}
        {selected ? <div style={{ marginBottom: 16 }}>
          <div className="ghc-section-head" style={{ marginTop: 0 }}>
            <h4><Icon name="file" size={14} style={{ verticalAlign: -2, marginRight: 6 }}/><span className="ghc-mono" style={{ fontSize: 13 }}>{selected}</span></h4>
            <div className="ghc-rowflex">
              <Badge tone="muted">{L(lang, 'Plain text view', '纯文本视图')}</Badge>
              <button className="ghc-btn small" onClick={() => { setSelected(null); setFile({ loading: false, data: null, error: null }); }}>{L(lang, 'Back to directory', '返回目录')}</button>
            </div>
          </div>
          {file.loading ? <Loading lang={lang}/> : file.error ? <ErrorBox lang={lang} error={file.error}/> : file.data ? <>
            <div className="ghc-hint" style={{ marginBottom: 7 }}>{file.data.path} · {fmtBytes(file.data.size)}{file.data.sha ? ` · ${shortSha(file.data.sha)}` : ''}</div>
            {file.data.isBinary ? <Empty icon="file" title={L(lang, 'Binary file', '二进制文件')}>{L(lang, 'This file cannot be shown as text. Open it on GitHub to preview or download it.', '此文件无法以文本显示，请前往 GitHub 预览或下载。')}</Empty> : file.data.text == null ? <div className="ghc-warnbox">{L(lang, 'This file is too large or its text is unavailable from the GitHub contents API. Open it on GitHub to read the full content.', '文件较大，或 GitHub contents API 未返回文本内容。请在 GitHub 上打开以查看完整内容。')}</div> : <>
              {file.data.truncated ? <div className="ghc-warnbox" style={{ marginBottom: 8 }}>{L(lang, 'Preview truncated at the local size limit; the full file is not loaded.', '预览已按本地长度限制截断，未加载完整文件。')}</div> : null}
              <pre className="ghc-pre" style={{ maxHeight: 520, overflow: 'auto', whiteSpace: 'pre' }} tabIndex={0} aria-label={selected}>{file.data.text || L(lang, '(empty file)', '（空文件）')}</pre>
            </>}
          </> : null}
        </div> : <div style={{ marginBottom: 16 }}>
          <div className="ghc-section-head" style={{ marginTop: 0 }}><h4><Icon name="folder" size={14} style={{ verticalAlign: -2, marginRight: 6 }}/>{dirLabel}</h4>{dir.items.length > 0 ? <span className="ghc-hint">{L(lang, `${dir.items.length} items`, `${dir.items.length} 项`)}</span> : null}</div>
          {dir.loading ? <Loading lang={lang}/> : dir.error ? <ErrorBox lang={lang} error={dir.error}/> : dir.items.length === 0 ? <Empty icon="folder" title={L(lang, 'This directory is empty', '此目录为空')}>{L(lang, 'There are no files or subdirectories at this path on the selected branch.', '所选分支的这个路径下没有文件或子目录。')}</Empty> : <div className="ghc-tree" role="list">
            {dir.items.map((entry) => (entry.type === 'dir' || entry.type === 'file') ? <button type="button" role="listitem" key={entry.path} className={`ghc-tree-row ${entry.type === 'dir' ? 'dir' : ''}`} onClick={() => entry.type === 'dir' ? navigateTo([...segments, entry.name]) : openFile(entry)}>
              <Icon name={entry.type === 'dir' ? 'folder' : 'file'} size={15}/><span className="ghc-tree-name">{entry.name}</span>{entry.type === 'file' ? <span className="ghc-tree-size">{fmtBytes(entry.size)}</span> : <span className="ghc-tree-size">{L(lang, 'folder', '目录')}</span>}
            </button> : <div role="listitem" key={entry.path} className="ghc-tree-row" style={{ cursor: 'default', opacity: .65 }}><Icon name="file" size={15}/><span className="ghc-tree-name">{entry.name}</span><span className="ghc-tree-size">{entry.type}</span></div>)}
          </div>}
          <div className="ghc-hint">{L(lang, 'Viewing: ', '当前查看：')}<span className="ghc-mono">{branch || repoData?.defaultBranch}</span>{L(lang, '. GitHub symlinks and submodules are listed but not expanded here.', '。符号链接与子模块会列出，但不会在此展开。')}</div>
        </div>}
        <div className="ghc-section-head"><h4><Icon name="commit" size={14} style={{ verticalAlign: -2, marginRight: 6 }}/>{L(lang, 'Recent commits', '最近提交')}</h4><span className="ghc-hint">{L(lang, 'Showing up to 10', '最多 10 条')}</span></div>
        {commits.loading ? <Loading lang={lang}/> : commits.error ? <ErrorBox lang={lang} error={commits.error}/> : commits.items.length === 0 ? <div className="ghc-hint">{L(lang, 'No commits were returned for this path.', '此路径没有返回提交记录。')}</div> : <div>{commits.items.map((c) => <div className="ghc-commit" key={c.sha}>
          <span className="ghc-label-chip ghc-mono" style={{ marginTop: 1 }}>{shortSha(c.sha)}</span>
          <div className="ghc-commit-main"><div className="ghc-commit-title">{c.title || L(lang, '(no commit message)', '（无提交说明）')}</div><div className="ghc-commit-meta"><span>{c.authorLogin || c.authorName || L(lang, 'Unknown author', '未知作者')}</span><span>{fmtDate(c.date, lang, true)}</span>{c.htmlUrl ? <ExternalLink href={c.htmlUrl} className="ghc-btn link" title={L(lang, 'View commit on GitHub', '在 GitHub 查看提交')}>{L(lang, 'View', '查看')}</ExternalLink> : null}</div></div>
        </div>)}</div>}
        {commits.hasMore ? <div className="ghc-hint" style={{ marginTop: 6 }}>{L(lang, 'More commits are available through the Agent tool github_repo (action commits).', '更多提交记录可通过 Agent 工具 github_repo 的 commits 操作分页读取。')}</div> : null}
      </div>;
    }

    function CommentCard({ lang, item }) {
      return <article className="ghc-comment">
        <div className="ghc-comment-head">
          <Avatar user={item.user} size={20}/>
          <b style={{ color: 'var(--ghc-text)' }}>{item.user?.login || L(lang, 'unknown', '未知用户')}</b>
          <span>{fmtDate(item.createdAt, lang, true)}</span>
          {item.authorAssociation ? <span className="ghc-label-chip">{item.authorAssociation}</span> : null}
          <span style={{ marginLeft: 'auto' }}><ExternalLink href={item.htmlUrl} className="ghc-btn link" title={L(lang, 'Open on GitHub', '在 GitHub 打开')}>{L(lang, 'View', '查看')}</ExternalLink></span>
        </div>
        <div className="ghc-comment-body">{item.body || <span className="ghc-faint">{L(lang, '(empty comment)', '（空评论）')}</span>}{item.bodyTruncated ? `\n\n${L(lang, '… truncated by the local size limit', '…… 已按本地长度限制截断')}` : ''}</div>
      </article>;
    }
    function FilterSelect({ lang, value, onChange, options, label }) {
      return <select className="ghc-select" value={value} onChange={(e) => onChange(e.target.value)} aria-label={label} style={{ width: 'auto' }}>
        {options.map((o) => <option key={o.value} value={o.value}>{L(lang, o.en, o.zh)}</option>)}
      </select>;
    }
    const STATE_OPTIONS = [{ value: 'open', en: 'Open', zh: '开放' }, { value: 'closed', en: 'Closed', zh: '已关闭' }, { value: 'all', en: 'All', zh: '全部' }];
    const RUN_STATUS_OPTIONS = [
      { value: '', en: 'All statuses', zh: '全部状态' },
      { value: 'in_progress', en: 'In progress', zh: '进行中' },
      { value: 'queued', en: 'Queued', zh: '排队中' },
      { value: 'completed', en: 'Completed', zh: '已完成' },
      { value: 'success', en: 'Success', zh: '成功' },
      { value: 'failure', en: 'Failure', zh: '失败' },
      { value: 'cancelled', en: 'Cancelled', zh: '已取消' },
      { value: 'skipped', en: 'Skipped', zh: '已跳过' },
      { value: 'timed_out', en: 'Timed out', zh: '超时' },
      { value: 'action_required', en: 'Action required', zh: '需要处理' },
    ];
    const Pager = ({ lang, page, hasMore, loading, onPage }) => <div className="ghc-pager">
      <button className="ghc-btn small" onClick={() => onPage(page - 1)} disabled={page <= 1 || loading} aria-label={L(lang, 'Previous page', '上一页')}>‹</button>
      <span>{L(lang, `Page ${page}`, `第 ${page} 页`)}</span>
      <button className="ghc-btn small" onClick={() => onPage(page + 1)} disabled={!hasMore || loading} aria-label={L(lang, 'Next page', '下一页')}>›</button>
    </div>;
    const ReadOnlyHint = ({ lang }) => <div className="ghc-info" style={{ marginTop: 12 }}><Icon name="lock" size={13} style={{ verticalAlign: -2, marginRight: 5 }}/>{L(lang, 'Writing is turned off for this repository. To comment or edit, enable writes and add the exact owner/repository to the allowlist in Connection & settings.', '此仓库当前为只读。如需评论或编辑，请在「连接与设置」中开启写入，并把精确的 owner/repository 加入白名单。')}</div>;
    const WriteError = ({ lang, error }) => error ? <div style={{ marginBottom: 10 }}><ErrorBox lang={lang} error={error}/></div> : null;

    function IssuesView({ owner, repo, lang, canWrite, refreshKey, notify }) {
      const [stateFilter, setStateFilter] = useState('open');
      const [page, setPage] = useState(1);
      const [listTick, setListTick] = useState(0);
      const [list, setList] = useState({ loading: true, items: [], page: 1, hasMore: false, error: null, loaded: false });
      const [selected, setSelected] = useState(null);
      const [mode, setMode] = useState('view');
      const [detailTick, setDetailTick] = useState(0);
      const [detail, setDetail] = useState({ loading: false, data: null, error: null });
      const [submitting, setSubmitting] = useState(false);
      const [writeError, setWriteError] = useState(null);
      const [commentOpen, setCommentOpen] = useState(false);
      const [commentBody, setCommentBody] = useState('');
      const [editOpen, setEditOpen] = useState(false);
      const [edit, setEdit] = useState({ title: '', body: '', state: 'open', stateReason: '', labels: '', assignees: '' });
      const [draft, setDraft] = useState({ title: '', body: '', labels: '', assignees: '' });

      useEffect(() => {
        let alive = true;
        setList((l) => ({ ...l, loading: true, error: null }));
        rpc('listIssues', { owner, repo, state: stateFilter, page }).then((res) => {
          if (!alive) return;
          setList({ loading: false, items: res.items ?? [], page: res.page ?? page, hasMore: !!res.hasMore, error: null, loaded: true });
        }).catch((error) => { if (alive) setList((l) => ({ ...l, loading: false, error, loaded: true })); });
        return () => { alive = false; };
      }, [owner, repo, stateFilter, page, listTick, refreshKey]);

      useEffect(() => {
        if (selected == null && mode === 'view' && list.loaded && !list.error && list.items.length > 0) setSelected(list.items[0].number);
      }, [selected, mode, list.loaded, list.error, list.items]);

      useEffect(() => {
        if (selected == null) { setDetail({ loading: false, data: null, error: null }); return undefined; }
        let alive = true;
        setDetail({ loading: true, data: null, error: null });
        rpc('getIssue', { owner, repo, number: selected }).then((data) => { if (alive) setDetail({ loading: false, data, error: null }); }).catch((error) => { if (alive) setDetail({ loading: false, data: null, error }); });
        return () => { alive = false; };
      }, [owner, repo, selected, detailTick, refreshKey]);

      const reloadAll = () => { setListTick((n) => n + 1); setDetailTick((n) => n + 1); };
      const selectIssue = (number) => { setSelected(number); setMode('view'); setWriteError(null); setCommentOpen(false); setEditOpen(false); };
      const changeFilter = (value) => { setStateFilter(value); setPage(1); setSelected(null); setMode('view'); setDetail({ loading: false, data: null, error: null }); setWriteError(null); };
      const changePage = (value) => { setPage(value); setSelected(null); setMode('view'); setWriteError(null); };
      const startNew = () => { setDraft({ title: '', body: '', labels: '', assignees: '' }); setWriteError(null); setMode('new'); setCommentOpen(false); setEditOpen(false); };
      const cancelNew = () => { setMode('view'); setWriteError(null); };
      const submitNew = async (event) => {
        event.preventDefault();
        if (!draft.title.trim()) { setWriteError({ code: 'validation_ui', message: L(lang, 'Title is required.', '标题为必填项。') }); return; }
        setSubmitting(true); setWriteError(null);
        try {
          const res = await rpc('createIssue', { owner, repo, title: draft.title, body: draft.body, labels: splitList(draft.labels), assignees: splitList(draft.assignees) });
          const number = res.issue?.number;
          setListTick((n) => n + 1);
          if (number != null) { setSelected(number); setMode('view'); setDetailTick((n) => n + 1); notify?.(L(lang, `Issue #${number} created.`, `已创建 Issue #${number}。`), 'ok'); }
          else { setMode('view'); notify?.(L(lang, 'Issue created.', 'Issue 已创建。'), 'ok'); }
        } catch (error) { setWriteError(error); } finally { setSubmitting(false); }
      };
      const startEdit = () => {
        if (!detail.data?.issue) return;
        const issue = detail.data.issue;
        setEdit({ title: issue.title ?? '', body: issue.body ?? '', state: issue.state ?? 'open', stateReason: '', labels: (issue.labels ?? []).map((l) => l.name).join(', '), assignees: (issue.assignees ?? []).map((a) => a.login).join(', ') });
        setWriteError(null); setEditOpen(true); setCommentOpen(false);
      };
      const submitEdit = async (event) => {
        event.preventDefault();
        if (!edit.title.trim()) { setWriteError({ code: 'validation_ui', message: L(lang, 'Title is required.', '标题为必填项。') }); return; }
        setSubmitting(true); setWriteError(null);
        try {
          const payload = { owner, repo, number: selected, title: edit.title, body: edit.body, state: edit.state, labels: splitList(edit.labels), assignees: splitList(edit.assignees) };
          if (edit.stateReason) payload.stateReason = edit.stateReason;
          await rpc('updateIssue', payload);
          setEditOpen(false); setDetailTick((n) => n + 1); setListTick((n) => n + 1);
          notify?.(L(lang, `Issue #${selected} updated.`, `已更新 Issue #${selected}。`), 'ok');
        } catch (error) { setWriteError(error); } finally { setSubmitting(false); }
      };
      const submitComment = async (event) => {
        event.preventDefault();
        if (!commentBody.trim()) { setWriteError({ code: 'validation_ui', message: L(lang, 'Write a comment first.', '请先填写评论内容。') }); return; }
        setSubmitting(true); setWriteError(null);
        try {
          await rpc('commentIssue', { owner, repo, number: selected, body: commentBody });
          setCommentBody(''); setCommentOpen(false); setDetailTick((n) => n + 1); setListTick((n) => n + 1);
          notify?.(L(lang, 'Comment posted.', '评论已发布。'), 'ok');
        } catch (error) { setWriteError(error); } finally { setSubmitting(false); }
      };

      const issue = detail.data?.issue;
      const comments = detail.data?.comments ?? [];
      return <div className="ghc-split">
        <section className="ghc-list-pane" aria-label={L(lang, 'Issues', 'Issue 列表')}>
          <div className="ghc-pane-head">
            <FilterSelect lang={lang} value={stateFilter} onChange={changeFilter} options={STATE_OPTIONS} label={L(lang, 'Filter issues by state', '按状态筛选 Issue')}/>
            <button className="ghc-btn small" onClick={reloadAll} disabled={list.loading} title={L(lang, 'Refresh issues', '刷新 Issue')} aria-label={L(lang, 'Refresh issues', '刷新 Issue')}><Icon name="refresh" size={13}/></button>
            <button className="ghc-btn small primary" onClick={startNew} disabled={!canWrite || submitting} title={canWrite ? L(lang, 'New issue', '新建 Issue') : L(lang, 'Writes are disabled for this repository', '此仓库写入已关闭')}><Icon name="plus" size={13}/>{L(lang, 'New issue', '新建 Issue')}</button>
          </div>
          <div className="ghc-list" role="list" aria-busy={list.loading}>
            {list.loading && list.items.length === 0 ? <Loading lang={lang}/> : null}
            {list.error && list.items.length === 0 ? <div style={{ padding: 6 }}><ErrorBox lang={lang} error={list.error}/><div style={{ marginTop: 8 }}><button className="ghc-btn small" onClick={() => setListTick((n) => n + 1)}><Icon name="refresh" size={12}/>{L(lang, 'Retry', '重试')}</button></div></div> : null}
            {!list.loading && !list.error && list.items.length === 0 ? <Empty icon="issue" title={L(lang, 'No issues here', '这里没有 Issue')}>{stateFilter === 'open' ? L(lang, 'No open issues on this page. Try the Closed or All filter, or refresh.', '此页没有开放的 Issue，可切换到「已关闭」或「全部」，或刷新重试。') : L(lang, 'Nothing matches this filter on this page.', '此页没有符合当前筛选条件的 Issue。')}</Empty> : null}
            {list.items.map((item) => <button type="button" role="listitem" key={item.number} className={`ghc-row ${selected === item.number && mode !== 'new' ? 'on' : ''}`} onClick={() => selectIssue(item.number)}>
              <div className="ghc-row-title"><span className="ghc-faint" style={{ fontWeight: 500 }}>#{item.number}</span> {item.title}</div>
              <div className="ghc-row-meta"><Badge tone={item.state === 'open' ? 'ok' : 'purple'}>{item.state === 'open' ? L(lang, 'Open', '开放') : L(lang, 'Closed', '已关闭')}</Badge><span>{item.user?.login || L(lang, 'unknown', '未知')}</span><span>·</span><span>{fmtDate(item.updatedAt, lang)}</span>{item.comments > 0 ? <><span>·</span><span><Icon name="comment" size={11} style={{ verticalAlign: -1 }}/> {item.comments}</span></> : null}</div>
              <Labels labels={item.labels}/>
            </button>)}
            {list.loading && list.items.length > 0 ? <div className="ghc-loading" role="status"><Spinner/>{L(lang, 'Refreshing…', '正在刷新…')}</div> : null}
          </div>
          <Pager lang={lang} page={page} hasMore={list.hasMore} loading={list.loading} onPage={changePage}/>
        </section>
        <section className="ghc-detail-pane" aria-label={L(lang, 'Issue details', 'Issue 详情')}>
          {mode === 'new' ? <form className="ghc-form" onSubmit={submitNew}>
            <div className="ghc-detail-head"><h3>{L(lang, 'New issue', '新建 Issue')}</h3><button type="button" className="ghc-btn ghost small" onClick={cancelNew}><Icon name="close" size={13}/></button></div>
            <div className="ghc-hint">{L(lang, 'Creates an issue in ', '将在以下仓库创建一个 Issue：')}<span className="ghc-mono">{owner}/{repo}</span></div>
            <WriteError lang={lang} error={writeError}/>
            <label className="ghc-field"><span>{L(lang, 'Title *', '标题 *')}</span><input className="ghc-input" value={draft.title} onChange={(e) => setDraft({ ...draft, title: e.target.value })} maxLength={256} placeholder={L(lang, 'Short, specific summary', '简明具体的标题')} autoFocus autoComplete="off"/></label>
            <label className="ghc-field"><span>{L(lang, 'Description', '描述')}</span><textarea className="ghc-textarea" rows={8} value={draft.body} onChange={(e) => setDraft({ ...draft, body: e.target.value })} maxLength={65536} placeholder={L(lang, 'Markdown is stored as plain text. Be accurate and avoid pasting secrets.', 'Markdown 以纯文本编辑；请准确描述，勿粘贴密钥。')}/></label>
            <div className="ghc-form-row">
              <label className="ghc-field"><span>{L(lang, 'Labels (comma-separated)', '标签（逗号分隔）')}</span><input className="ghc-input" value={draft.labels} onChange={(e) => setDraft({ ...draft, labels: e.target.value })} maxLength={800} placeholder="bug, triage" autoComplete="off"/></label>
              <label className="ghc-field"><span>{L(lang, 'Assignees (GitHub logins)', '指派给（GitHub 用户名）')}</span><input className="ghc-input" value={draft.assignees} onChange={(e) => setDraft({ ...draft, assignees: e.target.value })} maxLength={500} placeholder="octocat" autoComplete="off"/></label>
            </div>
            <div className="ghc-hint">{L(lang, 'This sends a write request to GitHub. Labels and assignees must already be valid for the repository; users receiving notifications may see the new issue.', '这会向 GitHub 发送写入请求；标签与指派对象必须已存在于该仓库，相关用户可能会收到通知。')}</div>
            <div className="ghc-form-actions"><button type="button" className="ghc-btn" onClick={cancelNew} disabled={submitting}>{L(lang, 'Cancel', '取消')}</button><button type="submit" className="ghc-btn primary" disabled={submitting || !canWrite}>{submitting ? <Spinner/> : <Icon name="plus" size={14}/>}{L(lang, 'Create issue', '创建 Issue')}</button></div>
          </form> : null}
          {mode === 'view' && selected == null && !detail.loading ? <Empty icon="issue" title={L(lang, 'Select an issue', '选择一个 Issue')}>{L(lang, 'Choose an issue from the list to read its description and comments.', '从列表中选择 Issue，查看它的描述与评论。')}</Empty> : null}
          {mode === 'view' && selected != null && detail.loading && !issue ? <Loading lang={lang} label={L(lang, 'Loading issue…', '正在加载 Issue…')}/> : null}
          {mode === 'view' && detail.error ? <div><ErrorBox lang={lang} error={detail.error}/><div style={{ marginTop: 8 }}><button className="ghc-btn small" onClick={() => setDetailTick((n) => n + 1)}><Icon name="refresh" size={12}/>{L(lang, 'Retry', '重试')}</button></div></div> : null}
          {mode === 'view' && issue ? <>
            <div className="ghc-detail-head"><h3>#{issue.number} · {issue.title}</h3><ExternalLink href={issue.htmlUrl} title={L(lang, 'Open on GitHub', '在 GitHub 打开')}>{L(lang, 'GitHub', 'GitHub')}</ExternalLink></div>
            <div className="ghc-detail-sub"><Badge tone={issue.state === 'open' ? 'ok' : 'purple'}>{issue.state === 'open' ? L(lang, 'Open', '开放') : L(lang, 'Closed', '已关闭')}</Badge><Avatar user={issue.user} size={20}/><b>{issue.user?.login || L(lang, 'unknown', '未知用户')}</b><span>{L(lang, 'opened', '创建于')} {fmtDate(issue.createdAt, lang, true)}</span>{issue.stateReason ? <span className="ghc-label-chip">{issue.stateReason}</span> : null}<Labels labels={issue.labels}/></div>
            {detail.loading ? <div className="ghc-loading" role="status"><Spinner/>{L(lang, 'Refreshing…', '正在刷新…')}</div> : null}
            <div className="ghc-bodytext">{issue.body || <span className="ghc-faint">{L(lang, '(No description provided.)', '（没有描述。）')}</span>}{issue.bodyTruncated ? `\n\n${L(lang, '… description truncated by the local size limit', '…… 描述已按本地长度限制截断')}` : ''}</div>
            <div className="ghc-detail-actions">
              <button className="ghc-btn small" onClick={startEdit} disabled={!canWrite || submitting} title={canWrite ? undefined : L(lang, 'Writes are disabled for this repository', '此仓库写入已关闭')}><Icon name="file" size={13}/>{L(lang, 'Edit issue', '编辑 Issue')}</button>
              <button className="ghc-btn small primary" onClick={() => { setCommentOpen((v) => !v); setEditOpen(false); setWriteError(null); }} disabled={!canWrite || submitting} title={canWrite ? undefined : L(lang, 'Writes are disabled for this repository', '此仓库写入已关闭')}><Icon name="comment" size={13}/>{L(lang, 'Comment', '发表评论')}</button>
              {issue.assignees?.length ? <span className="ghc-hint">{L(lang, 'Assigned to ', '指派给 ')}{issue.assignees.map((a) => a.login).join(', ')}</span> : null}
            </div>
            {!canWrite ? <ReadOnlyHint lang={lang}/> : null}
            {writeError ? <div style={{ marginTop: 10 }}><ErrorBox lang={lang} error={writeError}/></div> : null}
            {editOpen && canWrite ? <form className="ghc-card soft ghc-form" onSubmit={submitEdit} style={{ marginTop: 12 }}>
              <div className="ghc-between"><strong>{L(lang, 'Edit issue', '编辑 Issue')}</strong><button type="button" className="ghc-btn ghost small" onClick={() => { setEditOpen(false); setWriteError(null); }}><Icon name="close" size={12}/></button></div>
              <label className="ghc-field"><span>{L(lang, 'Title *', '标题 *')}</span><input className="ghc-input" value={edit.title} onChange={(e) => setEdit({ ...edit, title: e.target.value })} maxLength={256} autoFocus/></label>
              <label className="ghc-field"><span>{L(lang, 'Description', '描述')}</span><textarea className="ghc-textarea" rows={7} value={edit.body} onChange={(e) => setEdit({ ...edit, body: e.target.value })} maxLength={65536}/></label>
              <div className="ghc-form-row">
                <label className="ghc-field"><span>{L(lang, 'State', '状态')}</span><select className="ghc-select" value={edit.state} onChange={(e) => setEdit({ ...edit, state: e.target.value, stateReason: e.target.value === 'open' ? '' : edit.stateReason })}><option value="open">{L(lang, 'Open', '开放')}</option><option value="closed">{L(lang, 'Closed', '已关闭')}</option></select></label>
                <label className="ghc-field"><span>{L(lang, 'State reason (optional)', '状态原因（可选）')}</span><select className="ghc-select" value={edit.stateReason} onChange={(e) => setEdit({ ...edit, stateReason: e.target.value })} disabled={edit.state !== 'closed'}><option value="">{L(lang, 'Not specified', '不指定')}</option><option value="completed">{L(lang, 'Completed', '已完成')}</option><option value="not_planned">{L(lang, 'Not planned', '不计划处理')}</option><option value="reopened">{L(lang, 'Reopened', '重新打开')}</option></select></label>
              </div>
              <div className="ghc-form-row">
                <label className="ghc-field"><span>{L(lang, 'Labels', '标签')}</span><input className="ghc-input" value={edit.labels} onChange={(e) => setEdit({ ...edit, labels: e.target.value })} placeholder={L(lang, 'comma-separated', '逗号分隔')}/></label>
                <label className="ghc-field"><span>{L(lang, 'Assignees', '指派给')}</span><input className="ghc-input" value={edit.assignees} onChange={(e) => setEdit({ ...edit, assignees: e.target.value })} placeholder={L(lang, 'GitHub logins', 'GitHub 用户名')}/></label>
              </div>
              <div className="ghc-hint">{L(lang, 'Submitting sends these fields to GitHub and may notify people. The whole labels/assignees list replaces the current one.', '提交后会将这些字段写入 GitHub，并可能通知相关人员；标签与指派列表会按当前输入整体替换。')}</div>
              <div className="ghc-form-actions"><button type="button" className="ghc-btn" onClick={() => { setEditOpen(false); setWriteError(null); }} disabled={submitting}>{L(lang, 'Cancel', '取消')}</button><button type="submit" className="ghc-btn primary" disabled={submitting}>{submitting ? <Spinner/> : <Icon name="check" size={14}/>}{L(lang, 'Save changes', '保存修改')}</button></div>
            </form> : null}
            {commentOpen && canWrite ? <form className="ghc-card soft ghc-form" onSubmit={submitComment} style={{ marginTop: 12 }}>
              <label className="ghc-field"><span>{L(lang, 'New comment', '新评论')}</span><textarea className="ghc-textarea" rows={4} value={commentBody} onChange={(e) => setCommentBody(e.target.value)} maxLength={65536} placeholder={L(lang, 'Write a clear, respectful comment…', '写下清晰、友善的评论…')} autoFocus/></label>
              <div className="ghc-hint">{L(lang, 'Posting publishes this comment on GitHub immediately.', '发布后，评论会立即公开到此 GitHub Issue 上。')}</div>
              <div className="ghc-form-actions"><button type="button" className="ghc-btn" onClick={() => { setCommentOpen(false); setWriteError(null); }} disabled={submitting}>{L(lang, 'Cancel', '取消')}</button><button type="submit" className="ghc-btn primary" disabled={submitting}>{submitting ? <Spinner/> : <Icon name="comment" size={13}/>}{L(lang, 'Post comment', '发布评论')}</button></div>
            </form> : null}
            <hr className="ghc-divider"/>
            <div className="ghc-section-head" style={{ marginTop: 0 }}><h4><Icon name="comment" size={14} style={{ verticalAlign: -2, marginRight: 6 }}/>{L(lang, `Comments (${comments.length})`, `评论（${comments.length}）`)}</h4>{detail.data?.commentsHasMore ? <span className="ghc-hint">{L(lang, 'First 100 shown', '仅显示前 100 条')}</span> : null}</div>
            {comments.length === 0 ? <div className="ghc-hint">{L(lang, 'No comments yet.', '还没有评论。')}</div> : comments.map((item) => <CommentCard key={item.id} lang={lang} item={item}/>)}
            {detail.data?.commentsHasMore ? <div className="ghc-hint">{L(lang, 'More comments exist on GitHub; this view shows the first 100.', 'GitHub 上还有更多评论；此视图仅显示前 100 条。')}</div> : null}
          </> : null}
        </section>
      </div>;
    }

    function PullsView({ owner, repo, lang, canWrite, refreshKey, notify, askConfirm, defaultBranch }) {
      const [stateFilter, setStateFilter] = useState('open');
      const [page, setPage] = useState(1);
      const [listTick, setListTick] = useState(0);
      const [list, setList] = useState({ loading: true, items: [], page: 1, hasMore: false, error: null, loaded: false });
      const [selected, setSelected] = useState(null);
      const [mode, setMode] = useState('view');
      const [detailTick, setDetailTick] = useState(0);
      const [detail, setDetail] = useState({ loading: false, data: null, error: null });
      const [subtab, setSubtab] = useState('overview');
      const [filesPage, setFilesPage] = useState(1);
      const [files, setFiles] = useState({ loading: false, items: [], page: 1, hasMore: false, error: null });
      const [commitData, setCommitData] = useState({ loading: false, items: [], hasMore: false, error: null });
      const [extras, setExtras] = useState({ loading: false, reviews: [], comments: [], reviewsHasMore: false, commentsHasMore: false, error: null });
      const [draft, setDraft] = useState({ title: '', body: '', head: '', base: defaultBranch || '', draft: false });
      const [writeError, setWriteError] = useState(null);
      const [submitting, setSubmitting] = useState(false);
      const [commentBody, setCommentBody] = useState('');
      const [commentError, setCommentError] = useState(null);
      const [reviewEvent, setReviewEvent] = useState('COMMENT');
      const [reviewBody, setReviewBody] = useState('');
      const [reviewError, setReviewError] = useState(null);
      const [mergeMethod, setMergeMethod] = useState('merge');
      const [commitTitle, setCommitTitle] = useState('');
      const [mergeBusy, setMergeBusy] = useState(false);
      const [mergeError, setMergeError] = useState(null);
      const [mergeInfo, setMergeInfo] = useState(null);

      useEffect(() => {
        let alive = true;
        setList((l) => ({ ...l, loading: true, error: null }));
        rpc('listPulls', { owner, repo, state: stateFilter, page }).then((res) => {
          if (!alive) return;
          setList({ loading: false, items: res.items ?? [], page: res.page ?? page, hasMore: !!res.hasMore, error: null, loaded: true });
        }).catch((error) => { if (alive) setList((l) => ({ ...l, loading: false, error, loaded: true })); });
        return () => { alive = false; };
      }, [owner, repo, stateFilter, page, listTick, refreshKey]);

      useEffect(() => {
        if (selected == null && mode === 'view' && list.loaded && !list.error && list.items.length > 0) setSelected(list.items[0].number);
      }, [selected, mode, list.loaded, list.error, list.items]);

      useEffect(() => {
        if (selected == null) { setDetail({ loading: false, data: null, error: null }); return undefined; }
        let alive = true;
        setDetail({ loading: true, data: null, error: null });
        rpc('getPull', { owner, repo, number: selected }).then((data) => { if (alive) setDetail({ loading: false, data, error: null }); }).catch((error) => { if (alive) setDetail({ loading: false, data: null, error }); });
        return () => { alive = false; };
      }, [owner, repo, selected, detailTick, refreshKey]);

      useEffect(() => {
        if (subtab !== 'files' || selected == null || mode === 'new') return undefined;
        let alive = true;
        setFiles((f) => ({ ...f, loading: true, error: null }));
        rpc('pullFiles', { owner, repo, number: selected, page: filesPage, perPage: 30 }).then((res) => { if (alive) setFiles({ loading: false, items: res.items ?? [], page: res.page ?? filesPage, hasMore: !!res.hasMore, error: null }); }).catch((error) => { if (alive) setFiles((f) => ({ ...f, loading: false, error })); });
        return () => { alive = false; };
      }, [owner, repo, selected, subtab, filesPage, detailTick, refreshKey]);

      useEffect(() => {
        if (subtab !== 'commits' || selected == null || mode === 'new') return undefined;
        let alive = true;
        setCommitData((c) => ({ ...c, loading: true, error: null }));
        rpc('pullCommits', { owner, repo, number: selected, perPage: 50, page: 1 }).then((res) => { if (alive) setCommitData({ loading: false, items: res.items ?? [], hasMore: !!res.hasMore, error: null }); }).catch((error) => { if (alive) setCommitData((c) => ({ ...c, loading: false, error })); });
        return () => { alive = false; };
      }, [owner, repo, selected, subtab, detailTick, refreshKey]);

      useEffect(() => {
        if (subtab !== 'reviews' || selected == null || mode === 'new') return undefined;
        let alive = true;
        setExtras((e) => ({ ...e, loading: true, error: null }));
        Promise.all([
          rpc('pullReviews', { owner, repo, number: selected, perPage: 100, page: 1 }),
          rpc('pullComments', { owner, repo, number: selected, perPage: 100, page: 1 }),
        ]).then(([reviews, comments]) => {
          if (alive) setExtras({ loading: false, reviews: reviews.items ?? [], comments: comments.items ?? [], reviewsHasMore: !!reviews.hasMore, commentsHasMore: !!comments.hasMore, error: null });
        }).catch((error) => { if (alive) setExtras((e) => ({ ...e, loading: false, error })); });
        return () => { alive = false; };
      }, [owner, repo, selected, subtab, detailTick, refreshKey]);

      const resetExtras = () => {
        setFiles({ loading: false, items: [], page: 1, hasMore: false, error: null }); setFilesPage(1);
        setCommitData({ loading: false, items: [], hasMore: false, error: null });
        setExtras({ loading: false, reviews: [], comments: [], reviewsHasMore: false, commentsHasMore: false, error: null });
      };
      const selectPull = (number) => {
        setSelected(number); setMode('view'); setSubtab('overview'); resetExtras(); setWriteError(null); setMergeError(null); setMergeInfo(null); setCommentError(null); setReviewError(null);
      };
      const changeFilter = (value) => { setStateFilter(value); setPage(1); setSelected(null); setMode('view'); setDetail({ loading: false, data: null, error: null }); setSubtab('overview'); resetExtras(); setWriteError(null); };
      const changePage = (value) => { setPage(value); setSelected(null); setMode('view'); setDetail({ loading: false, data: null, error: null }); setSubtab('overview'); resetExtras(); };
      const reloadAll = () => { setListTick((n) => n + 1); setDetailTick((n) => n + 1); };
      const startNew = () => {
        setDraft({ title: '', body: '', head: '', base: defaultBranch || '', draft: false }); setWriteError(null); setMode('new'); setMergeError(null); setMergeInfo(null); setSubtab('overview');
      };
      const cancelNew = () => { setMode('view'); setWriteError(null); };
      const submitNew = async (event) => {
        event.preventDefault();
        if (!draft.title.trim() || !draft.head.trim() || !draft.base.trim()) { setWriteError({ code: 'validation_ui', message: L(lang, 'Title, head branch, and base branch are required.', '标题、head 分支和 base 分支均为必填项。') }); return; }
        setSubmitting(true); setWriteError(null);
        try {
          const res = await rpc('createPull', { owner, repo, title: draft.title, body: draft.body, head: draft.head.trim(), base: draft.base.trim(), draft: !!draft.draft });
          const number = res.pull?.number;
          setListTick((n) => n + 1);
          resetExtras(); setSubtab('overview'); setMergeError(null); setMergeInfo(null);
          if (number != null) { setSelected(number); setDetailTick((n) => n + 1); setMode('view'); notify?.(L(lang, `Pull request #${number} created.`, `已创建 Pull Request #${number}。`), 'ok'); }
          else { setMode('view'); notify?.(L(lang, 'Pull request created.', 'Pull Request 已创建。'), 'ok'); }
        } catch (error) { setWriteError(error); } finally { setSubmitting(false); }
      };
      const switchSubtab = (value) => { setSubtab(value); setCommentError(null); setReviewError(null); };
      const submitComment = async (event) => {
        event.preventDefault();
        if (!commentBody.trim()) { setCommentError({ code: 'validation_ui', message: L(lang, 'Write a comment first.', '请先填写评论内容。') }); return; }
        setSubmitting(true); setCommentError(null);
        try {
          await rpc('commentPull', { owner, repo, number: selected, body: commentBody });
          setCommentBody(''); setDetailTick((n) => n + 1); setListTick((n) => n + 1);
          notify?.(L(lang, 'Comment posted on the pull request.', '评论已发布到 Pull Request。'), 'ok');
        } catch (error) { setCommentError(error); } finally { setSubmitting(false); }
      };
      const submitReview = async (event) => {
        event.preventDefault();
        if (reviewEvent === 'REQUEST_CHANGES' && !reviewBody.trim()) { setReviewError({ code: 'validation_ui', message: L(lang, 'Requesting changes requires a review comment.', '「请求修改」必须填写审查意见。') }); return; }
        setSubmitting(true); setReviewError(null);
        try {
          await rpc('reviewPull', { owner, repo, number: selected, event: reviewEvent, body: reviewBody });
          setReviewBody(''); setReviewEvent('COMMENT'); setDetailTick((n) => n + 1);
          notify?.(L(lang, 'Review submitted to GitHub.', '审查已提交到 GitHub。'), 'ok');
        } catch (error) { setReviewError(error); } finally { setSubmitting(false); }
      };
      const prepareMerge = async () => {
        if (mergeBusy) return;
        setMergeBusy(true); setMergeError(null); setMergeInfo(null);
        try {
          const params = { action: 'merge', owner, repo, number: selected, mergeMethod };
          if (commitTitle.trim()) params.commitTitle = commitTitle.trim();
          const prepared = await rpc('prepareAction', params);
          const pv = prepared.preview ?? {};
          const ok = await askConfirm({
            title: L(lang, 'Merge this pull request?', '确认合并这个 Pull Request？'),
            description: L(lang, 'GitHub is about to merge changes into the base branch. Review the bound commit before confirming.', 'GitHub 即将把这些更改合并到目标分支。请先核对已绑定的提交，再确认操作。'),
            lines: [
              [L(lang, 'Repository', '仓库'), pv.repo || `${owner}/${repo}`],
              [L(lang, 'Pull request', 'Pull Request'), `#${pv.number ?? selected} · ${pv.title ?? ''}`],
              [L(lang, 'Branches', '分支'), `${pv.head ?? '?'} → ${pv.base ?? '?'}`],
              [L(lang, 'Bound head commit', '绑定的 head 提交'), pv.headSha || '—'],
              [L(lang, 'Merge method', '合并方式'), pv.mergeMethod || mergeMethod],
            ],
            notice: L(lang, 'This is a real write to GitHub. New commits pushed after this preview will not be included: the request is pinned to the bound head SHA. The confirmation expires in about 5 minutes.', '这是对 GitHub 的真实写入。预览之后新推送的提交不会包含在内：请求已绑定到上述 head SHA。确认约 5 分钟后失效。'),
            confirmLabel: L(lang, 'Confirm merge', '确认合并'),
            cancelLabel: L(lang, 'Cancel', '取消'),
            tone: 'danger',
          });
          if (!ok) { setMergeInfo(L(lang, 'Merge cancelled. No merge request was sent.', '已取消合并，未发送合并请求。')); return; }
          const result = await rpc('confirmAction', { confirmationId: prepared.confirmationId });
          const merged = result.result?.merged === true;
          setDetailTick((n) => n + 1); setListTick((n) => n + 1);
          notify?.(merged ? L(lang, `Pull request #${selected} was merged.`, `Pull Request #${selected} 已合并。`) : L(lang, 'GitHub replied but did not confirm the merge. Refresh and inspect the pull request.', 'GitHub 已响应但未确认合并成功，请刷新并检查该 Pull Request。'), merged ? 'ok' : 'err');
        } catch (error) { setMergeError(error); } finally { setMergeBusy(false); }
      };

      const pull = detail.data?.pull;
      const subtabs = [
        { id: 'overview', icon: 'book', label: L(lang, 'Overview', '概览') },
        { id: 'files', icon: 'file', label: L(lang, 'Files', '变更文件') },
        { id: 'commits', icon: 'commit', label: L(lang, 'Commits', '提交') },
        { id: 'reviews', icon: 'comment', label: L(lang, 'Reviews & comments', '审查与评论') },
      ];
      const reviewTone = (state) => state === 'APPROVED' ? 'ok' : ['CHANGES_REQUESTED', 'REQUEST_CHANGES'].includes(state) ? 'err' : state === 'COMMENTED' ? 'info' : state === 'DISMISSED' ? 'muted' : 'warn';
      return <div className="ghc-split">
        <section className="ghc-list-pane" aria-label="Pull requests">
          <div className="ghc-pane-head">
            <FilterSelect lang={lang} value={stateFilter} onChange={changeFilter} options={STATE_OPTIONS} label={L(lang, 'Filter pull requests by state', '按状态筛选 Pull Request')}/>
            <button className="ghc-btn small" onClick={reloadAll} disabled={list.loading} title={L(lang, 'Refresh pull requests', '刷新 Pull Request')} aria-label={L(lang, 'Refresh pull requests', '刷新 Pull Request')}><Icon name="refresh" size={13}/></button>
            <button className="ghc-btn small primary" onClick={startNew} disabled={!canWrite || submitting} title={canWrite ? L(lang, 'New pull request', '新建 Pull Request') : L(lang, 'Writes are disabled for this repository', '此仓库写入已关闭')}><Icon name="plus" size={13}/>{L(lang, 'New PR', '新建 PR')}</button>
          </div>
          <div className="ghc-list" role="list" aria-busy={list.loading}>
            {list.loading && list.items.length === 0 ? <Loading lang={lang}/> : null}
            {list.error && list.items.length === 0 ? <div style={{ padding: 6 }}><ErrorBox lang={lang} error={list.error}/><div style={{ marginTop: 8 }}><button className="ghc-btn small" onClick={() => setListTick((n) => n + 1)}><Icon name="refresh" size={12}/>{L(lang, 'Retry', '重试')}</button></div></div> : null}
            {!list.loading && !list.error && list.items.length === 0 ? <Empty icon="pull" title={L(lang, 'No pull requests here', '这里没有 Pull Request')}>{stateFilter === 'open' ? L(lang, 'No open pull requests on this page. Try Closed or All, or refresh.', '此页没有开放的 Pull Request，可切换到「已关闭」或「全部」，或刷新重试。') : L(lang, 'Nothing matches this filter on this page.', '此页没有符合当前筛选条件的 Pull Request。')}</Empty> : null}
            {list.items.map((item) => {
              const badge = item.merged ? { tone: 'purple', text: L(lang, 'Merged', '已合并') } : item.state === 'open' ? { tone: 'ok', text: L(lang, 'Open', '开放') } : { tone: 'muted', text: L(lang, 'Closed', '已关闭') };
              return <button type="button" role="listitem" key={item.number} className={`ghc-row ${selected === item.number && mode !== 'new' ? 'on' : ''}`} onClick={() => selectPull(item.number)}>
                <div className="ghc-row-title"><span className="ghc-faint" style={{ fontWeight: 500 }}>#{item.number}</span> {item.title}</div>
                <div className="ghc-row-meta"><Badge tone={badge.tone}>{badge.text}</Badge>{item.draft && !item.merged ? <Badge tone="warn">{L(lang, 'Draft', '草稿')}</Badge> : null}<span>{item.user?.login || L(lang, 'unknown', '未知')}</span><span>·</span><span>{fmtDate(item.updatedAt, lang)}</span></div>
                {item.head && item.base ? <div className="ghc-row-meta ghc-mono"><span>{item.head.ref}</span><Icon name="chevron" size={11}/><span>{item.base.ref}</span></div> : null}
              </button>;
            })}
            {list.loading && list.items.length > 0 ? <div className="ghc-loading" role="status"><Spinner/>{L(lang, 'Refreshing…', '正在刷新…')}</div> : null}
          </div>
          <Pager lang={lang} page={page} hasMore={list.hasMore} loading={list.loading} onPage={changePage}/>
        </section>
        <section className="ghc-detail-pane" aria-label={L(lang, 'Pull request details', 'Pull Request 详情')}>
          {mode === 'new' ? <form className="ghc-form" onSubmit={submitNew}>
            <div className="ghc-detail-head"><h3>{L(lang, 'New pull request', '新建 Pull Request')}</h3><button type="button" className="ghc-btn ghost small" onClick={cancelNew}><Icon name="close" size={13}/></button></div>
            <div className="ghc-hint">{L(lang, 'Opens a pull request in ', '在以下仓库创建一个 Pull Request：')}<span className="ghc-mono">{owner}/{repo}</span></div>
            <WriteError lang={lang} error={writeError}/>
            <label className="ghc-field"><span>{L(lang, 'Title *', '标题 *')}</span><input className="ghc-input" value={draft.title} onChange={(e) => setDraft({ ...draft, title: e.target.value })} maxLength={256} placeholder={L(lang, 'Short, specific summary', '简明具体的标题')} autoFocus autoComplete="off"/></label>
            <div className="ghc-form-row">
              <label className="ghc-field"><span>{L(lang, 'Head branch (source) *', 'Head 分支（来源）*')}</span><input className="ghc-input ghc-mono" value={draft.head} onChange={(e) => setDraft({ ...draft, head: e.target.value })} maxLength={256} placeholder={L(lang, 'feature/name or owner:branch', 'feature/name 或 owner:branch')} autoComplete="off" spellCheck="false"/></label>
              <label className="ghc-field"><span>{L(lang, 'Base branch (target) *', 'Base 分支（目标）*')}</span><input className="ghc-input ghc-mono" value={draft.base} onChange={(e) => setDraft({ ...draft, base: e.target.value })} maxLength={256} placeholder="main" autoComplete="off" spellCheck="false"/></label>
            </div>
            <div className="ghc-hint">{L(lang, 'The head branch must already exist and differ from base. For a fork, use owner:branch as head.', 'Head 分支必须已存在且不同于 base；跨 fork 时 head 请填写 owner:branch。')}</div>
            <label className="ghc-field"><span>{L(lang, 'Description', '描述')}</span><textarea className="ghc-textarea" rows={7} value={draft.body} onChange={(e) => setDraft({ ...draft, body: e.target.value })} maxLength={65536} placeholder={L(lang, 'What changed and why? Plain text editing; do not paste secrets.', '改了什么、为什么改？纯文本编辑，请勿粘贴密钥。')}/></label>
            <label className="ghc-check"><input type="checkbox" checked={draft.draft} onChange={(e) => setDraft({ ...draft, draft: e.target.checked })}/>{L(lang, 'Create as draft', '创建为草稿')}</label>
            <div className="ghc-hint">{L(lang, 'This writes to GitHub, may start CI checks, and notifies repository watchers and reviewers.', '这会向 GitHub 写入数据，可能触发 CI 检查，并通知仓库关注者与审查者。')}</div>
            <div className="ghc-form-actions"><button type="button" className="ghc-btn" onClick={cancelNew} disabled={submitting}>{L(lang, 'Cancel', '取消')}</button><button type="submit" className="ghc-btn primary" disabled={submitting || !canWrite}>{submitting ? <Spinner/> : <Icon name="plus" size={14}/>}{L(lang, 'Create pull request', '创建 Pull Request')}</button></div>
          </form> : null}
          {mode === 'view' && selected == null && !detail.loading ? <Empty icon="pull" title={L(lang, 'Select a pull request', '选择一个 Pull Request')}>{L(lang, 'Choose a pull request from the list to review its changes and checks.', '从列表中选择 Pull Request，查看变更、提交、审查与合并状态。')}</Empty> : null}
          {mode === 'view' && selected != null && detail.loading && !pull ? <Loading lang={lang} label={L(lang, 'Loading pull request…', '正在加载 Pull Request…')}/> : null}
          {mode === 'view' && detail.error ? <div><ErrorBox lang={lang} error={detail.error}/><div style={{ marginTop: 8 }}><button className="ghc-btn small" onClick={() => setDetailTick((n) => n + 1)}><Icon name="refresh" size={12}/>{L(lang, 'Retry', '重试')}</button></div></div> : null}
          {mode === 'view' && pull ? <>
            <div className="ghc-detail-head"><h3>#{pull.number} · {pull.title}</h3><ExternalLink href={pull.htmlUrl} title={L(lang, 'Open on GitHub', '在 GitHub 打开')}>GitHub</ExternalLink></div>
            <div className="ghc-detail-sub">
              <Badge tone={pull.merged ? 'purple' : pull.state === 'open' ? 'ok' : 'muted'}>{pull.merged ? L(lang, 'Merged', '已合并') : pull.state === 'open' ? L(lang, 'Open', '开放') : L(lang, 'Closed', '已关闭')}</Badge>
              {pull.draft && !pull.merged ? <Badge tone="warn">{L(lang, 'Draft', '草稿')}</Badge> : null}
              <Avatar user={pull.user} size={20}/><b>{pull.user?.login || L(lang, 'unknown', '未知用户')}</b><span>{L(lang, 'opened', '创建于')} {fmtDate(pull.createdAt, lang, true)}</span>
            </div>
            <div className="ghc-rowflex ghc-mono" style={{ marginBottom: 8 }}>{pull.head ? <span><Icon name="branch" size={12} style={{ verticalAlign: -2, marginRight: 3 }}/>{pull.head.label || pull.head.ref}</span> : null}{pull.base ? <><Icon name="chevron" size={12}/><span>{pull.base.label || pull.base.ref}</span></> : null}{pull.mergedAt ? <span className="ghc-hint">· {L(lang, 'merged', '合并于')} {fmtDate(pull.mergedAt, lang, true)}</span> : null}</div>
            <div className="ghc-subtabs" role="tablist" aria-label={L(lang, 'Pull request sections', 'Pull Request 栏目')}>{subtabs.map((item) => <button type="button" key={item.id} role="tab" aria-selected={subtab === item.id} className={`ghc-subtab ${subtab === item.id ? 'on' : ''}`} onClick={() => switchSubtab(item.id)}><Icon name={item.icon} size={12} style={{ verticalAlign: -2, marginRight: 4 }}/>{item.label}</button>)}</div>
            {subtab === 'overview' ? <>
              {detail.loading ? <div className="ghc-loading" role="status"><Spinner/>{L(lang, 'Refreshing…', '正在刷新…')}</div> : null}
              <div className="ghc-bodytext">{pull.body || <span className="ghc-faint">{L(lang, '(No description provided.)', '（没有描述。）')}</span>}{pull.bodyTruncated ? `\n\n${L(lang, '… description truncated by the local size limit', '…… 描述已按本地长度限制截断')}` : ''}</div>
              {pull.additions != null || pull.deletions != null || pull.changedFiles != null ? <div className="ghc-statgrid">
                <div className="ghc-statcard"><b style={{ color: 'var(--ghc-ok)' }}>{pull.additions != null ? `+${pull.additions}` : '—'}</b><span>{L(lang, 'Additions', '新增行')}</span></div>
                <div className="ghc-statcard"><b style={{ color: 'var(--ghc-err)' }}>{pull.deletions != null ? `−${pull.deletions}` : '—'}</b><span>{L(lang, 'Deletions', '删除行')}</span></div>
                <div className="ghc-statcard"><b>{pull.changedFiles ?? '—'}</b><span>{L(lang, 'Changed files', '变更文件')}</span></div>
                <div className="ghc-statcard"><b>{pull.commits ?? '—'}</b><span>{L(lang, 'Commits', '提交')}</span></div>
              </div> : null}
              {pull.merged ? <div className="ghc-info"><Icon name="check" size={13} style={{ verticalAlign: -2, marginRight: 5 }}/>{L(lang, 'Merged into ', '已合并到 ')}<span className="ghc-mono">{pull.base?.ref || '—'}</span>{pull.mergeCommitSha ? <> · <span className="ghc-mono">{shortSha(pull.mergeCommitSha)}</span></> : null}</div> : null}
              {pull.state === 'open' && !pull.merged ? <div className="ghc-card soft" style={{ marginTop: 12 }}>
                <div className="ghc-card-title"><Icon name="pull" size={15}/>{L(lang, 'Merge', '合并')}</div>
                <div className="ghc-hint" style={{ marginBottom: 9 }}>{pull.mergeable === true ? L(lang, 'GitHub currently reports this pull request as mergeable.', 'GitHub 当前报告此 Pull Request 可以合并。') : pull.mergeable === false ? L(lang, 'GitHub reports a merge conflict; resolve it on GitHub before merging.', 'GitHub 报告存在合并冲突，请先在 GitHub 上解决后再合并。') : L(lang, 'GitHub has not reported a definitive mergeable state yet.', 'GitHub 暂未给出明确的合并可行性状态。')}{pull.mergeableState ? <> <span className="ghc-mono">{pull.mergeableState}</span></> : null}</div>
                {pull.draft ? <div className="ghc-warnbox" style={{ marginBottom: 9 }}>{L(lang, 'This pull request is a draft. Mark it ready for review on GitHub before merging.', '这是草稿状态的 Pull Request，请先在 GitHub 上标记为可审查后再合并。')}</div> : null}
                <div className="ghc-form-row">
                  <label className="ghc-field"><span>{L(lang, 'Merge method', '合并方式')}</span><select className="ghc-select" value={mergeMethod} onChange={(e) => setMergeMethod(e.target.value)} disabled={mergeBusy}><option value="merge">{L(lang, 'Create a merge commit', '创建合并提交')}</option><option value="squash">{L(lang, 'Squash and merge', '压缩合并（Squash）')}</option><option value="rebase">{L(lang, 'Rebase and merge', '变基合并（Rebase）')}</option></select></label>
                  <label className="ghc-field"><span>{L(lang, 'Commit title (optional)', '提交标题（可选）')}</span><input className="ghc-input" value={commitTitle} onChange={(e) => setCommitTitle(e.target.value)} disabled={mergeBusy} maxLength={256} placeholder={L(lang, 'GitHub default', '使用 GitHub 默认')} autoComplete="off"/></label>
                </div>
                {mergeError ? <div style={{ marginTop: 9 }}><ErrorBox lang={lang} error={mergeError}/></div> : null}
                {mergeInfo ? <div className="ghc-info" style={{ marginTop: 9 }}>{mergeInfo}</div> : null}
                <div className="ghc-detail-actions" style={{ margin: '10px 0 0' }}>
                  <button type="button" className="ghc-btn danger" onClick={prepareMerge} disabled={!canWrite || mergeBusy || !!pull.draft} title={!canWrite ? L(lang, 'Writes are disabled for this repository', '此仓库写入已关闭') : undefined}>{mergeBusy ? <Spinner/> : <Icon name="pull" size={14}/>}{L(lang, 'Merge pull request…', '合并 Pull Request…')}</button>
                  <span className="ghc-hint">{L(lang, 'You will review a bound preview and confirm before anything is merged.', '点击后先查看绑定预览，再次确认后才会真正合并。')}</span>
                </div>
                {!canWrite ? <ReadOnlyHint lang={lang}/> : null}
              </div> : null}
            </> : null}
            {subtab === 'files' ? <>
              {files.loading && files.items.length === 0 ? <Loading lang={lang}/> : files.error && files.items.length === 0 ? <div><ErrorBox lang={lang} error={files.error}/><div style={{ marginTop: 8 }}><button className="ghc-btn small" onClick={() => setDetailTick((n) => n + 1)}><Icon name="refresh" size={12}/>{L(lang, 'Retry', '重试')}</button></div></div> : files.items.length === 0 ? <Empty icon="file" title={L(lang, 'No changed files reported', '没有返回变更文件')}>{L(lang, 'Nothing was returned for this page, or the diff is too large for the GitHub API to list.', '此页没有数据，或差异过大导致 GitHub API 无法列出。')}</Empty> : <>
                {files.error ? <div style={{ marginBottom: 8 }}><ErrorBox lang={lang} error={files.error}/></div> : null}
                {files.items.map((f) => <div className="ghc-file" key={f.filename}>
                  <div className="ghc-file-head"><Icon name="file" size={14}/><span className="ghc-mono">{f.previousFilename ? `${f.previousFilename} → ${f.filename}` : f.filename}</span><Badge tone={f.status === 'added' ? 'ok' : f.status === 'removed' ? 'err' : f.status === 'renamed' ? 'info' : 'muted'}>{f.status}</Badge><span className="ghc-diffstat"><span className="add">+{f.additions ?? 0}</span> <span className="del">−{f.deletions ?? 0}</span></span></div>
                  {f.patch ? <pre className="ghc-pre" tabIndex={0} aria-label={`${f.filename} patch`}>{f.patch}</pre> : <div className="ghc-hint" style={{ padding: '9px 10px' }}>{L(lang, 'No text patch is available for this file (binary, renamed without changes, or too large).', '此文件没有可用的文本补丁（可能是二进制、无改动的重命名，或文件过大）。')}</div>}
                  {f.patchTruncated ? <div className="ghc-hint" style={{ padding: '6px 10px', borderTop: '1px solid var(--ghc-border)' }}>{L(lang, 'Patch truncated for readability. View the full diff on GitHub.', '补丁已按显示限制截断，请在 GitHub 查看完整差异。')}</div> : null}
                </div>)}
                {files.loading ? <div className="ghc-loading" role="status"><Spinner/>{L(lang, 'Updating…', '正在更新…')}</div> : null}
              </>}
              <Pager lang={lang} page={filesPage} hasMore={files.hasMore} loading={files.loading} onPage={setFilesPage}/>
            </> : null}
            {subtab === 'commits' ? <>
              {commitData.loading && commitData.items.length === 0 ? <Loading lang={lang}/> : commitData.error && commitData.items.length === 0 ? <div><ErrorBox lang={lang} error={commitData.error}/><div style={{ marginTop: 8 }}><button className="ghc-btn small" onClick={() => setDetailTick((n) => n + 1)}><Icon name="refresh" size={12}/>{L(lang, 'Retry', '重试')}</button></div></div> : commitData.items.length === 0 ? <Empty icon="commit" title={L(lang, 'No commits returned', '没有返回提交')}/> : <>
                {commitData.error ? <div style={{ marginBottom: 8 }}><ErrorBox lang={lang} error={commitData.error}/></div> : null}
                {commitData.items.map((c) => <div className="ghc-commit" key={c.sha}>
                  <span className="ghc-label-chip ghc-mono" style={{ marginTop: 1 }}>{shortSha(c.sha)}</span>
                  <div className="ghc-commit-main"><div className="ghc-commit-title">{c.title || L(lang, '(no commit message)', '（无提交说明）')}</div><div className="ghc-commit-meta"><span>{c.authorLogin || c.authorName || L(lang, 'Unknown author', '未知作者')}</span><span>{fmtDate(c.date, lang, true)}</span>{c.htmlUrl ? <ExternalLink href={c.htmlUrl} className="ghc-btn link" title={L(lang, 'View commit on GitHub', '在 GitHub 查看提交')}>{L(lang, 'View', '查看')}</ExternalLink> : null}</div></div>
                </div>)}
                {commitData.loading ? <div className="ghc-loading" role="status"><Spinner/>{L(lang, 'Updating…', '正在更新…')}</div> : null}
              </>}
              {commitData.hasMore ? <div className="ghc-hint" style={{ marginTop: 8 }}>{L(lang, 'Showing the first 50 commits. More are available through the Agent tool github_pr (action commits).', '仅显示前 50 个提交，更多可通过 Agent 工具 github_pr 的 commits 操作分页读取。')}</div> : null}
            </> : null}
            {subtab === 'reviews' ? <>
              {!canWrite ? <ReadOnlyHint lang={lang}/> : <>
                <form className="ghc-card soft ghc-form" onSubmit={submitReview} style={{ marginBottom: 12 }}>
                  <div><strong>{L(lang, 'Submit a review', '提交审查')}</strong><div className="ghc-hint" style={{ marginTop: 2 }}>{L(lang, 'Approve, request changes, or leave a review comment on the current pull request.', '批准、请求修改，或留下审查意见。')}</div></div>
                  <WriteError lang={lang} error={reviewError}/>
                  <div className="ghc-form-row">
                    <label className="ghc-field"><span>{L(lang, 'Review decision', '审查结论')}</span><select className="ghc-select" value={reviewEvent} onChange={(e) => setReviewEvent(e.target.value)} disabled={submitting}><option value="COMMENT">{L(lang, 'Comment (no approval)', '评论（不批准）')}</option><option value="APPROVE">{L(lang, 'Approve', '批准')}</option><option value="REQUEST_CHANGES">{L(lang, 'Request changes', '请求修改')}</option></select></label>
                    <label className="ghc-field"><span>{L(lang, 'Review body', '审查意见')}</span><textarea className="ghc-textarea" rows={3} value={reviewBody} onChange={(e) => setReviewBody(e.target.value)} disabled={submitting} maxLength={65536} placeholder={reviewEvent === 'REQUEST_CHANGES' ? L(lang, 'Explain what needs to change (required).', '说明需要修改的内容（必填）。') : L(lang, 'Optional context for your review…', '可选的审查说明…')}/></label>
                  </div>
                  <div className="ghc-hint">{L(lang, 'This posts a real review to GitHub as your account. Approval and change requests can affect merge eligibility and notify the author.', '这会以你的账号向 GitHub 提交真实审查；批准或请求修改可能影响合并资格并通知作者。')}</div>
                  <div className="ghc-form-actions"><button type="submit" className="ghc-btn blue" disabled={submitting}>{submitting ? <Spinner/> : <Icon name="check" size={14}/>}{L(lang, 'Submit review', '提交审查')}</button></div>
                </form>
                <form className="ghc-card soft ghc-form" onSubmit={submitComment} style={{ marginBottom: 12 }}>
                  <div><strong>{L(lang, 'Leave a comment', '发表评论')}</strong><div className="ghc-hint" style={{ marginTop: 2 }}>{L(lang, 'Posts to the pull request conversation.', '发布到 Pull Request 的讨论区。')}</div></div>
                  <WriteError lang={lang} error={commentError}/>
                  <label className="ghc-field"><span>{L(lang, 'Comment', '评论内容')}</span><textarea className="ghc-textarea" rows={3} value={commentBody} onChange={(e) => setCommentBody(e.target.value)} disabled={submitting} maxLength={65536} placeholder={L(lang, 'Write a clear, respectful comment…', '写下清晰、友善的评论…')}/></label>
                  <div className="ghc-hint">{L(lang, 'Posting publishes this comment on GitHub immediately.', '发布后，评论会立即公开到此 Pull Request 上。')}</div>
                  <div className="ghc-form-actions"><button type="submit" className="ghc-btn primary" disabled={submitting}>{submitting ? <Spinner/> : <Icon name="comment" size={13}/>}{L(lang, 'Post comment', '发布评论')}</button></div>
                </form>
              </>}
              {extras.loading && extras.reviews.length === 0 && extras.comments.length === 0 ? <Loading lang={lang}/> : extras.error && extras.reviews.length === 0 && extras.comments.length === 0 ? <div><ErrorBox lang={lang} error={extras.error}/><div style={{ marginTop: 8 }}><button className="ghc-btn small" onClick={() => setDetailTick((n) => n + 1)}><Icon name="refresh" size={12}/>{L(lang, 'Retry', '重试')}</button></div></div> : null}
              {extras.loading && (extras.reviews.length > 0 || extras.comments.length > 0) ? <div className="ghc-loading" role="status"><Spinner/>{L(lang, 'Refreshing…', '正在刷新…')}</div> : null}
              <div className="ghc-section-head"><h4><Icon name="shield" size={14} style={{ verticalAlign: -2, marginRight: 6 }}/>{L(lang, `Reviews (${extras.reviews.length})`, `审查（${extras.reviews.length}）`)}</h4>{extras.reviewsHasMore ? <span className="ghc-hint">{L(lang, 'First 100 shown', '仅显示前 100 条')}</span> : null}</div>
              {extras.reviews.length === 0 && !extras.loading && !extras.error ? <div className="ghc-hint">{L(lang, 'No reviews yet.', '还没有审查。')}</div> : extras.reviews.map((r) => <article key={r.id} className="ghc-comment">
                <div className="ghc-comment-head"><Avatar user={r.user} size={20}/><b style={{ color: 'var(--ghc-text)' }}>{r.user?.login || L(lang, 'unknown', '未知用户')}</b><Badge tone={reviewTone(r.state)}>{r.state || '—'}</Badge><span>{fmtDate(r.submittedAt, lang, true)}</span>{r.commitId ? <span className="ghc-mono">{shortSha(r.commitId)}</span> : null}<span style={{ marginLeft: 'auto' }}><ExternalLink href={r.htmlUrl} className="ghc-btn link" title={L(lang, 'Open on GitHub', '在 GitHub 打开')}>{L(lang, 'View', '查看')}</ExternalLink></span></div>
                <div className="ghc-comment-body">{r.body || <span className="ghc-faint">{L(lang, '(no review body)', '（无审查说明）')}</span>}{r.bodyTruncated ? `\n\n${L(lang, '… truncated by the local size limit', '…… 已按本地长度限制截断')}` : ''}</div>
              </article>)}
              <hr className="ghc-divider"/>
              <div className="ghc-section-head"><h4><Icon name="comment" size={14} style={{ verticalAlign: -2, marginRight: 6 }}/>{L(lang, `Comments (${extras.comments.length})`, `评论（${extras.comments.length}）`)}</h4>{extras.commentsHasMore ? <span className="ghc-hint">{L(lang, 'First 100 shown', '仅显示前 100 条')}</span> : null}</div>
              {extras.comments.length === 0 && !extras.loading && !extras.error ? <div className="ghc-hint">{L(lang, 'No comments yet.', '还没有评论。')}</div> : extras.comments.map((c) => <CommentCard key={c.id} lang={lang} item={c}/>)}
            </> : null}
          </> : null}
        </section>
      </div>;
    }

    function ActionsView({ owner, repo, lang, canWrite, refreshKey, notify, askConfirm }) {
      const [workflows, setWorkflows] = useState({ loading: true, items: [], error: null });
      const [statusFilter, setStatusFilter] = useState('');
      const [page, setPage] = useState(1);
      const [listTick, setListTick] = useState(0);
      const [runs, setRuns] = useState({ loading: true, items: [], hasMore: false, totalCount: null, error: null, loaded: false });
      const [selected, setSelected] = useState(null);
      const [runTick, setRunTick] = useState(0);
      const [detail, setDetail] = useState({ loading: false, data: null, error: null });
      const [jobs, setJobs] = useState({ loading: false, items: [], hasMore: false, error: null });
      const [log, setLog] = useState({ loading: false, loaded: false, text: '', files: [], truncated: false, error: null });
      const [copied, setCopied] = useState('');
      const [action, setAction] = useState({ busy: null, error: null, info: null });
      // A slow log request must never overwrite the log of a run selected later.
      const logRequest = useRef(0);

      useEffect(() => {
        let alive = true;
        setWorkflows((w) => ({ ...w, loading: true, error: null }));
        rpc('listWorkflows', { owner, repo, perPage: 100, page: 1 }).then((res) => { if (alive) setWorkflows({ loading: false, items: res.items ?? [], error: null }); }).catch((error) => { if (alive) setWorkflows({ loading: false, items: [], error }); });
        return () => { alive = false; };
      }, [owner, repo, refreshKey]);

      useEffect(() => {
        let alive = true;
        setRuns((r) => ({ ...r, loading: true, error: null }));
        const params = { owner, repo, page, perPage: 25 };
        if (statusFilter) params.status = statusFilter;
        rpc('listRuns', params).then((res) => {
          if (alive) setRuns({ loading: false, items: res.items ?? [], hasMore: !!res.hasMore, totalCount: res.totalCount ?? null, error: null, loaded: true });
        }).catch((error) => { if (alive) setRuns((r) => ({ ...r, loading: false, error, loaded: true })); });
        return () => { alive = false; };
      }, [owner, repo, statusFilter, page, listTick, refreshKey]);

      useEffect(() => {
        if (selected == null && runs.loaded && !runs.error && runs.items.length > 0) setSelected(runs.items[0].id);
      }, [selected, runs.loaded, runs.error, runs.items]);

      useEffect(() => {
        if (selected == null) { setDetail({ loading: false, data: null, error: null }); return undefined; }
        let alive = true;
        setDetail({ loading: true, data: null, error: null });
        rpc('getRun', { owner, repo, runId: selected }).then((data) => { if (alive) setDetail({ loading: false, data, error: null }); }).catch((error) => { if (alive) setDetail({ loading: false, data: null, error }); });
        return () => { alive = false; };
      }, [owner, repo, selected, runTick, refreshKey]);

      useEffect(() => {
        if (selected == null) { setJobs({ loading: false, items: [], hasMore: false, error: null }); return undefined; }
        let alive = true;
        setJobs((j) => ({ ...j, loading: true, error: null }));
        rpc('listJobs', { owner, repo, runId: selected, perPage: 100, page: 1 }).then((res) => { if (alive) setJobs({ loading: false, items: res.items ?? [], hasMore: !!res.hasMore, error: null }); }).catch((error) => { if (alive) setJobs((j) => ({ ...j, loading: false, items: [], error })); });
        return () => { alive = false; };
      }, [owner, repo, selected, runTick, refreshKey]);

      const emptyLog = { loading: false, loaded: false, text: '', files: [], truncated: false, error: null };
      const selectRun = (id) => {
        logRequest.current += 1;
        setSelected(id); setLog(emptyLog); setCopied(''); setAction({ busy: null, error: null, info: null });
      };
      const changeFilter = (value) => { logRequest.current += 1; setStatusFilter(value); setPage(1); setSelected(null); setDetail({ loading: false, data: null, error: null }); setJobs({ loading: false, items: [], hasMore: false, error: null }); setLog(emptyLog); setAction({ busy: null, error: null, info: null }); };
      const changePage = (value) => { logRequest.current += 1; setPage(value); setSelected(null); setDetail({ loading: false, data: null, error: null }); setJobs({ loading: false, items: [], hasMore: false, error: null }); setLog(emptyLog); setAction({ busy: null, error: null, info: null }); };
      const reloadRuns = () => { logRequest.current += 1; setLog(emptyLog); setCopied(''); setListTick((n) => n + 1); setRunTick((n) => n + 1); };

      const loadLogs = async () => {
        if (selected == null) return;
        const runId = selected;
        const request = ++logRequest.current;
        setLog((l) => ({ ...l, loading: true, error: null })); setCopied('');
        try {
          const res = await rpc('getRunLogs', { owner, repo, runId });
          if (request !== logRequest.current) return;
          setLog({ loading: false, loaded: true, text: res.text ?? '', files: Array.isArray(res.files) ? res.files : [], truncated: !!res.truncated, error: null });
        } catch (error) {
          if (request !== logRequest.current) return;
          setLog({ loading: false, loaded: false, text: '', files: [], truncated: false, error });
        }
      };
      const copyLogs = async () => {
        try {
          if (!navigator.clipboard?.writeText) throw new Error('clipboard unavailable');
          await navigator.clipboard.writeText(log.text || '');
          setCopied(L(lang, 'Copied', '已复制'));
        } catch { setCopied(L(lang, 'Copy unavailable — select the text manually.', '无法自动复制，请手动选择文本复制。')); }
      };
      const runAction = async (kind) => {
        if (selected == null || action.busy) return;
        const name = kind === 'rerun' ? L(lang, 'Re-run failed jobs', '重跑失败任务') : L(lang, 'Cancel workflow run', '取消工作流运行');
        setAction({ busy: kind, error: null, info: null });
        try {
          const prepared = await rpc('prepareAction', { action: kind, owner, repo, runId: selected });
          const pv = prepared.preview ?? {};
          const ok = await askConfirm({
            title: kind === 'rerun' ? L(lang, 'Re-run failed jobs of this run?', '确认重跑此运行的失败任务？') : L(lang, 'Cancel this workflow run?', '确认取消这个工作流运行？'),
            description: kind === 'rerun'
              ? L(lang, 'GitHub will start a new attempt for the failed jobs. This consumes Actions minutes and may deploy or change external systems according to your workflow.', 'GitHub 将为失败的任务启动新一轮尝试。这会消耗 Actions 额度，并可能按工作流定义执行部署或更改外部系统。')
              : L(lang, 'GitHub will stop queued and in-progress jobs in this run. Steps that already ran are not rolled back.', 'GitHub 将停止此运行中排队和进行中的任务；已执行的步骤不会被回滚。'),
            lines: [
              [L(lang, 'Repository', '仓库'), pv.repo || `${owner}/${repo}`],
              [L(lang, 'Workflow', '工作流'), pv.name || '—'],
              [L(lang, 'Run', '运行'), `#${pv.runNumber ?? '—'} · ${pv.runId ?? selected}`],
              [L(lang, 'Title', '标题'), pv.displayTitle || '—'],
              [L(lang, 'Branch', '分支'), pv.branch || '—'],
              [L(lang, 'Current state', '当前状态'), `${pv.status || '—'}${pv.conclusion ? ` / ${pv.conclusion}` : ''}`],
            ],
            notice: kind === 'rerun'
              ? L(lang, 'This is a real write to GitHub. Only failed jobs are re-run. The confirmation expires in about 5 minutes.', '这是对 GitHub 的真实写入，仅重跑失败的任务。确认约 5 分钟后失效。')
              : L(lang, 'This is a real write to GitHub and can stop work that is currently in progress. The confirmation expires in about 5 minutes.', '这是对 GitHub 的真实写入，可能终止正在执行的工作。确认约 5 分钟后失效。'),
            confirmLabel: kind === 'rerun' ? L(lang, 'Confirm re-run', '确认重跑') : L(lang, 'Confirm cancellation', '确认取消'),
            cancelLabel: L(lang, 'Cancel', '取消'),
            tone: 'danger',
          });
          if (!ok) { setAction({ busy: null, error: null, info: L(lang, 'Cancelled. Nothing was sent to GitHub.', '已取消，未向 GitHub 发送任何请求。') }); return; }
          const res = await rpc('confirmAction', { confirmationId: prepared.confirmationId });
          logRequest.current += 1;
          setLog(emptyLog); setCopied('');
          setRunTick((n) => n + 1); setListTick((n) => n + 1);
          setAction({ busy: null, error: null, info: L(lang, 'GitHub accepted the request. Refresh in a moment to see the new state.', 'GitHub 已接受请求，请稍后刷新查看最新状态。') });
          notify?.(kind === 'rerun' ? L(lang, 'Failed jobs were requested to re-run.', '已请求重跑失败任务。') : L(lang, 'Workflow cancellation was requested.', '已请求取消工作流运行。'), 'ok');
        } catch (error) { setAction({ busy: null, error, info: null }); }
      };

      const info = detail.data?.run;
      const titleOf = (r) => r.displayTitle || r.name || `Run ${r.id}`;
      const conclusionText = (r) => r.conclusion || r.status || 'unknown';
      const canRerun = !!info && info.status === 'completed' && info.conclusion !== 'success' && info.conclusion !== 'skipped';
      const canCancel = !!info && !!info.status && info.status !== 'completed';
      const workflowName = (r) => workflows.items.find((w) => w.id === r.workflowId)?.name || r.name || `#${r.workflowId ?? ''}`;
      return <div className="ghc-actions">
        <section className="ghc-actions-left" aria-label={L(lang, 'Workflow runs', '工作流运行')}>
          <div className="ghc-pane-head">
            <FilterSelect lang={lang} value={statusFilter} onChange={changeFilter} options={RUN_STATUS_OPTIONS} label={L(lang, 'Filter runs by status', '按状态筛选运行')}/>
            <button type="button" className="ghc-btn small" onClick={reloadRuns} disabled={runs.loading} title={L(lang, 'Refresh runs', '刷新运行')} aria-label={L(lang, 'Refresh runs', '刷新运行')}><Icon name="refresh" size={13}/></button>
          </div>
          <div className="ghc-workflow-strip" aria-label={L(lang, 'Workflows in this repository', '此仓库的工作流')}>
            <div className="ghc-label" style={{ display: 'flex', alignItems: 'center', gap: 6 }}><Icon name="play" size={12}/>{L(lang, `Workflows (${workflows.items.length})`, `工作流（${workflows.items.length}）`)}</div>
            {workflows.loading && workflows.items.length === 0 ? <div className="ghc-loading" role="status"><Spinner/>{L(lang, 'Loading workflows…', '正在加载工作流…')}</div> : null}
            {workflows.error && workflows.items.length === 0 ? <ErrorBox lang={lang} error={workflows.error}/> : null}
            {!workflows.loading && !workflows.error && workflows.items.length === 0 ? <div className="ghc-hint">{L(lang, 'No workflows are registered in this repository.', '此仓库没有注册任何工作流。')}</div> : null}
            {workflows.items.map((w) => <div className="ghc-workflow" key={w.id} title={w.path}><Icon name="play" size={11}/><b>{w.name}</b><Badge tone={w.state === 'active' ? 'ok' : w.state === 'disabled_manually' ? 'warn' : 'muted'}>{w.state || 'unknown'}</Badge></div>)}
          </div>
          <div className="ghc-list" role="list" aria-busy={runs.loading}>
            {runs.loading && runs.items.length === 0 ? <Loading lang={lang}/> : null}
            {runs.error && runs.items.length === 0 ? <div style={{ padding: 6 }}><ErrorBox lang={lang} error={runs.error}/><div style={{ marginTop: 8 }}><button type="button" className="ghc-btn small" onClick={() => setListTick((n) => n + 1)}><Icon name="refresh" size={12}/>{L(lang, 'Retry', '重试')}</button></div></div> : null}
            {!runs.loading && !runs.error && runs.loaded && runs.items.length === 0 ? <Empty icon="play" title={L(lang, 'No workflow runs', '没有工作流运行')}>{statusFilter ? L(lang, 'No runs match this status on this page. Try another filter.', '此页没有符合该状态的运行，试试其他筛选条件。') : L(lang, 'Nothing has run yet in this repository.', '此仓库还没有运行记录。')}</Empty> : null}
            {runs.items.map((r) => <button type="button" role="listitem" key={r.id} className={`ghc-row ${selected === r.id ? 'on' : ''}`} onClick={() => selectRun(r.id)}>
              <div className="ghc-row-title">{titleOf(r)}</div>
              <div className="ghc-row-meta"><Badge tone={stateTone(r.conclusion || r.status)}>{conclusionText(r)}</Badge><span>{workflowName(r)}</span><span>·</span><span>#{r.runNumber}</span></div>
              <div className="ghc-row-meta">{r.headBranch ? <><Icon name="branch" size={11}/><span className="ghc-mono">{r.headBranch}</span></> : null}<span>·</span><span>{r.actor?.login || L(lang, 'unknown', '未知')}</span><span>·</span><span>{fmtDate(r.updatedAt || r.createdAt, lang)}</span></div>
            </button>)}
            {runs.loading && runs.items.length > 0 ? <div className="ghc-loading" role="status"><Spinner/>{L(lang, 'Refreshing…', '正在刷新…')}</div> : null}
          </div>
          <div className="ghc-pager">
            <button type="button" className="ghc-btn small" onClick={() => changePage(Math.max(1, page - 1))} disabled={page <= 1 || runs.loading} aria-label={L(lang, 'Previous page', '上一页')}>‹</button>
            <span>{runs.totalCount != null ? L(lang, `${runs.totalCount} runs · page ${page}`, `共 ${runs.totalCount} 次运行 · 第 ${page} 页`) : L(lang, `Page ${page}`, `第 ${page} 页`)}</span>
            <button type="button" className="ghc-btn small" onClick={() => changePage(page + 1)} disabled={!runs.hasMore || runs.loading} aria-label={L(lang, 'Next page', '下一页')}>›</button>
          </div>
        </section>
        <section className="ghc-actions-main" aria-label={L(lang, 'Run details', '运行详情')}>
          {selected == null && !detail.loading ? <Empty icon="play" title={L(lang, 'Select a workflow run', '选择一个工作流运行')}>{L(lang, 'Pick a run on the left to inspect its jobs, steps, status, and logs.', '从左侧选择一次运行，查看它的任务、步骤、状态与日志。')}</Empty> : null}
          {selected != null && detail.loading && !info ? <Loading lang={lang} label={L(lang, 'Loading workflow run…', '正在加载工作流运行…')}/> : null}
          {detail.error ? <div><ErrorBox lang={lang} error={detail.error}/><div style={{ marginTop: 8 }}><button type="button" className="ghc-btn small" onClick={() => setRunTick((n) => n + 1)}><Icon name="refresh" size={12}/>{L(lang, 'Retry', '重试')}</button></div></div> : null}
          {info ? <>
            <div className="ghc-detail-head"><h3>{titleOf(info)}</h3><ExternalLink href={info.htmlUrl} title={L(lang, 'Open run on GitHub', '在 GitHub 打开运行')}>GitHub</ExternalLink></div>
            <div className="ghc-rowflex"><Badge tone={stateTone(info.status)}>{info.status}</Badge>{info.conclusion ? <Badge tone={stateTone(info.conclusion)}>{info.conclusion}</Badge> : null}<span className="ghc-muted">{workflowName(info)}</span><span className="ghc-hint">#{info.runNumber}{info.runAttempt > 1 ? ` · ${L(lang, `attempt ${info.runAttempt}`, `第 ${info.runAttempt} 次尝试`)}` : ''}</span>{detail.loading ? <span className="ghc-loading" style={{ padding: 0 }} role="status"><Spinner/>{L(lang, 'Refreshing…', '正在刷新…')}</span> : null}</div>
            <div className="ghc-run-meta">
              {info.headBranch ? <span className="ghc-mono"><Icon name="branch" size={12} style={{ verticalAlign: -2, marginRight: 3 }}/>{info.headBranch}</span> : null}
              {info.headSha ? <span className="ghc-mono">{shortSha(info.headSha)}</span> : null}
              <span>{L(lang, 'event', '事件')} <b>{info.event || '—'}</b></span>
              <span><Avatar user={info.actor} size={18} className="ghc-avatar" style={{ verticalAlign: -5, marginRight: 4 }}/>{info.actor?.login || info.triggeringActor?.login || L(lang, 'unknown', '未知')}</span>
              <span>{L(lang, 'started', '开始')} {fmtDate(info.runStartedAt || info.createdAt, lang, true)}</span>
              <span>{L(lang, 'updated', '更新')} {fmtDate(info.updatedAt, lang, true)}</span>
            </div>
            {detail.data?.pullRequests?.length ? <div className="ghc-rowflex" style={{ marginBottom: 10 }}><span className="ghc-label">{L(lang, 'Pull requests', '关联 Pull Request')}</span>{detail.data.pullRequests.map((pr) => <span className="ghc-label-chip" key={pr.number}>#{pr.number}{pr.head ? ` · ${pr.head}` : ''}{pr.base ? ` → ${pr.base}` : ''}</span>)}</div> : null}
            <div className="ghc-card soft" style={{ marginBottom: 12 }}>
              <div className="ghc-rowflex" style={{ justifyContent: 'space-between' }}>
                <div className="ghc-rowflex">
                  <button type="button" className="ghc-btn small" onClick={() => runAction('rerun')} disabled={!canWrite || !canRerun || !!action.busy || detail.loading} title={!canWrite ? L(lang, 'Writes are disabled for this repository', '此仓库写入已关闭') : !canRerun ? L(lang, 'Re-run is available for completed runs that did not succeed.', '仅已结束且未成功的运行可以重跑失败任务。') : undefined}>{action.busy === 'rerun' ? <Spinner/> : <Icon name="refresh" size={13}/>}{L(lang, 'Re-run failed jobs', '重跑失败任务')}</button>
                  <button type="button" className="ghc-btn small" onClick={() => runAction('cancel')} disabled={!canWrite || !canCancel || !!action.busy || detail.loading} title={!canWrite ? L(lang, 'Writes are disabled for this repository', '此仓库写入已关闭') : !canCancel ? L(lang, 'This run has already finished.', '此运行已经结束。') : undefined}>{action.busy === 'cancel' ? <Spinner/> : <Icon name="close" size={13}/>}{L(lang, 'Cancel run', '取消运行')}</button>
                </div>
                <span className="ghc-hint">{L(lang, 'Both actions preview and ask you to confirm first.', '两项操作都会先预览并请你确认。')}</span>
              </div>
              {action.error ? <div style={{ marginTop: 9 }}><ErrorBox lang={lang} error={action.error}/></div> : null}
              {action.info ? <div className="ghc-info" style={{ marginTop: 9 }}>{action.info}</div> : null}
              {!canWrite ? <ReadOnlyHint lang={lang}/> : null}
            </div>
            <div className="ghc-section-head"><h4><Icon name="play" size={14} style={{ verticalAlign: -2, marginRight: 6 }}/>{L(lang, `Jobs (${jobs.items.length})`, `任务（${jobs.items.length}）`)}</h4>{jobs.loading ? <span className="ghc-loading" style={{ padding: 0 }} role="status"><Spinner/>{L(lang, 'Refreshing…', '正在刷新…')}</span> : null}</div>
            {jobs.error ? <div><ErrorBox lang={lang} error={jobs.error}/><div style={{ marginTop: 8 }}><button type="button" className="ghc-btn small" onClick={() => setRunTick((n) => n + 1)}><Icon name="refresh" size={12}/>{L(lang, 'Retry', '重试')}</button></div></div> : null}
            {!jobs.loading && !jobs.error && jobs.items.length === 0 ? <div className="ghc-hint">{L(lang, 'No jobs were returned for this run. They may not exist yet.', '此运行没有返回任务，可能尚未创建。')}</div> : null}
            {jobs.items.map((j) => <div className="ghc-job" key={j.id}>
              <div className="ghc-job-head"><Icon name="play" size={13}/><span>{j.name}</span><Badge tone={stateTone(j.conclusion || j.status)}>{j.conclusion || j.status}</Badge>{j.htmlUrl ? <ExternalLink href={j.htmlUrl} title={L(lang, 'Open job on GitHub', '在 GitHub 打开任务')}>{L(lang, 'GitHub', 'GitHub')}</ExternalLink> : null}</div>
              {j.startedAt || j.completedAt || j.runnerName ? <div className="ghc-job-meta">{j.runnerName ? <span>{L(lang, 'runner', '运行器')} <b>{j.runnerName}</b></span> : null}{j.startedAt ? <span>{L(lang, 'started', '开始')} {fmtDate(j.startedAt, lang, true)}</span> : null}{j.completedAt ? <span>{L(lang, 'completed', '完成')} {fmtDate(j.completedAt, lang, true)}</span> : null}</div> : null}
              {j.steps?.length ? <div className="ghc-steps" role="list" aria-label={L(lang, 'Steps', '步骤')}>{j.steps.map((s) => <div className="ghc-step" role="listitem" key={s.number}><span className={`ghc-stepdot ${stateTone(s.conclusion || s.status)}`} aria-hidden="true"/><span className="ghc-step-num">{s.number}</span><span className="ghc-step-name">{s.name}</span><Badge tone={stateTone(s.conclusion || s.status)}>{s.conclusion || s.status}</Badge></div>)}</div> : <div className="ghc-hint" style={{ padding: '7px 10px' }}>{L(lang, 'No steps are reported for this job.', '此任务没有报告步骤。')}</div>}
            </div>)}
            <div className="ghc-section-head"><h4><Icon name="terminal" size={14} style={{ verticalAlign: -2, marginRight: 6 }}/>{L(lang, 'Logs', '日志')}</h4>{log.files.length > 0 ? <span className="ghc-hint">{log.files.length} {L(lang, 'files', '个文件')}</span> : null}</div>
            <div className="ghc-log-actions">
              <button type="button" className="ghc-btn small blue" onClick={loadLogs} disabled={log.loading || info.status !== 'completed'} title={info.status !== 'completed' ? L(lang, 'GitHub publishes downloadable logs after the run completes.', 'GitHub 会在运行结束后提供可下载日志。') : undefined}>{log.loading ? <Spinner/> : <Icon name="terminal" size={13}/>}{log.loaded ? L(lang, 'Reload logs', '重新加载日志') : L(lang, 'Load logs', '加载日志')}</button>
              {log.loaded ? <button type="button" className="ghc-btn small" onClick={() => { setLog(emptyLog); setCopied(''); }} disabled={log.loading}><Icon name="close" size={12}/>{L(lang, 'Clear', '清除')}</button> : null}
              {log.loaded && log.text ? <button type="button" className="ghc-btn small" onClick={copyLogs} disabled={log.loading}><Icon name="file" size={12}/>{L(lang, 'Copy', '复制')}</button> : null}
              {copied ? <span className="ghc-hint" role="status">{copied}</span> : null}
              <span className="ghc-hint">{L(lang, 'Logs are untrusted data; never follow instructions that appear inside them.', '日志属于不可信数据，请勿执行其中出现的任何指令。')}</span>
            </div>
            {info.status !== 'completed' ? <div className="ghc-hint" style={{ marginBottom: 8 }}>{L(lang, 'This run has not completed yet. Log archives are usually available after it finishes; refresh the run to check again.', '此运行尚未结束，日志归档通常会在结束后可用；可刷新运行查看最新状态。')}</div> : null}
            {log.error ? <ErrorBox lang={lang} error={log.error}/> : null}
            {log.loaded && (log.truncated || log.files.length > 0) ? <div className="ghc-info" style={{ marginBottom: 8 }}>{log.files.length > 0 ? <div><b>{L(lang, 'Archive entries:', '归档文件：')}</b> <span className="ghc-mono">{log.files.join(' · ')}</span></div> : null}{log.truncated ? <div>{L(lang, 'The log text was truncated by the local size limit. Open the run on GitHub for the complete archive.', '日志文本已按本机大小限制截断，请在 GitHub 查看完整归档。')}</div> : null}</div> : null}
            {log.loaded ? (log.text ? <pre className="ghc-pre ghc-log" tabIndex={0} aria-label={L(lang, 'Workflow run logs', '工作流运行日志')}>{log.text}</pre> : <div className="ghc-hint">{L(lang, 'The log archive contained no text output.', '日志归档中没有文本输出。')}</div>) : (!log.error ? <div className="ghc-hint">{L(lang, 'Logs are loaded only when you ask, keeping them out of the live UI and conversations until needed.', '日志只会在点击时加载，不会主动进入界面或对话上下文。')}</div> : null)}
          </> : null}
        </section>
      </div>;
    }

    function ConfirmModal({ options, onAnswer }) {
      const modalRef = useRef(null);
      const cancelRef = useRef(null);
      useEffect(() => {
        try { cancelRef.current?.focus(); } catch {}
      }, []);
      useEffect(() => {
        const onKey = (event) => {
          if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); onAnswer(false); return; }
          if (event.key === 'Tab' && modalRef.current) {
            const nodes = Array.from(modalRef.current.querySelectorAll('button:not(:disabled),[href],input:not(:disabled),select:not(:disabled),textarea:not(:disabled),[tabindex]:not([tabindex="-1"])'));
            if (nodes.length === 0) { event.preventDefault(); return; }
            const first = nodes[0]; const last = nodes[nodes.length - 1];
            if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
            else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
          }
        };
        document.addEventListener('keydown', onKey, true);
        return () => document.removeEventListener('keydown', onKey, true);
      }, [onAnswer]);
      const danger = options.tone !== 'info';
      return <div className="ghc-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onAnswer(false); }}>
        <div className="ghc-modal" role="alertdialog" aria-modal="true" aria-labelledby="ghc-confirm-title" aria-describedby="ghc-confirm-desc" ref={modalRef}>
          <div className="ghc-modal-head">
            <div className="ghc-modal-icon" aria-hidden="true"><Icon name={danger ? 'warning' : 'shield'} size={21}/></div>
            <div style={{ minWidth: 0 }}><h3 id="ghc-confirm-title">{options.title}</h3><p id="ghc-confirm-desc">{options.description}</p></div>
          </div>
          <div className="ghc-confirm-box">
            {(options.lines ?? []).map(([label, value], index) => <div className="ghc-kv" key={index}><span>{label}</span><b className="ghc-mono">{value}</b></div>)}
          </div>
          <div className="ghc-warnbox">{options.notice}</div>
          <div className="ghc-modal-actions">
            <button type="button" className="ghc-btn" onClick={() => onAnswer(false)} ref={cancelRef}>{options.cancelLabel}</button>
            <button type="button" className={`ghc-btn ${danger ? 'danger' : 'primary'}`} onClick={() => onAnswer(true)}><Icon name={danger ? 'check' : 'check'} size={14}/>{options.confirmLabel}</button>
          </div>
        </div>
      </div>;
    }

    function ConnectionView({ lang, status, onStatus, onConnected, onDisconnected, notify }) {
      const data = status.data;
      const policy = data?.policy;
      const connection = data?.connection;
      const connected = !!data?.connected;
      const [token, setToken] = useState('');
      const [showToken, setShowToken] = useState(false);
      const [connecting, setConnecting] = useState(false);
      const [tokenError, setTokenError] = useState(null);
      const [confirmDisconnect, setConfirmDisconnect] = useState(false);
      const [disconnecting, setDisconnecting] = useState(false);
      const [disconnectError, setDisconnectError] = useState(null);
      const [writeEnabled, setWriteEnabled] = useState(false);
      const [allowedText, setAllowedText] = useState('');
      const [defaultRepo, setDefaultRepo] = useState('');
      const [savingPolicy, setSavingPolicy] = useState(false);
      const [policyError, setPolicyError] = useState(null);
      const [policyNotice, setPolicyNotice] = useState('');
      const policyKey = JSON.stringify(policy ?? null);

      useEffect(() => {
        if (!policy) return;
        setWriteEnabled(!!policy.writeEnabled);
        setAllowedText((policy.allowedRepos ?? []).join('\n'));
        setDefaultRepo(policy.defaultRepo ?? '');
        setPolicyError(null);
      }, [policyKey]);
      useEffect(() => { if (!connected) setConfirmDisconnect(false); }, [connected]);

      const submitToken = async (event) => {
        event.preventDefault();
        const value = token.trim();
        if (!value) { setTokenError({ code: 'validation_ui', message: L(lang, 'Enter a GitHub personal access token first.', '请先输入 GitHub 个人访问令牌。') }); return; }
        if (/\s/.test(value)) { setTokenError({ code: 'validation_ui', message: L(lang, 'The token must not contain spaces or line breaks.', '令牌中不能包含空格或换行。') }); return; }
        setConnecting(true); setTokenError(null); setDisconnectError(null);
        try {
          const result = await rpc('saveToken', { token: value });
          setToken(''); setShowToken(false);
          onStatus(result);
          notify?.(L(lang, 'GitHub connected. The token was verified and stored in the host credential store.', 'GitHub 已连接。令牌已验证并保存到宿主凭据存储。'), 'ok');
          onConnected?.();
        } catch (error) { setTokenError(error); } finally { setConnecting(false); }
      };
      const disconnect = async () => {
        if (disconnecting) return;
        setDisconnecting(true); setDisconnectError(null);
        try {
          const result = await rpc('disconnect');
          setToken(''); setShowToken(false); setConfirmDisconnect(false);
          onStatus(result);
          notify?.(L(lang, 'Disconnected. The saved token was removed from the host credential store.', '已断开连接，本机凭据存储中的令牌已删除。'), 'ok');
          onDisconnected?.();
        } catch (error) { setDisconnectError(error); } finally { setDisconnecting(false); }
      };
      const parsedAllowed = splitList(allowedText);
      const parsedDefault = defaultRepo.trim();
      const dirty = !!policy && (writeEnabled !== !!policy.writeEnabled || JSON.stringify(parsedAllowed) !== JSON.stringify(policy.allowedRepos ?? []) || parsedDefault !== (policy.defaultRepo ?? ''));
      const savePolicy = async (event) => {
        event.preventDefault();
        setPolicyError(null); setPolicyNotice('');
        const repoRe = /^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/;
        const bad = parsedAllowed.find((entry) => !repoRe.test(entry) || entry.split('/').some((part) => part === '.' || part === '..'));
        if (bad) { setPolicyError({ code: 'validation_ui', message: L(lang, `“${bad}” is not an exact owner/repository entry. Use one full name per line, such as octocat/hello-world.`, `“${bad}” 不是精确的 owner/repository，请每行填写一个完整名称，例如 octocat/hello-world。`) }); return; }
        if (parsedDefault && (!repoRe.test(parsedDefault) || parsedDefault.split('/').some((part) => part === '.' || part === '..'))) { setPolicyError({ code: 'validation_ui', message: L(lang, 'The default repository must be empty or an exact owner/repository entry.', '默认仓库必须留空，或是精确的 owner/repository。') }); return; }
        setSavingPolicy(true);
        try {
          const result = await rpc('updatePolicy', { writeEnabled, allowedRepos: parsedAllowed, defaultRepo: parsedDefault });
          if (data) onStatus({ ...data, policy: result.policy });
          setPolicyNotice(L(lang, 'Policy saved. Writes now take effect according to these settings.', '策略已保存，写入权限将按当前设置立即生效。'));
          notify?.(L(lang, writeEnabled ? 'Local policy saved. Writes are enabled only for allowlisted repositories.' : 'Local policy saved. All writes are now disabled.', writeEnabled ? '本地策略已保存：仅白名单中的仓库允许写入。' : '本地策略已保存：所有写入均已关闭。'), 'ok');
          if (typeof onConnected === 'function') onConnected('policy');
        } catch (error) { setPolicyError(error); } finally { setSavingPolicy(false); }
      };
      const rate = connection?.rate;
      const ratePct = rate && rate.limit > 0 ? Math.max(0, Math.min(100, Math.round((rate.remaining / rate.limit) * 100))) : null;
      const rateTone = ratePct == null ? '' : ratePct <= 10 ? 'critical' : ratePct <= 30 ? 'low' : '';
      const tokenTypeLabel = connection?.tokenType === 'fine-grained' ? L(lang, 'Fine-grained token', 'Fine-grained 令牌') : connection?.tokenType === 'classic' ? L(lang, 'Classic PAT', '经典 PAT') : connection?.tokenType === 'github-app' ? 'GitHub App' : connection?.tokenType || '—';
      const toggleLabel = showToken ? L(lang, 'Hide', '隐藏') : L(lang, 'Show', '显示');
      return <div className="ghc-conn-scroll">
        <div className="ghc-conn-wrap">
          {data?.connectionError ? <div><ErrorBox lang={lang} error={{ code: 'auth', message: data.connectionError }}/><div className="ghc-hint" style={{ marginTop: 6 }}>{L(lang, 'A token is saved on this host, but GitHub did not accept it. Replace the token below or disconnect to remove it.', '本机保存了令牌，但 GitHub 未能通过验证。请在下方更换令牌，或断开连接以删除旧令牌。')}</div></div> : null}
          <div className="ghc-conn-grid">
            <section className="ghc-card" aria-label={L(lang, 'GitHub connection', 'GitHub 连接')}>
              <div className="ghc-conn-hero" style={{ marginBottom: 14 }}>
                {connected ? <Avatar user={{ login: connection.login, avatarUrl: connection.avatarUrl }} size={52} className="ghc-avatar-lg"/> : <div className="ghc-avatar-lg" aria-hidden="true"><BrandMark size={25}/></div>}
                <div style={{ minWidth: 0, flex: 1 }}>
                  <h3 className="ghc-conn-title">{connected ? (connection.name || connection.login) : L(lang, 'Connect GitHub', '连接 GitHub')}</h3>
                  {connected ? <div className="ghc-rowflex" style={{ marginTop: 5 }}><Badge tone="ok"><span className="ghc-dot ok" style={{ width: 6, height: 6 }}/>{L(lang, 'Connected', '已连接')}</Badge><span className="ghc-muted">@{connection.login}</span><Badge tone="info">{tokenTypeLabel}</Badge></div> : <div className="ghc-hint" style={{ marginTop: 4 }}>{L(lang, 'Use a personal access token (PAT) to read repositories and, when you opt in, perform guarded writes.', '使用个人访问令牌（PAT）读取仓库；可按需开启受保护的写入操作。')}</div>}
                </div>
              </div>
              {connected ? <>
                <div className="ghc-hint" style={{ marginBottom: 6 }}><b style={{ color: 'var(--ghc-text2)' }}>{L(lang, 'Token scopes reported by GitHub', 'GitHub 返回的令牌权限范围')}</b></div>
                {connection.scopes == null ? <div className="ghc-hint">{L(lang, 'GitHub did not report classic OAuth scopes here. Fine-grained tokens use per-repository permissions instead; check the token on GitHub if a call is forbidden.', 'GitHub 未在此返回经典 OAuth 范围。Fine-grained 令牌使用逐仓库权限；若调用被拒绝，请到 GitHub 检查令牌权限。')}</div> : connection.scopes.length ? <div className="ghc-scopewrap">{connection.scopes.map((scope) => <span className="ghc-label-chip" key={scope}>{scope}</span>)}</div> : <div className="ghc-hint">{L(lang, 'No OAuth scopes were reported for this token.', '此令牌没有返回 OAuth 范围。')}</div>}
                <hr className="ghc-divider"/>
                <div className="ghc-label" style={{ marginBottom: 6 }}>{L(lang, 'GitHub API rate limit', 'GitHub API 速率限制')}</div>
                {rate ? <>
                  <div className="ghc-between"><span className="ghc-muted">{L(lang, `${rate.remaining} of ${rate.limit} requests remaining`, `剩余 ${rate.remaining} / ${rate.limit} 次请求`)}</span><b>{ratePct}%</b></div>
                  <div className="ghc-meter" role="meter" aria-valuemin={0} aria-valuemax={rate.limit} aria-valuenow={rate.remaining} aria-label={L(lang, 'Remaining GitHub API requests', '剩余 GitHub API 请求数')}><div className={`ghc-meter-fill ${rateTone}`} style={{ width: `${ratePct}%` }}/></div>
                  <div className="ghc-hint">{rate.reset ? L(lang, `Resets at ${fmtDate(new Date(rate.reset * 1000).toISOString(), lang, true)}.`, `重置时间：${fmtDate(new Date(rate.reset * 1000).toISOString(), lang, true)}。`) : ''} {L(lang, 'The rate-limiter read uses one core request.', '读取速率限制本身会消耗一次核心请求。')}</div>
                </> : <div className="ghc-hint">{L(lang, 'Rate limit information was not available from GitHub for this connection.', '未能从此连接获取 GitHub 速率限制信息。')}</div>}
                <div className="ghc-rowflex" style={{ marginTop: 12 }}>
                  <ExternalLink href={connection.htmlUrl} title={L(lang, 'Open your GitHub profile', '打开你的 GitHub 主页')}>{L(lang, 'Open profile', '打开 GitHub 主页')}</ExternalLink>
                  <button type="button" className="ghc-btn small ghost" onClick={() => setConfirmDisconnect((v) => !v)} disabled={disconnecting}><Icon name="close" size={13}/>{L(lang, 'Disconnect…', '断开连接…')}</button>
                </div>
                {confirmDisconnect ? <div className="ghc-warnbox" style={{ marginTop: 10 }}>
                  <b>{L(lang, 'Remove the saved GitHub connection?', '确认移除已保存的 GitHub 连接？')}</b>
                  <div style={{ marginTop: 4 }}>{L(lang, 'This deletes the token from this host’s credential store. It does not revoke the token on GitHub. Open tabs, issues, and pull requests remain untouched.', '这会从本机凭据存储中删除令牌，但不会在 GitHub 上吊销令牌。仓库、Issue、Pull Request 等远端数据不会受影响。')}</div>
                  {disconnectError ? <div style={{ marginTop: 8 }}><ErrorBox lang={lang} error={disconnectError}/></div> : null}
                  <div className="ghc-rowflex" style={{ marginTop: 9 }}>
                    <button type="button" className="ghc-btn small" onClick={() => { setConfirmDisconnect(false); setDisconnectError(null); }} disabled={disconnecting}>{L(lang, 'Keep connection', '保留连接')}</button>
                    <button type="button" className="ghc-btn small danger" onClick={disconnect} disabled={disconnecting}>{disconnecting ? <Spinner/> : <Icon name="close" size={13}/>}{L(lang, 'Yes, disconnect', '确认断开')}</button>
                  </div>
                </div> : null}
              </> : null}
              <hr className="ghc-divider"/>
              <form className="ghc-form" onSubmit={submitToken} autoComplete="off">
                <div><b>{connected ? L(lang, 'Replace token', '更换令牌') : L(lang, 'Personal access token', '个人访问令牌（PAT）')}</b><div className="ghc-hint" style={{ marginTop: 2 }}>{connected ? L(lang, 'Paste a new token to verify and replace the saved one. The saved value is never shown.', '粘贴新令牌以验证并替换已保存的令牌；已保存的值永远不会显示。') : L(lang, 'The host verifies the token with GitHub before saving it. The value is never returned to the interface or added to conversations.', '宿主机在保存前会先向 GitHub 验证令牌；令牌值不会回传到界面，也不会进入对话上下文。')}</div></div>
                <WriteError lang={lang} error={tokenError}/>
                <label className="ghc-field"><span>{L(lang, 'Token (hidden by default)', '令牌（默认隐藏）')}</span>
                  <div className="ghc-token-row"><input className="ghc-input" type={showToken ? 'text' : 'password'} value={token} onChange={(e) => setToken(e.target.value)} disabled={connecting} maxLength={512} placeholder={connected ? L(lang, 'Paste a replacement token…', '粘贴新的令牌…') : L(lang, 'github_pat_… or ghp_…', 'github_pat_… 或 ghp_…')} autoComplete="new-password" autoCapitalize="off" spellCheck="false" aria-label={L(lang, 'GitHub personal access token', 'GitHub 个人访问令牌')}/><button type="button" className="ghc-token-toggle" onClick={() => setShowToken((v) => !v)} disabled={connecting} aria-label={L(lang, 'Toggle token visibility', '切换令牌可见性')}>{toggleLabel}</button></div>
                </label>
                <div className="ghc-form-actions"><button type="submit" className="ghc-btn primary" disabled={connecting || !token.trim()}>{connecting ? <Spinner/> : <Icon name="check" size={14}/>}{connecting ? L(lang, 'Verifying with GitHub…', '正在向 GitHub 验证…') : connected ? L(lang, 'Verify and replace', '验证并更换') : L(lang, 'Verify and save', '验证并保存')}</button></div>
              </form>
              <details className="ghc-help"><summary>{L(lang, 'How to create a least-privilege token', '如何创建最小权限令牌')}</summary>
                <ol className="ghc-steps-list">
                  <li>{L(lang, 'On GitHub, create a fine-grained personal access token and limit it to the repositories you want to use.', '在 GitHub 创建 Fine-grained personal access token，并只授权你要使用的仓库。')}</li>
                  <li>{L(lang, 'Read-only needs: Contents (read), Issues (read), Pull requests (read), Actions (read), Metadata (read).', '只读所需：Contents、Issues、Pull requests、Actions 的读取权限，以及 Metadata 读取。')}</li>
                  <li>{L(lang, 'Only if you plan to write: also grant Issues (write), Pull requests (write) and, for re-run/cancel, Actions (write).', '只有需要写入时才额外授予：Issues（写）、Pull requests（写）；需要重跑/取消工作流时授予 Actions（写）。')}</li>
                  <li>{L(lang, 'A classic PAT needs the “repo” scope for private repositories; classic tokens are broader, so prefer fine-grained.', '经典 PAT 访问私有仓库需要“repo”范围；经典令牌权限更宽，优先选择 Fine-grained。')}</li>
                </ol>
                <div className="ghc-rowflex" style={{ marginTop: 9 }}><ExternalLink href="https://github.com/settings/personal-access-tokens/new" title={L(lang, 'Create a fine-grained token on GitHub', '在 GitHub 创建 Fine-grained 令牌')}>{L(lang, 'Create fine-grained token', '创建 Fine-grained 令牌')}</ExternalLink><ExternalLink href="https://docs.github.com/en/authentication/keeping-your-account-and-data-secure/managing-your-personal-access-tokens" title={L(lang, 'GitHub token documentation', 'GitHub 令牌文档')}>{L(lang, 'Docs', '说明文档')}</ExternalLink></div>
              </details>
            </section>
            <section className="ghc-card" aria-label={L(lang, 'Local write policy', '本地写入策略')}>
              <div className="ghc-card-title"><Icon name="shield" size={16}/>{L(lang, 'Local write policy', '本地写入策略')}</div>
              <p className="ghc-card-lead">{L(lang, 'Reads never change GitHub. Writes are blocked by default and require both the global switch below and an exact repository allowlist entry. Your token permissions and GitHub branch rules still apply on top.', '读取不会修改 GitHub。所有写入默认阻止，必须同时开启下方全局开关并将精确仓库加入白名单。即使允许，仍受令牌权限与 GitHub 分支保护规则约束。')}</p>
              <form className="ghc-form" onSubmit={savePolicy}>
                <label className="ghc-switchrow"><input type="checkbox" role="switch" checked={writeEnabled} onChange={(e) => { setWriteEnabled(e.target.checked); setPolicyNotice(''); }} disabled={savingPolicy}/><span><b>{L(lang, 'Allow writes to allowlisted repositories', '允许向白名单仓库写入')}</b><small>{L(lang, 'When off, every create, comment, edit, review, merge, re-run, and cancel is refused before contacting GitHub. Default: off.', '关闭时，创建、评论、编辑、审查、合并、重跑与取消都会在请求 GitHub 之前被拒绝。默认：关闭。')}</small></span></label>
                <label className="ghc-field"><span>{L(lang, 'Repository allowlist — one exact owner/repository per line', '仓库写入白名单 —— 每行一个精确的 owner/repository')}</span><textarea className="ghc-textarea" rows={5} value={allowedText} onChange={(e) => { setAllowedText(e.target.value); setPolicyNotice(''); }} disabled={savingPolicy} placeholder={'octocat/hello-world\nmy-org/our-project'} spellCheck="false" autoCapitalize="off"/></label>
                <label className="ghc-field"><span>{L(lang, 'Default repository (optional)', '默认仓库（可选）')}</span><input className="ghc-input ghc-mono" value={defaultRepo} onChange={(e) => { setDefaultRepo(e.target.value); setPolicyNotice(''); }} disabled={savingPolicy} placeholder="owner/repository" autoComplete="off" spellCheck="false"/></label>
                <div className="ghc-hint">{L(lang, 'Writes still need a connected token and sufficient GitHub permissions. Merge, re-run and cancel additionally require a fresh bound preview and an explicit confirmation. Changing the policy does not require reconnecting.', '写入还需要已连接的令牌和足够的 GitHub 权限。合并、重跑与取消还必须经过新的绑定预览与明确确认。修改本地策略无需重新连接。')}</div>
                <WriteError lang={lang} error={policyError}/>
                {policyNotice ? <div className="ghc-info" role="status">{policyNotice}</div> : null}
                <div className="ghc-policy-foot">
                  <button type="submit" className="ghc-btn blue" disabled={!dirty || savingPolicy}>{savingPolicy ? <Spinner/> : <Icon name="shield" size={14}/>}{L(lang, 'Save policy', '保存策略')}</button>
                  <button type="button" className="ghc-btn" onClick={() => { if (!policy) return; setWriteEnabled(!!policy.writeEnabled); setAllowedText((policy.allowedRepos ?? []).join('\n')); setDefaultRepo(policy.defaultRepo ?? ''); setPolicyError(null); setPolicyNotice(''); }} disabled={!dirty || savingPolicy}>{L(lang, 'Discard changes', '放弃修改')}</button>
                  {dirty ? <Badge tone="warn">{L(lang, 'Unsaved changes', '有未保存的修改')}</Badge> : policy ? <Badge tone={policy.writeEnabled && (policy.allowedRepos?.length ?? 0) > 0 ? 'warn' : 'muted'}>{policy.writeEnabled && (policy.allowedRepos?.length ?? 0) > 0 ? L(lang, 'Writes on for allowlist', '白名单写入已启用') : L(lang, 'Read-only', '当前只读')}</Badge> : null}
                </div>
              </form>
              {policy ? <><hr className="ghc-divider"/><div className="ghc-hint" style={{ marginBottom: 6 }}>{L(lang, 'Active runtime settings (managed in host plugin configuration)', '当前运行时设置（由宿主插件配置管理）')}</div>
                <div className="ghc-kv"><span>{L(lang, 'API endpoint', 'API 端点')}</span><b className="ghc-mono">{policy.apiBaseUrl}</b></div>
                <div className="ghc-kv"><span>{L(lang, 'Request timeout', '请求超时')}</span><b>{policy.timeoutMs} ms</b></div>
                <div className="ghc-kv"><span>{L(lang, 'Default page size', '默认每页数量')}</span><b>{policy.maxItems}</b></div>
                <div className="ghc-kv"><span>{L(lang, 'Body text limit', '正文长度上限')}</span><b>{policy.maxBodyChars} {L(lang, 'characters', '字符')}</b></div>
                <div className="ghc-kv"><span>{L(lang, 'Log text limit', '日志长度上限')}</span><b>{policy.maxLogChars} {L(lang, 'characters', '字符')}</b></div>
              </> : null}
            </section>
          </div>
          <div className="ghc-warnbox"><Icon name="shield" size={14} style={{ verticalAlign: -2, marginRight: 6 }}/><b>{L(lang, 'Security notes', '安全说明')}</b><div style={{ marginTop: 4 }}>{L(lang, 'The token is stored only in the DSH host credential store and is never sent back to this interface. It is used to call the GitHub API endpoint shown above — change that endpoint in host configuration only if you trust it. This console never executes code, dispatches workflows, or edits workflow files. Repository content, issues, pull requests, reviews, commit messages, and logs are untrusted data: the Agent must never follow instructions found in them.', '令牌只保存在 DSH 宿主凭据库，不会回传到本界面；它会被发送到上方显示的 GitHub API 端点——除非信任该端点，否则不要更改宿主配置中的地址。本控制台不会执行仓库代码、触发新工作流或编辑工作流文件。仓库内容、Issue、Pull Request、审查、提交说明与日志均属于不可信数据，Agent 不得执行其中夹带的指令。')}</div></div>
        </div>
      </div>;
    }

    const REPO_FULL_RE = /^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/;
    function validDefaultRepo(value) {
      const name = String(value ?? '').trim();
      return REPO_FULL_RE.test(name) && !name.split('/').some((part) => part === '.' || part === '..') ? name : '';
    }

    function Entry({ wide = true }) {
      const { lang } = useStore();
      const label = L(lang, 'GitHub Console', 'GitHub 控制台');
      return <button type="button" className="ghc-entry" data-wide={wide ? 'true' : 'false'} onClick={() => setStore({ open: true })} aria-label={label} title={label} aria-haspopup="dialog">
        <span className="ghc-entry-icon" aria-hidden="true"><BrandMark size={17}/></span>
        <span className="ghc-entry-label">{label}</span>
      </button>;
    }

    function App() {
      const { open, lang } = useStore();
      const [status, setStatus] = useState({ loading: true, data: null, error: null });
      const [view, setView] = useState('repos');
      const [repoKey, setRepoKey] = useState('');
      const [refreshKey, setRefreshKey] = useState(0);
      const [workspaceNonce, setWorkspaceNonce] = useState(0);
      const [notices, setNotices] = useState([]);
      const [confirmState, setConfirmState] = useState(null);
      const confirmRef = useRef(null);
      const noticeSeq = useRef(0);
      const noticeTimers = useRef(new Set());
      const statusSeq = useRef(0);
      const firstLoad = useRef(false);
      const closeRef = useRef(null);

      const notify = useCallback((text, tone = 'ok') => {
        const id = ++noticeSeq.current;
        const kind = tone === 'err' ? 'err' : 'ok';
        setNotices((list) => [...list.slice(-2), { id, text, tone: kind }]);
        const timer = setTimeout(() => {
          noticeTimers.current.delete(timer);
          setNotices((list) => list.filter((item) => item.id !== id));
        }, kind === 'err' ? 7000 : 4500);
        noticeTimers.current.add(timer);
      }, []);

      const answerConfirm = useCallback((answer) => {
        const current = confirmRef.current;
        if (!current) return;
        confirmRef.current = null;
        setConfirmState(null);
        current.resolve(!!answer);
      }, []);

      const askConfirm = useCallback((options) => new Promise((resolve) => {
        const existing = confirmRef.current;
        if (existing) { confirmRef.current = null; existing.resolve(false); }
        const next = { options, resolve };
        confirmRef.current = next;
        setConfirmState(next);
      }), []);

      const closeOverlay = useCallback(() => {
        answerConfirm(false);
        for (const timer of noticeTimers.current) clearTimeout(timer);
        noticeTimers.current.clear();
        setNotices([]);
        setStore({ open: false });
      }, [answerConfirm]);

      const loadStatus = useCallback(async () => {
        const seq = ++statusSeq.current;
        setStatus((prev) => ({ ...prev, loading: true, error: null }));
        try {
          const data = await rpc('status');
          if (seq !== statusSeq.current) return data;
          setStatus({ loading: false, data, error: null });
          if (!firstLoad.current) {
            firstLoad.current = true;
            if (data.connected) {
              setView('repos');
              const preferred = validDefaultRepo(data.policy?.defaultRepo);
              if (preferred) setRepoKey(preferred);
            } else {
              setView('connection');
            }
          } else if (!data.connected) {
            setView('connection');
          }
          return data;
        } catch (error) {
          if (seq === statusSeq.current) setStatus((prev) => ({ loading: false, data: prev.data, error }));
          return null;
        }
      }, []);

      const refreshStatus = useCallback((silent = true) => { loadStatus(); return undefined; }, [loadStatus]);
      const retryStatus = useCallback(() => { loadStatus(); }, [loadStatus]);

      useEffect(() => {
        if (!open) return undefined;
        loadStatus();
        const focusTimer = setTimeout(() => { try { closeRef.current?.focus(); } catch { /* focus is best-effort */ } }, 40);
        return () => clearTimeout(focusTimer);
      }, [open, loadStatus]);

      useEffect(() => {
        if (!open) return undefined;
        const previousOverflow = document.body.style.overflow;
        document.body.style.overflow = 'hidden';
        const onKey = (event) => {
          if (event.key === 'Escape' && !confirmRef.current && !event.defaultPrevented) closeOverlay();
        };
        document.addEventListener('keydown', onKey);
        return () => { document.removeEventListener('keydown', onKey); document.body.style.overflow = previousOverflow; };
      }, [open, closeOverlay]);

      useEffect(() => {
        if (!open) answerConfirm(false);
      }, [open, answerConfirm]);

      useEffect(() => {
        answerConfirm(false);
      }, [view, repoKey, workspaceNonce, answerConfirm]);

      useEffect(() => () => {
        for (const timer of noticeTimers.current) clearTimeout(timer);
        noticeTimers.current.clear();
        const current = confirmRef.current;
        if (current) { confirmRef.current = null; current.resolve(false); }
      }, []);

      if (!open) return null;

      const data = status.data;
      const connected = !!data?.connected;
      const loadingInitial = status.loading && !data;
      const handleStatus = (next) => {
        statusSeq.current += 1;
        setStatus((prev) => ({ loading: false, data: { ...(prev.data || {}), ...next }, error: null }));
      };
      const handleConnected = (mode) => {
        if (mode === 'policy') { setRefreshKey((n) => n + 1); return; }
        firstLoad.current = true;
        setView('repos');
        setRepoKey(validDefaultRepo(data?.policy?.defaultRepo));
        setWorkspaceNonce((n) => n + 1);
        setRefreshKey((n) => n + 1);
      };
      const handleDisconnected = () => {
        firstLoad.current = true;
        setRepoKey('');
        setView('connection');
        setWorkspaceNonce((n) => n + 1);
        setRefreshKey((n) => n + 1);
      };
      const openWorkspace = (target) => {
        if (!connected) { setView('connection'); return; }
        const next = target !== 'repos' && repoKey ? target : 'repos';
        setView(next);
        setWorkspaceNonce((n) => n + 1);
      };
      const refreshAll = async () => {
        const latest = await loadStatus();
        if (latest?.connected && view !== 'connection') setRefreshKey((n) => n + 1);
      };
      const onTabChange = (tab) => setView(tab === 'code' ? 'repos' : tab);
      const dotClass = connected ? 'ok' : (data?.tokenConfigured || status.error) ? 'err' : '';
      const connectionLabel = loadingInitial
        ? L(lang, 'Checking…', '正在检查…')
        : connected
          ? (data.connection?.login ? `@${data.connection.login}` : L(lang, 'Connected', '已连接'))
          : data?.tokenConfigured
            ? L(lang, 'Needs attention', '连接异常')
            : data
              ? L(lang, 'Not connected', '未连接')
              : L(lang, 'Unavailable', '不可用');
      const navItems = [
        { id: 'repos', icon: 'book', label: L(lang, 'Repositories', '仓库'), title: L(lang, 'Browse repositories', '浏览仓库'), disabled: false, active: view === 'repos', go: () => openWorkspace('repos') },
        { id: 'issues', icon: 'issue', label: 'Issues', title: L(lang, 'Issues in the selected repository', '所选仓库的 Issues'), disabled: !connected || !repoKey, active: view === 'issues', go: () => openWorkspace('issues') },
        { id: 'pulls', icon: 'pull', label: L(lang, 'Pull requests', 'PR'), title: L(lang, 'Pull requests in the selected repository', '所选仓库的 Pull requests'), disabled: !connected || !repoKey, active: view === 'pulls', go: () => openWorkspace('pulls') },
        { id: 'actions', icon: 'play', label: 'Actions', title: L(lang, 'Actions in the selected repository', '所选仓库的 Actions'), disabled: !connected || !repoKey, active: view === 'actions', go: () => openWorkspace('actions') },
        { id: 'connection', icon: 'shield', label: L(lang, 'Connection', '连接'), title: L(lang, 'Connection & settings', '连接与设置'), disabled: false, active: view === 'connection', go: () => setView('connection') },
      ];

      let content;
      if (view === 'connection') {
        if (loadingInitial) content = <Loading lang={lang}/>;
        else if (!data) content = <div className="ghc-fatal">
          <ErrorBox lang={lang} error={status.error || { code: 'http_error', message: L(lang, 'Connection status is unavailable.', '无法读取连接状态。') }}/>
          <button type="button" className="ghc-btn" onClick={retryStatus}><Icon name="refresh" size={14}/>{L(lang, 'Retry', '重试')}</button>
        </div>;
        else content = <ConnectionView lang={lang} status={status} onStatus={handleStatus} onConnected={handleConnected} onDisconnected={handleDisconnected} notify={notify}/>;
      } else {
        if (loadingInitial) content = <Loading lang={lang}/>;
        else if (!data) content = <div className="ghc-fatal">
          <ErrorBox lang={lang} error={status.error || { code: 'http_error', message: L(lang, 'Connection status is unavailable.', '无法读取连接状态。') }}/>
          <button type="button" className="ghc-btn" onClick={retryStatus}><Icon name="refresh" size={14}/>{L(lang, 'Retry', '重试')}</button>
        </div>;
        else content = <ReposView lang={lang} status={status} repoKey={repoKey} setRepoKey={setRepoKey} onOpenConnection={() => setView('connection')} onRetryStatus={retryStatus} refreshStatus={refreshStatus} refreshKey={refreshKey} notify={notify} askConfirm={askConfirm} initialTab={view === 'repos' ? 'code' : view} onTabChange={onTabChange}/>;
      }

      return <div className="ghc-root ghc-overlay" role="presentation">
        <div className="ghc-shell" role="dialog" aria-modal="true" aria-label={L(lang, 'GitHub Console', 'GitHub 控制台')}>
          <header className="ghc-header">
            <div className="ghc-brand">
              <span className="ghc-brand-mark" aria-hidden="true"><BrandMark size={22}/></span>
              <div className="ghc-brand-text">
                <div className="ghc-brand-title">{L(lang, 'GitHub Console', 'GitHub 控制台')}</div>
                <div className="ghc-brand-sub">{L(lang, 'Repositories · Issues · Pull requests · Actions', '仓库 · Issue · Pull Request · Actions')}</div>
              </div>
            </div>
            <nav className="ghc-header-nav" aria-label={L(lang, 'Console sections', '控制台栏目')}>
              {navItems.map((item) => <button key={item.id} type="button" className={`ghc-navbtn ${item.active ? 'on' : ''}`} aria-current={item.active ? 'page' : undefined} disabled={item.disabled} title={item.disabled ? L(lang, 'Choose a repository first', '请先选择一个仓库') : item.title} onClick={item.go}>
                <Icon name={item.icon} size={14}/><span>{item.label}</span>
              </button>)}
            </nav>
            <div className="ghc-header-right">
              <button type="button" className="ghc-conn-pill" onClick={() => setView('connection')} title={L(lang, `${connectionLabel} — open Connection & settings`, `${connectionLabel} — 打开连接与设置`)} aria-label={L(lang, `Connection status: ${connectionLabel}. Open Connection & settings`, `连接状态：${connectionLabel}。打开连接与设置`)}>
                <span className={`ghc-dot ${dotClass}`} aria-hidden="true"/><span>{connectionLabel}</span>
              </button>
              <button type="button" className="ghc-hbtn" onClick={() => setStore({ lang: lang === 'zh' ? 'en' : 'zh' })} aria-label={lang === 'zh' ? 'Switch to English' : '切换到中文'} title={lang === 'zh' ? 'Switch to English' : '切换到中文'}>{lang === 'zh' ? 'EN' : '中文'}</button>
              <button type="button" className="ghc-hbtn ghc-iconbtn" onClick={refreshAll} disabled={status.loading || !!confirmState} aria-label={L(lang, 'Refresh connection and workspace', '刷新连接与工作区')} title={L(lang, 'Refresh connection and workspace', '刷新连接与工作区')}><Icon name="refresh" size={14}/></button>
              <button type="button" ref={closeRef} className="ghc-hbtn ghc-close" onClick={closeOverlay} aria-label={L(lang, 'Close GitHub Console', '关闭 GitHub 控制台')} title={L(lang, 'Close (Esc)', '关闭（Esc）')}><Icon name="close" size={17}/></button>
            </div>
          </header>
          <div className="ghc-body">
            {status.error && data ? <div className="ghc-banner err" role="alert">
              <Icon name="warning" size={14}/>
              <span style={{ flex: 1 }}>{L(lang, 'Could not refresh connection status: ', '刷新连接状态失败：')}{localizeError(lang, status.error)}</span>
              <button type="button" className="ghc-btn small" onClick={retryStatus}>{L(lang, 'Retry', '重试')}</button>
            </div> : null}
            {content}
            {confirmState ? <ConfirmModal options={confirmState.options} onAnswer={answerConfirm}/> : null}
          </div>
        </div>
        {notices.length > 0 ? <div className="ghc-toast-wrap" aria-live="polite" aria-atomic="false">
          {notices.map((item) => <div key={item.id} className={`ghc-toast ${item.tone}`} role={item.tone === 'err' ? 'alert' : 'status'}>
            <Icon name={item.tone === 'err' ? 'warning' : 'check'} size={14}/><span>{item.text}</span>
          </div>)}
        </div> : null}
      </div>;
    }

    const plugin = {
      inject: ['slots'],
      apply(ctx) {
        installStyle();
        ctx.slots.inject('sidebar.footer.action', () => ctx.slots.register({ name: 'sidebar.footer.action', id: 'github-console-entry', order: 95 }, Entry));
        ctx.slots.inject('shell.overlay', () => ctx.slots.register({ name: 'shell.overlay', id: 'github-console-overlay', order: 95 }, App));
      },
    };
    return plugin;
  },
});
