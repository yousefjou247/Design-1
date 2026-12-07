# Deck source

Regenerates the decks. Beginner edition (30 slides): `build_v6.js` + `notes_v6.js` + `post_v6.py`. EBF 20-slide edition: `build_ebf.js` + `notes.js` + `post_ebf.py`. Original edition: `build.js` + `notes.js` + `post.py`.

- `build.js`: pptxgenjs script that builds all 20 slides (native, editable shapes and charts).
- `notes.js`: English speaker notes for every slide (Opening, Science, Key terms, Visual walkthrough, Coaching application, Transition).
- `post.py`: post-processing. Splits the notes into paragraphs with bold section headings, adds the gradient bar on slide 12, and adds the click-to-reveal answers on slide 19.
- `img/`: exercise photos from Unsplash (Unsplash License).

Build (requires `pptxgenjs`, `react-icons`, `react`, `react-dom`, `sharp`). In `build.js`, change the `IMG` path to point at `img/`:

    node build.js deck.pptx
    python3 post.py deck.pptx Bioenergetics_of_Exercise.pptx

Font: Cairo, set as the theme heading and body font (fallback: Segoe UI, then Arial).
