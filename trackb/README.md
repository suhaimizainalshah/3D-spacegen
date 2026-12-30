# Track B: a photo-real version from a walkthrough video

Most splatting tools (gsplat, nerfstudio, the original 3D Gaussian Splatting code) need an NVIDIA graphics card. This track uses two tools that run on ordinary laptops, including AMD and Intel graphics:

- **COLMAP** works out where the camera was for each frame. Its feature matching can run on the CPU.
- **Brush** trains the Gaussian splat on AMD graphics (it uses WebGPU-compatible tech, not CUDA). It reads COLMAP output directly.

This route has not been tested on every machine. If a step fails, the error text and `colmap <command> --help` usually show what to change.

## 1. Install (once)

1. **ffmpeg**: `winget install Gyan.FFmpeg`
2. **COLMAP**: download the Windows release *without* CUDA from github.com/colmap/colmap/releases and unzip it, e.g. to `C:\tools\colmap`.
3. **Brush**: download the Windows x64 release from github.com/ArthurBrussee/brush/releases.

## 2. Film the flat (about 2 minutes)

A fast, close, floor-facing video will not work: in one test only 16 of 150 frames could be placed. Film slowly and wide, as below.

- Daylight, every light on, doors open. Walk slowly; turn slower still.
- Hold the phone at chest height in landscape, 4K if available, and lock exposure if your camera app allows.
- Sweep each wall, then each corner, overlapping a lot. Point at textured things, not blank walls or the dark window.
- Do the hall and bathroom doorways twice: tight spaces are where reconstruction fails.

## 3. Run

```
powershell -ExecutionPolicy Bypass -File trackb\run.ps1 -Video C:\path\walkthrough.mp4 -Colmap C:\tools\colmap\COLMAP.bat
```

This makes `splat-data\images` (about 2 frames a second) and `splat-data\sparse\0` (camera positions). Expect the matching step to take a long while on the CPU.

## 4. Train in Brush

Open Brush, load the `splat-data` folder, and let it train. Export the result as `.ply` (Brush also writes `.compressed.ply`, which is much smaller).

## 5. Use it

The `.ply` file opens in any Gaussian splat viewer. Aligning it with a Spacegen model (task TB.2) is not built yet; contributions welcome.
