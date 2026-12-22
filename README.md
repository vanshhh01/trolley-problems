# Absurd Trolley Problems — Human Values Edition

An interactive browser game inspired by *Absurd Trolley Problems*, built as a **Universal Human Values** project. Play through **28 escalating dilemmas** — from the classic 5-vs-1 track choice to bribes, pets, future generations, probability, and a flaming final trolley — and get simple, clear feedback on the human values behind every decision.

## Features

- **28 Hand-Crafted Dilemmas**: Progresses from classic ethics scenarios (*The Original*, *Four People*, *Organ Transplant*) to personal, cultural, environmental, and absurd twists (*Life Savings*, *Mona Lisa*, *The Bribe*, *The Eternal Loop*, *Multi-Track Drift*, *Infinite People*, and *The Final Choice*).
- **Human Values Feedback Popup**: After every choice, a centered popup shows:
  - **Values You Showed** (e.g., *Kindness*, *Fairness*, *Honesty*, *Courage*, *Responsibility*)
  - **Values You Lacked** (e.g., *Doing No Harm*, *Patience*, *Forgiveness*, *Thinking Ahead*)
  - A short plain-language takeaway explaining the trade-off
- **Estimated Crowd Split**: Animated percentage bar comparing how your choice stacks up against simulated crowd baselines, updated locally with your choices in `localStorage`.
- **Animated Hand-Drawn SVG Scenes**: Custom cartoon illustrations for every scenario, hover track previews, clickable switch lever, smooth Bezier trolley animation, loop track mode, multi-track drift, probability roll overlay, and synthesized Web Audio sound effects (zero external audio files).
- **Final Verdict & Values Profile**: Displays your total kill count, levers pulled, crowd match rate, net cash earned, decision-maker label, your top **Human Values shown** and **to strengthen**, a clickable 28-level recap, and a **Copy Results** button.
- **Zero Dependencies**: Pure HTML, CSS, JavaScript, and inline SVG — no build step required.

## Controls

| Action | Input |
| --- | --- |
| Pull the lever | Click **Pull the lever**, click the red lever in the illustration, or press `1` / `←` / `A` |
| Do nothing | Click **Do nothing**, or press `2` / `→` / `D` |
| Next problem | Click **Next problem**, or press `Space` / `Enter` / `→` |
| Level select | Click the menu icon (top-right) |
| Mute / Unmute audio | Click the speaker icon (top-right) |

## Running Locally

You can open `index.html` directly in any modern browser, or run a lightweight local server:

```bash
python -m http.server 8765
```

Then visit `http://127.0.0.1:8765`.

## Project Structure

- `index.html` — Layout for the intro card, dilemma stage, floating controls, consequences popup, level-select modal, and final verdict screen.
- `styles.css` — Minimalist ink-border styling, responsive layout, hover previews, popup transitions, and confetti/shake animations.
- `problems.js` — All 28 dilemmas (`window.PROBLEMS`) and plain-language Human Values mappings (`window.PROBLEM_VALUES`).
- `graphics.js` — Procedural SVG renderer and animation loop for tracks, lever operator, trolley, sprites, and impact effects.
- `audio.js` — Synthesized Web Audio sound effects with mute persistence.
- `app.js` — Game state, local persistence, probability roller, crowd split calculation, Human Values profile aggregation, and keyboard shortcuts.

## Note

Percentage splits use simulated crowd baselines combined locally with your saved choices in the browser (`localStorage`). No backend or external data collection is used.
