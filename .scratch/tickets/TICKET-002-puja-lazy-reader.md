# Ticket 002: Lazy-Loaded Hindi + Hinglish Reader UI
* **Status:** READY
* **Prerequisites:** TICKET-001
* **Files Touched:** `puja/index.html`, `assets/js/atl-puja-ui.js`
* **Vertical Slice Scope:**
  1. Render 22-chapter list from `puja_chapters/index.json`
  2. Lazy-fetch `puja_chapters/NN.json` on expand + Hindi/Hinglish toggle
  3. Verify `node --check assets/js/atl-puja-ui.js` & live browser check
* **Verification Command:** `node --check assets/js/atl-puja-ui.js`
