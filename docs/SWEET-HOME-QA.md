# Sweet Home 2.4.1

Built on the equal-access 2.4.0 co-op source, with existing 2.3.0 saves supported.
GitHub Pages rollback points: 2.4.0 `bb42d5f4f788570c69730197b1a7fbc4b0ca88ac`;
2.3.0 `fdf7293607d9c41be8abda5bc4888e5665838a64`.

- Production bundle verified without the debug console object.
- 93 automated tests plus 4 relay tests.
- Two actual Chromium browser profiles through the project's local relay:
  purchases by different players; furnished cabin; competing placement only debited once;
  watering and harvesting; shared two-press dawn; cancel bench interaction with movement;
  guest completes host's recipe; pet adoption; export/import; close both pages and resume
  the same house via a new invite; narrow/coarse-style viewport; solo slot not changed.
- Separate game regressions: shared farm, cargo, treasury, ownership, two-way
  helm handoff, automatic and manual co-op saves and restart.
- Shared-state stress: all 320 objects assembled through dropped/duplicate frames;
  peak packet below 6,000 bytes. Furniture-only edit transmitted as a short delta.
- Five plots with original structures/approaches validated against local collision data;
  57 catalog models (49 furnishings/decor/garden plus 8 structural) and five kits
  rendered in Chromium with the final geometry.
- Physical phones, iPad and two independent physical Internet networks not exercised
  for this release. Photo files, guest device progress and campaign owner save storage
  stay local. Current kit system is one accessible level; the tree house is built around
  tree trunks at ground level. Undo is one edit per plot during the running session.
