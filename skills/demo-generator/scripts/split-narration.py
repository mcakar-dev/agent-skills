#!/usr/bin/env python3
"""Split a single PCM WAV narration file into per-scene WAV files using stdlib only."""

import argparse
import json
import math
import os
import re
import struct
import sys
import wave


WINDOW_SECONDS = 0.02
EDGE_MARGIN_SECONDS = 0.05
MIN_SEGMENT_SECONDS = 1.0
EDGE_RMS_CHECK_SECONDS = 0.10
EDGE_RMS_WARN_RATIO = 0.05
MAX_GAP_SCORE_CAP = 2.0
GAP_DURATION_WEIGHT = 1.6
DISTANCE_PENALTY_WEIGHT = 1.2
DURATION_SUM_TOLERANCE = 1e-3
SUPPORTED_WIDTHS = {2: "h", 4: "i"}


def parse_args():
    parser = argparse.ArgumentParser(
        description=(
            "Losslessly split a single PCM WAV narration file into scene1..N.wav "
            "using silence detection weighted by script paragraph lengths."
        )
    )
    parser.add_argument("input_wav", help="Path to source PCM WAV narration file")
    parser.add_argument("--scenes", type=int, default=5, help="Number of scenes (default: 5)")
    parser.add_argument("--out-dir", default=None, help="Output directory (default: source directory)")
    parser.add_argument("--prefix", default="scene", help="Output filename prefix (default: scene)")
    parser.add_argument("--script", default=None, help="Optional voiceover-script.md for paragraph weights")
    parser.add_argument(
        "--lang",
        choices=("tr", "en"),
        default=None,
        help="Language marker selector for bilingual scripts (auto-inferred from parent dir tr/ or en/)",
    )
    parser.add_argument("--weights", default=None, help="Comma-separated numeric scene weights (overrides --script)")
    parser.add_argument("--cuts", default=None, help="Comma-separated N-1 explicit cut timestamps in seconds")
    parser.add_argument("--threshold-ratio", type=float, default=0.025, help="Silence RMS ratio vs max RMS (default: 0.025)")
    parser.add_argument("--min-silence", type=float, default=0.28, help="Minimum silence duration in seconds (default: 0.28)")
    parser.add_argument("--fade-ms", type=float, default=10.0, help="Linear fade duration at interior cut edges in ms (default: 10.0)")
    parser.add_argument("--dry-run", action="store_true", help="Analyze and report cuts without writing WAV files")
    parser.add_argument("--manifest", default=None, help="Path to audio-manifest.js to create/update (default: auto-resolved)")
    parser.add_argument("--no-manifest", action="store_true", help="Skip updating audio-manifest.js")
    parser.add_argument("--json", action="store_true", dest="as_json", help="Print JSON summary to stdout")
    return parser.parse_args()


def infer_lang(input_wav, explicit_lang):
    if explicit_lang:
        return explicit_lang
    parent_name = os.path.basename(os.path.dirname(os.path.abspath(input_wav))).lower()
    if parent_name in ("tr", "en"):
        return parent_name
    return None


def parse_float_list(raw_value, label):
    parts = [p.strip() for p in raw_value.split(",") if p.strip()]
    values = []
    for part in parts:
        try:
            values.append(float(part))
        except ValueError as exc:
            raise ValueError("Invalid numeric value in --{0}: '{1}'".format(label, part)) from exc
    return values


def split_paragraphs(block_text):
    chunks = re.split(r"\n\s*\n+", block_text.strip())
    return [c.strip() for c in chunks if c.strip()]


def extract_first_fence_after(text, start_pos):
    tail = text[start_pos:]
    match = re.search(r"(?:^|\n)(`{3,}|~{3,})[^\n]*\n(.*?)\n\1[ \t]*(?:\n|$)", tail, re.DOTALL)
    if not match:
        return None
    return match.group(2)


