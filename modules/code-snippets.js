// Live Python / OpenCV / PyWavelets code generator synchronized with lab parameters

export function getPythonSnippet(tab, state) {
  switch (tab) {
    case "overview":
      return `# Constella Multimedia Programming Stack (Weeks 1–9)
import cv2
import numpy as np
import pywt
import matplotlib.pyplot as plt

# Week 4: Load image as 3D NumPy array (H, W, 3) in BGR
img = cv2.imread("image.jpg")
rgb = cv2.cvtColor(img, cv2.COLOR_BGR2RGB)
gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)

print("RGB shape :", rgb.shape)   # (${state.imgH}, ${state.imgW}, 3)
print("Gray shape:", gray.shape)  # (${state.imgH}, ${state.imgW})`;

    case "w12": {
      const steps = state.oopOps.length
        ? state.oopOps.map(op => `    ${op}Filter(),`).join("\n")
        : "    # Add filters from the buttons!";
      return `# Weeks 1 & 2: NumPy Indexing + OOP Filter Pipeline
import cv2

class ImageFilter:
    def apply(self, img):
        raise NotImplementedError

class GrayscaleFilter(ImageFilter):
    def apply(self, img):
        return cv2.cvtColor(img, cv2.COLOR_RGB2GRAY)

class ThresholdFilter(ImageFilter):
    def __init__(self, thresh=127):
        self.thresh = thresh
    def apply(self, img):
        _, out = cv2.threshold(img, self.thresh, 255, cv2.THRESH_BINARY)
        return out

# Selected pixel: img[${state.pixY}][${state.pixX}]
# RGB = [${state.pixR}, ${state.pixG}, ${state.pixB}] | BGR = [${state.pixB}, ${state.pixG}, ${state.pixR}]

pipeline = [
${steps}
]`;
    }

    case "w3":
      return `# Week 3: Digital Sound — Synthesis, Sampling, Quantization & DAC
import numpy as np

freq = ${state.w3Freq}          # Signal frequency (Hz)
fs   = ${state.w3Fs}          # Sampling rate (Hz)
gain = ${state.w3Gain.toFixed(1)}        # Loudness multiplier
bits = ${state.w3Bits}          # Bit depth
levels = 2 ** bits   # ${Math.pow(2, state.w3Bits)} amplitude levels

# 1. Analog simulation + Gain
t = np.linspace(0, 1.0, 500)
sine = np.sin(2 * np.pi * freq * t) * gain

# 2. Nyquist check: Fs > 2 * freq
nyquist_ok = fs > 2 * freq  # ${state.w3Fs > 2 * state.w3Freq ? "True (OK)" : "False (ALIASING!)"}

# 3. Sampling & Quantization
t_s = np.linspace(0, 1.0, fs, endpoint=False)
sampled = np.sin(2 * np.pi * freq * t_s) * gain
x = (np.clip(sampled, -1, 1) + 1) / 2 * (levels - 1)
quantized = np.round(x) / (levels - 1) * 2 - 1`;

    case "w4":
      return `# Week 4: Digital Images with OpenCV
import cv2

img = cv2.imread("image.jpg")               # BGR order
img_rgb = cv2.cvtColor(img, cv2.COLOR_BGR2RGB)
gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)

# Binary Threshold (T = ${state.w4Thresh})
_, binary = cv2.threshold(gray, ${state.w4Thresh}, 255, cv2.THRESH_BINARY)

# Crop [y1:y2, x1:x2]
cropped = img_rgb[${state.w4Y1}:${state.w4Y2}, ${state.w4X1}:${state.w4X2}]

# Rescale (${state.w4Scale}%)
resized = cv2.resize(img_rgb, (${state.w4NewW}, ${state.w4NewH}))

# Rotate (${state.w4Angle} deg)
rotated = cv2.rotate(img_rgb, cv2.ROTATE_${state.w4Angle === 90 ? "90_CLOCKWISE" : state.w4Angle === 180 ? "180" : state.w4Angle === 270 ? "90_COUNTERCLOCKWISE" : "NONE"})`;

    case "w5":
      return `# Week 5: Image Histogram & Region Masking
import cv2
import numpy as np

gray = cv2.cvtColor(img_rgb, cv2.COLOR_RGB2GRAY)

# Region Mask (ROI)
mask = np.zeros(gray.shape, np.uint8)
mask[${state.w5Y1}:${state.w5Y2}, ${state.w5X1}:${state.w5X2}] = 255

# Grayscale histogram (${state.w5Bins} bins)
hist = cv2.calcHist([gray], [0], mask, [${state.w5Bins}], [0, 256])

# Color RGB channel histograms
for i, col in enumerate(('r', 'g', 'b')):
    h_col = cv2.calcHist([img_rgb], [i], mask, [${state.w5Bins}], [0, 256])`;

    case "w6":
      return `# Week 6: CMY, CMYK & HSV Color Models
import cv2
import numpy as np

rgb_norm = img_rgb / 255.0
r, g, b = cv2.split(rgb_norm)

# Subtractive CMY
C, M, Y = 1.0 - r, 1.0 - g, 1.0 - b

# Printing CMYK (4 channels) with epsilon guard
K = 1.0 - np.maximum(np.maximum(r, g), b)
eps = 1e-10
c = (1.0 - r - K) / (1.0 - K + eps)
m = (1.0 - g - K) / (1.0 - K + eps)
y = (1.0 - b - K) / (1.0 - K + eps)

# Reconstruct RGB from CMYK
reconstructed = np.round(255.0 * (1.0 - np.dstack([c, m, y])) * (1.0 - K[..., None])).astype(np.uint8)

# HSV Color Space
hsv = cv2.cvtColor(img_rgb, cv2.COLOR_RGB2HSV)`;

    case "w7":
      return `# Week 7: Image Quantization (${state.w7Bits}-bit = ${Math.pow(2, state.w7Bits)} levels)
import numpy as np

bits = ${state.w7Bits}
levels = 2 ** bits  # ${Math.pow(2, state.w7Bits)} levels

bins = np.linspace(0, img_rgb.max(), levels)
idx = np.digitize(img_rgb, bins)
quantized = np.vectorize(bins.tolist().__getitem__)(idx - 1).astype(np.uint8)`;

    case "w8":
      return `# Week 8: 8x8 Block DCT, Thresholding & IDCT
import cv2
import numpy as np

h, w = gray.shape
h, w = h - h % 8, w - w % 8
shifted = np.float32(gray[:h, :w]) - 128

# Forward 8x8 DCT
dct = np.zeros_like(shifted)
for i in range(0, h, 8):
    for j in range(0, w, 8):
        dct[i:i+8, j:j+8] = cv2.dct(shifted[i:i+8, j:j+8])

# Coefficient Thresholding (T = ${state.w8Thresh})
dct_thresh = dct.copy()
dct_thresh[np.abs(dct_thresh) < ${state.w8Thresh}] = 0

# Inverse 8x8 IDCT
rec = np.zeros_like(shifted)
for i in range(0, h, 8):
    for j in range(0, w, 8):
        rec[i:i+8, j:j+8] = cv2.idct(dct_thresh[i:i+8, j:j+8])
rec = np.clip(rec + 128, 0, 255).astype(np.uint8)`;

    case "w9":
      return `# Week 9: 2D Wavelet Transform (${state.w9Wavelet}, Level ${state.w9Level})
import pywt
import numpy as np

# ${state.w9Level === 1 ? "Single-level 2D DWT" : `Multi-level 2D DWT (level=${state.w9Level})`}
${state.w9Level === 1
  ? `cA, (cH, cV, cD) = pywt.dwt2(gray, "${state.w9Wavelet}")
# Optional detail thresholding (T = ${state.w9Thresh})
# Reconstruction:
rec = pywt.idwt2((cA, (cH, cV, cD)), "${state.w9Wavelet}")`
  : `coeffs = pywt.wavedec2(gray, "${state.w9Wavelet}", level=${state.w9Level})
cA${state.w9Level} = coeffs[0]
(cH${state.w9Level}, cV${state.w9Level}, cD${state.w9Level}) = coeffs[1]
# Reconstruction:
rec = pywt.waverec2(coeffs, "${state.w9Wavelet}")`}`;

    default:
      return "";
  }
}
