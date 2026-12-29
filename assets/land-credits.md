## Landscape assets

The two sky textures are downsampled, color-adjusted WebP conversions of Poly Haven's tonemapped environment photographs, licensed under [CC0](https://polyhaven.com/license).

- [Kloofendal 48d Partly Cloudy (Pure Sky)](https://polyhaven.com/a/kloofendal_48d_partly_cloudy_puresky) by Greg Zaal and Jarod Guest
- [Kloppenheim 06](https://polyhaven.com/a/kloppenheim_06) by Greg Zaal

The corresponding `land-*.bin` reflection probes are reduced linear RGBA16F versions of those same HDRIs. Each 256×128 probe uses a 4×4 box filter, exposure normalization and a highlight cap of 38 to avoid fireflies.

The instanced grass uses the bent blade and per-instance variation techniques in the [ModernGL grass example](https://moderngl.readthedocs.io/en/latest/examples/grass.html). Terrain, foliage, grass textures and buildings are procedurally authored for this game.
