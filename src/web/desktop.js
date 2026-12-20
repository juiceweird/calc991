// The standalone HTML still works without the Windows bridge.
if (window.chrome?.webview) {
  let connected = false, pinned = false, idleTimer
  const post = message => window.chrome.webview.postMessage(message)
  function sendState(batch) {
    if (!connected) return
    const needsWeb = !!(cfg.theme || cfg.sound || cfg.literalPct || cfg.leftImplicit ||
      cfg.format === 'Fix' || cfg.format === 'Sci' || userFns.length)
    post('state:' + JSON.stringify({
      Angle: cfg.angle, Digits: +cfg.digits, Size: +cfg.size || 1, Font: cfg.font || '',
      Fraction: cfg.format === 'Fraction', HideDecimal: !!cfg.hideDec, NeedsWeb: needsWeb,
      Ans: Number.isFinite(ans) ? ans : null, Batch: batch || ''
    }))
    return needsWeb
  }
  const persist = save
  save = function(key, data) {
    persist(key, data)
    if (key === 'cfg' || key === 'ans' || key === 'functions') sendState()
  }
  window.activateDesktop = function(data) {
    pinned = data.Pin
    if (data.Pending.length && read('desktopBatch', '') !== data.Batch) {
      historyList = data.Pending.concat(historyList).slice(0, 5000)
      localStorage.setItem('991.history', JSON.stringify(historyList))
      if (Number.isFinite(data.Ans)) {
        ans = data.Ans
        localStorage.setItem('991.ans', JSON.stringify(ans))
      }
      localStorage.setItem('991.desktopBatch', JSON.stringify(data.Batch))
      tape()
    }
    recall(data.Expression)
    hIndex = data.HistoryIndex
    E.setSelectionRange(data.Start, data.End)
    setMode(['', 'shift', 'alpha'][data.Mode])
    fmtFlip = data.Flip
    if (data.Done && Number.isFinite(data.Ans)) {
      clearTimeout(previewTimer)
      done = true
      value = data.Ans
      output(value)
    }
    renderEdit()
    connected = true
    sendState(data.Batch)
    return true
  }
  window.replayDesktop = function(actions) {
    for (const action of actions) {
      if (action.startsWith('key:')) pad.querySelectorAll('button.face')[+action.slice(4)]?.click()
      else if (action.startsWith('nav:')) bar.children[+action.slice(4)]?.click()
      else if (action.startsWith('text:')) insert(action.slice(5))
      else if (action === 'escape') screen ? closePage() : command('ac')
      else if (action.startsWith('@')) command(action.slice(1))
    }
    if (!screen) E.focus()
    return true
  }
  // Keep explicitly requested full sessions open. After an automatic handoff,
  // clearing the line or closing an empty tool allows the host to release WebView2.
  const cancelReturn = () => clearTimeout(idleTimer)
  for (const event of ['pointerdown','keydown','wheel','input']) {
    window.addEventListener(event, cancelReturn, true)
  }
  function returnAfterIdle() {
    cancelReturn()
    if (pinned || !connected || screen || E.value) return
    idleTimer = setTimeout(() => {
      if (!screen && !E.value && !mode && !second && !pocket && !sendState()) post('native')
    }, 2500)
  }
  const runCommand = command, dismiss = closePage
  command = function(key) {
    const result = runCommand(key)
    if (key === 'ac') returnAfterIdle()
    return result
  }
  closePage = function() {
    dismiss()
    returnAfterIdle()
  }
  window.addEventListener('keydown', e => {
    if (!connected || e.key !== 'F9') return
    e.preventDefault()
    e.stopImmediatePropagation()
    if (screen || E.value) return toast('Close panels and clear the line before switching to native mode.')
    if (sendState()) return toast('This configuration uses full mode. Use the default skin and calculation settings for native mode.')
    post('native')
  }, true)
}
