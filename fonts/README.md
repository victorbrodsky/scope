# The calculator's fonts (#726)

Cormorant Garamond (headings and figures), Manrope (text) and JetBrains Mono (labels), exactly as Google Fonts served them on the date
in `fonts.json`: one WOFF2 file per family, style and language subset (each a variable font), named by its SHA-256. They are under
the SIL Open Font License 1.1 (`OFL.txt`, with the three copyright lines; no Reserved Font Name), so they may be hosted, subset and
embedded under their own names.

- `scope-fonts.css`: one `@font-face` per file with Google's `unicode-range`, so a browser fetches only the subsets a page needs. The
  site's legacy notice pages link it (`/scope/fonts/scope-fonts.css`), and so does the calculator when it links its fonts.
- The calculator embeds the Latin, Latin Extended, Greek and Vietnamese subsets (the ones its text uses) in `<style id="scope-fonts">`,
  written from these files by `apply_726.py --mode embed`, a tool of the development repository (#726). A copy of the page then shows
  the same fonts anywhere, offline included, and requests no font from any server.
- `scope-font-fallbacks.css`: the fallback fonts, which a browser uses if it cannot use these (Lockdown Mode, web fonts turned off, a
  character outside the embedded subsets, a linked copy without this folder): one `@font-face` per installed system font, through
  `local()`, scaled with `size-adjust` so that the page's own text keeps its line breaks (Garamond, Baskerville, Times New Roman and Noto
  Serif for Cormorant Garamond; Arial and Roboto for Manrope; Menlo, Consolas and Droid Sans Mono for JetBrains Mono). The calculator
  carries the same rules in `<style id="scope-font-fallbacks">`, and the legacy notice pages link this file. Written, with the stacks
  that name them, by the development repository's generator `make_fallbacks.py` from the font files and the page's characters; after a
  large text change or a new font, its `--check` reports any scale that would move.
- Whether Google has changed a file is checked with the development repository's `fetch_fonts.py --check` (against a page that still
  names Google Fonts, for example a legacy copy); a new set is taken with the same tool, then `apply_726.py` runs again and the page is
  tested as #726 describes.
