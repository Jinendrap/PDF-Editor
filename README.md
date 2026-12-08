# PDF Tool

An offline PDF editor that runs in your browser. Nothing is uploaded.

**To start:** unzip the folder and open `index.html` in Chrome, Edge, Firefox or Safari. Keep the folder together, because the page loads files from `js/`, `css/`, `vendor/` and `fonts/`.

## Screenshots

**Start screen.** Drop PDFs here or choose them.
![Start screen](docs/screenshots/01-empty.png)

**Workspace.** Every page in one scrollable list. Click a page to select it; a ✂ marker (orange) shows where the PDF will be split.
![Workspace](docs/screenshots/02-workspace.png)

**Download menu.** One click downloads everything; the ▾ menu has selected pages, split at markers, single pages, and password protection.
![Download menu](docs/screenshots/03-download-menu.png)

**Split.** Name each part before saving, as one ZIP or as separate files.
![Split dialog](docs/screenshots/04-split.png)

**Tools.** Each tool opens a short options box (shown: Watermark). With pages selected, it can apply to just those pages.
![Tool dialog](docs/screenshots/05-tool-dialog.png)

**Page editor.** Retype existing text, add text, signatures, images and links.
![Page editor](docs/screenshots/06-editor.png)

**Result.** The edits appear in the page preview right away.
![Edited page](docs/screenshots/07-edited-result.png)

**Collapsed sidebar, dark mode.**
![Collapsed sidebar in dark mode](docs/screenshots/08-collapsed-dark.png)

**On a phone.**
<img src="docs/screenshots/09-mobile.png" width="300" alt="Phone layout">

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
docs/screenshots/ images used in this README
```

## Limits
- Password-protected files need their password; it can't be guessed or bypassed.
- Edited text supports Latin letters only; other characters show as `?`.
- Very large PDFs (hundreds of pages) can be slow on phones.
- Bookmarks and form fields may not survive merging or splitting.
- Refreshing the page loses your work. Download first.

## Libraries (all bundled)
pdf-lib (MIT), PDF.js (Apache-2.0), JSZip (MIT/GPL-3.0), fontkit (MIT), Inter font (OFL).
