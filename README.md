# Editz Agents 🤖

**Akele creator ki poori AI team: 6 Claude agents.** Research se DM tak, har kaam ka ek agent.

Free pack from **@editz.by.kapil** (Instagram) · by AI Wala Kapil. Works in Hindi, Hinglish and English.

⭐ Free hai. Kaam aaye to repo ko star kar do.

| # | Agent | Kya karta hai | Tool |
|---|---|---|---|
| 1 | `research-agent` | Competitors ki top reels se pattern nikaalta hai: kya chal raha hai, kya flop. 5 reel ideas deta hai | Claude |
| 2 | `script-agent` | 20–35 sec ki Hinglish script: hook, screen text, motivation line, comment CTA, caption, YT version | Claude |
| 3 | `voice-agent` | Script ko ElevenLabs-ready banata hai (Devanagari, tags, numbers as words) | ElevenLabs |
| 4 | `visual-agent` | Product photo se Google Flow prompts: model wali images + 8 sec videos, credits estimate | Google Flow |
| 5 | `editor-agent` | Edit plan + Claude se edit (AWK Studio skills) ya phone pe Edits app ke steps | Claude Code / Edits |
| 6 | `dm-agent` | Comment-to-DM setup: keywords, replies, DM text, safety rules | GrowDM (our own tool) |

## Install (Mac, Windows, Linux)
These are **Claude Code subagents**: plain `.md` files. You need [Claude Code](https://claude.com/claude-code) (paid Claude plan).

**Option A: ZIP (no Git)**
1. Green **Code** button → **Download ZIP** → unzip.
2. Copy all files from the `agents` folder into:
   - Mac / Linux: `~/.claude/agents/`
   - Windows: `C:\Users\<your-name>\.claude\agents\`
3. Restart Claude Code. Type `/agents` to see them.

**Option B: Git**
```bash
git clone https://github.com/aiwalakapil/editz-agents.git
cd editz-agents && bash install.sh        # Mac / Linux
# Windows PowerShell: .\install.ps1
```

## Use it
Just talk to Claude Code:
```
research-agent: mere niche "phone video editing" ke liye ye 3 creators study karo: @___ @___ @___
script-agent: idea #2 pe 25 sec ki reel likho, keyword STYLE
voice-agent: is script ko ElevenLabs ke liye ready karo
visual-agent: is perfume photo se ladki aur couple wala ad banao
editor-agent: raw.mov ka edit plan banao aur Instagram + YouTube export do
dm-agent: keyword STYLE ke liye DM setup likho, PDF link ___
```
Full flow for one reel: `examples/one-reel-flow.md`.

## Sach bhi jaan lo
- **Post khud karo.** These agents don't auto-post; reach and trust both drop with blind auto-posting.
- **Har output check karo.** AI makes mistakes; the final call is yours.
- **Paid parts:** Claude Code needs a paid Claude plan. ElevenLabs and Google Flow have free tiers with limits. AWK Studio's editing skills currently need macOS.
- Use only photos, footage and music you own or have a licence for. Add Instagram's **AI info** label on AI visuals.

## Related
- **AWK Studio** (free Claude Code editing skills): https://github.com/aiwalakapil/awk-studio
- **GrowDM**: Instagram DM automation for creators, built by our team.

## Licence
MIT (see `LICENSE`).
