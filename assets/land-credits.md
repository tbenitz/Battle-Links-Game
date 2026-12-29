## Landscape assets

The two sky textures are downsampled, color-adjusted WebP conversions of Poly Haven's tonemapped environment photographs, licensed under [CC0](https://polyhaven.com/license).

- [Kloofendal 48d Partly Cloudy (Pure Sky)](https://polyhaven.com/a/kloofendal_48d_partly_cloudy_puresky) by Greg Zaal and Jarod Guest
- [Kloppenheim 06](https://polyhaven.com/a/kloppenheim_06) by Greg Zaal

The corresponding `land-*.bin` reflection probes are reduced linear RGBA16F versions of those same HDRIs. Each 256×128 probe uses a 4×4 box filter, exposure normalization and a highlight cap of 38 to avoid fireflies.

The instanced grass uses the bent blade and per-instance variation techniques in the [ModernGL grass example](https://moderngl.readthedocs.io/en/latest/examples/grass.html). The course layout, terrain, buildings and individual blades are procedural.


## Course models and textures

These game-ready derivatives use assets from [Poly Haven](https://polyhaven.com/license) under CC0.

- [Grass Ground](https://polyhaven.com/a/grass_ground) by Charlotte Baglioni supplies turf detail and the normal texture.
- [Limpopo Golf Course](https://polyhaven.com/a/limpopo_golf_course) by Dimitrios Savva and Jarod Guest supplies the daytime resort backdrop.
- [Boulder 01](https://polyhaven.com/a/boulder_01) by Rico Cilliers was reduced to a vertex-colored mesh.
- [Jacaranda Tree](https://polyhaven.com/a/jacaranda_tree), [Tree Small 02](https://polyhaven.com/a/tree_small_02) and [Pine Tree 01](https://polyhaven.com/a/pine_tree_01) by Rico Cilliers, with contributions from Rob Tuytel on the Jacaranda and pine. The file names elm, ash and fir identify game variants. Each uses a reduced trunk and six depth-separated foliage layers baked from the original triangles, materials and UVs.

## Golfer and motion

The [MakeHuman core assets](https://www.makehumancommunity.org/about/license.html) are CC0. The adult character uses the [HM08 mesh and morph targets](https://github.com/makehumancommunity/makehuman/tree/master/makehuman/data) together with [system assets](https://github.com/s20220526/makehuman-assets/tree/master/base) for the young adult skin textures, male casual outfit 06 and shoes 05. The assets were fitted, trimmed, packed into two texture atlases and rigged for this game. Each skinned vertex has up to two bone weights. The game supplies the club, accessories and other equipment.

The motion data used in this project was obtained from [the Carnegie Mellon University Graphics Lab Motion Capture Database](https://mocap.cs.cmu.edu/). The database was created with funding from NSF EIA-0196217. Clips 63_01 (golf swing), 35_01 (walking) and 35_17 (jogging) were adapted from the [BVH collection](https://github.com/una-dinosauria/cmu-mocap/tree/master/data). The game uses trimmed, resampled joint trajectories with root travel removed, retimed to the swing and movement controls. CMU permits use in products and prohibits direct resale of the motion data, including converted data.
