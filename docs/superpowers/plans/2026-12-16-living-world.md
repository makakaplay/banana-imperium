# Living World 2.7.0

- Branch based on 2.6.0; production stays unchanged until smoke tests, migration and the co-op scenario pass.
- World simulation: four independent modules for wildlife/pets, regional weather and seasons, residents/festivals, authoritative host state. The clock drives all scheduling; effects and decorative creatures are reconstructed locally. Meaningful actions validate proximity and are saved with rewards.
- Integrate both desktop and touch interaction picking, calendar/atlas, naturalist journal, accessibility and old photo mode. Optional effects never remove meaningful entities or influence results.
- Connect outdoor rain and bounded modifiers to Tycoon without replacing its goods, prices, reserves or save document. Cover normal weather, strong rain, event boost and sea-only storm in deterministic tests.
- Validate a real 2.6.0 world migration and retry resistance, old property and business in two clients, movement/shops/festival/naturalist/weather, mobile layout and Chromium render counters. Publish verified production only to the same Pages repository, keeping the previous assets and rollback commit.
