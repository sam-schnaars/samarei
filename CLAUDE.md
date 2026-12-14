# samarei.com: notes for agents

## Shipping

Sam likes seeing changes in prod, and anything can be corrected afterwards.
- **Small changes:** commit and push straight to `main` as soon as they're done, without asking. Examples are copy tweaks, style changes, small fixes and doc updates like this file.
- **Big or private changes:** ask before pushing. That means large features, anything risky to the live site, or anything that exposes private info (keys, personal data, unreleased work he hasn't shown yet).
- If the current branch has other uncommitted work, ship only the small change. Commit it onto `main` (for example from a worktree) and don't sweep in unrelated edits.

## Sam's design taste

This section is a living record of Sam's design preferences.

**Keep it current.** Whenever you learn something new about Sam's design taste, update this section in the same session without waiting to be asked. That includes a choice between previewed options, a correction ("no, make it…"), something he says he likes or dislikes, or a pattern across his decisions. Add new points, edit ones that changed, and remove ones he has reversed. Keep each point short and concrete, and name the file or CSS class where it lives.

### How Sam likes to work
- He often works from his phone, so check every design at phone width as well as desktop.
- He wants visual previews of a few options before he chooses. Show him two or three variants (for example, short-named options like Mist / Scatter / Rise) instead of picking one yourself.

### Voice and copy
- Hero headline: "I'm Sam Schnaars, a creative technologist; scroll down to learn more about me." (`siteData.ts`). He chose a capital "I'm".

### Type
- The hero uses the Newsreader serif with a typewriter reveal (`src/Pages/HomePage.tsx`).

### Color and the "creative" gradient
- The signature gradient runs green → teal → lavender and drifts every 6s. It's used on the word "creative" in the hero (`.creative-gradient`, `src/index.css`).
- Its CSS variables are `--creative-gradient`, `--creative-gradient-light` (the pastel version) and `--creative-speed`. Reuse them instead of adding new accent colors.

### Buttons
- `.grad-btn` (`src/index.css`) has a gradient border. On hover, press or focus it fills with the light pastel gradient, which drifts. It's used on the project CTAs (`src/Pages/Projects.tsx`) and in the word tools (Synonyms, Synillion).
- **Pending:** Sam wants the button text to use the gradient too, and wants the button to dissolve when clicked (the dissolve plays, then the action runs). The options previewed so far are Mist (blur and fade, ~0.5s), Scatter (letters drift apart like dust, ~0.9s) and Rise (lifts and fades, ~0.5s). He hasn't chosen one yet. Once he does, apply it to every `.grad-btn` and record the choice here.
