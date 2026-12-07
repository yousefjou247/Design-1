# Deck source

Regenerates `Bioenergetics_of_Exercise.pptx`.

- `build.js`: pptxgenjs script that builds all 20 slides (native, editable shapes and charts).
- `notes.js`: English speaker notes for every slide (Opening, Science, Key terms, Visual walkthrough, Coaching application, Transition).
- `post.py`: post-processing. Splits the notes into paragraphs with bold section headings, adds the gradient bar on slide 12, and adds the click-to-reveal answers on slide 19.
- `img/`: exercise photos from Unsplash (Unsplash License).

Build (requires `pptxgenjs`, `react-icons`, `react`, `react-dom`, `sharp`). In `build.js`, change the `IMG` path to point at `img/`:

    node build.js deck.pptx
    python3 post.py deck.pptx Bioenergetics_of_Exercise.pptx

Font: Cairo, set as the theme heading and body font (fallback: Segoe UI, then Arial).
