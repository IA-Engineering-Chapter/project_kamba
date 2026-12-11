// Comprobaciones estáticas de KANBAN_SPEC.md. Solo lectura, sin dependencias.
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";

const SKILL = "kanban-spec-guard@0.1.1";
const git = (...args) => execFileSync("git", args, { encoding: "utf8" }).trim();
process.chdir(git("rev-parse", "--show-toplevel"));

const read = (file) => (existsSync(file) ? readFileSync(file, "utf8") : "");
const html = read("index.html");
const css = read("styles.css");
const js = read("app.js");
const spec = read("KANBAN_SPEC.md");
const serve = read("tests/serve.js");
const tracked = git("ls-files", "--cached", "--others", "--exclude-standard").split("\n");

const checks = [];
const check = (id, section, failures) =>
  checks.push({ id, seccion: section, estado: failures.length ? "FALLA" : "OK", detalle: failures });

check("estructura", "2", [
  ...["index.html", "styles.css", "app.js", "README.md", "KANBAN_SPEC.md"]
    .filter((file) => !existsSync(file)).map((file) => `falta ${file}`),
  ...tracked.filter((file) => /^(kanban\/|script\.js$)/.test(file)).map((file) => `no permitido: ${file}`)
]);

check("archivos-prohibidos", "2",
  tracked.filter((file) => /(^|\/)(node_modules|test-results|playwright-report)\/|(^|\/)\.env/.test(file)));

let pkg = null;
try { pkg = JSON.parse(read("package.json")); } catch { /* se informa abajo */ }
check("dependencias", "1", pkg === null ? ["package.json ausente o inválido"] : [
  ...Object.keys(pkg.dependencies ?? {}).map((name) => `dependencia de producción: ${name}`),
  ...Object.keys(pkg.devDependencies ?? {}).filter((name) => name !== "@playwright/test")
    .map((name) => `devDependency no permitida: ${name}`),
  ...(pkg.scripts?.build ? ["existe un paso de build"] : [])
]);

check("recursos-externos", "1", [
  ...(html.match(/<(script|link)\b[^>]*\b(src|href)=["'](https?:)?\/\/[^"']*/gi) ?? []),
  ...(css.match(/(@import|url\()\s*["']?(https?:)?\/\/[^"')]*/gi) ?? [])
]);

check("javascript", "4.1 y 7", [
  [/\bvar\s/, "usa var"],
  [/console\.log\s*\(/, "usa console.log"],
  [/\.(inner|outer)HTML\b|insertAdjacentHTML|document\.write/, "inserta HTML sin textContent"]
].filter(([pattern]) => pattern.test(js)).map(([, message]) => message));

const specKey = spec.match(/Clave de `localStorage`: `([^`]+)`/)?.[1];
check("persistencia", "4.6", specKey && js.includes(`STORAGE_KEY = "${specKey}"`)
  ? [] : ["la clave de app.js no coincide con la spec"]);

check("limites-de-campos", "3", [["task-title", 100], ["task-description", 500]]
  .filter(([id, max]) => !new RegExp(`id="${id}"[^>]*maxlength="${max}"`).test(html))
  .map(([id, max]) => `${id} sin maxlength=${max}`));

const columns = [...html.matchAll(/class="column" data-status="([^"]+)"/g)].map((match) => match[1]);
check("columnas", "4.1", columns.join() === "todo,in-progress,done" ? [] : [`orden encontrado: ${columns}`]);

const table = spec.split("### Tarjetas iniciales")[1]?.split("\n## ")[0] ?? "";
const titles = table.split("\n").filter((line) => line.startsWith("|")).slice(2)
  .map((line) => line.split("|")[1].trim());
check("tarjetas-iniciales", "3", titles.length === 0 ? ["no se encontró la tabla en la spec"]
  : titles.filter((title) => !js.includes(`title: "${title}"`)).map((title) => `falta en app.js: ${title}`));

check("movimiento-reducido", "5",
  /prefers-reduced-motion:\s*reduce/.test(css) ? [] : ["falta la media query"]);

const assets = [...html.matchAll(/<(?:script|link)\b[^>]*\b(?:src|href)="([^":]+)"/g)].map((match) => match[1]);
check("servidor-de-pruebas", "2",
  assets.filter((file) => !serve.includes(`"${file}"`)).map((file) => `sin registrar en serve.js: ${file}`));

const failed = checks.some((item) => item.estado === "FALLA");
console.log(JSON.stringify({
  skill: SKILL,
  commit: git("rev-parse", "HEAD"),
  cambiosSinCommit: git("status", "--porcelain") !== "",
  fecha: new Date().toISOString(),
  resultado: failed ? "FALLA" : "OK",
  comprobaciones: checks,
  revisionManual: [
    "validación y errores del formulario (4.3)",
    "cierre del diálogo y retorno del foco (4.3)",
    "anuncios aria-live realmente perceptibles (4.6 y 5)",
    "filtros, contadores y estados vacíos (4.1 y 4.2)",
    "vista móvil y foco visible (5)",
    "cobertura E2E (6)",
    "alcance (8) y actualización conjunta de spec, README y pruebas"
  ]
}, null, 2));
process.exitCode = failed ? 1 : 0;