def extract_all_fences(text):
    blocks = []
    for match in re.finditer(r"(?:^|\n)(`{3,}|~{3,})[^\n]*\n(.*?)\n\1[ \t]*(?:\n|$)", text, re.DOTALL):
        blocks.append(match.group(2))
    return blocks


def load_weights(args, inferred_lang):
    notes = []
    n = args.scenes
    if args.weights:
        values = parse_float_list(args.weights, "weights")
        if len(values) != n or any(v <= 0 for v in values):
            raise ValueError("--weights must contain exactly {0} positive numbers".format(n))
        return values, notes

    if args.script:
        if not os.path.isfile(args.script):
            notes.append("Script file not found ({0}); using equal weights.".format(args.script))
            return [1.0] * n, notes
        with open(args.script, "r", encoding="utf-8") as fh:
            text = fh.read()

        lang_markers = re.findall(r"<!--\s*VOICEOVER_SCRIPT:(TR|EN)\s*-->", text, re.IGNORECASE)
        if lang_markers and not inferred_lang:
            raise ValueError("Bilingual voiceover script detected; pass --lang tr or --lang en explicitly.")

        candidate_block = None
        marker_used = None
        markers = []
        if inferred_lang:
            markers.append("<!-- VOICEOVER_SCRIPT:{0} -->".format(inferred_lang.upper()))
        markers.append("<!-- VOICEOVER_SCRIPT -->")

        for marker in markers:
            pos = text.find(marker)
            if pos >= 0:
                candidate_block = extract_first_fence_after(text, pos + len(marker))
                marker_used = marker
                break

        if candidate_block is None:
            for block in extract_all_fences(text):
                if len(split_paragraphs(block)) == n:
                    candidate_block = block
                    marker_used = "fallback fenced block"
                    break

        if candidate_block is None:
            notes.append("No matching script block found in {0}; using equal weights.".format(args.script))
            return [1.0] * n, notes

        paragraphs = split_paragraphs(candidate_block)
        if len(paragraphs) != n:
            notes.append(
                "Script block ({0}) has {1} paragraph(s) instead of {2}; using equal weights.".format(
                    marker_used, len(paragraphs), n
                )
            )
            return [1.0] * n, notes

        weights = [float(max(1, len(re.sub(r"\s+", "", p)))) for p in paragraphs]
        notes.append("Loaded {0} paragraph weights from {1} ({2}).".format(n, args.script, marker_used))
        return weights, notes

    return [1.0] * n, notes


def read_wav(input_wav):
    if not os.path.isfile(input_wav):
        raise FileNotFoundError("Input WAV not found: {0}".format(input_wav))
    with wave.open(input_wav, "rb") as wav_in:
        if wav_in.getcomptype() != "NONE":
            raise ValueError("Unsupported compressed WAV format: {0}".format(wav_in.getcomptype()))
        channels = wav_in.getnchannels()
        sampwidth = wav_in.getsampwidth()
        framerate = wav_in.getframerate()
        nframes = wav_in.getnframes()
        if channels < 1 or framerate < 1 or nframes < 1:
            raise ValueError("Input WAV is empty or has invalid audio parameters")
        if sampwidth not in SUPPORTED_WIDTHS:
            raise ValueError(
                "Unsupported PCM sample width: {0} bytes (supported: 16-bit and 32-bit PCM)".format(sampwidth)
            )
        raw = wav_in.readframes(nframes)

    fmt_char = SUPPORTED_WIDTHS[sampwidth]
    total_samples = nframes * channels
    expected_bytes = total_samples * sampwidth
    if len(raw) != expected_bytes:
        raise ValueError("Truncated WAV payload: got {0} bytes, expected {1}".format(len(raw), expected_bytes))
    samples = struct.unpack("<" + fmt_char * total_samples, raw)
    return channels, sampwidth, framerate, nframes, samples, fmt_char


def compute_rms(samples):
    if not samples:
        return 0.0
    total = 0.0
    for val in samples:
        total += float(val) * float(val)
    return math.sqrt(total / len(samples))


