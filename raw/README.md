# raw/ — the iron intake folder

Drop raw shots here, then run `npm run build`: `prebuild` irons everything in this
folder into `public/images/works` with the flat-iron recipe (IMAGE.md) and the build
ships only ironed images. The folder no-ops when empty, so CI and fresh clones are safe.

Shooting rules per IMAGE.md: one backdrop sheet (cream `--paper` for works, one pastel
tint per series), straight-on camera height every time, reference card in frame first
so white balance and exposure come from one correction, then the piece.

Keep slugs stable: `<slug>.jpg` matching `data.ts`, so nothing else in the site changes
when a real photo replaces a placeholder.