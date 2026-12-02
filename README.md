# Constella Multimedia Lab (Weeks 1–9)

Interactive web studio implementing every concept from the **Multimedia Programming** syllabus (Sinai University):

- **Weeks 1 & 2 (`modules/img-basics.js`)**: NumPy 3D array pixel inspector (`[R, G, B]` & OpenCV `[B, G, R]`), plus an Object-Oriented Programming (OOP) `ImageFilter` inheritance pipeline.
- **Week 3 (`modules/dsp-audio.js`)**: Digital Sound synthesis (Sine wave + Gain), Sampling (`Fs`), Nyquist Theorem & Aliasing detector, Amplitude Quantization (`1–8 bits`), DAC Zero-Order Hold reconstruction, and real-time Web Audio API playback.
- **Week 4 (`modules/img-basics.js`)**: OpenCV BGR vs RGB trap, Grayscale conversion, Binary Thresholding (`cv2.threshold`), Cropping (`X1, Y1, X2, Y2`), Resizing, and Rotation (`0°/90°/180°/270°`).
- **Week 5 (`modules/img-histogram.js`)**: Grayscale & RGB channel histograms, configurable bin counts (`16–256`), and interactive Region-of-Interest (ROI) masking with `hist.sum()` pixel verification.
- **Week 6 (`modules/img-colormodels.js`)**: Subtractive CMY, 4-channel CMYK ink separations (`C, M, Y, K` plates + RGB reconstruction verification), HSV color channels, and a live Single-Pixel converter.
- **Week 7 (`modules/img-quantization.js`)**: Bit-depth quantization (`1-bit` to `8-bit`) via `np.linspace` + `np.digitize` lookup, multi-depth comparison grid, MSE/PSNR metrics, and 1D array quantization sandbox.
- **Week 8 (`modules/img-dct.js`)**: Exact 2D `8×8` block DCT/IDCT, `log(|DCT|+1)` spectrum visualization, coefficient thresholding (`T`), sparsity & PSNR stats, and an interactive `8×8` block inspector.
- **Week 9 (`modules/img-wavelet.js`)**: Exact 2D DWT & IDWT supporting **Haar** and **Daubechies `db5`** wavelets, Single-Level (`dwt2`/`idwt2`) and Multi-Level (`wavedec2`/`waverec2`, levels 1–3) sub-bands and pyramid view, detail thresholding, and an interactive `2×2` Haar sandbox.

## Run Locally

```bash
node server.js
# Open http://127.0.0.1:3099
```