def compute_window_rms(samples, channels, framerate):
    win_frames = max(1, int(round(framerate * WINDOW_SECONDS)))
    win_step = win_frames * channels
    rms_values = []
    for offset in range(0, len(samples), win_step):
        chunk = samples[offset : offset + win_step]
        if not chunk:
            break
        rms_values.append(compute_rms(chunk))
    return rms_values, win_frames / float(framerate)


def find_silence_gaps(rms_values, win_sec, total_dur, threshold, min_silence):
    gaps = []
    start_idx = None
    for idx, val in enumerate(rms_values):
        if val < threshold:
            if start_idx is None:
                start_idx = idx
        else:
            if start_idx is not None:
                s_t = start_idx * win_sec
                e_t = min(total_dur, idx * win_sec)
                dur = e_t - s_t
                if dur >= min_silence and s_t > EDGE_MARGIN_SECONDS and e_t < total_dur - EDGE_MARGIN_SECONDS:
                    gaps.append({"start": s_t, "end": e_t, "dur": dur, "mid": 0.5 * (s_t + e_t)})
                start_idx = None
    if start_idx is not None:
        s_t = start_idx * win_sec
        e_t = min(total_dur, len(rms_values) * win_sec)
        dur = e_t - s_t
        if dur >= min_silence and s_t > EDGE_MARGIN_SECONDS and e_t < total_dur - EDGE_MARGIN_SECONDS:
            gaps.append({"start": s_t, "end": e_t, "dur": dur, "mid": 0.5 * (s_t + e_t)})
    return gaps


def select_boundaries_dp(gaps, n_scenes, total_dur, weights):
    needed = n_scenes - 1
    if len(gaps) < needed:
        return None

    total_weight = sum(weights)
    target_times = []
    running = 0.0
    for idx in range(needed):
        running += weights[idx]
        target_times.append(total_dur * (running / total_weight))

    max_gap_dur = max(min(g["dur"], MAX_GAP_SCORE_CAP) for g in gaps)
    if max_gap_dur <= 0.0:
        max_gap_dur = 1.0
    avg_seg_dur = total_dur / float(n_scenes)

    def gap_score(gap, k):
        dur_term = GAP_DURATION_WEIGHT * (min(gap["dur"], MAX_GAP_SCORE_CAP) / max_gap_dur)
        dist_term = DISTANCE_PENALTY_WEIGHT * (abs(gap["mid"] - target_times[k]) / avg_seg_dur)
        return dur_term - dist_term

    m = len(gaps)
    dp = [[None] * m for _ in range(needed)]
    parent = [[-1] * m for _ in range(needed)]

    for j in range(m):
        if gaps[j]["mid"] >= MIN_SEGMENT_SECONDS and (total_dur - gaps[j]["mid"]) >= MIN_SEGMENT_SECONDS:
            dp[0][j] = gap_score(gaps[j], 0)

    for k in range(1, needed):
        for j in range(k, m):
            if (total_dur - gaps[j]["mid"]) < MIN_SEGMENT_SECONDS:
                continue
            best_val = None
            best_prev = -1
            for p in range(k - 1, j):
                if dp[k - 1][p] is None:
                    continue
                if (gaps[j]["mid"] - gaps[p]["mid"]) < MIN_SEGMENT_SECONDS:
                    continue
                score = dp[k - 1][p] + gap_score(gaps[j], k)
                if best_val is None or score > best_val:
                    best_val = score
                    best_prev = p
            if best_val is not None:
                dp[k][j] = best_val
                parent[k][j] = best_prev

    best_final = None
    best_last = -1
    for j in range(needed - 1, m):
        if dp[needed - 1][j] is not None and (best_final is None or dp[needed - 1][j] > best_final):
            best_final = dp[needed - 1][j]
            best_last = j

    if best_last < 0:
        return None

    chosen_indices = [0] * needed
    cur = best_last
    for k in range(needed - 1, -1, -1):
        chosen_indices[k] = cur
        cur = parent[k][cur]

    return [gaps[idx] for idx in chosen_indices]


