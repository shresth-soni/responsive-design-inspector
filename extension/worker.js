chrome.storage.local.setAccessLevel({ accessLevel: 'TRUSTED_CONTEXTS' })
chrome.action.onClicked.addListener(async (tab) => {
  const url = chrome.runtime.getURL('inspector.html?tab=' + tab.id)
  const existing = (await chrome.tabs.query({ windowType: 'popup' })).find((t) => t.url === url)
  if (existing) {
    await chrome.windows.update(existing.windowId, { focused: true })

    return
  }
  await chrome.windows.create({ url, type: 'popup', width: 472, height: 770, focused: true })
})
