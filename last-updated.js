// Both language editions share one date, including changes to their shared assets.
const siteFiles = [
  "index.html", "zh.html", "style.css", "portrait.jpg", "last-updated.js",
  "ATLAS.webp", "STFC.webp", "IHEP.webp", "THU.webp", "ZJU.webp"
];
const commitsUrl = "https://api.github.com/repos/Yuxuan-zz/yuxuan.zhang.github.io/commits";

async function newestFileEdit(readDate) {
  const dates = await Promise.all(siteFiles.map(readDate));
  return Math.max(...dates.filter(Number.isFinite));
}

async function lastSiteEdit() {
  if (location.protocol === "file:") return Date.parse(document.lastModified);
  if (location.hostname !== "yuxuan-zz.github.io") {
    return newestFileEdit(async path => {
      const response = await fetch(path, { method: "HEAD" });
      return response.ok ? Date.parse(response.headers.get("Last-Modified")) : NaN;
    });
  }

  const response = await fetch(commitsUrl + "/main");
  if (!response.ok) return NaN;
  const head = await response.json();
  if (head.files.some(file => siteFiles.includes(file.filename))) {
    return Date.parse(head.commit.committer.date);
  }

  // A README-only commit, for example, should not advance the date in the footer.
  return newestFileEdit(async path => {
    const query = new URLSearchParams({ sha: head.sha, path, per_page: "1" });
    const history = await fetch(commitsUrl + "?" + query);
    if (!history.ok) return NaN;
    const [commit] = await history.json();
    return Date.parse(commit?.commit.committer.date);
  });
}

async function updateFooter() {
  const time = document.getElementById("last-updated");
  const latest = await lastSiteEdit().catch(() => NaN);
  if (!Number.isFinite(latest)) return;

  const options = { timeZone: "Asia/Shanghai", year: "numeric", month: "2-digit", day: "2-digit" };
  const day = new Intl.DateTimeFormat("sv-SE", options).format(latest);
  // Keep the date recorded in the HTML if that edition is newer than the available history.
  if (day < time.dateTime) return;
  time.dateTime = day;
  const locale = document.documentElement.lang === "en" ? "en-GB" : "zh-CN";
  time.textContent = new Intl.DateTimeFormat(locale, {
    ...options, month: "long", day: "numeric"
  }).format(latest);
}

updateFooter();
