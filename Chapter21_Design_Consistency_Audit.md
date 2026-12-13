# Chapter 21: Design Consistency Audit

**Design reference:** the previous ABF (EBF) Academy presentation, *Training Adaptations: Anaerobic & Aerobic Training*, v2 (89 slides). Its design system came from the EBF Brand Guidelines in the shared Google Drive folder.

**How it was reproduced:** the Chapter 21 deck is built with the **same layout library, renderers, brand assets and post-processing** as the previous deck, not a copy of its look. The shared code is in `deck_source/chapter21/` (lib.js, render.js, post.py).

## Design rules reproduced

| Element | Rule in the previous deck | Chapter 21 deck |
|---|---|---|
| Colors | White background; Royal Blue #003B94 for emphasis; Light Grey #E1E5EA panels; Cream #F9F1E8 callouts; mid-blue #2F95C9 and cyan #5CDFE6 from the brand gradient | Same, identical hex values. No red or other new colors were introduced. |
| Gradients | Royal → Light Grey band at the top of content slides; Royal → mid-blue panels; cyan → royal strip on the closing slide | Same, applied by the same post-processor |
| Typography | Montserrat throughout. Titles 26 pt Bold Royal Blue, left-aligned. Lead lines bold Royal Blue. Body text near-black. Spaced capitals for labels. Arial only for missing symbols. | Same. Added true subscripts and superscripts for ₁, ⁻¹, ᵃ and ᵇ, and Arial for ≤, ✓ and ✕. |
| Logo | Blue logo in the footer of content slides; white logo only on Royal Blue | Same: footer, cover and closing slide |
| Layout | 0.6 in margins; chapter label above the title; evidence tags at top right; Coach's Take callout; source line; footer with logo, course name and page number | Same grid and components |
| Navigation | No title-only divider slides; small chapter labels instead | Same: "CHAPTER 1 · PERFORMANCE FACTORS" and so on, for six chapters plus the final section |
| Tags | Pill tags: solid for the main evidence tag, outlined for the others | Same style. New tags: NSCA CH. 21, WORKED EXAMPLE, SOURCE NOTE, TECHNIQUE. |
| Tables | Royal Blue header row; alternating white and grey rows; first column in Royal Blue | Same |
| Charts | Native, editable PowerPoint charts in Royal Blue and mid-blue | Same (bar and line charts) |
| Summaries | Key points on Light Grey; Coaching Takeaways on a Royal Blue gradient panel | Same, one per chapter |
| Cover and closing | Title area beside a Royal Blue gradient panel with the white logo; closing slide solid Royal Blue | Same layout; the cover's step chain now shows the five design steps |
| Illustrations | Vector artwork in brand tones with native, editable labels | Same approach. A consistent mannequin figure is used for all eight exercises, plus physiology diagrams (O₂ pathway, heat adaptations, LHTL). |

## Checks

- **Visual check:** every slide was rendered and inspected. Fixes made:
  - long chapter labels shortened so they no longer wrap;
  - two table notes moved off the table rows;
  - cut-off chart labels repositioned;
  - swimming panels resized;
  - titles shortened so none wrap to a second line.
- **Generic elements:** no stock photos, AI imagery or generic template elements are used.
- **Font:** install Montserrat on the presenting computer, as with the previous deck.
