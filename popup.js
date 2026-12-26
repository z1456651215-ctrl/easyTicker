import{CONSTANTS,MARKET_TYPE,QUOTE_REFRESH_INTERVAL_MS,getMarketCategoryCode}from"./common.js";
import { ETF_QUOTE_URL, getEtfQuoteSymbol, parseEtfPremiums } from "./premium.mjs";
const chrome=globalThis.easyTickerChrome||globalThis.chrome;const App={state:{allStocks:[],stocks:[],showTrendChart:!0,colorOption:"red-up",priceFlashEnabled:!0,windowOpacity:95,percentOnlyMode:!1,showEtfPremium:!1,currentLang:"zh_CN",i18nData:{},evtSource:null,decimalMap:{},marketCategory:"ALL",marketCategoryEnable:!1},init(){chrome.storage.sync.get(["app_version"],t=>{const e=t.app_version;!e||e!==CONSTANTS.CURRENT_VERSION&&CONSTANTS.NEED_CLEANUP?chrome.storage.sync.clear(()=>{chrome.storage.sync.set({app_version:CONSTANTS.CURRENT_VERSION},()=>{this.initializeApp()})}):(e!==CONSTANTS.CURRENT_VERSION&&chrome.storage.sync.set({app_version:CONSTANTS.CURRENT_VERSION}),this.initializeApp())})},initializeApp(){const t=()=>{chrome.storage.local.set({from_popup:!0},()=>{const t=chrome.runtime.getURL("options.html");chrome.runtime.openOptionsPage?chrome.runtime.openOptionsPage():window.open(t)})},e=document.getElementById("btn-set");e&&(e.onclick=t);const s=document.getElementById("list");s&&s.addEventListener("click",e=>{e.target.closest(".tip")&&t()}),this.loadSettings(()=>{this.initI18n(()=>{this.renderInitialList(),this.connectSSE(),this.startImageTimer()})})},loadSettings(t){chrome.storage.sync.get(["myStocks","showSettingsBtn","showTrendChart","colorOption","refreshInterval","language","displayMode","marketCategoryEnable","marketCategory","priceFlashEnabled","windowOpacity","percentOnlyMode","showEtfPremium"],e=>{const s=e.myStocks||[];this.state.allStocks=s.filter(t=>!1!==t.enabled),this.state.percentOnlyMode=!0===e.percentOnlyMode,this.state.showEtfPremium=e.showEtfPremium===true,this.state.showTrendChart=!this.state.percentOnlyMode,this.state.colorOption=e.colorOption||"red-up",this.state.priceFlashEnabled=!1!==e.priceFlashEnabled,this.state.windowOpacity=parseInt(e.windowOpacity,10)||95,(()=>{const t=Math.max(25,Math.min(100,this.state.windowOpacity))/100;document.body.style.setProperty("--ticker-bg-opacity",t),document.body.style.setProperty("--ticker-content-opacity",t)})(),this.state.refreshInterval=e.refreshInterval||QUOTE_REFRESH_INTERVAL_MS,this.state.displayMode=e.displayMode||"s",this.state.marketCategoryEnable=!0===e.marketCategoryEnable,this.state.marketCategory=e.marketCategory||"ALL",this.filterStocks();let a="zh_CN";const o=navigator.language||navigator.userLanguage;if(o&&!o.toLowerCase().startsWith("zh")&&(a="en"),this.state.currentLang=e.language||a,this.applyColorTheme(),this.applyDisplayMode(),document.body.classList.toggle("percent-only-mode",this.state.percentOnlyMode),globalThis.easyTickerDesktop?.setPercentOnlyMode?.(this.state.percentOnlyMode),document.body.classList.toggle("no-price-flash",!this.state.priceFlashEnabled),this.state.priceFlashEnabled||document.querySelectorAll(".flash-up,.flash-down").forEach(t=>t.classList.remove("flash-up","flash-down")),this.state.showTrendChart)document.body.style.width="";else{const t=window.getComputedStyle(document.body),e=parseInt(t.width,10);isNaN(e)||(document.body.style.width=e-70+"px")}const n=document.getElementById("list"),r=document.getElementById("footer"),i=!1!==e.showSettingsBtn;this.renderMarketTabs();this.state.stocks.length>0||i||this.state.marketCategoryEnable?(r.classList.remove("hidden"),n.classList.remove("full")):(r.classList.add("hidden"),n.classList.add("full")),t&&t()})},filterStocks(){this.state.stocks=this.state.allStocks.filter(t=>"ALL"===this.state.marketCategory||!this.state.marketCategoryEnable||getMarketCategoryCode(t.market)===this.state.marketCategory)},renderMarketTabs(){const t=document.getElementById("market-tabs");if(!t)return;if(!this.state.marketCategoryEnable)return void(t.style.display="none");t.style.display="flex",t.innerHTML="";[{key:"ALL",text:"全"},{key:"CN",text:"中"},{key:"HK",text:"港"},{key:"US",text:"美"},{key:"OTR",text:"其他"}].forEach(e=>{const s=document.createElement("div");s.className="tab-item",this.state.marketCategory===e.key&&s.classList.add("active"),s.textContent="en"===this.state.currentLang?e.key:e.text,s.onclick=()=>{this.state.marketCategory!==e.key&&(this.state.marketCategory=e.key,chrome.storage.sync.set({marketCategory:e.key}),this.renderMarketTabs(),this.filterStocks(),this.renderInitialList(),this.connectSSE())},t.appendChild(s)})},applyColorTheme(){document.body.classList.remove("swap-colors","color-black-up","color-gray-up"),"green-up"===this.state.colorOption?document.body.classList.add("swap-colors"):"black-up"===this.state.colorOption?document.body.classList.add("color-black-up"):"gray-up"===this.state.colorOption&&document.body.classList.add("color-gray-up")},applyDisplayMode(){document.body.classList.remove("mode-xs","mode-s","mode-m","mode-l","mode-xl"),this.state.displayMode&&document.body.classList.add(`mode-${this.state.displayMode}`)},renderInitialList(){const t=document.getElementById("list");t.innerHTML="";const e=this.state.stocks;if(0===e.length){const e=0===this.state.allStocks.length?this.t("popupNoStocks")||"暂无自选股<br>请点击配置添加":this.t("popupNoMatch")||"该分类无自选股<br>请点击配置添加";return void(t.innerHTML=`<li class="tip">${e}</li>`)}const s=document.createDocumentFragment();e.forEach(t=>{const e=`${t.market}.${t.code}`,a=`${t.market}_${t.code}`,o=this.state.showTrendChart?`${CONSTANTS.TREND_IMG_API}&nid=${e}&timespan=${Date.now()}`:"",n=this.state.showTrendChart?"":'style="display:none"',r=this.state.showTrendChart?`<img src="${o}" />`:"",i=document.createElement("li");i.className="flat",i.dataset.key=a,i.id=`row-${a}`;const c=this.getStockDisplay(t),l=c.displayName,d=c.displayCode;i.innerHTML=`\n                <div class="stock-info">\n                    <div class="stock-name">${l}</div>\n                    <div class="stock-code">${d}</div>\n                </div>\n                <div class="trend-col" id="t-${a}" ${n}>${r}</div>\n                <div class="stock-price">\n                    <span class="p-val">--</span>\n                    <div class="quote-rates"><span class="p-pct">--%</span><span class="p-premium" hidden></span></div>\n                </div>\n            `,s.appendChild(i)}),t.appendChild(s)},connectSSE(){this.startPremiumQuotes();if(this.state.evtSource&&(this.state.evtSource.close(),this.state.evtSource=null),!this.state.stocks.length)return;const t=this.state.stocks.map(t=>`${t.market}.${t.code}`).join(","),e=`${CONSTANTS.PRICE_API_SSE}${t}&_=${Date.now()}`;this.state.evtSource=new EventSource(e),this.state.evtSource.onmessage=t=>{try{const e=JSON.parse(t.data);e.data&&e.data.diff&&this.updatePrices(e.data.diff)}catch(t){console.error("SSE Parse Error",t)}},this.state.evtSource.onerror=t=>{}},updatePrices(t){Object.values(t).forEach(t=>{const e=t.f12,s=`${t.f13}_${e}`,a=document.getElementById(`row-${s}`);if(!a)return;const o=`${t.f13}.${t.f12}`;void 0!==t.f1&&(this.state.decimalMap[o]=t.f1);const n=void 0!==t.f1?t.f1:this.state.decimalMap[o]||2,r=null===t.f2||void 0===t.f2?"--":(t.f2/Math.pow(10,n)).toFixed(n),i=t.f3,c=a.querySelector(".p-val"),l=a.querySelector(".p-pct");if(c&&c.textContent!==r){const t=parseFloat(c.textContent),e=parseFloat(r);c.textContent=r,a.classList.remove("flash-up","flash-down"),this.state.priceFlashEnabled&&(a.offsetWidth,isNaN(t)||isNaN(e)||(e>t?a.classList.add("flash-up"):e<t&&a.classList.add("flash-down")))}if(l&&null!=i){const t=(i/100).toFixed(2)+"%";l.textContent=(i>0?"+":"")+t,a.classList.remove("up","down","flat"),i>0?a.classList.add("up"):i<0?a.classList.add("down"):a.classList.add("flat")}})},
  startPremiumQuotes() {
    this.premiumController?.abort();
    if (!globalThis.easyTickerDesktop || !this.state.percentOnlyMode || !this.state.showEtfPremium) {
      for (const label of document.querySelectorAll(".p-premium:not([hidden])")) label.hidden = true;
      return;
    }

    const rows = new Map();
    for (const stock of this.state.stocks) {
      const symbol = getEtfQuoteSymbol(stock);
      if (!symbol) continue;
      const row = document.getElementById(`row-${stock.market}_${stock.code}`);
      const label = row?.querySelector(".p-premium");
      if (label) rows.set(symbol, label);
    }
    if (!rows.size) return;

    const controller = new AbortController();
    this.premiumController = controller;
    const labelText = this.t("popupPremiumLabel") || "溢价";
    const tooltip = this.t("popupPremiumTooltip") || "腾讯行情折溢价率（IOPV）";
    const url = ETF_QUOTE_URL + [...rows.keys()].join(",");
    const update = async () => {
      let premiums;
      try {
        const signal = AbortSignal.any([controller.signal, AbortSignal.timeout(QUOTE_REFRESH_INTERVAL_MS - 250)]);
        const response = await fetch(url, { cache: "no-store", signal });
        if (!response.ok) return;
        const body = new TextDecoder("gb18030").decode(await response.arrayBuffer());
        premiums = parseEtfPremiums(body);
      } catch {
        return;
      }
      if (controller.signal.aborted) return;

      for (const [symbol, label] of rows) {
        const quote = premiums.get(symbol);
        label.hidden = !quote;
        if (quote) {
          label.textContent = `${labelText} ${quote.rate > 0 ? "+" : ""}${quote.rate.toFixed(2)}%`;
          label.title = quote.time ? `${tooltip} · ${quote.time}` : tooltip;
        }
      }
    };
    const timer = setInterval(update, QUOTE_REFRESH_INTERVAL_MS);
    controller.signal.addEventListener("abort", () => clearInterval(timer), { once: true });
    update();
  },
  startImageTimer(){this.imageTimer&&clearInterval(this.imageTimer),this.imageTimer=setInterval(()=>{if(!this.state.showTrendChart)return;const t=Date.now();document.querySelectorAll(".trend-col img").forEach(e=>{const s=new URL(e.src);s.searchParams.set("timespan",t),e.src=s.toString()})},this.state.refreshInterval||QUOTE_REFRESH_INTERVAL_MS)},initI18n(t){const e=`_locales/${this.state.currentLang||"zh_CN"}/messages.json`;fetch(chrome.runtime.getURL(e)).then(t=>t.json()).then(e=>{this.state.i18nData=e,t&&t()}).catch(e=>{console.error("Load Locale Error",e),t&&t()})},t(t){return this.state.i18nData&&this.state.i18nData[t]?this.state.i18nData[t].message:""},getStockDisplay(t){const e=t.type||"";let s=t.shortName||t.name||t.code,a=`${e}·${t.code}`;if("en"===this.state.currentLang){s=t.code;const e=MARKET_TYPE[t.market];a=e||t.code}return{displayName:s,displayCode:a}}};const STORAGE_REFRESH_KEYS=new Set(["myStocks","showSettingsBtn","showTrendChart","colorOption","refreshInterval","language","displayMode","marketCategoryEnable","marketCategory","priceFlashEnabled","windowOpacity","percentOnlyMode"]);
chrome.storage.onChanged?.addListener((changes, area) => {
  if (area !== "sync") return;
  if (Object.keys(changes).some((key) => STORAGE_REFRESH_KEYS.has(key))) {
    App.loadSettings(() => App.initI18n(() => {
      App.renderInitialList();
      App.connectSSE();
      App.startImageTimer();
    }));
  } else if (changes.showEtfPremium) {
    App.state.showEtfPremium = changes.showEtfPremium.newValue === true;
    App.startPremiumQuotes();
  }
});
document.addEventListener("DOMContentLoaded", () => App.init());
window.addEventListener("unload", () => {
  App.state.evtSource?.close();
  App.premiumController?.abort();
});
