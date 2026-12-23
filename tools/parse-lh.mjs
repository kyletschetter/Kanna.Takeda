// Read a Lighthouse JSON report that may have leading noise; print the budget numbers.
import { readFileSync } from "node:fs";
const buf = readFileSync(process.argv[2] ?? "lh-stdout.json");
// PowerShell 5.1 redirects write UTF-16LE with a BOM; detect and decode accordingly.
let raw;
if (buf[0] === 0xff && buf[1] === 0xfe) raw = buf.toString("utf16le").replace(/^\uFEFF/, "");
else if (buf[0] === 0xef && buf[1] === 0xbb) raw = buf.toString("utf8").replace(/^\uFEFF/, "");
else if (buf[1] === 0) raw = buf.toString("utf16le").replace(/^\uFEFF/, "");
else raw = buf.toString("utf8");
let report = null;
let firstErr = null;
for (let i = raw.indexOf("{"); i >= 0 && !report; i = raw.indexOf("{", i + 1)) {
  try {
    report = JSON.parse(raw.slice(i));
  } catch (e) {
    if (!firstErr) firstErr = e.message;
  }
}
if (!report) console.log("parse error at first brace:", firstErr);
if (!report) throw new Error("no JSON object found in " + process.argv[2]);
const a = report.audits;
const n = (k) => Math.round(a[k].numericValue);
console.log(
  "perf score:", report.categories.performance.score,
  "| LCP ms:", n("largest-contentful-paint"),
  "| CLS:", a["cumulative-layout-shift"].numericValue,
  "| TBT ms:", n("total-blocking-time"),
  "| FCP ms:", n("first-contentful-paint"),
  "| TTFB ms:", n("server-response-time"),
);