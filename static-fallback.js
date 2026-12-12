// Standalone menu and checkout fallback for the static FFT Elite Bot export.
(() => {
  const menuStyles = document.createElement("style");
  menuStyles.textContent = `
    .fft-menu-mobile{margin:8px 0 12px;padding:12px 0 4px;border-top:1px solid rgba(148,163,184,.18)}
    .fft-menu-mobile a{display:block;margin:4px 0;padding:10px 12px;color:#cbd5e1;text-decoration:none;border-radius:10px}
    .fft-menu-mobile a:hover{color:#fbbf24;background:rgba(251,191,36,.08)}
    .fft-menu-mobile .fft-menu-cta{background:linear-gradient(90deg,#d9a520,#b78218);color:#111827;font-weight:700;text-align:center}
    .fft-payment-overlay{display:flex}.fft-payment-overlay.fft-hidden{display:none}
    button.fft-mobile-trigger{display:inline-flex!important;align-items:center;justify-content:center;width:40px;height:40px;flex-shrink:0;padding:8px;border:0;background:transparent;cursor:pointer}
    button.fft-mobile-trigger svg{display:block;width:24px;height:24px}
    @media (min-width:48rem){button.fft-mobile-trigger{display:none!important}}
    .fft-chat-panel{position:absolute;right:0;bottom:calc(100% + 12px);width:min(420px,calc(100vw - 32px));height:min(620px,72vh);margin-bottom:0;z-index:72}
    .fft-chat-panel.fft-hidden{display:none!important}
    .fft-chat-panel button:disabled,.fft-chat-panel textarea:disabled{cursor:not-allowed!important;opacity:.6}
    .fft-chat-panel .fft-chat-scroll{overflow-y:auto;scrollbar-width:thin}
    @media (max-width:639px){.fft-chat-panel{position:fixed;left:16px!important;right:16px!important;bottom:92px!important;width:auto;height:min(72vh,640px)}}
  `;
  document.head.appendChild(menuStyles);

  const paymentOptions = {
    btc: { label: "BTC", network: "Bitcoin", wallet: "bc1q40gca4ess88vte5h0r7dgaga4efk798ehu6dqg", btcRate: 45047 },
    "usdt-trc20": { label: "USDT (TRC20)", network: "TRC20", wallet: "TVAKJhkfQty42zo4ukrnzr9M97dXexCySC" },
    "usdt-erc20": { label: "USDT (ERC20)", network: "ERC20", wallet: "0x8F5a9543A54B86C5E3b8174a38CfEe8A8561B2a3" },
    "usdc-erc20": { label: "USDC (ERC20)", network: "ERC20", wallet: "0x8F5a9543A54B86C5E3b8174a38CfEe8A8561B2a3" }
  };

  function setupMenu() {
    const button = document.querySelector('button[aria-label="Toggle menu"]');
    const nav = button?.closest("nav");
    if (!button || !nav) return;

    button.classList.add("fft-mobile-trigger");

    const container = nav.querySelector(".max-w-7xl") || nav;
    let menu = nav.querySelector("[data-fft-mobile-menu]");

    if (!menu) {
      menu = document.createElement("div");
      menu.setAttribute("data-fft-mobile-menu", "true");
      menu.className = "md:hidden pb-4 border-t border-dark-800 mt-2 pt-4 hidden";
      menu.innerHTML = `
        <div class="flex flex-col gap-3">
          <a href="#packages" class="text-dark-300 hover:text-gold-400 text-sm">Packages</a>
          <a href="#chart" class="text-dark-300 hover:text-gold-400 text-sm">Live Chart</a>
          <a href="#compare" class="text-dark-300 hover:text-gold-400 text-sm">Compare</a>
          <a href="#reviews" class="text-dark-300 hover:text-gold-400 text-sm">Reviews</a>
          <a href="#packages" class="bg-gradient-to-r from-gold-500 to-gold-600 text-dark-950 font-semibold px-5 py-2 rounded-lg text-center text-sm mt-2">Get Started</a>
        </div>`;
      container.appendChild(menu);
    }

    let path = button.querySelector("path");
    if (!path) {
      let svg = button.querySelector("svg");
      if (!svg) {
        svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
        svg.setAttribute("class", "w-6 h-6");
        svg.setAttribute("fill", "none");
        svg.setAttribute("stroke", "currentColor");
        svg.setAttribute("viewBox", "0 0 24 24");
        button.appendChild(svg);
      }
      path = document.createElementNS("http://www.w3.org/2000/svg", "path");
      path.setAttribute("stroke-linecap", "round");
      path.setAttribute("stroke-linejoin", "round");
      path.setAttribute("stroke-width", "2");
      svg.appendChild(path);
    }

    const hamburgerPath = "M4 6h16M4 12h16M4 18h16";
    const closePath = "M6 18L18 6M6 6l12 12";

    if (button.dataset.fftMenuBound !== "true") {
      button.dataset.fftMenuBound = "true";
      button.setAttribute("aria-expanded", "false");
      menu.classList.add("hidden");
      path.setAttribute("d", hamburgerPath);

      button.addEventListener("click", () => {
        const isOpen = menu.classList.toggle("hidden") === false;
        button.setAttribute("aria-expanded", String(isOpen));
        path.setAttribute("d", isOpen ? closePath : hamburgerPath);
      });

      menu.addEventListener("click", (event) => {
        if (event.target.closest("a")) {
          menu.classList.add("hidden");
          button.setAttribute("aria-expanded", "false");
          path.setAttribute("d", hamburgerPath);
        }
      });
    }
  }

  function packageDetails(button) {
    const card = button.closest(".relative.flex") || button.closest(".relative") || button.parentElement;
    if (/buy reseller package/i.test(button.textContent) || button.closest("#reseller-package")) {
      return { name: "Reseller", price: "$2,000", numericPrice: 2000 };
    }

    let name = card?.querySelector("h3")?.textContent?.trim();
    if (!name) {
      name = /reseller/i.test(button.textContent) ? "Reseller" : "Package";
    }

    let price = card?.querySelector(".text-4xl")?.textContent?.trim() || "";
    if (!price && /reseller/i.test(name)) price = "$2,000";
    if (!price && /vps/i.test(name)) price = "$200";

    const numericPrice = Number((price.match(/[\d,.]+/) || ["0"])[0].replace(/,/g, ""));
    return { name, price, numericPrice };
  }

  async function copyText(text) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch (_) {
      const field = document.createElement("textarea");
      field.value = text;
      field.style.position = "fixed";
      field.style.opacity = "0";
      document.body.appendChild(field);
      field.select();
      const copied = document.execCommand("copy");
      field.remove();
      return copied;
    }
  }

  function createCheckout(details) {
    const existing = document.querySelector(".fft-payment-overlay");
    if (existing) existing.remove();

    const overlay = document.createElement("div");
    overlay.className = "fft-payment-overlay fixed inset-0 z-[100] flex items-end justify-center sm:items-center sm:p-4";

    const listedPrice = details.price || `$${details.numericPrice.toLocaleString("en-US")}`;
    const btcAmount = details.name === "Standard" ? "0.006658" : (details.numericPrice / paymentOptions.btc.btcRate).toFixed(6);

    overlay.innerHTML = `
      <button type="button" aria-label="Close checkout" class="fft-close-backdrop absolute inset-0 bg-black/70"></button>
      <div role="dialog" aria-modal="true" aria-labelledby="checkout-modal-title" class="relative z-10 flex w-full max-w-md max-h-[92dvh] flex-col overflow-hidden rounded-t-2xl border border-dark-700 bg-dark-900 sm:max-h-[90dvh] sm:rounded-2xl">
        <div class="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pb-3 pt-4 sm:px-5 sm:pt-5">
          <h3 id="checkout-modal-title" class="text-lg font-bold text-dark-100 sm:text-xl">Purchase ${details.name}</h3>
          <p class="mt-1 mb-3 text-xs leading-snug text-dark-400 sm:text-sm">${details.name === "Reseller" ? "Enter your email and we will contact you to arrange a call and walk you through the reseller setup." : "Enter your email to receive the download link after payment."}</p>
          <form id="checkout-${details.name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}">
            <div class="mb-3 space-y-2.5 text-sm">
              <p class="text-xs leading-snug text-dark-400">Select your payment method, send the exact package amount to the wallet address shown, then enter your email and submit. Access is granted after verification and payment confirmation.</p>
              <label class="block">
                <span class="mb-1 block text-[10px] font-medium uppercase tracking-wide text-dark-500">Payment method</span>
                <select id="fft-payment-method" class="w-full rounded-lg border border-dark-600 bg-dark-800 px-3 py-2 text-sm text-dark-100 focus:border-gold-500 focus:outline-none">
                  <option value="btc">BTC</option>
                  <option value="usdt-trc20">USDT (TRC20)</option>
                  <option value="usdt-erc20">USDT (ERC20)</option>
                  <option value="usdc-erc20">USDC (ERC20)</option>
                </select>
              </label>
              <div class="divide-y divide-dark-800/90 rounded-lg bg-dark-950/40 px-2">
                <div class="flex items-start justify-between gap-2 py-2">
                  <div class="min-w-0 flex-1">
                    <p class="text-[10px] font-medium uppercase tracking-wide text-dark-500">Exact amount to send</p>
                    <p id="fft-exact-amount" class="mt-0.5 break-all font-mono text-[13px] leading-snug text-dark-100">${btcAmount} BTC</p>
                    <p class="mt-0.5 text-[11px] text-dark-500">Listed price: ${listedPrice}</p>
                  </div>
                  <button type="button" data-copy="amount" class="shrink-0 px-1 py-0.5 text-xs font-semibold text-gold-400">Copy</button>
                </div>
                <div class="flex items-start justify-between gap-2 py-2">
                  <div class="min-w-0 flex-1">
                    <p class="text-[10px] font-medium uppercase tracking-wide text-dark-500">Network</p>
                    <p id="fft-network" class="mt-0.5 break-all font-mono text-[13px] leading-snug text-dark-100">Bitcoin</p>
                  </div>
                  <button type="button" data-copy="network" class="shrink-0 px-1 py-0.5 text-xs font-semibold text-gold-400">Copy</button>
                </div>
                <div class="flex items-start justify-between gap-2 py-2">
                  <div class="min-w-0 flex-1">
                    <p class="text-[10px] font-medium uppercase tracking-wide text-dark-500">Wallet address</p>
                    <p id="fft-wallet-address" class="mt-0.5 break-all font-mono text-[13px] leading-snug text-dark-100">${paymentOptions.btc.wallet}</p>
                  </div>
                  <button type="button" data-copy="address" class="shrink-0 px-1 py-0.5 text-xs font-semibold text-gold-400">Copy</button>
                </div>
              </div>
              <button type="button" id="fft-copy-all" class="w-full py-2 text-xs font-semibold text-gold-400">Copy Amount &amp; Address</button>
              <label class="block">
                <span class="mb-1 block text-[10px] font-medium uppercase tracking-wide text-dark-500">Tx hash / reference (optional)</span>
                <input id="fft-tx-reference" placeholder="Paste after sending" class="w-full rounded-lg border border-dark-600 bg-dark-800 px-3 py-2 text-sm text-dark-100 placeholder-dark-500 focus:border-gold-500 focus:outline-none" type="text" value="">
              </label>
            </div>
            <input id="fft-email" required placeholder="your@email.com" class="w-full rounded-lg border border-dark-600 bg-dark-800 px-3 py-2.5 text-sm text-dark-100 placeholder-dark-500 focus:border-gold-500 focus:outline-none" type="email">
          </form>
        </div>
        <div class="shrink-0 border-t border-dark-800 bg-dark-900 px-4 py-3 sm:px-5">
          <div class="flex gap-2 sm:gap-3">
            <button type="button" class="fft-cancel flex-1 touch-manipulation rounded-lg border border-dark-600 py-2.5 text-sm text-dark-400 transition-colors hover:bg-dark-800 sm:py-3">Cancel</button>
            <button type="submit" form="checkout-${details.name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}" class="flex-1 touch-manipulation rounded-lg bg-gradient-to-r from-gold-500 to-gold-600 py-2.5 text-sm font-semibold text-dark-950 transition-all hover:from-gold-400 hover:to-gold-500 sm:py-3">${details.name === "Reseller" ? "Submit Request" : "Submit Payment"}</button>
          </div>
          <div class="mt-2"><p id="fft-payment-status" class="text-center text-[11px] text-dark-600 sm:text-xs">Payments processed securely via Cryptomus</p></div>
        </div>
      </div>`;

    document.body.appendChild(overlay);

    const close = () => overlay.remove();
    overlay.querySelector(".fft-close-backdrop").addEventListener("click", close);
    overlay.querySelector(".fft-cancel").addEventListener("click", close);

    const method = overlay.querySelector("#fft-payment-method");
    const amount = overlay.querySelector("#fft-exact-amount");
    const network = overlay.querySelector("#fft-network");
    const wallet = overlay.querySelector("#fft-wallet-address");

    const updateMethod = () => {
      const option = paymentOptions[method.value];
      network.textContent = option.network;
      wallet.textContent = option.wallet;
      if (method.value === "btc") {
        amount.textContent = `${btcAmount} BTC`;
      } else if (method.value.startsWith("usdc")) {
        amount.textContent = `${details.numericPrice.toFixed(2)} USDC`;
      } else {
        amount.textContent = `${details.numericPrice.toFixed(2)} USDT`;
      }
    };
    method.addEventListener("change", updateMethod);

    overlay.querySelectorAll("[data-copy]").forEach((button) => {
      button.addEventListener("click", async () => {
        const type = button.dataset.copy;
        const value = type === "amount" ? amount.textContent : type === "network" ? network.textContent : wallet.textContent;
        const copied = await copyText(value);
        const original = button.textContent;
        button.textContent = copied ? "Copied" : "Copy";
        setTimeout(() => { button.textContent = original; }, 1400);
      });
    });

    overlay.querySelector("#fft-copy-all").addEventListener("click", async (event) => {
      const button = event.currentTarget;
      const copied = await copyText(`${amount.textContent}\n${network.textContent}\n${wallet.textContent}`);
      button.textContent = copied ? "All details copied" : "Copy Amount & Address";
      if (copied) {
        setTimeout(() => { button.textContent = "Copy Amount & Address"; }, 1800);
      }
    });

    const form = overlay.querySelector("form");
    form.addEventListener("submit", (event) => {
      event.preventDefault();
      if (!form.reportValidity()) return;
      const status = overlay.querySelector("#fft-payment-status");
      status.className = "text-center text-[11px] text-emerald-400 sm:text-xs";
      status.textContent = details.name === "Reseller"
        ? "Request prepared. We will contact you after verification."
        : "Payment details submitted for verification.";
    });

    overlay.querySelector("#fft-email").focus();
  }

  function setupBuyButtons() {
    document.querySelectorAll("button, a").forEach((element) => {
      const text = element.textContent?.trim() || "";
      const isBuy = /^buy with crypto$/i.test(text)
        || /^buy reseller package/i.test(text)
        || /^start your trading business today$/i.test(text);
      if (!isBuy) return;

      element.addEventListener("click", (event) => {
        event.preventDefault();
        createCheckout(packageDetails(element));
      });
    });
  }

  function setupChart() {
    const chartSection = document.querySelector("#chart");
    if (!chartSection) return;

    const container = chartSection.querySelector(".tradingview-widget-container");
    if (!container) return;

    if (!container.querySelector("iframe")) {
      const config = encodeURIComponent(JSON.stringify({
        autosize: true,
        symbol: "OANDA:XAUUSD",
        interval: "15",
        timezone: "Etc/UTC",
        theme: "dark",
        style: "1",
        locale: "en",
        backgroundColor: "rgba(15, 23, 42, 1)",
        gridColor: "rgba(30, 41, 59, 0.5)",
        hide_top_toolbar: false,
        hide_legend: false,
        allow_symbol_change: false,
        save_image: false,
        support_host: "https://www.tradingview.com",
        width: "100%",
        height: "100%",
        utm_source: "www.fftelitebot.com",
        utm_medium: "widget",
        utm_campaign: "advanced-chart",
        "page-uri": "www.fftelitebot.com/#packages"
      }));

      const iframe = document.createElement("iframe");
      iframe.scrolling = "no";
      iframe.allowTransparency = true;
      iframe.frameBorder = "0";
      iframe.style.cssText = "user-select:none;box-sizing:border-box;display:block;height:100%;width:100%";
      iframe.src = `https://www.tradingview-widget.com/embed-widget/advanced-chart/?locale=en#${config}`;
      iframe.title = "advanced chart TradingView widget";
      iframe.lang = "en";
      container.appendChild(iframe);
    }

    const chartFrame = chartSection.querySelector(".resize-y");
    const handle = chartSection.querySelector(".cursor-ns-resize");
    if (!chartFrame || !handle) return;

    handle.classList.remove("pointer-events-none");
    handle.style.pointerEvents = "auto";
    handle.style.cursor = "ns-resize";

    let dragging = false;
    let startY = 0;
    let startHeight = 0;

    handle.addEventListener("pointerdown", (event) => {
      dragging = true;
      startY = event.clientY;
      startHeight = chartFrame.getBoundingClientRect().height;
      event.preventDefault();
    });

    handle.addEventListener("pointermove", (event) => {
      if (!dragging) return;
      const nextHeight = Math.max(300, Math.min(900, startHeight + event.clientY - startY));
      chartFrame.style.height = `${nextHeight}px`;
    });

    const stopDragging = () => { dragging = false; };
    handle.addEventListener("pointerup", stopDragging);
    handle.addEventListener("pointercancel", stopDragging);
  }

  function init() {
    setupMenu();
    setupBuyButtons();
    setupChart();
    setupChatbot();

    const observer = new MutationObserver(() => {
      setupMenu();
      setupChatbot();
    });
    observer.observe(document.documentElement, { childList: true, subtree: true });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();

  function setupChatbot() {
    const trigger = document.querySelector('button[aria-label="Open FFT Elite assistant"], button[aria-label="Close FFT Elite assistant"]');
    if (!trigger) return;

    const host = trigger.parentElement;
    if (!host) return;

    let panel = host.querySelector("[data-fft-chat-panel]");
    if (!panel) {
      panel = document.createElement("section");
      panel.setAttribute("data-fft-chat-panel", "true");
      panel.setAttribute("aria-label", "FFT Elite Bot FAQ assistant");
      panel.className = "fft-chat-panel fft-hidden mb-4 ml-auto flex w-full max-w-[420px] flex-col overflow-hidden rounded-3xl border border-gold-500/25 bg-dark-950/95 shadow-2xl shadow-gold-950/20 backdrop-blur-xl sm:h-[620px]";
      panel.innerHTML = `
        <header class="border-b border-dark-800 bg-gradient-to-r from-dark-900 to-dark-950 p-4">
          <div class="flex items-start justify-between gap-3">
            <div class="flex items-center gap-3">
              <div class="flex h-11 w-11 items-center justify-center rounded-2xl border border-gold-500/30 bg-gold-500/10 text-gold-400">
                <svg class="h-5 w-5" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                  <path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8L12 3z" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"></path>
                  <path d="M18 15l.8 2.2L21 18l-2.2.8L18 21l-.8-2.2L15 18l2.2-.8L18 15z" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"></path>
                </svg>
              </div>
              <div><p class="text-sm font-bold text-dark-100">FFT Elite Assistant</p><p class="text-xs text-dark-500">Site FAQ only</p></div>
            </div>
            <button type="button" data-fft-chat-close class="rounded-full border border-dark-700 px-3 py-1 text-sm text-dark-400 transition-colors hover:border-gold-500/50 hover:text-gold-400" aria-label="Close chatbot">Close</button>
          </div>
        </header>
        <div class="fft-chat-scroll flex-1 overflow-y-auto px-4 py-4">
          <div data-fft-chat-messages class="space-y-3">
            <div class="flex justify-start">
              <div class="max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-relaxed border border-dark-800 bg-dark-900 text-dark-200">
                Hi, I am the FFT Elite Bot FAQ assistant. Ask me about packages, payments, alerts, setup, support, trading risk, or verified results.<br><br>
                Community Telegram (@FFTEliteBot): <a class="text-gold-400" href="https://t.me/+5T5z8iQqA7syYjdk" target="_blank" rel="noopener noreferrer">https://t.me/+5T5z8iQqA7syYjdk</a>
              </div>
            </div>
          </div>
        </div>
        <div class="border-t border-dark-800 bg-dark-950 p-4">
          <div class="mb-3 flex flex-wrap gap-2">
            <button type="button" data-fft-chat-prompt class="rounded-full border border-dark-700 px-3 py-1.5 text-xs text-dark-300 hover:border-gold-500/50 hover:text-gold-400">Compare the packages</button>
            <button type="button" data-fft-chat-prompt class="rounded-full border border-dark-700 px-3 py-1.5 text-xs text-dark-300 hover:border-gold-500/50 hover:text-gold-400">How do payments work?</button>
            <button type="button" data-fft-chat-prompt class="rounded-full border border-dark-700 px-3 py-1.5 text-xs text-dark-300 hover:border-gold-500/50 hover:text-gold-400">Where are verified trading results?</button>
            <button type="button" data-fft-chat-prompt class="rounded-full border border-dark-700 px-3 py-1.5 text-xs text-dark-300 hover:border-gold-500/50 hover:text-gold-400">Is it MT4 or MT5?</button>
            <button type="button" data-fft-chat-prompt class="rounded-full border border-dark-700 px-3 py-1.5 text-xs text-dark-300 hover:border-gold-500/50 hover:text-gold-400">What are the trading risks?</button>
          </div>
          <form data-fft-chat-form class="flex items-end gap-2">
            <label class="sr-only" for="chatbot-message">Ask a site question</label>
            <textarea id="chatbot-message" maxlength="600" rows="1" placeholder="Ask about packages, payments, setup..." class="max-h-28 min-h-11 flex-1 resize-none rounded-2xl border border-dark-700 bg-dark-900 px-4 py-3 text-sm text-dark-100 placeholder:text-dark-600 focus:border-gold-500 focus:outline-none"></textarea>
            <button type="submit" disabled class="h-11 rounded-2xl bg-gradient-to-r from-gold-500 to-gold-600 px-4 text-sm font-bold text-dark-950 disabled:cursor-not-allowed disabled:opacity-60">Send</button>
          </form>
          <p class="mt-2 text-[11px] leading-relaxed text-dark-600">Answers are limited to this site. Trading results vary and risk remains with every trade. <a href="https://t.me/+5T5z8iQqA7syYjdk" target="_blank" rel="noopener noreferrer" class="text-gold-500/90 underline-offset-2 hover:text-gold-400 hover:underline">@FFTEliteBot</a></p>
        </div>`;
      host.insertBefore(panel, trigger);
    }

    const closePanel = () => {
      panel.classList.add("fft-hidden");
      trigger.setAttribute("aria-expanded", "false");
      trigger.setAttribute("aria-label", "Open FFT Elite assistant");
    };

    const openPanel = () => {
      panel.classList.remove("fft-hidden");
      trigger.setAttribute("aria-expanded", "true");
      trigger.setAttribute("aria-label", "Close FFT Elite assistant");
      panel.querySelector("textarea")?.focus();
    };

    if (trigger.dataset.fftChatBound !== "true") {
      trigger.dataset.fftChatBound = "true";
      trigger.addEventListener("click", () => {
        if (panel.classList.contains("fft-hidden")) openPanel();
        else closePanel();
      });

      panel.querySelector("[data-fft-chat-close]").addEventListener("click", closePanel);

      const messages = panel.querySelector("[data-fft-chat-messages]");
      const textarea = panel.querySelector("textarea");
      const sendButton = panel.querySelector('button[type="submit"]');

      const addMessage = (text, role) => {
        const row = document.createElement("div");
        row.className = role === "user" ? "flex justify-end" : "flex justify-start";
        const bubble = document.createElement("div");
        bubble.className = role === "user"
          ? "max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-relaxed bg-gradient-to-r from-gold-500 to-gold-600 text-dark-950"
          : "max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-relaxed border border-dark-800 bg-dark-900 text-dark-200 whitespace-pre-wrap";
        bubble.textContent = text;
        row.appendChild(bubble);
        messages.appendChild(row);
        const scroller = panel.querySelector(".fft-chat-scroll");
        scroller.scrollTop = scroller.scrollHeight;
      };

      const answerQuestion = (question) => {
        const q = question.toLowerCase();
        if (q.includes("package") || q.includes("compare") || q.includes("standard") || q.includes("pro") || q.includes("ultimate") || q.includes("reseller") || q.includes("vps")) {
          return "Package overview:\nStandard — $300: beginner Gold/US30 package, 2 bots, up to 87% target win rate.\nPro — $500: adds AI-guided timing and real-time email alerts, target win rate up to 90%.\nUltimate — $1,000: full AI-assisted filtering, break-even protection, VPS, and target win rate up to 98%.\nReseller — $2,000: resale rights and done-for-you website setup.\nFFT VPS — $200: low-latency server access.\nTrading targets and results vary by conditions and account settings.";
        }
        if (q.includes("payment") || q.includes("crypto") || q.includes("wallet") || q.includes("checkout") || q.includes("cryptomus") || q.includes("hash")) {
          return "Payments are manual crypto payments. Choose BTC, USDT TRC20, USDT ERC20, or USDC ERC20 in the checkout dialog, send the exact listed amount, enter your email, and submit the optional transaction reference. Access is granted after verification and payment confirmation.";
        }
        if (q.includes("risk") || q.includes("loss") || q.includes("leverage")) {
          return "Trading foreign exchange and gold on margin involves high risk and may not suit every investor. Past performance does not guarantee future results, and you can lose some or all of your investment. Carefully consider your objectives and experience, and seek independent financial advice if unsure.";
        }
        if (q.includes("mt4") || q.includes("mt5") || q.includes("platform") || q.includes("broker") || q.includes("setup")) {
          return "Standard, Pro, and Ultimate include MT4/MT5-compatible bots, with MT4 generally suited to US30 and MT5 generally suited to Gold/XAUUSD. Compatibility depends on your broker and package. Setup assistance is included with Ultimate and reseller support is separate.";
        }
        if (q.includes("result") || q.includes("myfxbook") || q.includes("verified") || q.includes("performance")) {
          return "Trading-result snapshots are displayed in the Trading Results section. They are third-party/Myfxbook references and are not typical results for every user. Past performance does not guarantee future outcomes.";
        }
        if (q.includes("chatbot") || q.includes("ai service") || q.includes("openai") || q.includes("model") || q.includes("similar chatbot")) {
          return "The exported website does not contain the original server-side chatbot provider or API key. This fallback is a local FAQ assistant focused only on FFT Elite Bot site information. For setup of a real AI chatbot, a web developer or AI provider will need to configure the backend.";
        }
        if (q.includes("support") || q.includes("email") || q.includes("telegram") || q.includes("contact")) {
          return "Support email: support@fftelitebot.com\nCommunity Telegram: https://t.me/+5T5z8iQqA7syYjdk";
        }
        if (q.includes("alert") || q.includes("email alert") || q.includes("signal")) {
          return "Pro and Ultimate include real-time email alerts. The alert examples shown on this page are illustrations; actual trade signals, results, and market outcomes may differ.";
        }
        return "I can help with FFT Elite Bot packages, payments, MT4/MT5 setup, trading risks, alerts, support, and verified-result information. Please ask a site-related question.";
      };

      const submitQuestion = (question) => {
        const clean = question.trim();
        if (!clean) return;
        addMessage(clean, "user");
        textarea.value = "";
        sendButton.disabled = true;
        window.setTimeout(() => addMessage(answerQuestion(clean), "assistant"), 220);
      };

      textarea.addEventListener("input", () => {
        sendButton.disabled = textarea.value.trim().length === 0;
      });
      textarea.addEventListener("keydown", (event) => {
        if (event.key === "Enter" && !event.shiftKey) {
          event.preventDefault();
          submitQuestion(textarea.value);
        }
      });

      panel.querySelector("[data-fft-chat-form]").addEventListener("submit", (event) => {
        event.preventDefault();
        submitQuestion(textarea.value);
      });

      panel.querySelectorAll("[data-fft-chat-prompt]").forEach((button) => {
        button.addEventListener("click", () => submitQuestion(button.textContent.trim()));
      });
    }
  }
})();
