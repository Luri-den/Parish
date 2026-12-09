# Community Map: Quick Guide

## The Pages

- **index.html** is the website: the front page visitors see first, with the map behind its Explore buttons. With no website published yet, it opens the map instead.
- **map.html** is the map itself. Old links and QR codes that point at index.html with a place, tour or event still open the map.
- **edit.html** is the editor. Everything about the map is changed here.
- **tools.html** has QR signs, icons, marker shapes and the Building Designer.

## Making Changes

1. Open `edit.html`.
2. Make your changes. They're kept in this browser right away ("Saved on This Device"), so closing the tab loses nothing.
3. Press **Preview** to see the real map with your changes. Nobody else sees them yet.
4. Press **Publish**. It checks the data first and refuses anything that would break the map. Then it shows what changed and sends it.

## Publishing

- **GitHub:** fill in Owner, Repository, Branch and an Access Token once. Every publish is one step, and **Restore** can undo the last one.
  - To make a token: on GitHub go to Settings, Developer Settings, Fine-Grained Tokens. Give it this repository, with **Contents: Read and Write**.
  - The token stays on the computer you typed it on.
- **Download as ZIP:** works with any web host. Upload the files through the host's file manager or FTP, keeping the folders. Turn on **The Whole Site** for a brand-new host.

## The Folders

| Folder | What's in it |
| --- | --- |
| `data/` | The 11 data files: settings, items, categories, tags, media, tours, passport, happenings, map layers, icons and the website. The editor writes these. |
| `media/` | Photos (with small copies in `media/thumbs/`), audio and animations. |
| `overlays/` | Old maps. |
| `events/` | Event and interior folders. Each one only holds the files that differ from the main map. |
| `app/` | The code. Nobody needs to open it, and the editor never changes it. |
| `samples/` | A made-up sample town for learning. Not needed on a live site. |

## Search Tags

- A place has one **category** but can have many **tags** (Furniture, Tools, Underground Railroad…).
- In the editor, open an item and press **Add Tags**. Check tags from the list, or type a **New Tag** and pick its group.
- Gray tags are ready-made suggestions (Yard Sale, History, Events, Good to Know). One joins this map's own list the first time it's used. **Suggest From** picks which sets show.
- Rename, regroup or delete a tag in the Items panel, under **Tags**. A rename changes it everywhere.
- Bringing in a spreadsheet: a column called Tags (or "What are you selling?") is read too. Commas or semicolons go between tags; new ones are added to the list.
- Visitors filter with the **Tags** button, find tags in search, and tap a tag on a card to see everything with it. `?tag=furniture` links straight to those places.
- Look panel: tap the Tags tile to choose **any** checked tag (more results) or **every** checked tag (fewer).

## When Something Looks Wrong

- Add `?debug=1` to the map's address to see a list of problems, naming the file and the item.
- Add `?safe=1` to load the map with the extras switched off.
- Other handy links:
  - `?intro=1` replays the welcome screen.
  - `?pretend=1` gives a dot you can drag to test Near Me.
  - `?resetpassport` clears a phone's passport.
  - `?camdebug=1` outlines a tour's camera frame.

## The Website

`index.html` is the website: a front page for visitors, made for any town, county or group. It doesn't need a map to start. Begin in the editor's **Website** panel: pick one of four layouts (Classic, Map First, Magazine, Bento) and it fills in from your place.

