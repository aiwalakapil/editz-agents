# Editz Agents 🤖

**A full AI team for a solo creator.** Type one line: `/meeting`. The team joins a call, each agent reports its work, and you get a ready **Reel Pack**: idea, script, voice text, DM automation, edit plan.

Free pack from **@editz.by.kapil** (Instagram) · by AI Wala Kapil. Hindi, Hinglish and English. The agents reply in Hinglish by default (English if you write in English) and write Hinglish reel scripts.

⭐ It's free. If it helps you, star the repo.

```
> /meeting reel about client changes

🟢 Meeting started · Editz AI Team
📢 🔍 Research Agent: Boss, the skit format is working best right now...
📢 ✍️ Script Agent: Boss, the 50-second script is ready...
📢 💬 DM Agent: Boss, the CLIENT keyword flow is ready, follow gate added...
✅ Meeting over · Reel Pack: reels/2026-12-04-client/
```
Full demo: [`examples/meeting-demo.md`](examples/meeting-demo.md) · Example Reel Pack: [`examples/reel-pack-client/`](examples/reel-pack-client/)

## ⚡ First time? The full path (Windows, ~15 minutes)
This is the talk-to-it way (**Editz Live**). Mac is the same, just use the "Mac" commands below.

| # | What to do | How |
|---|---|---|
| 1 | **Paid Claude plan** | Pro or Max on claude.ai (Claude Code does not run on the free plan) |
| 2 | **Node.js** | [nodejs.org](https://nodejs.org) → download **LTS** → Next, Next, Install |
| 3 | **Claude Code** | Start → *PowerShell* → paste: `irm https://claude.ai/install.ps1 \| iex` → close the terminal and open a new one |
| 4 | **Login** | In PowerShell type `claude` → "Claude account with subscription" → **Authorize** in the browser → come back and type `/exit` |
| 5 | **Editz team** | Paste in PowerShell: `irm https://raw.githubusercontent.com/aiwalakapil/editz-agents/main/install.ps1 \| iex` |
| 6 | **Open Editz Live** | Double-click **Editz Live** on the Desktop. The team opens in the browser (`http://127.0.0.1:4747`) |

Then, at the top of the browser page, **🚀 First time? 3 steps**:
1. **1️⃣ Setup:** Claude should show ✅. If you want voices, add an ElevenLabs key (see below). Without a key, the free browser voice works.
2. **2️⃣ 📷 Insta screenshots + 📊 Study:** Instagram app → Profile → **Professional dashboard** → **Insights** → *Content you shared* → Reels, Last 30 days, sort: Views. Take 3–5 screenshots (the list + the insights of your best reel and your weakest reel). Press 📷 and pick the screenshots. Then say or type: *"@your.handle, your niche · do the study"* → **Send**. In 2–4 minutes you get `insta-study.md`: which reels worked, why, and 3 rules for the next reel.
3. **3️⃣ 🎬 Next reel meeting:** press 🎤 and say: *"Plan my next reel"* (or your own idea). The team uses the study to make the script, voice text, DM flow and an **edit guideline**. Then 💬 *"Script Agent, make the hook shorter"*: only that agent replies. When you speak, the team goes quiet.

### 📁 Where everything is saved
| What | Where |
|---|---|
| **Your Editz folder** (all work) | Windows: `Documents\Editz` · Mac: `~/Editz` |
| Profile (name, handle, niche, voices) | `Editz/editz-profile.md` |
| Instagram screenshots | `Editz/my-insta/` |
| Insta Study (latest + older ones) | `Editz/insta-study.md` · `Editz/insta-study/<date>.md` |
| Pack for each reel | `Editz/reels/<date>-<idea>/`: `01-research` · `02-script` · `03-voice` · `05-dm` · `06-edit-plan` (edit guideline) · `07-free-gift` |
| Team memory (Live) | `Editz/.editz-live-session` (delete it to start the team fresh) |
| Agents and commands | `~/.claude/agents/` · `~/.claude/commands/` |
| Editz Live app + shortcut | `~/.claude/editz/` (`Editz-Live.cmd` / `editz-live.command`) |
| ElevenLabs key (if "Remember on this computer" is ticked) | `~/.claude/editz/elevenlabs.key` (only on your computer) |

Nothing gets posted, no DMs are sent, and nothing logs in to Instagram: the team only reads the screenshots you give it and writes files.

## Team
| | Agent | What it does | Tool |
|---|---|---|---|
| 🔍 | `research-agent` | Finds the pattern in competitors' hit reels: frame 1, hook, format. 3–5 reel ideas | Claude |
| ✍️ | `script-agent` | Hinglish script (talking head / screen / **AI team skit**), caption, YT Shorts version | Claude |
| 🎙️ | `voice-agent` | ElevenLabs-ready text, a separate voice for each character, credit count | ElevenLabs |
| 🎨 | `visual-agent` | Google Flow image + video prompts from a product photo | Google Flow |
| ✂️ | `editor-agent` | Edit plan + editing with Claude (AWK Studio) or steps for the Edits app on the phone | Claude Code / Edits |
| 💬 | `dm-agent` | Comment-to-DM flow: replies, welcome DM, **follow gate**, main DM, follow-up | GrowDM (our own tool) |

Commands: **`/meeting`** (the whole team at once) · **`/study`** (a study of your account from your own Instagram screenshots) · **`/editz-setup`** (1-minute profile setup, so the agents remember you) · **`/voice-setup`** + **`/voice`** (optional: audio files straight from ElevenLabs; a free account works).

New 🖥️ **Meeting Screen**: as soon as `/meeting` runs, a video-call-style screen of the team opens in the browser. The tile of the agent that is working glows, and every report is read out loud. And 🎤 **Editz Live**: speak into the mic and the team works (see below).

## Get started: 3 ways

### 1. On phone / browser (easiest, no Claude Code needed)
Make a Project in the Claude app and paste the box from [`claude-app/PROJECT_INSTRUCTIONS.md`](claude-app/PROJECT_INSTRUCTIONS.md). Then type in the chat: **meeting**.

### 2. Claude Code on a laptop (from scratch, 5 steps)
📄 Step-by-step guide with pictures: [`guide/Editz_Agents_Setup_Guide.pdf`](guide/Editz_Agents_Setup_Guide.pdf)

**You need:** a paid Claude plan (Pro or Max; Claude Code does not run on the free plan) · Windows 10/11 or Mac · internet.

**Step 1: Open a terminal**
- Windows: Start → type **PowerShell** → open it. (Not CMD, PowerShell.)
- Mac: Spotlight (Cmd + Space) → **Terminal**.

**Step 2: Install Claude Code** (official command, copy-paste one line → Enter)

Windows (PowerShell):
```powershell
irm https://claude.ai/install.ps1 | iex
```
Mac / Linux:
```bash
curl -fsSL https://claude.ai/install.sh | bash
```
After installing, **close the terminal and open a new one**, then check: `claude --version` (you should see a version number).

**Step 3: Install the Editz team**

Windows (PowerShell):
```powershell
irm https://raw.githubusercontent.com/aiwalakapil/editz-agents/main/install.ps1 | iex
```
Mac / Linux:
```bash
curl -fsSL https://raw.githubusercontent.com/aiwalakapil/editz-agents/main/install.sh | bash
```
You should see "Editz AI team installed!".

**Step 4: Log in (first time only)**
1. In the terminal type `claude` → Enter.
2. If it asks you to log in: choose **"Claude account with subscription"** (arrow keys + Enter).
3. A browser opens → sign in on claude.ai → **Authorize**.
4. If no browser opens: copy the link shown in the terminal and open it in a browser. If you get a code, paste it in the terminal → Enter.
5. To switch accounts later, type inside Claude: `/login`

**Step 5: First meeting**
Inside Claude (after the `❯`), type:
```
/editz-setup                      ← first time only (5 questions)
/study @handle, niche             ← study of your Insta screenshots (my-insta/ folder)
/meeting today's reel idea        ← for every reel
```

### 3. ZIP / Git (manual)
Green **Code** button → **Download ZIP** → unzip → `install.ps1` (Windows) or `bash install.sh` (Mac). Or copy `agents/*.md` to `~/.claude/agents/` and `commands/*.md` to `~/.claude/commands/`.

## What's in a Reel Pack
Tip: keep a separate folder for reels (`mkdir my-reels`, `cd my-reels`, then `claude`).

Each reel gets a folder in `reels/<date>-<idea>/`: `00-START-HERE.md` (checklist), `01-research.md`, `02-script.md`, `03-voice.md`, `04-visuals.md`, `05-dm.md`, `06-edit-plan.md`, `07-free-gift.md` (the content of the free PDF). Files that aren't needed (for example voice, if you speak yourself) are not made.

Need just one agent? Call it directly:
```
script-agent: write a 30-second reel on idea #2, keyword STYLE
dm-agent: make the flow for keyword CLIENT, with a follow gate, PDF link ___
```

## 🎙️ Voice add-on: the team's voices (optional, free ElevenLabs works too)
Everything works without it (the Voice Agent gives you text, you paste it on elevenlabs.io). Once connected, type `/voice` and an mp3 for each line is made in the reel folder.
1. Free account on elevenlabs.io → Profile → **API Keys** → Create. Permissions: Text to Speech · Voices: Read · Models: Read · User: Read. Set a credit limit (for example 2000).
2. Open a new PowerShell, paste this **one line** → Enter → when it asks for the key, paste the key → Enter (you only see `****`):
```powershell
$k = Read-Host "Paste your ElevenLabs key" -AsSecureString; [Environment]::SetEnvironmentVariable("ELEVENLABS_API_KEY", [Net.NetworkCredential]::new("", $k).Password, "User"); Remove-Variable k; "Key saved"
```
Mac: `printf "Paste your ElevenLabs key: "; read -s k; echo; echo "export ELEVENLABS_API_KEY=\"$k\"" >> ~/.zshrc; unset k; echo "Key saved"`

⚠️ Leave `ELEVENLABS_API_KEY` in the line as it is; paste the key only when asked. Never paste the key into the chat or on its own in the terminal.

3. Close the terminal → open a new one → `claude` → `/voice-setup` (credits, free voices, 1-line samples, saves the cast).
4. For each reel: `/voice` after `/meeting …`. It first shows the cost ("~1,200 credits, 8,800 left, make it?") and only makes the files after you say "haan" (yes).

**Free plan (our test, 5 Dec 2026):** 10,000 credits/month · `eleven_v4_turbo` = 0.5 credit/character (test), `eleven_v4` = 1 (final) · default voices only (Liam, Jessica, Charlie…): they spoke Hinglish clearly, with a slightly foreign accent. Indian voices (Voice Library) work through the API only on paid plans. The commercial licence is in the paid plan (Starter): use a paid plan for brand/client work.

## 🖥️ Meeting Screen: the team's call, in the browser
Nothing to install. The Step 3 installer puts it in `~/.claude/editz/meeting.html`.
1. Run `/meeting <idea>`. `meeting.html` opens from the reel folder (if it doesn't, double-click that file).
2. Press **▶ Start meeting**. Browsers don't play sound without a click, so this one click is needed.
3. An agent's tile glows while it works. Each report shows up as a caption and is read out loud.
   - Free browser voice: on Mac a Hindi voice (Lekha). On Windows, whatever voice is installed.
   - Want the team's real ElevenLabs voices? After the meeting type `/voice meeting`. It shows the bill first and spends credits only after "haan" (yes).
4. Meeting over → result card (Hook, Keyword, Do now). **🔁 Play again** plays the whole meeting again.

Tips:
- Recording a reel? Make the browser window narrow (9:16). The tiles move into 2 columns and the caption stays visible at the bottom. Mac: Cmd + Shift + 5. Windows: Win + Alt + R.
- Class demo: open `meeting.html` directly → ▶ → **🎬 Watch demo** (sample meeting, no files needed).
- Speak instead of typing: inside Claude, on Mac press Fn (🌐) twice (Dictation). On Windows Win + H.
- Don't want the screen? Write `Meeting Screen: off` in `editz-profile.md`.

## 🎤 Editz Live: talk and the team works (beta)
Say into the mic "make a skit about client changes". The team works in Claude Code and shows up live on the Meeting Screen. Every report is read out loud. Then say "Script Agent, make the hook even shorter" and the same team keeps working.

**You need:** Claude Code (logged in) · [Node.js](https://nodejs.org) 18+ (only for Live) · Chrome or Edge (for the mic).

**Run it:** double-click **Editz Live** on the Desktop (made by the installer). A black window opens (the server); don't close it. The browser opens by itself: `http://127.0.0.1:4747`. To stop, close that black window (or press **Ctrl + C**).

No shortcut? From a terminal:
- Mac: `cd ~/Editz && node ~/.claude/editz/live/server.js`
- Windows (PowerShell): `cd "$env:USERPROFILE\Documents\Editz"; node "$env:USERPROFILE\.claude\editz\live\server.js"`

**How to use it:**
- 🚀 **3 steps** (at the top): Setup → 📷 Insta screenshots + 📊 Study → 🎬 next reel. Each step gets a ✅.
- 📷 **Screenshots**: Instagram Insights screenshots are saved in `my-insta/`. In **📊 My Insta Study** mode, say your handle + niche → `insta-study.md`.
- 🎬 **New meeting**: say or type an idea (press 🎤, speak, and it sends by itself). If the study is done, the team plans with its rules.
- 💬 **Talk to the team**: keep working on the same meeting ("DM Agent, change the keyword"). Only the agent you name speaks. You can talk even while the team is working: your question waits in line. Pressing 🎤 silences whoever is speaking.
- ⏹ **Stop**: stops the work midway.
- ⚙️ **Setup** (bottom of the page): the **🔗 Open Claude (login / plan)** button opens claude.ai to log in or check your plan. If Claude Code isn't found, an install guide button shows too. Paste your key in the **ElevenLabs key box** → **✅ Save + test**. The test is free (0 credits) and shows your plan and credits left. Tick "Remember on this computer" to save the key in `~/.claude/editz/elevenlabs.key`, readable only by your user. **🗑️ Remove key** deletes that file. No need to set the key in a terminal.
- 🔈/🎙️ **Voice**: the free browser voice is the default. Before turning ElevenLabs on, it asks you to confirm the credit cost. Each session has a 1000-credit limit (to change it, set `EDITZ_TTS_BUDGET=500`).

**The honest part:**
- **It's not instant.** A full meeting takes 3–7 minutes (~7 minutes in our test). The agents do real work and write real files.
- **Permissions:** in Live, Claude can only write files in this folder and run a few safe commands (mkdir, cp, ls). If a command is "not allowed", the app tells you. Do that work in Claude in the terminal.
- **The key is safe:** the ElevenLabs key stays on your computer's server and never goes to the browser. The server runs only on `127.0.0.1`, with a secret token.
- **Voice:** the free voices have a slightly foreign accent. The browser (Google/Apple) turns your spoken Hinglish into text; if it heard you wrong, fix the text before sending (turn auto-send off).

## Something not working?
| What you see | What it means | What to do |
|---|---|---|
| `claude : The term 'claude' is not recognized` / `command not found` | The terminal was opened before the install, or the install didn't finish | Close the terminal and open a new one. Still not working? Run Step 2 again |
| `'irm' is not recognized` | You are in CMD | Open **PowerShell** and run it there |
| `Not logged in · Please run /login` | Not logged in | Inside `claude` type `/login` (just `/login`, nothing after it) → Step 4 |
| `Unknown command: /editz-setup` | The Editz team isn't installed, or Claude was opened before the install | Run Step 3 → `/exit` → `claude` again |
| `/voice`: "Run /voice-setup first" | Key not set, or the terminal is old | Voice add-on step 2 → close all terminals → new one → `claude` |
| `/voice`: `missing_permissions` | The key is missing a permission | elevenlabs.io → API Keys → edit the key → tick the permission |
| Still not working after login | Claude Code does not run on the free plan | You need a Pro/Max plan. Without a plan: use the **Phone** way above |
| No sound on the Meeting Screen | ▶ wasn't pressed, or the laptop is muted | Press ▶ Start meeting · check the volume · or use 🔇 No sound to just read |
| Meeting Screen: "⚠️ meeting.js is being written or has an error. Showing the last good screen…" | The Team Lead was writing the file | Wait a few seconds, it fixes itself |
| `node` not recognized (Live) / shortcut says "Node.js not found" | Node.js isn't installed | Install the LTS from nodejs.org → close the terminal → open a new one |
| No "Editz Live" on the Desktop | Old installer / Desktop is on OneDrive | Run the installer again, or double-click `~/.claude/editz/Editz-Live.cmd` |
| 📊 Study: "First I need screenshots" | `my-insta/` is empty | Press 📷 and pick your Instagram Insights screenshots |
| Live: "Claude is not logged in" | Claude Code is logged out | In a terminal: `claude` → `/login` → start Live again |
| Live: 🎤 doesn't work | No mic permission / Safari | Click 🎤 in the address bar → Allow. Use Chrome/Edge. Or speak into the text box with Mac Dictation (Fn Fn) |

Also:
- `/meeting` doesn't show up → close Claude and open it again. Check: does `~/.claude/commands/meeting.md` exist?
- Health check: run `claude doctor` in a terminal.
- Agents don't show up → type `/agents`. If they're not in the list, run the installer again.
- Script blocked on Windows → in PowerShell: `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned`, then try again.
- An agent keeps asking the same questions → run `/editz-setup`; it creates `editz-profile.md`.

## The honest part
- **You post it yourself.** Agents don't post, don't send DMs and don't spend credits. The final check is yours.
- **Check every output.** AI can make mistakes.
- **Paid parts:** Claude Code needs a paid Claude plan. The free tiers of ElevenLabs and Google Flow are limited. The AWK Studio editing skills currently run on macOS.
- Only your own or licensed photos, footage and music. If you use an AI voice or AI visuals, add Instagram's **AI info** label. If it's a skit, say so in the caption.

## Developers: tests
The Meeting Screen and Editz Live were built with TDD (unit + browser integration + real Claude E2E):
```bash
npm install            # dev only (puppeteer-core); users don't need npm
npm test               # build + unit + integration (needs Chrome; you can set CHROME_PATH)
npm run test:e2e       # browser E2E (fake Claude)
EDITZ_E2E=1 npm run test:e2e   # + the tests with real Claude Code (uses Claude usage, no ElevenLabs credits)
```
Source: `meeting-screen/src/` (screen) · `live/` (server + `lib/`). `npm run build` makes `meeting.html` and `live/live.html`.

## Related
- **AWK Studio** (free Claude Code editing skills): https://github.com/aiwalakapil/awk-studio
- **GrowDM**: Instagram DM automation for creators, built by our team.

## Licence
MIT (see `LICENSE`).
