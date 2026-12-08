# PDF Tool

An offline PDF editor that runs in your browser. Nothing is uploaded.

**To start:** unzip the folder and open `index.html` in Chrome, Edge, Firefox or Safari. Keep the folder together, because the page loads files from `js/`, `css/`, `vendor/` and `fonts/`.

## What it does

| Task | How |
|---|---|
| Merge | **+ Add PDF** (several at once, or drag them in) |
| Remove pages | Tick or click pages, then **Delete** (or press Delete) |
| Add pages | **＋ Insert PDF** between any two pages (appears on hover) |
| Reorder / rotate | ↑ ↓ and ↻ on each page, or **Rotate** for all selected |
| Split | Click **✂ Split here** between pages, then **Download ▾ → Split at ✂ markers** |
| Split every page | **Download ▾ → Split into single pages** |
| Edit a page | **Edit page** in the sidebar (edits the selected page, or the one on screen), or double-click a page |
| Undo / redo | ↶ ↷ buttons, Ctrl/Cmd+Z, Ctrl/Cmd+Shift+Z |
| Password-protect | **Download ▾ → Download with password…** |
| Open a locked PDF | Add it as normal. It asks for the password if it has one, and restrictions are removed |

### Sidebar
Press ‹ at the top of the sidebar to shrink it to icons (› brings it back). Your choice is remembered.

### Tools (left side)
Edit page · Trim margins · Page size · Watermark · Page numbers · Flatten.
If pages are selected, each tool offers to apply only to those pages. Every tool can be undone.

### Page editor
- **T Text**, **▣ Image**, **✍ Signature** (draw or type), **🔗 Link**
- **✎ Edit existing text:** click a line and retype it. The tool copies the position, size and color, and picks the nearest standard font (bold and italic included). Choose **＋ Upload font file…** for an exact font match.
- The old text is covered, not deleted. To remove it for good, use **Flatten → Turn every page into an image**.

## Folder layout
```
index.html        page structure
css/style.css     layout, theme, dialogs
css/editor.css    page editor styles
js/util.js        helpers, saving files
js/dialog.js      the one dialog used everywhere
js/state.js       pages, undo/redo history
js/overlay.js     text/image/link drawing into PDFs
js/pdfio.js       opening PDFs, previews, building output
js/ui.js          page list and status bar
js/tools.js       tools and all download/export flows
js/editor.js      page editor
js/main.js        buttons, menus, shortcuts, theme
vendor/           pdf-lib (@cantoo fork), fontkit, PDF.js, JSZip
fonts/            Inter
```

## Limits
- Password-protected files need their password; it can't be guessed or bypassed.
- Edited text supports Latin letters only; other characters show as `?`.
- Very large PDFs (hundreds of pages) can be slow on phones.
- Bookmarks and form fields may not survive merging or splitting.
- Refreshing the page loses your work. Download first.

## Libraries (all bundled)
pdf-lib (MIT), PDF.js (Apache-2.0), JSZip (MIT/GPL-3.0), fontkit (MIT), Inter font (OFL).