- **Your Place:** the place's name and outline. Search for it, and its outline becomes the site's icon in the header and on the browser tab, unless you add a logo. Anywhere the wording says `{place}`, the name goes in.
- **The header** has a small label, the headline, a line under it, and an optional **Blurb**: a few sentences about the place over the header photo or map. Click any of them on the preview to type.
- **Blocks:** the page is a stack of blocks: What's On, Welcome Header, Hours, Map + Random Places, Hand-Picked Places, Stories, Tours and Trails, Exhibit Cards, Events, Text and Photo, Boxes with Buttons, Big Photo, Plan Your Visit, Photo Spots, Support, Contact. Each block's **?** button on the preview (and the top of its settings) says what it shows, where its content comes from, and where to change it; the + Add a Block Here menu describes each one too. Picking a layout puts them in its order; you can change anything after.
- **Arrange it on the page:** while the Website panel is open, the preview is the real page. Drag a block by its ⋮⋮ handle, use ↑ ↓, **Hide** or **✕**, and **+ Add a Block Here** between blocks. Click any words to type over them, and use **Change Photo** on any picture. ⚙ opens that block's settings in the panel. **Arranging: Off** shows the page as visitors see it. On a computer the preview is drawn at desktop width and shrunk to fit, so it matches what visitors see.
- **Widths (Bento and Magazine):** each block can be ¼, ½, ¾ or full width, with the buttons on its toolbar or by dragging the handle on its right edge. Blocks sit side by side when they fit, in page order: for example, Plan Your Visit at ¼ placed just before a ¾ map sits to the map's left. Phones always show one block per row.
- **The menu** is built from the blocks, in page order. In any block's settings, **Show in Menu As** changes its menu words or gives a block like Text and Photo a menu link ("Getting Here"), and **Show in the Menu** leaves it out.
- **Boxes with Buttons:** a heading, then up to 8 boxes (4 to a row), each with a title, text, an optional photo and its own button. Good for How Can I Help, or links out to other projects like a cemetery survey. **Text and Photo** can have up to 4 buttons too. Links to other sites (including your other GitHub projects) open in a new tab.
- **Colors:** Colors and Banner sets the main and accent colors, the **Page Background** and the **Box and Card Color**. Any block can have its own **Background** too (⚙ on the block): the box color, the main or accent color, dark, or any color. Text turns light or dark by itself so it stays readable.
- **Photo Spots:** a strip of photos from your Photo Spots (Items → + Photo Spot), headed "Best views in {place}" or whatever you type. Tapping one opens its card with See It on the Map.
- **Map + Random Places:** a picture of your map with an **Explore** button, and random places that have photos, new on every visit. Tapping one opens its card on the website, with **See It on the Map**.
- **Explore opens the map full screen** on top of the website. **Back** steps back, **Close** returns to the page. Inside a building, **See More** steps out to the whole map.
- **Stories** are the map's stories (Items, **+ Story**), shown as articles with their own page, photos, source, and Next in the series. In any text, a blank line starts a paragraph, a line starting with `##` is a heading, and `**two stars**` make words bold.
- **Events are your Happenings**, with a What's On strip for anything on now or this week. With nothing this week, the strip shows the next ones coming up (its settings say how far ahead to look). A small count beside **Events** in the menu shows how many are coming up in the next 7, 14 or 30 days, and hides itself at zero.
- **Plan Your Visit** is for planning a real trip: places to eat, stay and so on, grouped by category with the category's color. Each place shows its photo, its Short Preview (or the start of its text), its address, today's hours and **Open** or **Closed** right now, in the place's time zone. Visitors can tap **Open now** to see only what's open. The places are ordinary map places: pick the categories in the block's settings.
- **Hidden on the Map Until Turned On** (a category setting, in Items): for Food, Lodging and the like. They start switched off on the map so it stays uncrowded; visitors can turn them on, and opening one of their places shows the category. These categories also stay out of the random Places to Discover.
- **A place's hours:** type them (`Mon–Fri 11 AM – 9 PM; Sat 8 AM – 2 PM; Sun Closed`) or use **Set Day by Day**, which handles lunch-and-dinner hours and closing after midnight. The line under the box says whether the website can read them for Open Now. Words like "Call ahead" still show, just without Open or Closed.
- **Text and Photo** blocks can carry a button, for example "How Can I Help?" linking to a cemetery survey.
- Everything goes into `data/website.json` and is published with the map.

## Embedding

The editor's Look panel, under **Embed on Another Site**, gives you one line of code to paste into another website.

The page around an embedded map can also steer it, for example opening a place or starting a tour from a button. `website.html` does this for its exhibit and tour buttons; the commands are listed at the end of `app/core.js` under "Talking to the page this map is embedded in."
