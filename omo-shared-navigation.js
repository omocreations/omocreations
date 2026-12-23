/* OMO Creations shared operational navigation. UI-only: does not change auth, data, or transactions. */
(() => {
  'use strict';
  if (window.__OMO_SHARED_NAV__) return;
  window.__OMO_SHARED_NAV__ = true;
  const links = [
    ['admin-dashboard.html','Dashboard','fa-gauge-high'],
    ['inventory.html','Inventory','fa-boxes-stacked'],
    ['store.html','Store','fa-store'],
    ['purchases.html','Purchases','fa-cart-shopping'],
    ['sales.html','Sales','fa-cash-register'],
    ['returns.html','Returns','fa-rotate-left'],
    ['accounting.html','Accounting','fa-book-open'],
    ['finance.html','Finance','fa-chart-line'],
    ['attendant-dashboard.html','Attendant','fa-user-tie'],
    ['kiosk.html','Kiosk','fa-user-clock']
  ];
  const current = location.pathname.split('/').pop() || 'index.html';
  const bar = document.createElement('nav');
  bar.className = 'omo-global-nav';
  bar.setAttribute('aria-label','OMO Creations operational navigation');
  bar.innerHTML = `<a class="omo-nav-brand" href="admin-dashboard.html"><span class="omo-brand-mark">O</span><span>OMO <b>CREATIONS</b><small>OPERATIONS</small></span></a><div class="omo-nav-links">${links.map(([href,label,icon]) => `<a href="${href}" class="${current===href?'is-current':''}" ${current===href?'aria-current="page"':''}><i class="fa ${icon}" aria-hidden="true"></i><span>${label}</span></a>`).join('')}</div><button class="omo-nav-menu" type="button" aria-label="Toggle navigation" aria-expanded="false"><i class="fa fa-bars"></i></button>`;
  const style = document.createElement('style');
  style.textContent = `
    .omo-global-nav{position:relative;z-index:1200;width:100%;min-height:64px;flex:0 0 auto;box-sizing:border-box;display:flex;align-items:center;gap:22px;padding:9px clamp(12px,2vw,28px);background:#171923;color:#fff;border-bottom:1px solid rgba(255,255,255,.1);font-family:inherit}
    .omo-nav-brand{display:flex;align-items:center;gap:10px;flex:0 0 auto;color:#fff;text-decoration:none;font-size:13px;letter-spacing:.7px;line-height:1.15}
    .omo-nav-brand b{font-weight:800}.omo-nav-brand small{display:block;font-size:8px;letter-spacing:2px;color:#b6bac7;margin-top:3px}
    .omo-brand-mark{width:34px;height:34px;border-radius:10px;display:grid;place-items:center;background:#e9a93b;color:#171923;font-weight:900;font-size:19px}
    .omo-nav-links{display:flex;align-items:center;gap:4px;flex:1;overflow-x:auto;scrollbar-width:thin;scrollbar-color:#606575 transparent}
    .omo-nav-links a{display:flex;align-items:center;gap:7px;white-space:nowrap;padding:10px 11px;border-radius:9px;color:#d0d3dc;text-decoration:none;font-size:12px;font-weight:600;transition:background .18s,color .18s}
    .omo-nav-links a i{font-size:13px}.omo-nav-links a:hover{background:rgba(255,255,255,.09);color:#fff}.omo-nav-links a.is-current{background:#e9a93b;color:#171923}
    .omo-nav-menu{display:none;border:0;border-radius:8px;background:#303442;color:#fff;padding:10px 12px;font-size:16px}
    @media(max-width:900px){.omo-global-nav{gap:10px;flex-wrap:wrap}.omo-nav-brand{margin-right:auto}.omo-nav-menu{display:block}.omo-nav-links{display:none;flex-basis:100%;flex-direction:column;align-items:stretch;max-height:65vh;overflow:auto;padding:4px 0}.omo-nav-links.is-open{display:flex}.omo-nav-links a{padding:12px}}
  `;
  document.head.appendChild(style);
  const insert = () => { if (bar.isConnected) return; const host = document.querySelector('.main-content') || document.querySelector('.wrap') || document.body; host.insertBefore(bar, host.firstChild); };
  if (document.body) insert(); else document.addEventListener('DOMContentLoaded',insert,{once:true});
  const menu = bar.querySelector('.omo-nav-menu');
  menu.addEventListener('click',()=>{const open=bar.querySelector('.omo-nav-links').classList.toggle('is-open');menu.setAttribute('aria-expanded',String(open));menu.innerHTML=open?'<i class="fa fa-times"></i>':'<i class="fa fa-bars"></i>';});
})();
