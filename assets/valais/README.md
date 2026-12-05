# Valais sheep animation sources

The game uses 64 × 64 pixel cells from Denton’s Sprite Fusion exports. Animation playback is eight frames per second. Frames and rows in the table start at zero.

| Atlas row | Action | Source frames | Sprite Fusion asset |
| --- | --- | --- | --- |
| 0 | Standing | One each, N, NE, E, SE, S, SW, W, NW | Directional batch `b5e12241-5665-404c-97a4-cd8adf033aef` |
| 1 | Walk N | 0–7 | `ec320d33-2d1d-40cd-906e-a41b3d60ab94` |
| 2 | Walk NE | 0–7 | `baafedfa-5c99-43c1-b4c1-24d0165c85b5` |
| 3 | Walk E | 0–7 | `4bd8e320-285e-4c0a-aa48-000f6c5b4824` |
| 4 | Walk SE | 0–7 | `b533c6a7-d0ee-4254-9e90-aa32c2bc4d93` |
| 5 | Walk S | 0–7 | `a4bb6ffe-8f3c-4a1e-af3d-916be6caec84` |
| 6 | Walk SW | 0–7 | `032df513-4648-425e-bfea-6a609f681ef5` |
| 7 | Walk W | 0–7 | `f80a7c63-612a-40f5-9146-91c1fc7e49e3` |
| 8 | Walk NW | 0–7 | `d89e77bf-0837-4004-9b78-d4e27bc4454e` |
| 9 | Graze | 0–7 | `f17b3337-1e6e-48ba-99bd-200427a65bb8` |
| 9, column 8 | Sleep | Output 1, single pose | `96424d4e-9115-4761-8655-b7b274b30cdb` |
| 10 | Run toward the game butterfly | 0–7 | `69458e13-5065-4ce8-81d0-44e4fdb9b22a` |
| 11 | Chew | 0–15 | `46c0d7dd-e4bc-4871-9ecf-f8c3ec14f079` |

The chew uses the east-facing source portrait `584680e7-47d6-4dc0-aa43-e6179f33e3a8` from the standing set. The PNG export supplies its original alpha channel. The game hides its butterfly on contact and plays the full chew once. Drinking uses the grazing loop. The sleeping cell uses output 1, enlarged uniformly around its ground contact point.

Each cell in `regions.png` aligns with the same cell in `frames.png`. Red marks wool, green marks face shading and blue marks eyes. Unmarked pixels retain their source color. The southeast portrait and its mask are also exported separately for static cards. Each entry in `anchors.json` contains the native head and neck positions as `[headX, headY, neckX, neckY]`, indexed by atlas row and column.

## Visible size

Measure the bounding box and count opaque pixels separately for every occupied 64 × 64 cell. Compare each walk direction with its own standing view. For the curled pose, compare against the median of all eight standing views. The area after a uniform scene scale is the opaque count multiplied by the square of that scale. This catches a change in the game that an atlas-only comparison would miss.

| Pose | Cells | Opaque area, median (native pixels) | Median visible width × height |
| --- | ---: | ---: | ---: |
| Standing | 8 | 1,791.5 | 53 × 58 |
| Directional walks | 64 | 1,749.5 | 53 × 57 |
| Grazing and drinking | 8 shared | 1,591.5 | 60 × 40 |
| Running | 8 | 1,639 | 52.5 × 55 |
| Chewing | 16 | 1,787 | 55.5 × 57 |
| Curled asleep | 1 | 1,775 | 49 × 47 |

In `6e1532f` the sleeping sheep occupied 872 native pixels. A further 0.75× nest scale reduced its effective area to 490.5 pixels, 27% of the standing median. The new pose occupies 99% of that median and is 11 pixels shorter than the median standing view. Foreshortening in the front and rear views and stride variation are preserved.

The sleeping cell and its region mask use the same nearest-neighbor transform, 10/7 on both axes, around the native point (31.5, 62). The pixel row touching the ground is still 61. The head and neck anchors use that transform too. The daytime nap and nighttime sleep use the ordinary Valais field scale and the existing nest coordinates. The static sleep fallback is a 2× nearest-neighbor copy of the finished cell.

[Compare the daytime and nighttime nest in the browser](size-comparison.png)
