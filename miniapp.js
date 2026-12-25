// Telegram is a presentation layer only. Do not store or forward launch data.
(() => {
  let attached = false;
  function attach() {
    const app = window.Telegram?.WebApp;
    if (attached || !app || app.platform === 'unknown') return;
    attached = true;
    const root = document.documentElement;
    const has = version => app.isVersionAtLeast?.(version);
    const call = fn => { try { fn(); } catch {} };
    let frame, lastSize = '', lastMode = '', ready = false;
    function layout() {
      const inset = side => Math.max(0, Number(app.safeAreaInset?.[side]) || 0)
        + Math.max(0, Number(app.contentSafeAreaInset?.[side]) || 0);
      const left = inset('left'), top = inset('top');
      const width = Math.max(1, Math.floor(innerWidth - left - inset('right')));
      const height = Math.max(1, Math.floor((app.viewportStableHeight || innerHeight) - top - inset('bottom')));
      const signature = [top, left, width, height].join();
      if (lastSize === signature) return;
      lastSize = signature;
      window.ashViewport = { width, height };
      root.classList.add('miniapp');
      for (const [name, value] of Object.entries({top, left, width, height}))
        root.style.setProperty('--ash-' + name, value + 'px');
      if (typeof resize === 'function') resize();
    }
    function schedule() { cancelAnimationFrame(frame); frame = requestAnimationFrame(layout); }
    function sync() {
      const page = screenUI.dataset.page;
      if (!page || page === lastMode) return;
      lastMode = page;
      if (!ready) {ready = true; call(() => app.ready());}
      if (has('6.1')) call(() => {
        if (typeof back === 'function' || page === 'Пауза') app.BackButton.show();
        else app.BackButton.hide();
      });
      if (has('6.2')) call(() => {
        if (run && !['Победа','Поражение'].includes(page)) app.enableClosingConfirmation();
        else app.disableClosingConfirmation();
      });
    }
    new MutationObserver(sync).observe(screenUI, {attributes:true, attributeFilter:['data-page']});
    if (has('6.1')) call(() => app.BackButton.onClick(() => {
      if (mode === 'Пауза') play();
      else if (typeof back === 'function') back();
    }));
    if (has('6.9')) call(() => app.setHeaderColor('#100e12'));
    if (has('6.1')) call(() => app.setBackgroundColor('#09090c'));
    if (has('7.7')) call(() => app.disableVerticalSwipes());
    call(() => app.onEvent('viewportChanged', e => { if (e?.isStateStable !== false) schedule(); }));
    if (has('8.0')) {
      for (const event of ['safeAreaChanged','contentSafeAreaChanged','activated'])
        call(() => app.onEvent(event,schedule));
      call(() => app.onEvent('deactivated',()=>{if(mode==='fight')pause();}));
    }
    window.addEventListener('resize', schedule);
    call(() => app.expand());
    layout();
    sync();
  }
  window.addEventListener('ash-sdk-ready', attach, {once:true});
  attach();
})();
