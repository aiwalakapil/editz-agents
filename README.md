# Editz Agents 🤖

**Akele creator ki poori AI team.** Ek line likho: `/meeting`. Team call pe aati hai, har agent apna kaam report karta hai, aur tumhe ek ready **Reel Pack** milta hai: idea, script, voice text, DM automation, edit plan.

Free pack from **@editz.by.kapil** (Instagram) · by AI Wala Kapil. Hindi, Hinglish and English.

⭐ Free hai. Kaam aaye toh repo ko star kar do.

```
> /meeting client ke changes pe reel

🟢 Meeting shuru · Editz AI Team
📢 🔍 Research Agent: Boss, skit format sabse zyada chal raha hai...
📢 ✍️ Script Agent: Boss, 50 second ka script ready...
📢 💬 DM Agent: Boss, CLIENT keyword ka flow ready, follow gate laga diya...
✅ Meeting khatam · Reel Pack: reels/2026-12-04-client/
```
Full demo: [`examples/meeting-demo.md`](examples/meeting-demo.md) · Example Reel Pack: [`examples/reel-pack-client/`](examples/reel-pack-client/)

## ⚡ Pehli baar? Poora rasta (Windows, ~15 minute)
Bolke kaam karwane wala tareeka (**Editz Live**). Mac pe bhi same, bas commands neeche "Mac" wale.

