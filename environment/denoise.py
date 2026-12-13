"""Median filter for the baked light maps. Run: Blender -b --factory-startup -P denoise.py -- light_a.png light_b.png"""
import bpy, sys
import numpy as np
from numpy.lib.stride_tricks import sliding_window_view

for path in sys.argv[sys.argv.index("--") + 1:]:
    im = bpy.data.images.load(path)
    im.colorspace_settings.name = "Non-Color"
    w, h = im.size
    a = np.empty(w * h * 4, dtype=np.float32); im.pixels.foreach_get(a)
    a = a.reshape(h, w, 4)
    for c in range(3):
        padded = np.pad(a[:, :, c], 3, mode="edge")
        out = np.empty((h, w), dtype=np.float32)
        for y in range(0, h, 128):  # in strips, to keep memory low
            view = sliding_window_view(padded[y:y + 128 + 6], (7, 7))
            out[y:y + view.shape[0]] = np.median(view, axis=(2, 3))[: h - y]
        a[:, :, c] = out
    im.pixels.foreach_set(a.ravel())
    im.filepath_raw = path; im.file_format = "PNG"; im.save()
    print("DENOISED", path)
