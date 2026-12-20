# Visual Renaissance / baseline 1.0.0

## Provenance
The release ZIP used for comparison is Banana_Imperium_1.0.0.zip, SHA-256 e3e284b4e47132418a6640c5c147af6f965fed549d02849c00124c0f031a61b5. All 38 unpacked src files match the original checkout byte for byte. Baseline built from that checkout (f093f68, docs-only after gameplay release 0f5f074), separate from the modernization. No replacement engine or economy rewrite.

## Reading the 11 release frames
| 1.0 frame | Audit | 2.0 target |
| --- | --- | --- |
| 01 Menu | Distinct strong gold logo, but foreground canopy blocks the sense of travel and player looks small. | Preserve crest, compose player against a readable near/far coastline. |
| 02 Jungle | Large flat angular panels in the foliage, chunky canopy, repeated pennants, ground texture works at middistance but has little material variation. | Foliage silhouette first, layering the canopy and understory; visibly wet soil, not a green vignette. |
| 03 Ocean | Working boat and wake. Water has shallow detail but reads as symmetric repeating dark bands, particularly below the player. | Layer swell, off-axis ripples, horizon reflection, depth and finer wakes. |
| 04 Roman port | Clear navigation axis; oversized bare walls and repetitive deck stripes dilute scale. | Give docks occupation, improve construction and reflect waterfront character. |
| 05 Trade | Clear text and prices, most layout reads as a utility overlay. | Preserve semantics; give the panels differentiated editorial hierarchy. |
| 06 Atlas | Cartographically linked to world, very thin coast and marker system. | Engraving, surveying symbols and actual sampled contours. |
| 07 Tablet | Practical prominent access to HUD and joystick. | Keep interaction hit regions and preserve basic view size. |
| 08 Farm | Functional business window, tightly packed actions. | Show distinct farm sections and status; preserve every operable action. |
| 09 Arena (isolated) | Basic arch bridge and red blocks; geometry shows a framework, details disappear in the interior. | Architectural orders, tier separation, visibly occupied radial structure. |
| 10 Waterfall (isolated) | Thin water ribbon, pronounced rock facets; falls feel attached instead of eroding a basin. | Wet rock, water curtain and layered spray/froth. |
| 11 Night forum (isolated) | Legible composition with practical torch positions, hard spotlight islands and notably simple actors. | Preserve nighttime visibility, diffuse pools and dimensional NPC silhouettes. |

## Baseline performance (same tool for before/after)
Chrome 158, 640×400, fixed low preset, SwiftShader, frozen camera/scene, synchronized one-pixel readback at frame end. 10 frames per run at DPR 1, .65 and 1. These measurements are not live/gameplay FPS or results on a physical GPU. See comparisons/baseline-*.json for exact conditions. The 1.0 Rome market is the heaviest of three control scenes. Focus investigation: unified Roman batches spanning too many cells, regional visibility, shadow pass and dense understory, not just texture compression.

## Preserve
World/simulation coordinates, port cut-through, data and settings storage keys, economic state, 37 fruiting plant IDs and cooldowns, all ship classes, rig action names, cartographic projection, survey profile and overlay input behavior. New foliage and city detail must not compete with existing interactions or change routes/collision footprints.
