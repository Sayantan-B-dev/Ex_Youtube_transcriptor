# Transcript Fetcher

Downloads transcripts from YouTube videos or playlists as `.txt` files.

## Prerequisites

| Tool | Check if installed |
|------|-------------------|
| **Node.js** v18+ | `node --version` |
| **yt-dlp** | `yt-dlp --version` |
| **Python** (only needed if yt-dlp isn't installed) | `python --version` |

If any are missing:

```bash
# Install yt-dlp (requires Python)
pip install yt-dlp

# Install Node.js — download from https://nodejs.org
```

## Setup

```bash
# Clone or cd into the folder
cd G:\code\NextJs\transcript_fetcher

# No npm install needed — zero dependencies
```

## Step-by-step: Getting cookies (recommended)

YouTube blocks unauthenticated requests after a few calls.
A cookies file lets the script act as a logged-in user.

### 1. Install a cookie exporter extension

**Chrome / Edge / Brave:**
- Go to https://chromewebstore.google.com/detail/get-cookiestxt-locally/cclelndahbckbenkjhflpdbgdldlbecc
- Click **Add to Chrome** → **Add extension**

**Firefox:**
- Go to https://addons.mozilla.org/en-US/firefox/addon/cookies-txt/
- Click **Add to Firefox**

### 2. Export cookies

1. Open a new tab and go to **https://youtube.com**
2. **Sign in** to your Google account
3. Click the **puzzle piece** icon (top-right toolbar)
4. Click the extension you just installed
5. Click **Export** — a file named `cookies.txt` or `www.youtube.com_cookies.txt` downloads

### 3. Place the file

Move the downloaded cookies file into the `transcript_fetcher` folder:

```
G:\code\NextJs\transcript_fetcher
├── index.js
├── README.md
├── cookies.txt          ← place it here
└── transcripts/
```

## Usage

**Always use quotes around the URL** — the `&` in the URL will background the process in bash without them.

```bash
# Basic (may get rate-limited without cookies)
node index.js "https://youtube.com/playlist?list=PLC3y8-rFHvwhIEc4I4YsRz5C7GOBnxSJY&si=ECn3TUI9NZ8U1IS3"

# With cookies (preferred)
node index.js "https://youtube.com/playlist?list=PLC3y8-rFHvwhIEc4I4YsRz5C7GOBnxSJY&si=ECn3TUI9NZ8U1IS3" --cookies cookies.txt

# Single video
node index.js "https://www.youtube.com/watch?v=I1V9YWqRIeI" --cookies cookies.txt

# Custom delay between requests (default: 2s)
node index.js "<url>" --cookies cookies.txt --delay 5
```

## Output

```
transcript_fetcher/
├── index.js
├── cookies.txt
├── README.md
└── transcripts/
    ├── 001 - Next.js 15 Tutorial - 1 - Introduction.txt
    ├── 002 - Next.js 15 Tutorial - 2 - Hello World.txt
    ├── ...
    └── _progress.log
```

- **Skipping duplicates** — if a file already exists and has content, it's skipped on re-run
- **_progress.log** — logs every attempt (saved / no transcript / error)

## Troubleshooting

| Error | Cause | Fix |
|-------|-------|-----|
| `HTTP 429` | IP is rate-limited | Use a **VPN** to change your IP, or wait **24–48h** |
| `HTTP 413` | Too many cookies | Script filters YouTube-only cookies automatically — refresh your cookies file |
| `yt-dlp failed` | yt-dlp not found | Run `pip install yt-dlp` |
| No transcript | Video has no captions | Some videos don't have auto-generated captions |
