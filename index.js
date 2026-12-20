const express = require("express");
const cors = require("cors");
const morgan = require("morgan");
const crypto = require("node:crypto");

const app = express();
app.disable("x-powered-by");
app.set("trust proxy", 1);
app.use(cors({
  origin(origin, callback) {
    const allowed = (process.env.ALLOWED_ORIGINS || "").split(",").map((v) => v.trim()).filter(Boolean);
    if (!origin || allowed.includes(origin)) return callback(null, true);
    return callback(null, false);
  },
  methods: ["GET", "OPTIONS"],
  allowedHeaders: ["Accept", "Authorization", "Content-Type"],
}));
app.use(express.json({ limit: "16kb" }));
app.set("json spaces", 2);
app.use(morgan(":remote-addr :method :status :res[content-length] - :response-time ms"));

const rateWindowMs = 15 * 60 * 1000;
const rateLimit = 30;
const buckets = new Map();
app.use("/api", (req, res, next) => {
  const now = Date.now();
  const key = req.ip || req.socket.remoteAddress || "unknown";
  let bucket = buckets.get(key);
  if (!bucket || now - bucket.startedAt >= rateWindowMs) {
    bucket = { startedAt: now, count: 0 };
    buckets.set(key, bucket);
  }
  bucket.count += 1;
  if (bucket.count > rateLimit) {
    res.set("Retry-After", String(Math.ceil((rateWindowMs - (now - bucket.startedAt)) / 1000)));
    return res.status(429).json({ success: false, error: "Too many requests. Please try again later." });
  }
  if (buckets.size > 5000) {
    for (const [entry, value] of buckets) if (now - value.startedAt >= rateWindowMs) buckets.delete(entry);
  }
  const configuredKey = process.env.DOWNLOADER_API_KEY || "";
  const supplied = (req.get("authorization") || "").replace(/^Bearer\s+/i, "");
  if (configuredKey.length < 32 || supplied.length !== configuredKey.length ||
      !crypto.timingSafeEqual(Buffer.from(supplied), Buffer.from(configuredKey))) {
    return res.status(401).json({ success: false, error: "Unauthorised API request." });
  }
  if (req.method !== "GET") return res.status(405).json({ success: false, error: "Method not allowed." });
  const rawUrl = req.query.url;
  if (typeof rawUrl !== "string" || rawUrl.length > 2048) {
    return res.status(400).json({ success: false, error: "A valid media URL is required." });
  }
  let parsed;
  try { parsed = new URL(rawUrl); } catch {
    return res.status(400).json({ success: false, error: "Invalid media URL." });
  }
  if (parsed.protocol !== "https:" || parsed.username || parsed.password ||
      !parsed.hostname || parsed.hostname === "localhost" ||
      /(^|\.)(localhost|local|internal)$/i.test(parsed.hostname) ||
      /^(127\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(parsed.hostname)) {
    return res.status(400).json({ success: false, error: "Only public HTTPS media links are accepted." });
  }
  const platform = req.baseUrl.split("/").pop();
  const domains = {
    bluesky: ["bsky.app"],
    capcut: ["capcut.com"],
    dailymotion: ["dailymotion.com", "dai.ly"],
    douyin: ["douyin.com"],
    kuaishou: ["kuaishou.com", "kwai.com"],
    linkedin: ["linkedin.com"],
    meta: ["instagram.com", "facebook.com", "fb.watch"],
    pinterest: ["pinterest.com", "pin.it"],
    reddit: ["reddit.com", "redd.it"],
    snapchat: ["snapchat.com"],
    soundcloud: ["soundcloud.com"],
    terabox: ["terabox.com", "1024terabox.com"],
    threads: ["threads.net"],
    tiktok: ["tiktok.com"],
    tumblr: ["tumblr.com"],
    twitter: ["twitter.com", "x.com"],
    youtube: ["youtube.com", "youtu.be", "youtube-nocookie.com"],
  };
  const allowed = domains[platform] || [];
  const host = parsed.hostname.toLowerCase();
  if (!allowed.some((domain) => host === domain || host.endsWith("." + domain))) {
    return res.status(400).json({ success: false, error: "This link does not match the selected platform." });
  }
  next();
});

app.use("/api/bluesky", require("./routes/bluesky"));
app.use("/api/capcut", require("./routes/capcut"));
app.use("/api/dailymotion", require("./routes/dailymotion"));
app.use("/api/douyin", require("./routes/douyin"));
app.use("/api/kuaishou", require("./routes/kuaishou"));
app.use("/api/linkedin", require("./routes/linkedin"));
app.use("/api/meta", require("./routes/facebookInsta"));
app.use("/api/pinterest", require("./routes/pinterest"));
app.use("/api/reddit", require("./routes/reddit"));
app.use("/api/snapchat", require("./routes/snapchat"));
app.use("/api/soundcloud", require("./routes/soundcloud"));
app.use("/api/terabox", require("./routes/terabox"));
app.use("/api/threads", require("./routes/threads"));
app.use("/api/tiktok", require("./routes/tiktok"));
app.use("/api/tumblr", require("./routes/tumblr"));
app.use("/api/twitter", require("./routes/twitter"));
app.use("/api/youtube", require("./routes/youtube"));

const endpoints = [
  "/api/bluesky", "/api/capcut", "/api/dailymotion", "/api/douyin",
  "/api/kuaishou", "/api/linkedin", "/api/meta", "/api/pinterest",
  "/api/reddit", "/api/snapchat", "/api/soundcloud", "/api/terabox",
  "/api/threads", "/api/tiktok", "/api/tumblr", "/api/twitter", "/api/youtube",
];

app.get("/", (_req, res) => res.status(200).json({
  success: true,
  message: "MusicFlow media API is running",
  endpoints,
  authentication: "Bearer API key required",
}));

app.use((_req, res) => res.status(404).json({ success: false, error: "Endpoint not found" }));
app.use((err, _req, res, _next) => {
  console.error("Request failed:", err.message);
  res.status(500).json({ success: false, error: "Internal server error." });
});

const PORT = process.env.PORT || 3000;
if (require.main === module) app.listen(PORT, () => console.log(`Server running on port ${PORT}`));

module.exports = app;
