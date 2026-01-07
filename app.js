/* Minimal interactions only:
   - Side menu open/close
   - Tab indicator
   - Banner slider dots + auto
   - Quantity steppers
   - Toggle sections / simple tabs
   - Copy invoice number
   - Admin invoice modal
*/

(function(){
  const $ = (sel, el=document) => el.querySelector(sel);
  const $$ = (sel, el=document) => Array.from(el.querySelectorAll(sel));

  // Side menu
  const overlay = $("#overlay");
  const sidemenu = $("#sidemenu");
  const btnMenu = $("#btnMenu");
  const btnCloseMenu = $("#btnCloseMenu");

  function openMenu(){
    overlay?.classList.add("is-open");
    sidemenu?.classList.add("is-open");
  }
  function closeMenu(){
    overlay?.classList.remove("is-open");
    sidemenu?.classList.remove("is-open");
  }

  btnMenu?.addEventListener("click", openMenu);
  btnCloseMenu?.addEventListener("click", closeMenu);
  overlay?.addEventListener("click", closeMenu);

  // Tab indicator
  function setTabIndicator(){
    const wrap = $(".tabs__wrap");
    const indicator = $(".tab-indicator");
    if(!wrap || !indicator) return;
    const active = $(".tab.is-active", wrap);
    if(!active) return;

    const wrapRect = wrap.getBoundingClientRect();
    const rect = active.getBoundingClientRect();
    const left = rect.left - wrapRect.left + wrap.scrollLeft;

    indicator.style.width = rect.width + "px";
    indicator.style.transform = `translateX(${left}px)`;
  }
  window.addEventListener("resize", setTabIndicator);
  setTimeout(setTabIndicator, 30);

  $$(".tab").forEach(tab=>{
    tab.addEventListener("click", (e)=>{
      // purely visual in static mock: set active
      $$(".tab").forEach(t=>t.classList.remove("is-active"));
      tab.classList.add("is-active");
      setTabIndicator();
    });
  });

  // Banner slider (home)
  const track = $("#bannerTrack");
  const dots = $$(".dot");
  let idx = 0;
  let timer = null;

  function go(i){
    if(!track) return;
    idx = i;
    track.style.transform = `translateX(-${i*100}%)`;
    dots.forEach((d, di)=>d.classList.toggle("is-active", di===i));
  }
  function auto(){
    if(timer) clearInterval(timer);
    if(!track || dots.length === 0) return;
    timer = setInterval(()=>{
      const next = (idx + 1) % dots.length;
      go(next);
    }, 5000);
  }
  dots.forEach((d, i)=> d.addEventListener("click", ()=>{ go(i); auto(); }));
  go(0); auto();

  // Quantity steppers (cart/checkout)
  $$(".qty").forEach(qty=>{
    const minus = $(".qty-minus", qty);
    const plus = $(".qty-plus", qty);
    const input = $("input", qty);

    function clamp(n){ return Math.max(1, Math.min(99, n)); }
    function set(n){
      input.value = clamp(n);
      // In static: update line price if present
      const row = qty.closest("[data-unit-price]");
      if(row){
        const unit = Number(row.getAttribute("data-unit-price") || "0");
        const priceEl = $(".js-line-price", row);
        if(priceEl) priceEl.textContent = (unit * Number(input.value)).toLocaleString("ko-KR");
      }
      // total recalculation (if summary exists)
      recalcTotals();
    }

    minus?.addEventListener("click", ()=> set(Number(input.value||1) - 1));
    plus?.addEventListener("click", ()=> set(Number(input.value||1) + 1));
    input?.addEventListener("change", ()=> set(Number(input.value||1)));
  });

  // Remove item (cart)
  $$(".js-remove").forEach(btn=>{
    btn.addEventListener("click", ()=>{
      const item = btn.closest(".cart-item");
      item?.remove();
      recalcTotals();
    });
  });

  function recalcTotals(){
    const sumEl = $("#sumSubtotal");
    const totalEl = $("#sumTotal");
    if(!sumEl || !totalEl) return;

    const lines = $$("[data-unit-price]");
    let subtotal = 0;
    lines.forEach(line=>{
      const unit = Number(line.getAttribute("data-unit-price")||"0");
      const qtyInput = $("input", line);
      const q = Number(qtyInput?.value||"1");
      subtotal += unit * q;
    });

    // Static rule: shipping 0 (pickup), service fee 0
    sumEl.textContent = subtotal.toLocaleString("ko-KR");
    totalEl.textContent = subtotal.toLocaleString("ko-KR");
  }
  recalcTotals();

  // Copy invoice
  $$(".js-copy").forEach(btn=>{
    btn.addEventListener("click", async ()=>{
      const target = btn.getAttribute("data-copy-target");
      const el = target ? document.querySelector(target) : null;
      const text = el?.textContent?.trim() || "";
      if(!text) return;
      try{
        await navigator.clipboard.writeText(text);
        btn.textContent = "복사됨";
        setTimeout(()=> btn.textContent = "복사", 1200);
      }catch{
        // fallback
        const ta = document.createElement("textarea");
        ta.value = text;
        document.body.appendChild(ta);
        ta.select();
        document.execCommand("copy");
        ta.remove();
        btn.textContent = "복사됨";
        setTimeout(()=> btn.textContent = "복사", 1200);
      }
    });
  });

  // Admin invoice modal
  const modal = $("#invoiceModal");
  const openBtns = $$(".js-open-invoice");
  const closeBtns = $$(".js-close-modal");

  function openModal(payload){
    if(!modal) return;
    // populate
    $("#mOrderId") && ($("#mOrderId").textContent = payload.orderId || "—");
    $("#mCustomer") && ($("#mCustomer").textContent = payload.customer || "—");
    $("#mCarrier") && ($("#mCarrier").value = payload.carrier || "CJ");
    $("#mInvoice") && ($("#mInvoice").value = payload.invoice || "");
    modal.classList.add("is-open");
  }
  function closeModal(){
    modal?.classList.remove("is-open");
  }
  openBtns.forEach(btn=>{
    btn.addEventListener("click", ()=>{
      openModal({
        orderId: btn.getAttribute("data-order-id"),
        customer: btn.getAttribute("data-customer"),
        carrier: btn.getAttribute("data-carrier"),
        invoice: btn.getAttribute("data-invoice"),
      });
    });
  });
  closeBtns.forEach(btn=> btn.addEventListener("click", closeModal));
  modal?.addEventListener("click", (e)=>{
    if(e.target && e.target.classList.contains("modal__backdrop")) closeModal();
  });

  // Admin "save" button in modal (static feedback)
  $("#btnSaveInvoice")?.addEventListener("click", ()=>{
    const btn = $("#btnSaveInvoice");
    btn.textContent = "저장됨";
    setTimeout(()=> btn.textContent = "저장", 1200);
    closeModal();
  });

  // Checkout submit (static)
  $("#btnPay")?.addEventListener("click", ()=>{
    const btn = $("#btnPay");
    btn.textContent = "처리중…";
    setTimeout(()=>{ btn.textContent = "결제/예약 완료(더미)"; }, 900);
  });
})();
