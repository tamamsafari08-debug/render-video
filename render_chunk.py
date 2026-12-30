import argparse
import os
import subprocess
from playwright.sync_api import sync_playwright

parser = argparse.ArgumentParser()
parser.add_argument("--chunk", type=int, required=True)
parser.add_argument("--total-chunks", type=int, required=True)
parser.add_argument("--duration", type=float, required=True)
parser.add_argument("--fps", type=int, required=True)
parser.add_argument("--html", type=str, default="index.html")
args = parser.parse_args()

total_frames = int(args.duration * args.fps)
frames_per_chunk = total_frames // args.total_chunks
start_frame = args.chunk * frames_per_chunk
end_frame = total_frames if args.chunk == args.total_chunks - 1 else start_frame + frames_per_chunk

os.makedirs("frames", exist_ok=True)
html_path = "file://" + os.path.abspath(args.html)

with sync_playwright() as p:
    browser = p.chromium.launch(
        headless=True,
        args=[
            "--enable-webgl",
            "--ignore-gpu-blocklist",
            "--use-gl=angle",
            "--use-angle=swiftshader",
            "--enable-unsafe-swiftshader",
            "--no-sandbox",
        ],
    )
    page = browser.new_page(viewport={"width": 1080, "height": 1920})
    page.goto(html_path, wait_until="networkidle")

    for idx, frame in enumerate(range(start_frame, end_frame)):
        t = frame / args.fps
        page.evaluate(f"window.renderAt({t})")
        page.screenshot(path=f"frames/frame_{idx:05d}.png")

    browser.close()

# Encode potongan frame menjadi MP4 agar upload artifact cepat
subprocess.run([
    "ffmpeg", "-y",
    "-framerate", str(args.fps),
    "-i", "frames/frame_%05d.png",
    "-c:v", "libx264",
    "-pix_fmt", "yuv420p",
    "-crf", "18",
    "-preset", "fast",
    f"chunk_{args.chunk}.mp4"
], check=True)
