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

## Team
| | Agent | Kya karta hai | Tool |
|---|---|---|---|
| 🔍 | `research-agent` | Competitors ki hit reels ka pattern: frame 1, hook, format. 3–5 reel ideas | Claude |
| ✍️ | `script-agent` | Hinglish script (talking head / screen / **AI team skit**), caption, YT Shorts version | Claude |
| 🎙️ | `voice-agent` | ElevenLabs-ready text, har character ki alag voice, credits count | ElevenLabs |
| 🎨 | `visual-agent` | Product photo se Google Flow image + video prompts | Google Flow |
| ✂️ | `editor-agent` | Edit plan + Claude se edit (AWK Studio) ya phone pe Edits app ke steps | Claude Code / Edits |
| 💬 | `dm-agent` | Comment-to-DM flow: replies, welcome DM, **follow gate**, main DM, follow-up | GrowDM (our own tool) |

Plus 2 commands: **`/meeting`** (poori team ek saath) and **`/editz-setup`** (1 minute ka profile, taaki agents tumhe yaad rakhein).

## Start karo: 3 tareeke

### 1. Phone / browser pe (sabse aasaan, Claude Code nahi chahiye)
Claude app mein ek Project banao aur [`claude-app/PROJECT_INSTRUCTIONS.md`](claude-app/PROJECT_INSTRUCTIONS.md) ka box paste karo. Phir chat mein likho: **meeting**.

### 2. Claude Code, ek line mein (laptop)
Pehle [Claude Code](https://claude.com/claude-code) install karo (paid Claude plan chahiye). Phir:

**Windows (PowerShell):**
```powershell
irm https://raw.githubusercontent.com/aiwalakapil/editz-agents/main/install.ps1 | iex
```
**Mac / Linux:**
```bash
curl -fsSL https://raw.githubusercontent.com/aiwalakapil/editz-agents/main/install.sh | bash
```

### 3. ZIP / Git (manual)
Green **Code** button → **Download ZIP** → unzip → `install.ps1` (Windows) ya `bash install.sh` (Mac). Ya `agents/*.md` ko `~/.claude/agents/` mein aur `commands/*.md` ko `~/.claude/commands/` mein copy karo.

## Pehli meeting (Claude Code)
```bash
mkdir my-reels && cd my-reels
claude
```
Phir type karo:
```
/editz-setup                      ← sirf pehli baar (5 sawaal)
/meeting aaj ki reel ka idea      ← har reel ke liye
```
Har reel ka folder `reels/<date>-<idea>/` mein banta hai: `00-START-HERE.md` (checklist), `01-research.md`, `02-script.md`, `03-voice.md`, `04-visuals.md`, `05-dm.md`, `06-edit-plan.md`, `07-free-gift.md` (free PDF ka content). Jo file ki zarurat nahi (jaise tum khud bologe toh voice), wo nahi banti.

Ek hi agent chahiye? Seedha bulao:
```
script-agent: idea #2 pe 30 sec ki reel likho, keyword STYLE
dm-agent: keyword CLIENT ka flow banao, follow gate ke saath, PDF link ___
```

## Kuch kaam nahi kar raha?
- `/meeting` nahi dikh raha → Claude Code band karke dobara kholo. Check: `~/.claude/commands/meeting.md` hai?
- Agents nahi dikh rahe → `/agents` type karo. List mein na ho toh installer dobara chalao.
- Windows pe script block ho gayi → PowerShell mein: `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned`, phir dobara.
- Agent baar-baar wahi sawaal puchh raha hai → `/editz-setup` chalao, `editz-profile.md` ban jaayega.

## Sach bhi jaan lo
- **Post khud karo.** Agents post nahi karte, DM nahi bhejte, credits kharch nahi karte. Final check tumhara.
- **Har output check karo.** AI galti kar sakta hai.
- **Paid parts:** Claude Code ke liye paid Claude plan. ElevenLabs aur Google Flow ke free tiers limited hain. AWK Studio ki editing skills abhi macOS pe chalti hain.
- Sirf apni ya licensed photos, footage aur music. AI voice/visual ho toh Instagram ka **AI info** label lagao. Skit ho toh caption mein bata do.

## Related
- **AWK Studio** (free Claude Code editing skills): https://github.com/aiwalakapil/awk-studio
- **GrowDM**: Instagram DM automation for creators, built by our team.

## Licence
MIT (see `LICENSE`).
