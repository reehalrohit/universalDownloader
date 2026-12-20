const axios = require("axios");

async function fetchSoundcloudData(url) {
  const token = process.env.URLMP4_TOKEN || "";
  const hash = process.env.URLMP4_HASH || "";
  if (!token || !hash) throw new Error("SoundCloud provider is not configured.");
  try {
    const response = await axios.post(
      "https://urlmp4.com/wp-json/aio-dl/video-data/",
      `url=${encodeURIComponent(url)}&token=${encodeURIComponent(token)}&hash=${encodeURIComponent(hash)}`,
      {
        headers: {
          accept: "*/*",
          "content-type": "application/x-www-form-urlencoded",
          referer: "https://urlmp4.com/en/soundcloud-downloader/",
        },
        timeout: 15000,
      }
    );
    return response.data;
  } catch {
    throw new Error("The SoundCloud provider could not process this link.");
  }
}
module.exports = { fetchSoundcloudData };
