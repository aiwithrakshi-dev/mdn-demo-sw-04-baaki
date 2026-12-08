/* Design and developed by https://www.mydesignnexus.in/ | mydesignnexus | WhatsApp: +91 8861 241984 */
import fs from "node:fs/promises";
import path from "node:path";
import { execFileSync, execFile } from "node:child_process";
import { promisify } from "node:util";
const run = promisify(execFile);
const out = "docs/recordings/product-tour";
const raw = "docs/recordings/raw/product-tour";
const source = JSON.parse(
  await fs.readFile(path.join(out, "source-manifest.json"), "utf8")
);
const font = "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf";
const order = [
  "overview",
  "receivables",
  "invoice",
  "customer",
  "sequences",
  "inbox",
  "promises",
  "disputes",
  "calls",
  "portal",
  "payments",
  "reconcile",
  "forecast",
  "reports",
  "imports",
  "settings",
  "finish",
];
const clips = source.clips.sort(
  (a, b) => order.indexOf(a.id) - order.indexOf(b.id)
);
let next = 0;
async function worker() {
  while (next < clips.length) {
    const c = clips[next++];
    console.log("Encoding " + c.title);
    const title = path.resolve(raw, c.id + "-title.txt");
    const caption = path.resolve(raw, c.id + "-caption.txt");
    await fs.writeFile(title, c.title.replace(/[’‘]/g, "'"));
    await fs.writeFile(caption, c.caption.replace(/[’‘]/g, "'"));
    const output = path.resolve(raw, c.id + ".mp4");
    const filter = `pad=1600:1000:0:0:color=0xF7F8F9,drawbox=x=0:y=900:w=7:h=100:color=0x0B6FB8:t=fill,drawtext=fontfile=${font}:textfile=${title}:fontcolor=0x111418:fontsize=26:x=30:y=917,drawtext=fontfile=${font}:textfile=${caption}:fontcolor=0x59606B:fontsize=19:x=30:y=958`;
    await run(
      "ffmpeg",
      [
        "-y",
        "-loglevel",
        "error",
        "-ss",
        String(c.trimStart),
        "-i",
        c.file,
        "-t",
        String(c.duration),
        "-an",
        "-vf",
        filter,
        "-r",
        "25",
        "-c:v",
        "libx264",
        "-preset",
        "veryfast",
        "-crf",
        "21",
        "-pix_fmt",
        "yuv420p",
        "-movflags",
        "+faststart",
        output,
      ],
      { stdio: ["ignore", "inherit", "inherit"] }
    );
    c.encoded = output;
    c.duration = Number(
      execFileSync(
        "ffprobe",
        [
          "-v",
          "error",
          "-show_entries",
          "format=duration",
          "-of",
          "csv=p=0",
          output,
        ],
        { encoding: "utf8" }
      ).trim()
    );
  }
}
await Promise.all([worker(), worker()]);
const list = path.resolve(raw, "concat.txt");
await fs.writeFile(
  list,
  clips.map(c => `file '${c.encoded}'`).join("\n") + "\n"
);
const film = path.join(out, "baaki-product-tour.mp4");
execFileSync("ffmpeg", [
  "-y",
  "-loglevel",
  "error",
  "-f",
  "concat",
  "-safe",
  "0",
  "-i",
  list,
  "-c",
  "copy",
  "-movflags",
  "+faststart",
  film,
]);
let position = 0;
const chapters = clips.map(c => {
  const item = {
    id: c.id,
    title: c.title,
    caption: c.caption,
    start: position,
    duration: c.duration,
    route: c.route,
  };
  position += c.duration;
  return item;
});
function timestamp(n) {
  let ms = Math.round(n * 1000);
  const h = Math.floor(ms / 3600000);
  ms %= 3600000;
  const m = Math.floor(ms / 60000);
  ms %= 60000;
  const s = Math.floor(ms / 1000);
  ms %= 1000;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}.${String(ms).padStart(3, "0")}`;
}
await fs.writeFile(
  path.join(out, "baaki-product-tour.vtt"),
  "WEBVTT\n\n" +
    chapters
      .map(
        (c, i) =>
          `${i + 1}\n${timestamp(c.start)} --> ${timestamp(c.start + c.duration)}\n${c.title}. ${c.caption}\n`
      )
      .join("\n")
);
await fs.writeFile(
  path.join(out, "chapters.json"),
  JSON.stringify(
    {
      duration: position,
      width: 1600,
      height: 1000,
      audio: false,
      captions: "Burned-in title and explanation; optional VTT",
      recordedAt: source.recordedAt,
      chapters,
    },
    null,
    2
  ) + "\n"
);
await fs.writeFile(
  path.join(out, "TRANSCRIPT.md"),
  "# Baaki product walkthrough\n\nActual browser screen recording of the fictional demo workspace. Silent; on-screen chapter headings and explanations are included.\n\n" +
    chapters
      .map(
        c =>
          `## ${timestamp(c.start).slice(3, 8)} — ${c.title}\n\n${c.caption}\n`
      )
      .join("\n")
);
execFileSync("ffmpeg", [
  "-y",
  "-loglevel",
  "error",
  "-ss",
  "2",
  "-i",
  film,
  "-frames:v",
  "1",
  "-q:v",
  "2",
  path.join(out, "baaki-product-tour-poster.jpg"),
]);
console.log("Product tour ready: " + position.toFixed(2) + " seconds");
