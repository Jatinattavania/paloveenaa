// Makes small, fast web copies of the customer review videos.
// Put the original phone videos in /Videos (kept out of git – they are huge), list them in
// src/data/pages.json → home.reviews.items (source = the original file name), then run:  npm run videos
// Output (committed): src/videos/<id>.mp4 (720p, H.264, starts playing before it has fully downloaded)
//                     src/videos/<id>.webp (the still cover shown until someone presses play)
import { execFileSync } from 'node:child_process';
import { readFileSync, existsSync, mkdirSync, statSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import ffmpeg from 'ffmpeg-static';
import sharp from 'sharp';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const SRC = path.join(root, 'Videos');
const OUT = path.join(root, 'src', 'videos');
const force = process.argv.includes('--force');
mkdirSync(OUT, { recursive: true });

const items = JSON.parse(readFileSync(path.join(root, 'src', 'data', 'pages.json'), 'utf8')).home.reviews?.items || [];
for (const r of items) {
  const input = path.join(SRC, r.source || '');
  const mp4 = path.join(OUT, `${r.id}.mp4`);
  const poster = path.join(OUT, `${r.id}.webp`);
  if (!r.source || !existsSync(input)) { if (!existsSync(mp4)) console.warn(`! ${r.id}: original "${r.source}" not found in /Videos`); continue; }
  if (!force && existsSync(mp4) && existsSync(poster)) { console.log('skip', r.id, '(already made)'); continue; }
  // 720px wide portrait, good-quality H.264 + AAC, "faststart" so playback begins immediately.
  execFileSync(ffmpeg, ['-v', 'error', '-y', '-i', input,
    '-vf', 'scale=720:-2:flags=lanczos,fps=30', '-c:v', 'libx264', '-profile:v', 'high', '-preset', 'slow', '-crf', '27',
    '-maxrate', '2200k', '-bufsize', '4400k', '-pix_fmt', 'yuv420p',
    '-c:a', 'aac', '-b:a', '96k', '-ac', '2', '-movflags', '+faststart', mp4]);
  // Cover image from the chosen moment (seconds), small WebP.
  const frame = execFileSync(ffmpeg, ['-v', 'error', '-ss', String(r.posterAt ?? 1), '-i', input, '-frames:v', '1', '-vf', 'scale=720:-2', '-f', 'image2pipe', '-vcodec', 'png', '-'], { maxBuffer: 64 * 1024 * 1024 });
  await sharp(frame).webp({ quality: 74 }).toFile(poster);
  console.log('✓', r.id, `${(statSync(mp4).size / 1048576).toFixed(1)} MB video, ${(statSync(poster).size / 1024).toFixed(0)} KB cover`);
}
