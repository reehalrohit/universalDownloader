const axios = require("axios");

async function fetchYouTubeData(url) {
  if (!url || typeof url !== "string") throw new Error("A valid YouTube URL must be provided");
  const auth = process.env.VIDSSAVE_AUTH || "";
  if (!auth) throw new Error("YouTube provider is not configured.");
  const body = new URLSearchParams({ auth, domain: "api-ak.vidssave.com", origin: "cache", link: url });
  const { data } = await axios.post("https://api.vidssave.com/api/contentsite_api/media/parse", body.toString(), {
    headers: {
      "content-type": "application/x-www-form-urlencoded; charset=UTF-8",
      accept: "application/json, text/plain, */*",
      origin: "https://vidssave.com",
      referer: "https://vidssave.com/",
      "user-agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/121.0.0.0 Safari/537.36",
      "x-requested-with": "XMLHttpRequest",
    },
    timeout: 15000,
  });
  if (!data || data.status !== 1 || !data.data) throw new Error("The YouTube provider returned no media.");
  const video = data.data;
  const videos = [];
  const audios = [];
  (video.resources || []).forEach((resource) => {
    if (!resource.download_url) return;
    const item = {
      format: resource.format,
      quality: resource.quality || null,
      url: resource.download_url,
      sizeMB: Number.isFinite(Number(resource.size)) ? +(Number(resource.size) / 1024 / 1024).toFixed(2) : null,
    };
    if (resource.type === "video") videos.push(item);
    if (resource.type === "audio") audios.push(item);
  });
  return { type: "video", url, thumbnail: video.thumbnail || null, title: video.title || null, duration: video.duration || null, videos, audios };
}
module.exports = { fetchYouTubeData };
