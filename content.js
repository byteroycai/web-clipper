async function blobToBase64(blob) {
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onloadend = () => resolve(reader.result);
    reader.readAsDataURL(blob);
  });
}

async function inlineImages(html) {
  const container = document.createElement("div");
  container.innerHTML = html;
  const images = container.querySelectorAll("img");

  for (const img of images) {
    try {
      const response = await fetch(img.src);
      const blob = await response.blob();
      const base64 = await blobToBase64(blob);
      img.src = base64;
    } catch (e) {
      console.warn("图片处理失败：", img.src);
    }
  }
  return container.innerHTML;
}

async function inlineImagesFromHTML(htmlStr) {
  const parser = new DOMParser();
  const doc = parser.parseFromString(htmlStr, "text/html");
  const imgTags = Array.from(doc.querySelectorAll("img"));

  const tryGetImgUrl = (img) => {
    return (
      img.getAttribute("src") ||
      img.getAttribute("data-src") ||
      null
    );
  };

  const fetchImageAsBase64 = async (url) => {
    try {
      const response = await fetch(url, { mode: "cors" });
      const blob = await response.blob();
      return await new Promise((resolve) => {
        const reader = new FileReader();
        reader.onloadend = () => resolve(reader.result);
        reader.readAsDataURL(blob);
      });
    } catch (err) {
      console.warn("无法加载图片：", url, err);
      return null;
    }
  };

  const CLEAN_ATTRS = [
    "srcset", "sizes", "loading", "decoding",
    "data-src",
    "fetchpriority", "data-astro-image", "class"
  ];

  await Promise.all(
    imgTags.map(async (img) => {
      const url = tryGetImgUrl(img);
      if (url && !url.startsWith("data:")) {
        const base64 = await fetchImageAsBase64(url);
        if (base64) {
          img.setAttribute("src", base64);
          CLEAN_ATTRS.forEach(attr => img.removeAttribute(attr));
        }
      } else {
        // 本身已是 base64，也移除干扰属性
        CLEAN_ATTRS.forEach(attr => img.removeAttribute(attr));
      }
    })
  );

  return doc.documentElement.outerHTML;
}



function buildHTML(title, source, date, content) {
  return `<!DOCTYPE html>
<html><head><meta charset='utf-8'><title>${title}</title>
<style>
body { font-family: sans-serif; max-width: 800px; margin: 2em auto; padding: 1em; }
img { max-width: 100%; height: auto; }
</style></head><body>
<h1>${title}</h1>
<p><em>来源：${source}</em> ｜ <em>保存时间：${date}</em></p>
<hr>
${content}
</body></html>`;
}

function sanitizeFilename(title) {
  return title
    .replace(/[\\/:*?"<>|]/g, '')  // 删除非法字符（Windows 不允许的）
    .replace(/\s+/g, '_')          // 替换空格为下划线
    .substring(0, 50) || '保存的网页'; // 最多保留50字符，防止空标题
}

chrome.runtime.onMessage.addListener(async (msg) => {
  if (msg.action === "clip_article") {
    const article = new Readability(document.cloneNode(true)).parse();
    const date = new Date().toLocaleDateString();
    // const content = await inlineImages(article.content);
    const content = await inlineImagesFromHTML(article.content);

    const html = buildHTML(article.title, location.hostname, date, content);

    const blob = new Blob([html], { type: "text/html" });
    const url = URL.createObjectURL(blob);
    
    chrome.runtime.sendMessage({
      action: "download",
      url,
      filename: sanitizeFilename(article.title || 'article') + ".html"
    });
  }
});
