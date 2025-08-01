
chrome.runtime.onMessage.addListener((msg, sender) => {
  if (msg.action === "download") {
    chrome.downloads.download({
      url: msg.url,
      filename: msg.filename,
      saveAs: true
    });
  }

  if (msg.action === "save_mhtml") {
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      const tabId = tabs[0].id;
      chrome.pageCapture.saveAsMHTML({ tabId: tabId }, (mhtmlBlob) => {
        const reader = new FileReader();
        reader.onloadend = () => {
          chrome.downloads.download({
            url: reader.result,
            filename: "page-" + Date.now() + ".mhtml",
            saveAs: true
          });
        };
        reader.readAsDataURL(mhtmlBlob);
      });
    });
  }
});
