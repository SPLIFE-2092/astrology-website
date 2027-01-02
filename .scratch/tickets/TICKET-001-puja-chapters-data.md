# Ticket 001: Per-Chapter Hindi & Hinglish JSONs
* **Status:** IN_PROGRESS
* **Prerequisites:** None
* **Files Touched:** `assets/data/puja_chapters/index.json`, `assets/data/puja_chapters/01.json`..`22.json`, `tests/tools.test.mjs`
* **Vertical Slice Scope:**
  1. Strip spoken fillers/subscribe prompts and format into paragraphs
  2. Transliterate Hindi paragraphs to Hinglish
  3. Assert 22 chapter JSON contracts in `tests/tools.test.mjs`
* **Verification Command:** `node --test tests/tools.test.mjs`
