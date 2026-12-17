# Camera-locked comparisons

24 views per release. Each pair uses the same fixed coordinates from `tools/compare-visuals.py`, camera/FOV, 1120×680 desktop viewport, medium preset, DPR 0.75, clear weather and fixed daily time (.31, except .84 for Night Rome). The phone is emulated at 412×852. "Medium" is the setting closest to 1.0's default; the visual cost of the same preset can differ between releases. Runtime clock/scene warmup and animation phase are not required to be pixel-identical.

Images show the actual browser render of the game with QA-only camera controls for comparison. No generated concept art, effects added after capture, or renders from an external art tool. Menu 2.0 uses an image captured inside the new game as its lightweight background. The four composite contact sheets only label/rescale the originals.

Benchmark JSON files report local Chromium/SwiftShader with ten synchronized frames, not user hardware or live FPS. The startup samples use clean browser contexts on loopback. Residency reports are renderer counters, JavaScript heap and CPU attribute sizes, not a reading from physical VRAM.

Пара 06-farm заменена снимками одного и того же открытого ракурса на IV уровне плантации с 22 зрелыми растениями в обеих версиях. Отдельно воспроизвести её можно через `tools/compare-farm.py <QA-сборка> <выходная-папка> --only 06 --gate`.
