#!/usr/bin/env python3
"""Build the 125-frame transparent hero master from the original white-background video."""

from __future__ import annotations

import argparse
import subprocess
from pathlib import Path

import cv2
import numpy as np


FRAME_COUNT = 125
OUTPUT_FPS = 24


def smoothstep(edge0: float, edge1: float, value: np.ndarray) -> np.ndarray:
    scaled = np.clip((value - edge0) / (edge1 - edge0), 0.0, 1.0)
    return scaled * scaled * (3.0 - 2.0 * scaled)


def keep_main_subject(alpha: np.ndarray) -> np.ndarray:
    """Remove detached artifacts and restore opaque detail inside the subject silhouette."""
    binary = (alpha > 0.025).astype(np.uint8)
    count, labels, stats, _ = cv2.connectedComponentsWithStats(binary, 8)
    if count <= 1:
        return alpha

    main_label = 1 + int(np.argmax(stats[1:, cv2.CC_STAT_AREA]))
    support = (labels == main_label).astype(np.uint8)
    support = cv2.morphologyEx(support, cv2.MORPH_CLOSE, np.ones((3, 3), np.uint8))
    core = cv2.erode(support, np.ones((5, 5), np.uint8), iterations=1)
    cleaned = np.maximum(alpha, core.astype(np.float32) * 0.985)

    soft_support = cv2.dilate(support, np.ones((7, 7), np.uint8), iterations=1)
    soft_support = cv2.GaussianBlur(soft_support.astype(np.float32), (0, 0), 1.2)
    return cleaned * np.clip(soft_support, 0.0, 1.0)


def calculate_alpha(rgb: np.ndarray) -> np.ndarray:
    """Mirror the site's proven background-key shader, then clean detached artifacts."""
    height, width, _ = rgb.shape
    color = rgb.astype(np.float32) / 255.0

    x_left = int(round((width - 1) * 0.018))
    x_right = int(round((width - 1) * 0.982))
    y_top = int(round((height - 1) * 0.035))
    y_bottom = int(round((height - 1) * 0.965))
    corner_a = color[y_top, x_left]
    corner_b = color[y_top, x_right]
    corner_c = color[y_bottom, x_left]
    corner_d = color[y_bottom, x_right]

    x = np.linspace(0.0, 1.0, width, dtype=np.float32)[None, :, None]
    y = np.linspace(0.0, 1.0, height, dtype=np.float32)[:, None, None]
    top_background = corner_a * (1.0 - x) + corner_b * x
    bottom_background = corner_c * (1.0 - x) + corner_d * x
    background = top_background * (1.0 - y) + bottom_background * y

    rgb_distance = np.linalg.norm(color - background, axis=2)
    chroma = np.sqrt(np.square(color[:, :, 0] - color[:, :, 1]) + np.square(color[:, :, 2] - color[:, :, 1]))
    luminance = lambda value: value[:, :, 0] * 0.299 + value[:, :, 1] * 0.587 + value[:, :, 2] * 0.114
    shade = np.maximum(0.0, luminance(background) - luminance(color))
    detail = rgb_distance + chroma * 0.56 + shade * 0.20

    alpha = smoothstep(0.060, 0.155, detail)
    neutral = 1.0 - smoothstep(0.018, 0.085, chroma)
    bright = smoothstep(0.72, 0.94, luminance(color))
    # Offline cleanup can preserve more bright neutral subject detail than the live
    # shader because detached background fragments are removed afterwards.
    alpha *= 1.0 - neutral * bright * 0.28
    alpha = smoothstep(0.18, 0.72, alpha)

    y_coords = np.linspace(0.0, 1.0, height, dtype=np.float32)[:, None]
    x_coords = np.linspace(0.0, 1.0, width, dtype=np.float32)[None, :]
    lower_frame = smoothstep(0.58, 0.92, y_coords)
    lower_silhouette = 1.0 - smoothstep(0.34, 0.46, np.abs(x_coords - 0.5))
    alpha *= 1.0 * (1.0 - lower_frame * 0.92) + lower_silhouette * (lower_frame * 0.92)

    edge_distance = np.minimum.reduce(
        [
            np.broadcast_to(x_coords, (height, width)),
            np.broadcast_to(1.0 - x_coords, (height, width)),
            np.broadcast_to(y_coords, (height, width)),
            np.broadcast_to(1.0 - y_coords, (height, width)),
        ]
    )
    alpha *= smoothstep(0.0, 0.018, edge_distance)
    # The source background is neutral gray-white while the cream jacket is
    # subtly warm. Preserve that warm chroma before connected-component cleanup.
    subject_chroma = smoothstep(0.018, 0.055, chroma)
    alpha = np.maximum(alpha, subject_chroma * 0.985)
    alpha[alpha < 0.025] = 0.0
    return keep_main_subject(alpha)


def build_master(source: Path, master: Path, poster: Path) -> None:
    capture = cv2.VideoCapture(str(source))
    width = int(capture.get(cv2.CAP_PROP_FRAME_WIDTH))
    height = int(capture.get(cv2.CAP_PROP_FRAME_HEIGHT))
    if (width, height) != (720, 1254):
        raise RuntimeError(f"Unexpected source dimensions: {width}x{height}")

    master.parent.mkdir(parents=True, exist_ok=True)
    poster.parent.mkdir(parents=True, exist_ok=True)
    command = [
        "ffmpeg", "-y", "-v", "error",
        "-f", "rawvideo", "-pix_fmt", "rgba",
        "-s", f"{width}x{height}", "-r", str(OUTPUT_FPS), "-i", "-",
        "-an", "-c:v", "prores_ks", "-profile:v", "4",
        "-pix_fmt", "yuva444p10le", str(master),
    ]
    encoder = subprocess.Popen(command, stdin=subprocess.PIPE)

    try:
        for frame_index in range(FRAME_COUNT):
            ok, bgr = capture.read()
            if not ok:
                raise RuntimeError(f"Source ended at frame {frame_index}")
            rgb = cv2.cvtColor(bgr, cv2.COLOR_BGR2RGB)
            alpha = calculate_alpha(rgb)
            rgba = np.dstack((rgb, np.rint(alpha * 255.0).astype(np.uint8)))
            if frame_index == 7:
                cv2.imwrite(str(poster), cv2.cvtColor(rgba, cv2.COLOR_RGBA2BGRA))
            assert encoder.stdin is not None
            encoder.stdin.write(rgba.tobytes())
    finally:
        capture.release()
        if encoder.stdin is not None:
            encoder.stdin.close()

    result = encoder.wait()
    if result != 0:
        raise RuntimeError(f"ffmpeg exited with status {result}")


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("source", type=Path)
    parser.add_argument("master", type=Path)
    parser.add_argument("poster", type=Path)
    args = parser.parse_args()
    build_master(args.source, args.master, args.poster)


if __name__ == "__main__":
    main()
