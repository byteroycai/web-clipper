document.getElementById("save").onclick = () => {
  chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
    chrome.tabs.sendMessage(tabs[0].id, { action: "clip_article" });
  });
};

document.getElementById("saveMhtml").onclick = () => {
  chrome.runtime.sendMessage({ action: "save_mhtml" });
};