| # | Kya karna hai | Kaise |
|---|---|---|
| 1 | **Paid Claude plan** | claude.ai pe Pro ya Max (free plan pe Claude Code nahi chalta) |
| 2 | **Node.js** | [nodejs.org](https://nodejs.org) → **LTS** download → Next, Next, Install |
| 3 | **Claude Code** | Start → *PowerShell* → paste: `irm https://claude.ai/install.ps1 \| iex` → terminal band karke naya kholo |
| 4 | **Login** | PowerShell mein `claude` → "Claude account with subscription" → browser mein **Authorize** → wapas aake `/exit` |
| 5 | **Editz team** | PowerShell mein paste: `irm https://raw.githubusercontent.com/aiwalakapil/editz-agents/main/install.ps1 \| iex` |
| 6 | **Editz Live kholo** | Desktop pe **Editz Live** double-click. Browser mein team khul jaayegi (`http://127.0.0.1:4747`) |

Phir browser mein upar **🚀 Pehli baar? 3 steps**:
1. **1️⃣ Setup:** Claude ✅ dikhna chahiye. Awaaz chahiye toh ElevenLabs key daalo (neeche dekho). Bina key ke free browser voice chalti hai.
2. **2️⃣ 📷 Insta Study:** Instagram app → Profile → **Professional dashboard** → **Insights** → *Content you shared* → Reels, Last 30 days, sort: Views. 3–5 screenshots lo (list + best reel + kamzor reel ki insights). 📷 dabao, screenshots chuno. Phir bolo/likho: *"@tumhara.handle, tumhara niche · study karo"* → **Bhejo**. 2–4 minute mein `insta-study.md` ban jaati hai: kaunsi reels chali, kyun, aur agli reel ke 3 rules.
3. **3️⃣ 🎬 Agli reel:** 🎤 dabao aur bolo: *"Agli reel ka plan do"* (ya apna idea). Team study ke hisaab se script, voice text, DM flow aur **edit guideline** banati hai. Phir 💬 *"Script Agent, hook chhota karo"*: sirf wahi agent jawab deta hai. Tum bologe toh team chup ho jaati hai.

### 📁 Sab kuch kahan save hota hai
| Kya | Kahan |
|---|---|
| **Tumhara Editz folder** (sab kaam) | Windows: `Documents\Editz` · Mac: `~/Editz` |
| Profile (naam, handle, niche, voices) | `Editz/editz-profile.md` |
| Instagram screenshots | `Editz/my-insta/` |
| Insta Study (latest + purani) | `Editz/insta-study.md` · `Editz/insta-study/<date>.md` |
| Har reel ka pack | `Editz/reels/<date>-<idea>/`: `01-research` · `02-script` · `03-voice` · `05-dm` · `06-edit-plan` (edit guideline) · `07-free-gift` |
| Team ki yaaddasht (Live) | `Editz/.editz-live-session` (delete karo toh team naye sire se) |
| Agents aur commands | `~/.claude/agents/` · `~/.claude/commands/` |
| Editz Live app + shortcut | `~/.claude/editz/` (`Editz-Live.cmd` / `editz-live.command`) |
| ElevenLabs key ("yaad rakho" tick kiya toh) | `~/.claude/editz/elevenlabs.key` (sirf tumhare computer pe) |

Kuch bhi post nahi hota, koi DM nahi jaata, Instagram mein login nahi hota: team sirf tumhare diye screenshots padhti hai aur files banati hai.

## Team
| | Agent | Kya karta hai | Tool |
|---|---|---|---|
| 🔍 | `research-agent` | Competitors ki hit reels ka pattern: frame 1, hook, format. 3–5 reel ideas | Claude |
| ✍️ | `script-agent` | Hinglish script (talking head / screen / **AI team skit**), caption, YT Shorts version | Claude |
| 🎙️ | `voice-agent` | ElevenLabs-ready text, har character ki alag voice, credits count | ElevenLabs |
| 🎨 | `visual-agent` | Product photo se Google Flow image + video prompts | Google Flow |
| ✂️ | `editor-agent` | Edit plan + Claude se edit (AWK Studio) ya phone pe Edits app ke steps | Claude Code / Edits |
| 💬 | `dm-agent` | Comment-to-DM flow: replies, welcome DM, **follow gate**, main DM, follow-up | GrowDM (our own tool) |

Commands: **`/meeting`** (poori team ek saath) · **`/study`** (apne Instagram screenshots se account ki study) · **`/editz-setup`** (1 minute ka profile, taaki agents tumhe yaad rakhein) · **`/voice-setup`** + **`/voice`** (optional: ElevenLabs se seedha audio files, free account bhi chalega).

Naya 🖥️ **Meeting Screen**: `/meeting` chalte hi browser mein team ki video-call jaisi screen khulti hai. Jo agent kaam kar raha hai uska tile chamakta hai, aur har report bol ke sunayi jaati hai. Aur 🎤 **Editz Live**: mic mein bolo, team kaam karti hai (neeche dekho).

## Start karo: 3 tareeke

### 1. Phone / browser pe (sabse aasaan, Claude Code nahi chahiye)
Claude app mein ek Project banao aur [`claude-app/PROJECT_INSTRUCTIONS.md`](claude-app/PROJECT_INSTRUCTIONS.md) ka box paste karo. Phir chat mein likho: **meeting**.

### 2. Laptop pe Claude Code (bilkul shuru se, 5 steps)
📄 Photo wali step-by-step guide: [`guide/Editz_Agents_Setup_Guide.pdf`](guide/Editz_Agents_Setup_Guide.pdf)

**Pehle ye chahiye:** paid Claude plan (Pro ya Max; free plan pe Claude Code nahi chalta) · Windows 10/11 ya Mac · internet.

**Step 1: Terminal kholo**
- Windows: Start → **PowerShell** likho → kholo. (CMD nahi, PowerShell.)
- Mac: Spotlight (Cmd + Space) → **Terminal**.

**Step 2: Claude Code install karo** (official command, ek line copy-paste → Enter)

Windows (PowerShell):
```powershell
irm https://claude.ai/install.ps1 | iex
```
Mac / Linux:
```bash
curl -fsSL https://claude.ai/install.sh | bash
```
Install ke baad terminal **band karke naya kholo**, phir check karo: `claude --version` (version number aana chahiye).

**Step 3: Editz team install karo**

Windows (PowerShell):
```powershell
irm https://raw.githubusercontent.com/aiwalakapil/editz-agents/main/install.ps1 | iex
```
Mac / Linux:
```bash
curl -fsSL https://raw.githubusercontent.com/aiwalakapil/editz-agents/main/install.sh | bash
```
"Editz AI team install ho gayi!" dikhna chahiye.

**Step 4: Login karo (sirf pehli baar)**
1. Terminal mein likho `claude` → Enter.
2. Login maange toh: **"Claude account with subscription"** chuno (arrow keys + Enter).
3. Browser khulega → claude.ai pe sign in → **Authorize**.
4. Browser na khule: terminal mein dikh raha link copy karke browser mein kholo. Code mile toh terminal mein paste karo → Enter.
5. Baad mein account badalna ho toh Claude ke andar likho: `/login`

**Step 5: Pehli meeting**
Claude ke andar (`❯` ke aage) likho:
```
/editz-setup                      ← sirf pehli baar (5 sawaal)
/study @handle, niche             ← apne Insta screenshots (my-insta/ folder) ki study
/meeting aaj ki reel ka idea      ← har reel ke liye
```

### 3. ZIP / Git (manual)
Green **Code** button → **Download ZIP** → unzip → `install.ps1` (Windows) ya `bash install.sh` (Mac). Ya `agents/*.md` ko `~/.claude/agents/` mein aur `commands/*.md` ko `~/.claude/commands/` mein copy karo.

## Reel Pack mein kya milta hai
Tip: reels ke liye ek alag folder rakho (`mkdir my-reels`, `cd my-reels`, phir `claude`).

Har reel ka folder `reels/<date>-<idea>/` mein banta hai: `00-START-HERE.md` (checklist), `01-research.md`, `02-script.md`, `03-voice.md`, `04-visuals.md`, `05-dm.md`, `06-edit-plan.md`, `07-free-gift.md` (free PDF ka content). Jo file ki zarurat nahi (jaise tum khud bologe toh voice), wo nahi banti.

Ek hi agent chahiye? Seedha bulao:
```
script-agent: idea #2 pe 30 sec ki reel likho, keyword STYLE
dm-agent: keyword CLIENT ka flow banao, follow gate ke saath, PDF link ___
```

## 🎙️ Voice add-on: team ki awaaz (optional, free ElevenLabs bhi chalega)
Bina iske bhi sab chalta hai (Voice Agent text deta hai, tum elevenlabs.io pe paste karo). Jodne ke baad `/voice` likho aur har line ki mp3 reel folder mein ban jaati hai.
1. elevenlabs.io pe free account → Profile → **API Keys** → Create. Permissions: Text to Speech · Voices: Read · Models: Read · User: Read. Credit limit rakh do (jaise 2000).
2. Naya PowerShell kholo, ye **ek line** paste karo → Enter → key maange tab key paste karo → Enter (sirf `****` dikhega):
```powershell
$k = Read-Host "ElevenLabs key paste karo" -AsSecureString; [Environment]::SetEnvironmentVariable("ELEVENLABS_API_KEY", [Net.NetworkCredential]::new("", $k).Password, "User"); Remove-Variable k; "Key save ho gayi"
```
Mac: `printf "ElevenLabs key paste karo: "; read -s k; echo; echo "export ELEVENLABS_API_KEY=\"$k\"" >> ~/.zshrc; unset k; echo "Key save ho gayi"`

⚠️ Line mein `ELEVENLABS_API_KEY` waise hi rehne do, sirf poochne pe key paste karo. Key kabhi chat mein ya akele terminal mein paste mat karo.

3. Terminal band → naya → `claude` → `/voice-setup` (credits, free voices, 1-line samples, cast save).
4. Har reel: `/meeting …` ke baad `/voice`. Pehle kharch dikhata hai ("~1,200 credits, bache 8,800, banaun?"), "haan" ke baad hi banata hai.

**Free plan (hamara test, 5 Dec 2026):** 10,000 credits/mahina · `eleven_v4_turbo` = 0.5 credit/character (test), `eleven_v4` = 1 (final) · sirf default voices (Liam, Jessica, Charlie…): Hinglish saaf boli, accent thoda videshi. Indian voices (Voice Library) API se sirf paid plan pe. Commercial license paid plan (Starter) mein hai: brand/client kaam ke liye paid lo.

## 🖥️ Meeting Screen: team ki call, browser mein
Kuch install nahi karna. Step 3 wala installer ise `~/.claude/editz/meeting.html` mein rakh deta hai.
1. `/meeting <idea>` chalao. Reel folder mein `meeting.html` khulega (na khule toh wahi file double-click karo).
2. **▶ Meeting shuru** dabao. Browsers bina click ke awaaz nahi chalne dete, isliye ye ek click zaroori hai.
3. Har agent ka tile chamakta hai jab wo kaam kar raha ho. Report aate hi caption mein dikhti hai aur bol ke sunayi deti hai.
   - Free browser voice: Mac pe Hindi voice (Lekha). Windows pe jo voice installed ho.
   - Team ki asli ElevenLabs awaaz chahiye? Meeting ke baad `/voice meeting` likho. Pehle bill dikhayega, "haan" ke baad hi credit lagega.
4. Meeting khatam → result card (Hook, Keyword, Ab karo). **🔁 Dobara suno** se poori meeting phir chalti hai.

Tips:
- Reel record karni hai? Browser window ko patla (9:16) karo. Tiles 2 column mein aa jaate hain aur caption neeche dikhta rehta hai. Mac: Cmd + Shift + 5. Windows: Win + Alt + R.
- Class demo: `meeting.html` seedha kholo → ▶ → **🎬 Demo dekho** (sample meeting, kisi file ki zarurat nahi).
- Type karne ke bajaye bolna: Claude ke andar Mac pe Fn (🌐) do baar dabao (Dictation). Windows pe Win + H.
- Screen nahi chahiye? `editz-profile.md` mein likho `Meeting Screen: off`.

## 🎤 Editz Live: bolke kaam karwao (beta)
Mic mein bolo "client ke changes pe skit banao". Team Claude Code mein kaam karti hai aur Meeting Screen pe live dikhti hai. Har report bol ke sunayi deti hai. Phir bolo "Script Agent, hook aur chhota karo", wahi team aage kaam karegi.

**Chahiye:** Claude Code (login wala) · [Node.js](https://nodejs.org) 18+ (sirf Live ke liye) · Chrome ya Edge (mic ke liye).

**Chalao:** Desktop pe **Editz Live** double-click (installer ne banaya). Ek kaali window khulti hai (server), use band mat karna. Browser apne aap khulega: `http://127.0.0.1:4747`. Band karna ho toh wo kaali window band karo (ya **Ctrl + C**).

Shortcut nahi hai? Terminal se:
- Mac: `cd ~/Editz && node ~/.claude/editz/live/server.js`
- Windows (PowerShell): `cd "$env:USERPROFILE\Documents\Editz"; node "$env:USERPROFILE\.claude\editz\live\server.js"`

**Use kaise karein:**
- 🚀 **3 steps** (upar): Setup → 📷 Insta screenshots + 📊 Study → 🎬 agli reel. Har step ✅ hota jaata hai.
- 📷 **Screenshots**: Instagram Insights ke screenshots `my-insta/` mein save hote hain. **📊 Meri Insta Study** mode mein handle + niche bolo → `insta-study.md`.
- 🎬 **Nayi meeting**: idea bolo ya likho (🎤 dabao, bolo, apne aap bhej dega). Study ho chuki hai toh team usi ke rules se plan karti hai.
- 💬 **Team se baat**: usi meeting pe aage kaam ("DM Agent, keyword badlo"). Jis agent ka naam lo, sirf wahi bolta hai. Team kaam kar rahi ho tab bhi bolo: sawaal line mein lag jaata hai. 🎤 dabate hi jo bol raha hai wo chup.
- ⏹ **Stop**: kaam beech mein rokna.
- ⚙️ **Setup** (page ke neeche): **🔗 Claude kholo** button se claude.ai pe login / plan dekho. Claude Code nahi mila toh install guide ka button bhi dikhega. **ElevenLabs key box** mein key paste karo → **Save + test**. Ye test free hai (0 credit), plan aur bache credits dikhata hai. "Is computer pe yaad rakho" tick karo toh key `~/.claude/editz/elevenlabs.key` mein save hoti hai, sirf tumhare user ke liye. **🗑️ Key hatao** se wo file delete ho jaati hai. Terminal mein key set karne ki zaroorat nahi.
- 🔈/🎙️ **Awaaz**: free browser voice default hai. ElevenLabs on karne se pehle credits ka hisaab poochta hai. Har session ki limit 1000 credits hai (badalni ho toh `EDITZ_TTS_BUDGET=500` set karo).

**Sach bhi jaan lo:**
- **Instant nahi hai.** Poori meeting 3–7 minute leti hai (hamare test mein ~7 minute). Agents asli kaam karte hain, files banti hain.
- **Permission:** Live mein Claude sirf is folder mein files likh sakta hai, aur kuch safe commands chala sakta hai (mkdir, cp, ls). Koi command "allowed nahi" ho toh app batayega. Wo kaam terminal wale Claude mein karo.
- **Key safe hai:** ElevenLabs key sirf tumhare computer ke server pe rehti hai, browser tak nahi jaati. Server sirf `127.0.0.1` pe chalta hai, ek secret token ke saath.
- **Awaaz:** free voices ka accent thoda videshi hai. Mic ki Hinglish samajh browser (Google/Apple) karta hai, galat suna ho toh bhejne se pehle text theek kar lo (auto-send band karke).

## Kuch kaam nahi kar raha?
| Screen pe dikha | Matlab | Kya karo |
|---|---|---|
| `claude : The term 'claude' is not recognized` / `command not found` | Install ke baad terminal purana hai, ya install poora nahi hua | Terminal band karke naya kholo. Phir bhi na chale toh Step 2 dobara chalao |
| `'irm' is not recognized` | Tum CMD mein ho | **PowerShell** kholo, wahan chalao |
| `Not logged in · Please run /login` | Login nahi hua | `claude` ke andar `/login` likho (aage kuch nahi, sirf `/login`) → Step 4 |
| `Unknown command: /editz-setup` | Editz team install nahi hui, ya Claude purana khula hai | Step 3 chalao → `/exit` → dobara `claude` |
| `/voice`: "Pehle /voice-setup chalao" | Key set nahi, ya terminal purana | Voice add-on step 2 → sab terminal band → naya → `claude` |
| `/voice`: `missing_permissions` | Key mein permission nahi | elevenlabs.io → API Keys → key edit → permission tick karo |
| Login ke baad bhi kaam nahi | Free plan pe Claude Code nahi chalta | Pro/Max plan chahiye. Bina plan: upar wala **Phone** tareeka use karo |
| Meeting Screen pe awaaz nahi | ▶ dabaya nahi, ya laptop mute hai | ▶ Meeting shuru dabao · volume check karo · ya 🔇 Bina awaaz se sirf padho |
| Meeting Screen: "meeting.js abhi likha ja raha hai" | Team Lead file likh raha tha | Kuch second ruko, apne aap theek ho jaata hai |
| `node` not recognized (Live) / shortcut "Node.js nahi mila" | Node.js install nahi | nodejs.org se LTS install karo → terminal band → naya |
| Desktop pe "Editz Live" nahi hai | Installer purana / Desktop OneDrive pe | Installer dobara chalao, ya `~/.claude/editz/Editz-Live.cmd` double-click |
| 📊 Study: "Pehle screenshots chahiye" | `my-insta/` khaali | 📷 dabao aur Instagram Insights ke screenshots chuno |
| Live: "Claude login nahi hai" | Claude Code logged out | Terminal mein `claude` → `/login` → Live dobara chalao |
| Live: 🎤 kaam nahi karta | Mic permission nahi / Safari | Address bar mein 🎤 → Allow. Chrome/Edge use karo. Ya Mac Dictation (Fn Fn) se text box mein bolo |

Aur:
- `/meeting` nahi dikh raha → Claude band karke dobara kholo. Check: `~/.claude/commands/meeting.md` hai?
- Health check: terminal mein `claude doctor`.
- Agents nahi dikh rahe → `/agents` type karo. List mein na ho toh installer dobara chalao.
- Windows pe script block ho gayi → PowerShell mein: `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned`, phir dobara.
- Agent baar-baar wahi sawaal puchh raha hai → `/editz-setup` chalao, `editz-profile.md` ban jaayega.

## Sach bhi jaan lo
- **Post khud karo.** Agents post nahi karte, DM nahi bhejte, credits kharch nahi karte. Final check tumhara.
- **Har output check karo.** AI galti kar sakta hai.
- **Paid parts:** Claude Code ke liye paid Claude plan. ElevenLabs aur Google Flow ke free tiers limited hain. AWK Studio ki editing skills abhi macOS pe chalti hain.
- Sirf apni ya licensed photos, footage aur music. AI voice/visual ho toh Instagram ka **AI info** label lagao. Skit ho toh caption mein bata do.

## Developers: tests
Meeting Screen aur Editz Live TDD se bane hain (unit + browser integration + real Claude E2E):
```bash
npm install            # sirf dev ke liye (puppeteer-core); users ko npm nahi chahiye
npm test               # build + unit + integration (Chrome chahiye; CHROME_PATH set kar sakte ho)
npm run test:e2e       # browser E2E (fake Claude)
EDITZ_E2E=1 npm run test:e2e   # + asli Claude Code wale tests (usage lagta hai, ElevenLabs credits nahi)
```
Source: `meeting-screen/src/` (screen) · `live/` (server + `lib/`). `npm run build` se `meeting.html` aur `live/live.html` bante hain.

## Related
- **AWK Studio** (free Claude Code editing skills): https://github.com/aiwalakapil/awk-studio
- **GrowDM**: Instagram DM automation for creators, built by our team.

## Licence
MIT (see `LICENSE`).
