# One reel, start to finish (example)

> Shortcut: in Claude Code, `/meeting <idea>` runs all these steps at once. Below is the manual way, one agent at a time.

Niche: phone video editing for beginners. Free gift: a PDF of 7 caption styles. Keyword: STYLE.

1. **research-agent**
   > "I'm pasting the captions and views of the last 20 reels of these 3 creators. Give me 5 ideas. My last 5 reels: 211, 1238, 402, 307, 566 views."

   It returns the rules (for example: result in frame 1, a hook about the viewer, 25–35 s) and 5 ideas. Pick one: "1 video, 7 caption styles".

2. **script-agent**
   > "Idea: 1 video, 7 caption styles. Viewer: beginner creator. Gift: a PDF of the 7 styles. Keyword STYLE."

   It returns the script table, recording notes, the caption and the YT version.

3. **Record yourself** (best), or use **voice-agent** to make the script ElevenLabs-ready.

4. **visual-agent**: only if you need AI shots (product ad, B-roll).

5. **editor-agent**
   > "Make an edit plan from the takes in the raw/ folder: captions + effects + music, export for both Instagram and YouTube."

6. **dm-agent**
   > "Keyword STYLE, PDF link for the DM: ___"

   Paste the result into GrowDM (or any comment-to-DM tool).

7. **Post it yourself**, 6–7 PM. Check Insights after 24 h (skip rate, average watch, shares) and give the numbers back to research-agent next time.