def apply_edge_fades(seg_samples, channels, fade_frames, fade_in, fade_out):
    if fade_frames <= 0:
        return seg_samples
    seg_frames = len(seg_samples) // channels
    actual_fade = min(fade_frames, seg_frames // 4)
    if actual_fade <= 0:
        return seg_samples

    mutable = list(seg_samples)
    if fade_in:
        for f_idx in range(actual_fade):
            factor = f_idx / float(actual_fade)
            base = f_idx * channels
            for ch in range(channels):
                mutable[base + ch] = int(round(mutable[base + ch] * factor))
    if fade_out:
        start_frame = seg_frames - actual_fade
        for f_idx in range(actual_fade):
            factor = (actual_fade - 1 - f_idx) / float(actual_fade)
            base = (start_frame + f_idx) * channels
            for ch in range(channels):
                mutable[base + ch] = int(round(mutable[base + ch] * factor))
    return mutable


def build_explicit_cuts(raw_cuts, n_scenes, total_dur):
    values = parse_float_list(raw_cuts, "cuts")
    if len(values) != n_scenes - 1:
        raise ValueError("--cuts must provide exactly {0} timestamps for {1} scenes".format(n_scenes - 1, n_scenes))
    prev = 0.0
    for ts in values:
        if ts <= prev or ts >= total_dur:
            raise ValueError("--cuts timestamps must be strictly increasing within (0, {0:.3f})".format(total_dur))
        prev = ts
    return values


def resolve_manifest_info(out_dir, inferred_lang, prefix, scene_count, explicit_manifest):
    base_name = os.path.basename(out_dir).lower()
    if base_name in ("tr", "en"):
        manifest_path = (
            os.path.abspath(explicit_manifest)
            if explicit_manifest
            else os.path.join(os.path.dirname(out_dir), "audio-manifest.js")
        )
        manifest_key = base_name
        entries = ["{0}/{1}{2}.wav".format(base_name, prefix, i) for i in range(1, scene_count + 1)]
    else:
        manifest_path = (
            os.path.abspath(explicit_manifest)
            if explicit_manifest
            else os.path.join(out_dir, "audio-manifest.js")
        )
        manifest_key = inferred_lang or "default"
        entries = ["{0}{1}.wav".format(prefix, i) for i in range(1, scene_count + 1)]
    return manifest_path, manifest_key, entries


def update_audio_manifest(manifest_path, manifest_key, entries):
    data = {}
    if os.path.isfile(manifest_path):
        try:
            with open(manifest_path, "r", encoding="utf-8") as fh:
                raw = fh.read()
            match = re.search(r"window\.__AUDIO_MANIFEST\s*=\s*(\{.*\})\s*;?\s*$", raw, re.DOTALL)
            if match:
                parsed = json.loads(match.group(1))
                if isinstance(parsed, dict):
                    data = parsed
        except (OSError, ValueError):
            data = {}
    data[manifest_key] = entries
    parent_dir = os.path.dirname(manifest_path)
    if parent_dir:
        os.makedirs(parent_dir, exist_ok=True)
    content = "window.__AUDIO_MANIFEST = " + json.dumps(data, indent=2, ensure_ascii=False) + ";\n"
    with open(manifest_path, "w", encoding="utf-8") as fh:
        fh.write(content)


def format_human_report(summary):
    lines = [
        "Input: {0}".format(summary["input"]),
        "Format: {0} ch | {1}-bit PCM | {2} Hz | {3:.3f}s".format(
            summary["channels"], summary["sampwidth"] * 8, summary["framerate"], summary["total_duration"]
        ),
        "Mode: {0} | Dry run: {1}".format(summary["mode"], "yes" if summary["dry_run"] else "no"),
    ]
    if summary["lang"]:
        lines.append("Language: {0}".format(summary["lang"]))
    if summary["manifest"]:
        lines.append("Manifest: {0}".format(summary["manifest"]))
    for note in summary["notes"]:
        lines.append("Note: {0}".format(note))
    lines.append("Cuts (s): " + ", ".join("{0:.3f}".format(c) for c in summary["cuts"]))
    for item in summary["scenes"]:
        lead_str = "{0:.1f}".format(item["lead100ms_rms"]) if item["lead100ms_rms"] is not None else "-"
        trail_str = "{0:.1f}".format(item["trail100ms_rms"]) if item["trail100ms_rms"] is not None else "-"
        lines.append(
            "  {0}  {1:6.3f}s -> {2:6.3f}s  ({3:6.3f}s)  lead100ms={4}  trail100ms={5}".format(
                os.path.basename(item["path"]),
                item["start"],
                item["end"],
                item["duration"],
                lead_str,
                trail_str,
            )
        )
    lines.append("Sum duration: {0:.3f}s (expected {1:.3f}s)".format(summary["sum_duration"], summary["total_duration"]))
    for warn in summary["warnings"]:
        lines.append("WARNING: {0}".format(warn))
    return "\n".join(lines)


def main():
    args = parse_args()
    if args.scenes < 2:
        print("Error: --scenes must be >= 2", file=sys.stderr)
        return 1
    if args.threshold_ratio <= 0 or args.min_silence <= 0 or args.fade_ms < 0:
        print("Error: --threshold-ratio and --min-silence must be > 0 and --fade-ms must be >= 0", file=sys.stderr)
        return 1

    input_wav = os.path.abspath(args.input_wav)
    out_dir = os.path.abspath(args.out_dir) if args.out_dir else os.path.dirname(input_wav)
    inferred_lang = infer_lang(input_wav, args.lang)

    try:
        channels, sampwidth, framerate, nframes, samples, fmt_char = read_wav(input_wav)
        total_dur = nframes / float(framerate)
        rms_values, win_sec = compute_window_rms(samples, channels, framerate)
        max_rms = max(rms_values) if rms_values else 0.0
        if max_rms <= 0.0:
            raise ValueError("Input WAV is completely silent (max RMS == 0)")

        notes = []
        warnings = []
        if args.cuts:
            cut_times = build_explicit_cuts(args.cuts, args.scenes, total_dur)
            mode = "explicit-cuts"
        else:
            weights, weight_notes = load_weights(args, inferred_lang)
            notes.extend(weight_notes)
            threshold = max_rms * args.threshold_ratio
            gaps = find_silence_gaps(rms_values, win_sec, total_dur, threshold, args.min_silence)
            chosen = select_boundaries_dp(gaps, args.scenes, total_dur, weights)
            if chosen is None:
                relaxed_ratio = max(args.threshold_ratio * 1.6, 0.04)
                relaxed_min = min(args.min_silence, 0.20)
                notes.append(
                    "Retrying silence scan with relaxed settings (threshold={0:.3f}, min_silence={1:.2f}s).".format(
                        relaxed_ratio, relaxed_min
                    )
                )
                gaps = find_silence_gaps(rms_values, win_sec, total_dur, max_rms * relaxed_ratio, relaxed_min)
                chosen = select_boundaries_dp(gaps, args.scenes, total_dur, weights)
            if chosen is None:
                raise ValueError(
                    "Could not find {0} suitable silence boundaries (found {1} gap(s)). "
                    "Re-run with explicit --cuts t1,t2,...".format(args.scenes - 1, len(gaps))
                )
            cut_times = [g["mid"] for g in chosen]
            mode = "weighted-silence-dp"

        frame_cuts = [0] + [int(round(t * framerate)) for t in cut_times] + [nframes]
        for idx in range(args.scenes):
            if frame_cuts[idx + 1] <= frame_cuts[idx]:
                raise ValueError("Cut timestamps are too close and produce an empty (0-frame) scene segment.")

        fade_frames = int(round(framerate * (args.fade_ms / 1000.0)))
        edge_warn_rms = max_rms * EDGE_RMS_WARN_RATIO
        edge_win_samples = int(round(framerate * EDGE_RMS_CHECK_SECONDS)) * channels

        if not args.dry_run:
            os.makedirs(out_dir, exist_ok=True)

        scene_reports = []
        sum_duration = 0.0
        for idx in range(args.scenes):
            s_frame = frame_cuts[idx]
            e_frame = frame_cuts[idx + 1]
            raw_seg = samples[s_frame * channels : e_frame * channels]
            lead_rms = compute_rms(raw_seg[: min(len(raw_seg), edge_win_samples)]) if idx > 0 else None
            trail_rms = compute_rms(raw_seg[max(0, len(raw_seg) - edge_win_samples) :]) if idx < args.scenes - 1 else None
            processed = apply_edge_fades(
                raw_seg,
                channels,
                fade_frames,
                fade_in=(idx > 0),
                fade_out=(idx < args.scenes - 1),
            )
            seg_frames = e_frame - s_frame
            seg_dur = seg_frames / float(framerate)
            sum_duration += seg_dur

            out_path = os.path.join(out_dir, "{0}{1}.wav".format(args.prefix, idx + 1))

            if lead_rms is not None and lead_rms >= edge_warn_rms:
                warnings.append(
                    "{0} leading 100ms RMS ({1:.1f}) >= 5% of max RMS ({2:.1f}); check boundary.".format(
                        os.path.basename(out_path), lead_rms, edge_warn_rms
                    )
                )
            if trail_rms is not None and trail_rms >= edge_warn_rms:
                warnings.append(
                    "{0} trailing 100ms RMS ({1:.1f}) >= 5% of max RMS ({2:.1f}); check boundary.".format(
                        os.path.basename(out_path), trail_rms, edge_warn_rms
                    )
                )

            if not args.dry_run:
                packed = struct.pack("<" + fmt_char * len(processed), *processed)
                with wave.open(out_path, "wb") as wav_out:
                    wav_out.setnchannels(channels)
                    wav_out.setsampwidth(sampwidth)
                    wav_out.setframerate(framerate)
                    wav_out.writeframes(packed)

            scene_reports.append(
                {
                    "index": idx + 1,
                    "path": out_path,
                    "start": round(s_frame / float(framerate), 3),
                    "end": round(e_frame / float(framerate), 3),
                    "duration": round(seg_dur, 3),
                    "lead100ms_rms": round(lead_rms, 1) if lead_rms is not None else None,
                    "trail100ms_rms": round(trail_rms, 1) if trail_rms is not None else None,
                }
            )

        manifest_path = None
        if not args.no_manifest:
            manifest_path, manifest_key, manifest_entries = resolve_manifest_info(
                out_dir, inferred_lang, args.prefix, args.scenes, args.manifest
            )
            if not args.dry_run:
                update_audio_manifest(manifest_path, manifest_key, manifest_entries)

        if abs(sum_duration - total_dur) > DURATION_SUM_TOLERANCE:
            warnings.append(
                "Output duration sum ({0:.3f}s) differs from input ({1:.3f}s).".format(sum_duration, total_dur)
            )

        summary = {
            "input": input_wav,
            "out_dir": out_dir,
            "lang": inferred_lang,
            "manifest": manifest_path,
            "mode": mode,
            "dry_run": bool(args.dry_run),
            "channels": channels,
            "sampwidth": sampwidth,
            "framerate": framerate,
            "max_rms": round(max_rms, 1),
            "total_duration": round(total_dur, 3),
            "sum_duration": round(sum_duration, 3),
            "cuts": [round(c, 3) for c in cut_times],
            "scenes": scene_reports,
            "notes": notes,
            "warnings": warnings,
        }

        if args.as_json:
            print(json.dumps(summary, indent=2, ensure_ascii=False))
        else:
            print(format_human_report(summary))
        return 0
    except (FileNotFoundError, ValueError, OSError, wave.Error) as exc:
        print("Error: {0}".format(exc), file=sys.stderr)
        return 1


if __name__ == "__main__":
    sys.exit(main())
