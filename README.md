# Skimpy Pyjamas

A skin for Realfin, the Jellyfin client for Android TV. Big artwork, a glass bar at the top, and Home rows you can change the shape of.

By DanaramaPyjama. Version 1.0.0, for the skin and Skimpy Pyjamas Extras together.

![Home with rows set to Leaning in: the cards on each side tilt towards the selected one, which has a soft white glow](images/leaning-in.jpg)
*Home rows set to Leaning in*

![Home with rows set to Filmstrip: the selected episode is lit up like a frame in a projector](images/filmstrip.jpg)
*Home rows set to Filmstrip*

![A collection as a shelf of Blu-ray cases seen from the side. The selected one has been lifted out to show its cover, with a disc sliding out from behind it](images/shelf.jpg)
*Inside a collection, set to Blu-ray shelf*

This repo holds two things:

| Folder | What it is |
| --- | --- |
| `skimpy-pyjamas` | The skin |
| `skimpyextras` | Skimpy Pyjamas Extras, the add-on that goes with it |

## Setting it up

1. **Add the skin.** Settings > Add-ons > Get More Skins > Add from a Link, and type `DanaramaPyjama/skimpy-pyjamas`.
2. **Choose it** in Settings > Appearance > Skin.
3. **Add Extras.** Settings > Add-ons > Get More Add-ons > Add from a Link, with the same `DanaramaPyjama/skimpy-pyjamas`. Then turn it on in Settings > Add-ons.

The skin works without Extras, but the glow doesn't pulse, there's no screensaver, the player has no cast row, and you can't change any of the settings below.

### Copying it over by hand

```bash
adb connect YOUR.TV.IP:5555
adb push skimpy-pyjamas /sdcard/Android/data/dev.realjf.tv/files/skins/
adb push skimpyextras /sdcard/Android/data/dev.realjf.tv/files/addons/
```

Keep the folder names as they are. The player's icons and the film on Filmstrip are found by folder name.

## Settings

In Settings > Add-ons > Skimpy Pyjamas Extras:

| Setting | Choices | What it changes |
| --- | --- | --- |
| Home rows | Flat, Leaning in, Wall, Filmstrip | The shape of every row on Home |
| Card shape | Each row's own, Portrait, Landscape | Every row on Home. A row called YouTube stays landscape |
| Card size | Large, Small | Flat rows only |
| Inside a collection | Wide cards, Blu-ray shelf | How the titles are laid out when you open a collection. See below |
| Blu-ray case colour | Blue, Black, Clear, Random | Random gives you some of each. A title always keeps the same one |
| PJ Disc logo on Blu-ray cases | On, Off | Along the top of the case that's pulled out |
| Slightly different Blu-ray case heights | On, Off | A few cases stand a little shorter than the rest, as on a real shelf |
| Blu-ray shelf in alphabetical order | On, Off | Ignores The, A and An. When off, the shelf keeps the collection's own order, as cards always do |
| Blu-ray shelf for | Films and TV, Films only, TV only | A collection with both counts as whichever it has more of |
| Shelf for collections inside collections | On, Off | When off, those open as wide cards |
| Glow colour | White, Blue, Purple, Gold, Cyan, Pink, Mint, From the poster | The glow round the selected card. Filmstrip has its own light |
| Glow pulse | Slow, Normal, Fast, Still | How quickly the glow breathes |
| Text shadows | On, Off | Titles and summaries over artwork |
| Moving background | On, Off | The background on Home and on a title's page drifts and zooms very slowly |
| Screensaver on Home, after no video for | Off, 1 to 30 minutes | Starts off. See below |

Changes show straight away.

**From the poster** gives each card a glow in its own colours, all through the skin. Filmstrip keeps its own light. It's the most work for your device, so choose a plain colour if scrolling isn't smooth.

### The Blu-ray shelf

Set **Inside a collection** to **Blu-ray shelf**, and each title is a case on a shelf, with its logo on the spine. Stop on one and it's pulled out, turns to show its cover, and the disc slides out. Hold left or right to run along the shelf.

- A plain shelf comes up first, and the real one follows once its pictures have loaded. That takes about two seconds the first time you open a collection, and less after that.
- The shelf loops. With 7 to 45 titles, they're repeated to fill the screen.
- **Posters**, next to Shuffle, swaps that one collection to cards and remembers it, whatever the settings say. **Shelf** swaps it back.
- The genre and Show filters are only there with cards.
- It holds up to about 1,500 titles.
- A page with "Collections" in its name keeps the wide cards, as it lists the collections themselves.

**Some logos are blank?** Realfin can't draw SVG logos. If your server is AIOMetadata, its server settings have **Jellyfin PNG Logo Clients** under Features. Change `infuse` to `infuse, real, unknown, okhttp`, then clear Realfin's cache.

### The screensaver

When no video has played for the time you choose, Home fades to a slideshow of artwork from Continue Watching, Next Up and the newest titles in your film and TV lists. Any button closes it.

- It only appears on Home, and never while a video is open, even a paused one.
- Moving between rows restarts the count, but moving along one row doesn't. 5 or 10 minutes works well.
- Everything on screen keeps moving, and the logo changes sides, to lower the risk of burn-in. It can't rule it out, so keep your TV's own screensaver on too.

## Using it

- **Home:** Up from the top row reaches the glass bar.
- **Player:** Up from the progress bar reaches the buttons. Down shows the cast, or for a PyjamaTube video, more from the same channel.
- **Versions:** the player's versions button lists the other versions of what you're watching. Press OK to switch.

The badges on the Versions page and in the player's versions list look for hidden markers that a custom AIOStreams formatter adds to each stream. Without it you'll see few badges or none. [Stream Badges](https://github.com/DanaramaPyjama/stream-badges) turns them from plain text into pictures.

## Goes well with

All of these are optional. The skin shows what they add when they're on, and leaves it out when they aren't.

| Add-on | What it adds here |
| --- | --- |
| [MDBList Integration](https://github.com/DanaramaPyjama/mdblist-integration) | Scores, comments, ratings and lists, from Details, the player and the hold-OK menu. OK on someone in the player's cast row opens their page |
| [Film Nerd](https://github.com/DanaramaPyjama/film-nerd) | How a film was made, who made it and when it came out on disc, from a button on Details |
| [PyjamaTube](https://github.com/DanaramaPyjama/pyjamatube) | YouTube channels: a button in the glass bar, a row on Home, and a page in the skin's own style |
| [Stream Badges](https://github.com/DanaramaPyjama/stream-badges) | Picture badges for each version, such as 4K, HDR and Atmos, in place of plain text ones |

## Credits

Thanks to Doc, the developer of Realfin. The Leaning in and Wall styles for Home rows, and the way you move through them, are his.
