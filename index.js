const { execSync } = require("child_process");
const fs = require("fs");
const path = require("path");

const YT_DLP = "yt-dlp --js-runtimes node --quiet --no-warnings";
const LOG_FILE = "_progress.log";

function sanitize(name) {
  return name.replace(/[<>:"/\\|?*]/g, "").trim() || "video";
}

function getPlaylist(url) {
  const cmd = `${YT_DLP} --flat-playlist --dump-json "${url}"`;
  const out = execSync(cmd, { encoding: "utf8", timeout: 30000 });
  return out
    .trim()
    .split("\n")
    .filter(Boolean)
    .map((line) => {
      const d = JSON.parse(line);
      return { id: d.id, title: d.title || "video" };
    });
}

function logEntry(dir, videoId, title, status) {
  const line = `${new Date().toISOString()} | ${videoId} | ${title} | ${status}\n`;
  fs.appendFileSync(path.join(dir, LOG_FILE), line, "utf8");
}

function fetchTranscript(videoId, cookiesPath) {
  const cmd = `${YT_DLP} --dump-json "https://www.youtube.com/watch?v=${videoId}"`;
  let out;
  try {
    out = execSync(cmd, { encoding: "utf8", timeout: 60000 });
  } catch (e) {
    return null;
  }
  let info;
  try {
    info = JSON.parse(out);
  } catch {
    return null;
  }

  const captions = info.automatic_captions || info.subtitles || {};
  let captionUrl = null;
  for (const lang of ["en", "en-US", "en-GB"]) {
    if (captions[lang]) {
      for (const fmt of captions[lang]) {
        if (fmt.ext === "json3" && fmt.url) {
          captionUrl = fmt.url;
          break;
        }
      }
      if (captionUrl) break;
    }
  }
  if (!captionUrl) return null;

  const headers = {};
  if (cookiesPath && fs.existsSync(cookiesPath)) {
    const raw = fs.readFileSync(cookiesPath, "utf8");
    const cookies = raw
      .split("\n")
      .filter((l) => l && !l.startsWith("#") && !l.startsWith("["))
      .map((l) => l.trim().split("\t"))
      .filter((p) => p.length >= 7 && p[0].includes(".youtube.com"))
      .map((p) => `${p[5]}=${p[6]}`)
      .join("; ");
    if (cookies) headers["Cookie"] = cookies;
  }

  return fetch(captionUrl, { headers })
    .then((r) => {
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      return r.json();
    })
    .then((data) => {
      const parts = [];
      for (const event of data.events || []) {
        for (const seg of event.segs || []) {
          const text = (seg.utf8 || "").replace(/[\u200e\u200f]/g, "").trim();
          if (text) parts.push(text);
        }
      }
      return parts.join(" ");
    })
    .catch(() => null);
}

async function main() {
  const args = process.argv.slice(2);
  if (args.length < 1) {
    console.error("Usage: node index.js <url> [--cookies cookies.txt] [--delay 2]");
    process.exit(1);
  }
  const url = args[0];
  const cookiesIndex = args.indexOf("--cookies");
  const cookiesPath = cookiesIndex !== -1 ? args[cookiesIndex + 1] : null;
  const delayIndex = args.indexOf("--delay");
  const delay = delayIndex !== -1 ? parseFloat(args[delayIndex + 1]) || 2 : 2;

  const outDir = path.join(process.cwd(), "transcripts");
  fs.mkdirSync(outDir, { recursive: true });

  console.log("Fetching playlist info...");
  let videos;
  try {
    videos = getPlaylist(url);
  } catch (e) {
    console.error("Failed to fetch:", e.stderr?.trim() || e.message);
    process.exit(1);
  }
  const label = videos.length === 1 ? "video" : `playlist (${videos.length} videos)`;
  console.log(`Found ${label}.\n`);

  let ok = 0;
  let skipped = 0;

  for (let i = 0; i < videos.length; i++) {
    const v = videos[i];
    const name = sanitize(v.title);
    const fileName = `${String(i + 1).padStart(3, "0")} - ${name}.txt`;
    const filePath = path.join(outDir, fileName);

    // Skip if file already exists with content
    if (fs.existsSync(filePath) && fs.statSync(filePath).size > 0) {
      console.log(`[${i + 1}/${videos.length}] ${v.title}`);
      console.log("  -> Already exists, skipped");
      skipped++;
      continue;
    }

    console.log(`[${i + 1}/${videos.length}] ${v.title}`);
    try {
      const text = await fetchTranscript(v.id, cookiesPath);
      if (text) {
        fs.writeFileSync(filePath, text, "utf8");
        logEntry(outDir, v.id, v.title, "saved");
        console.log("  -> Saved");
        ok++;
      } else {
        logEntry(outDir, v.id, v.title, "no transcript");
        console.log("  -> No transcript");
      }
    } catch (e) {
      logEntry(outDir, v.id, v.title, "error");
      console.log(`  !! ${e.message}`);
    }
    if (i < videos.length - 1) {
      await new Promise((r) => setTimeout(r, delay * 1000));
    }
  }
  console.log(`\nDone! ${ok} saved, ${skipped} skipped, ${videos.length} total`);
}

main().catch(console.error);
