# Editz Agents 🤖

**Akele creator ki poori AI team.** Ek line likho: `/meeting`. Team call pe aati hai, har agent apna kaam report karta hai, aur tumhe ek ready **Reel Pack** milta hai: idea, script, voice text, visuals, DM automation, edit plan.

<p align="center"><img src="docs/meeting.png" width="760" alt="Editz AI team meeting: Research, Script, Voice, Visual, Editor and DM agents report one by one, then a Reel Pack is ready"></p>

Free pack from **@editz.by.kapil** (Instagram) · by AI Wala Kapil. Hindi, Hinglish and English.

## Kahan se shuru karun? 👇
| Tumhare paas | Ye karo | Time |
|---|---|---|
| 📱 Sirf phone, ya free Claude plan | **[Tareeka 1: Claude app](#1-phone--browser-pe-sabse-aasaan-claude-code-nahi-chahiye)**: ek text copy-paste karo, bas | 2 min |
| 💻 Laptop + Claude Pro/Max | **[Tareeka 2: Claude Code](#2-laptop-pe-claude-code-bilkul-shuru-se-5-steps)**: 2 command, poori team + `/meeting` | 10 min |
| 🧑‍💻 Git aata hai | **[Tareeka 3: ZIP / Git](#3-zip--git-manual)** | 2 min |

> GitHub pe kuch upload ya "Pull request" karne ki zarurat **nahi** hai. Upar wala ek tareeka chuno aur steps follow karo.

⭐ Free hai. Kaam aaye toh repo ko **star** kar do (upar right mein ⭐ button), isse aur creators tak pahunchega.

[Team](#team) · [Install](#start-karo-3-tareeke) · [Reel Pack](#reel-pack-mein-kya-milta-hai) · [Voice add-on](#️-voice-add-on-team-ki-awaaz-optional-free-elevenlabs-bhi-chalega) · [Update](#update-karo) · [Help](#kuch-kaam-nahi-kar-raha)

<details>
<summary>Meeting kaisi dikhti hai (terminal mein)</summary>

```
> /meeting client ke changes pe reel

🟢 Meeting shuru · Editz AI Team
📢 🔍 Research Agent: Boss, skit format sabse zyada chal raha hai...
📢 ✍️ Script Agent: Boss, 50 second ka script ready...
📢 💬 DM Agent: Boss, CLIENT keyword ka flow ready, follow gate laga diya...
✅ Meeting khatam · Reel Pack: reels/2026-12-04-client/
```
</details>

Full demo: [`examples/meeting-demo.md`](examples/meeting-demo.md) · Example Reel Pack: [`examples/reel-pack-client/`](examples/reel-pack-client/)

## Team
| | Agent | Kya karta hai | Tool |
|---|---|---|---|
| 🔍 | `research-agent` | Competitors ki hit reels ka pattern: frame 1, hook, format. 3–5 reel ideas | Claude |
| ✍️ | `script-agent` | Hinglish script (talking head / screen / **AI team skit**), caption, YT Shorts version | Claude |
| 🎙️ | `voice-agent` | ElevenLabs-ready text, har character ki alag voice, credits count | ElevenLabs |
| 🎨 | `visual-agent` | Product photo se Google Flow image + video prompts | Google Flow |
| ✂️ | `editor-agent` | Edit plan + Claude se edit (AWK Studio) ya phone pe Edits app ke steps | Claude Code / Edits |
| 💬 | `dm-agent` | Comment-to-DM flow: replies, welcome DM, **follow gate**, main DM, follow-up | GrowDM (our own tool) |

Commands: **`/meeting`** (poori team ek saath) · **`/editz-setup`** (1 minute ka profile, taaki agents tumhe yaad rakhein) · **`/voice-setup`** + **`/voice`** (optional: ElevenLabs se seedha audio files, free account bhi chalega).

## Start karo: 3 tareeke

### 1. Phone / browser pe (sabse aasaan, Claude Code nahi chahiye)
1. [`claude-app/PROJECT_INSTRUCTIONS.md`](claude-app/PROJECT_INSTRUCTIONS.md) kholo. Neeche wale bade box ke upar right corner mein **copy** button (📋) dabao.
2. Claude app → **Projects** → **New project** → instructions mein paste karo.
3. Project mein naya chat → likho: **meeting**.

Projects nahi dikh raha? Wahi text naye chat ke pehle message mein paste kar do.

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

Aur:
- `/meeting` nahi dikh raha → Claude band karke dobara kholo. Check: `~/.claude/commands/meeting.md` hai?
- Health check: terminal mein `claude doctor`.
- Agents nahi dikh rahe → `/agents` type karo. List mein na ho toh installer dobara chalao.
- Windows pe script block ho gayi → PowerShell mein: `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned`, phir dobara.
- Agent baar-baar wahi sawaal puchh raha hai → `/editz-setup` chalao, `editz-profile.md` ban jaayega.

## Update karo
Naye agents aur fixes aate rehte hain. Update ke liye **Step 3 wali install command dobara chalao** (wahi ek line), phir Claude band karke dobara kholo. Tumhari `editz-profile.md` aur reels safe rehti hain.

- **6 Dec 2026:** `visual-agent` kuch installs pe load nahi ho raha tha (`/agents` mein 5 hi dikhte the). Fix ho gaya: ek baar update kar lo. Thanks to the community member who sent the fix 🙏

## Bug mila ya idea hai?
[Issue kholo](https://github.com/aiwalakapil/editz-agents/issues/new) aur likho: kya kiya, screen pe kya aaya (screenshot), Windows ya Mac. Fix bhejna ho toh pull request welcome hai.

## Sach bhi jaan lo
- **Post khud karo.** Agents post nahi karte, DM nahi bhejte, credits kharch nahi karte. Final check tumhara.
- **Har output check karo.** AI galti kar sakta hai.
- **Paid parts:** Claude Code ke liye paid Claude plan. ElevenLabs aur Google Flow ke free tiers limited hain. AWK Studio ki editing skills Mac aur Windows dono pe chalti hain.
- Sirf apni ya licensed photos, footage aur music. AI voice/visual ho toh Instagram ka **AI info** label lagao. Skit ho toh caption mein bata do.

## Related
- **AWK Studio** (free Claude Code editing skills): https://github.com/aiwalakapil/awk-studio
- **GrowDM**: Instagram DM automation for creators, built by our team.

## Licence
MIT (see `LICENSE`).
