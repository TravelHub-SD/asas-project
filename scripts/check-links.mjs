/**
 * يزحف على ناتج البناء ويتأكد أن كل رابط داخلي له صفحة مولَّدة.
 *
 * السبب: الموقع ثابت بالكامل، فأي رابط إلى مسار لم يُولَّد يعطي 404 صامتًا
 * — لا يظهر في البناء ولا في فحص الأنواع، ولا يُكتشف إلا بزيارة الصفحة.
 * المواد تختلف بين المدن، فمن السهل أن يبني مكانٌ ما رابطًا لمادة لا
 * تعرضها المدينة.
 *
 * التشغيل: npm run build ثم npm run check-links
 */
import { readdirSync, readFileSync, existsSync } from "node:fs";
import { join, relative, sep } from "node:path";

const APP_DIR = join(process.cwd(), ".next", "server", "app");

if (!existsSync(APP_DIR)) {
  console.error("لم يُعثر على ناتج البناء. شغّل npm run build أولًا.");
  process.exit(1);
}

/** كل ملفات HTML المولَّدة. */
function htmlFiles(dir) {
  const out = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) out.push(...htmlFiles(full));
    else if (entry.name.endsWith(".html")) out.push(full);
  }
  return out;
}

/** مسار الصفحة كما يراه الزائر: /makkah/english */
function routeOf(file) {
  const rel = relative(APP_DIR, file).replace(/\.html$/, "").split(sep).join("/");
  return rel === "index" ? "/" : `/${rel}`;
}

const files = htmlFiles(APP_DIR);
const routes = new Set(files.map(routeOf));

// مسارات ليست صفحات HTML لكنها أهداف روابط مشروعة.
for (const extra of ["/sitemap.xml", "/robots.txt", "/icon.png", "/og.png"]) {
  routes.add(extra);
}

const broken = new Map(); // الهدف المكسور → مجموعة الصفحات التي تشير إليه
let checked = 0;

for (const file of files) {
  const from = routeOf(file);
  const html = readFileSync(file, "utf8");
  for (const m of html.matchAll(/href="([^"]+)"/g)) {
    const raw = m[1];
    // الروابط الداخلية فقط: تبدأ بشرطة واحدة ولا تكون //
    if (!raw.startsWith("/") || raw.startsWith("//")) continue;
    const target = raw.split("#")[0].split("?")[0].replace(/\/$/, "") || "/";
    if (target.startsWith("/_next")) continue;
    checked++;
    if (!routes.has(target)) {
      if (!broken.has(target)) broken.set(target, new Set());
      broken.get(target).add(from);
    }
  }
}

console.log(`صفحات مفحوصة: ${files.length}`);
console.log(`روابط داخلية مفحوصة: ${checked}`);
console.log(`أهداف فريدة مكسورة: ${broken.size}`);

if (broken.size > 0) {
  console.log("");
  for (const [target, sources] of [...broken].sort()) {
    const list = [...sources].sort();
    const shown = list.slice(0, 5).join("، ");
    const more = list.length > 5 ? ` (+${list.length - 5})` : "";
    console.log(`  ✗ ${target}\n      مصدره: ${shown}${more}`);
  }
  console.log("");
  console.error("فشل: توجد روابط داخلية مكسورة.");
  process.exit(1);
}

console.log("✓ لا روابط مكسورة.");
