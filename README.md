# Forsey Arcade

Mobile web games for the leveling-up presentation. Everything is static, so there is no build step and no server code.

```
index.html            landing page (pick a game)
forsey-drop/index.html   Forsey Drop: one self-contained file (art, fonts, sound all inside)
forsey-boost/index.html  Forsey Boost: same idea
boardroom-blast/index.html  Boardroom Blast: same idea
super-snap-brothers/  Super Snap Brothers: index.html plus its own scripts, art, sound and fonts (played sideways)
assets/               icons + fonts for the landing page
```

## Put it on GitHub Pages

1. Create a new public repository on GitHub, for example `forsey-arcade`.
2. Upload everything in this folder to the repository root (Add file → Upload files, then drag the folder contents in).
3. Go to **Settings → Pages**. Under "Build and deployment", set Source to **Deploy from a branch**, branch **main**, folder **/ (root)**, then Save.
4. After a minute or two the site is live at `https://<your-username>.github.io/forsey-arcade/`.
   Forsey Drop is at `…/forsey-arcade/forsey-drop/` and Forsey Boost at `…/forsey-arcade/forsey-boost/`.
5. Make a QR code that points to the landing page URL for the last slide.

## Notes

- Personal bests are kept in the phone's browser storage (`localStorage`). There's no server and no leaderboard.
- Sound starts on the first tap; phones block audio until then. The speaker button mutes it.
- On iPhone, the silent switch also mutes web audio.
