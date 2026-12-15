#!/usr/bin/env node
// ooda-pack: packs a project folder for OODA Apps and uploads it to the
// one-time address the OODA import_app_start tool gives.
//
//   node ooda-pack.mjs [folder] --list           show what would be sent
//   node ooda-pack.mjs [folder] --upload <url>   pack and send it
//   add --no-git to ignore git and read .gitignore files directly
//
// No dependencies; Node 18 or newer. In a git repository git decides what
// is part of the project (tracked files plus new files it doesn't ignore);
// elsewhere the folder's .gitignore files do. Either way secrets (.env
// files, keys, credentials), dependencies and build output never leave the
// computer: OODA installs and builds the project itself.

import { readdir, readFile, lstat } from "node:fs/promises";
import { join, resolve, basename } from "node:path";
import { gzipSync } from "node:zlib";
import { execFileSync } from "node:child_process";
import { pathToFileURL } from "node:url";

// The limits OODA applies to an import; checked here so nothing is sent
// that would be refused.
export const LIMITS = { files: 4000, fileBytes: 10 << 20, totalBytes: 100 << 20 };

// Folders and files OODA leaves out of an import anyway: dependencies,
// build output and system clutter.
const GENERATED = new Set(["node_modules", ".git", "dist", ".next", "out", "bun.lockb", "__MACOSX", ".DS_Store"]);

const SECRET_DIRS = new Set([".ssh", ".aws", ".gnupg"]);

function isSecretFile(name) {
  if (name === ".env") return true;
  if (name.startsWith(".env.")) return !/^\.env\.(example|sample|template)$/.test(name);
  if (/\.(pem|key|p12|pfx|jks|keystore)$/i.test(name)) return true;
  if (/^id_(rsa|dsa|ecdsa|ed25519)/.test(name)) return true;
  return [".npmrc", ".pypirc", ".netrc", ".git-credentials"].includes(name);
}

// ---- .gitignore patterns --------------------------------------------------

function globToRegex(glob) {
  let re = "";
  for (let i = 0; i < glob.length; i++) {
    const c = glob[i];
    if (c === "*") {
      if (glob[i + 1] === "*") {
        const before = i === 0 || glob[i - 1] === "/";
        const after = glob[i + 2] === "/" || i + 2 === glob.length;
        if (before && after) {
          if (glob[i + 2] === "/") {
            re += "(?:.*/)?";
            i += 2;
          } else {
            re += ".*";
            i += 1;
          }
          continue;
        }
      }
      re += "[^/]*";
    } else if (c === "?") {
      re += "[^/]";
    } else if (c === "[") {
      const end = glob.indexOf("]", i + 1);
      if (end === -1) {
        re += "\\[";
      } else {
        re += "[" + glob.slice(i + 1, end).replace(/^!/, "^").replace(/\\/g, "\\\\") + "]";
        i = end;
      }
    } else if (c === "\\" && i + 1 < glob.length) {
      re += "\\" + glob[++i];
    } else {
      re += c.replace(/[.+^${}()|]/g, "\\$&");
    }
  }
  return re;
}

function parseRules(lines) {
  const rules = [];
  for (let line of lines) {
    line = line.replace(/(?<!\\)\s+$/, "");
    if (!line || line.startsWith("#")) continue;
    let negate = false;
    if (line.startsWith("!")) {
      negate = true;
      line = line.slice(1);
    } else if (line.startsWith("\\")) {
      line = line.slice(1);
    }
    let dirOnly = false;
    if (line.endsWith("/")) {
      dirOnly = true;
      line = line.slice(0, -1);
    }
    if (!line) continue;
    const anchored = line.includes("/");
    if (line.startsWith("/")) line = line.slice(1);
    const body = globToRegex(line);
    rules.push({ negate, dirOnly, re: new RegExp(anchored ? `^${body}$` : `^(?:.*/)?${body}$`) });
  }
  return rules;
}

function applyRules(rules, rel, isDir, current) {
  let ignored = current;
  for (const rule of rules) {
    if (rule.dirOnly && !isDir) continue;
    if (rule.re.test(rel)) ignored = !rule.negate;
  }
  return ignored;
}

// ignoreMatcher turns .gitignore lines into a test of a path relative to
// that .gitignore's folder: the last matching line decides.
export function ignoreMatcher(lines) {
  const rules = parseRules(lines);
  return (rel, isDir) => applyRules(rules, rel, isDir, false);
}

// ---- collecting the project's files ---------------------------------------

function newTally() {
  return { secrets: 0, secretNames: [], generated: 0, ignored: 0, links: 0 };
}

function leaveOut(rel, name, isDir, left) {
  if (GENERATED.has(name)) {
    left.generated++;
    return true;
  }
  if (isDir ? SECRET_DIRS.has(name) : isSecretFile(name)) {
    left.secrets++;
    left.secretNames.push(rel + (isDir ? "/" : ""));
    return true;
  }
  return false;
}

function inGitRepository(dir) {
  try {
    return execFileSync("git", ["rev-parse", "--is-inside-work-tree"], { cwd: dir, stdio: ["ignore", "pipe", "ignore"] })
      .toString()
      .trim() === "true";
  } catch {
    return false;
  }
}

async function fromGit(dir, left) {
  const out = execFileSync("git", ["ls-files", "-z", "--cached", "--others", "--exclude-standard"], {
    cwd: dir,
    maxBuffer: 256 << 20,
    stdio: ["ignore", "pipe", "ignore"],
  });
  const paths = [...new Set(out.toString("utf8").split("\0").filter(Boolean))];
  const files = [];
  for (const rel of paths) {
    const parts = rel.split("/");
    let skip = false;
    for (let i = 0; i < parts.length && !skip; i++) {
      skip = leaveOut(parts.slice(0, i + 1).join("/"), parts[i], i < parts.length - 1, left);
    }
    if (skip) continue;
    let info;
    try {
      info = await lstat(join(dir, rel));
    } catch {
      continue; // deleted from the folder but still tracked
    }
    if (info.isSymbolicLink()) {
      left.links++;
      continue;
    }
    if (!info.isFile()) continue; // submodules
    files.push({ path: rel, size: info.size, mode: info.mode });
  }
  return files;
}

async function fromFolder(dir, left) {
  const files = [];
  async function walk(relDir, stack) {
    const abs = join(dir, relDir);
    const entries = await readdir(abs, { withFileTypes: true });
    const own = entries.find((e) => e.name === ".gitignore" && e.isFile());
    if (own) {
      const lines = (await readFile(join(abs, ".gitignore"), "utf8")).split(/\r?\n/);
      stack = [...stack, { base: relDir ? relDir + "/" : "", rules: parseRules(lines) }];
    }
    entries.sort((a, b) => (a.name < b.name ? -1 : 1));
    for (const entry of entries) {
      const rel = relDir ? `${relDir}/${entry.name}` : entry.name;
      if (entry.isSymbolicLink()) {
        left.links++;
        continue;
      }
      const isDir = entry.isDirectory();
      if (!isDir && !entry.isFile()) continue;
      if (leaveOut(rel, entry.name, isDir, left)) continue;
      let ignored = false;
      for (const { base, rules } of stack) {
        if (rel.startsWith(base)) ignored = applyRules(rules, rel.slice(base.length), isDir, ignored);
      }
      if (ignored) {
        left.ignored++;
        continue;
      }
      if (isDir) {
        await walk(rel, stack);
      } else {
        const info = await lstat(join(dir, rel));
        files.push({ path: rel, size: info.size, mode: info.mode });
      }
    }
  }
  await walk("", []);
  return files;
}

// collectFiles lists the files of the project in dir that OODA should
// receive, refusing before anything is packed when the project is over
// OODA's limits.
export async function collectFiles(dir, { git = true } = {}) {
  const root = resolve(dir);
  const left = newTally();
  const useGit = git && inGitRepository(root);
  const files = useGit ? await fromGit(root, left) : await fromFolder(root, left);
  files.sort((a, b) => (a.path < b.path ? -1 : a.path > b.path ? 1 : 0));
  let total = 0;
  for (const f of files) {
    if (f.size > LIMITS.fileBytes) {
      throw new Error(`${f.path} is larger than ${LIMITS.fileBytes >> 20} MiB; leave it out of the project (add it to .gitignore) and try again.`);
    }
    total += f.size;
  }
  if (files.length > LIMITS.files) {
    throw new Error(`The project has ${files.length} files; OODA takes up to ${LIMITS.files}.`);
  }
  if (total > LIMITS.totalBytes) {
    throw new Error(`The project is ${mib(total)}; OODA takes up to ${LIMITS.totalBytes >> 20} MiB.`);
  }
  if (files.length === 0) {
    throw new Error("There are no project files to send in this folder.");
  }
  return { files, left, total, source: useGit ? "git" : "folder" };
}

// ---- tar.gz -----------------------------------------------------------------

function octal(value, width) {
  return value.toString(8).padStart(width - 1, "0") + "\0";
}

function header(name, prefix, size, mode, mtime, type) {
  const h = Buffer.alloc(512);
  h.write(name, 0, 100, "utf8");
  h.write(octal(mode, 8), 100, "ascii");
  h.write(octal(0, 8), 108, "ascii");
  h.write(octal(0, 8), 116, "ascii");
  h.write(octal(size, 12), 124, "ascii");
  h.write(octal(mtime, 12), 136, "ascii");
  h.write("        ", 148, "ascii");
  h.write(type, 156, "ascii");
  h.write("ustar\0", 257, "ascii");
  h.write("00", 263, "ascii");
  h.write(prefix, 345, 155, "utf8");
  let sum = 0;
  for (const byte of h) sum += byte;
  h.write(sum.toString(8).padStart(6, "0") + "\0 ", 148, "ascii");
  return h;
}

function pad(size) {
  const rest = size % 512;
  return rest ? Buffer.alloc(512 - rest) : Buffer.alloc(0);
}

function splitName(path) {
  if (Buffer.byteLength(path) <= 100) return ["", path];
  for (let i = path.indexOf("/"); i !== -1; i = path.indexOf("/", i + 1)) {
    const prefix = path.slice(0, i);
    const name = path.slice(i + 1);
    if (Buffer.byteLength(prefix) <= 155 && Buffer.byteLength(name) <= 100) return [prefix, name];
  }
  return null;
}

function paxRecord(key, value) {
  const body = ` ${key}=${value}\n`;
  let length = Buffer.byteLength(body) + 1;
  while (String(length).length + Buffer.byteLength(body) !== length) length++;
  return Buffer.from(`${length}${body}`, "utf8");
}

// packTarGz reads the files and returns them as a gzip-compressed tar.
export async function packTarGz(dir, files) {
  const root = resolve(dir);
  const now = Math.floor(Date.now() / 1000);
  const parts = [];
  for (const f of files) {
    const content = await readFile(join(root, f.path));
    const mode = f.mode & 0o111 ? 0o755 : 0o644;
    let split = splitName(f.path);
    if (!split) {
      const pax = paxRecord("path", f.path);
      parts.push(header("PaxHeader", "", pax.length, 0o644, now, "x"), pax, pad(pax.length));
      split = ["", f.path.slice(-100)];
    }
    parts.push(header(split[1], split[0], content.length, mode, now, "0"), content, pad(content.length));
  }
  parts.push(Buffer.alloc(1024));
  return gzipSync(Buffer.concat(parts), { level: 6 });
}

// readTar lists a tar's regular files; the tests use it to check packTarGz.
export function readTar(buf) {
  const out = [];
  let pending = null;
  for (let at = 0; at + 512 <= buf.length; ) {
    const h = buf.subarray(at, at + 512);
    if (h.every((b) => b === 0)) break;
    const field = (start, len) => h.subarray(start, start + len).toString("utf8").replace(/\0.*$/s, "");
    const size = parseInt(field(124, 12).trim() || "0", 8);
    const type = field(156, 1) || "0";
    const body = buf.subarray(at + 512, at + 512 + size);
    at += 512 + Math.ceil(size / 512) * 512;
    if (type === "x") {
      const m = /\d+ path=(.*)\n/.exec(body.toString("utf8"));
      pending = m ? m[1] : null;
      continue;
    }
    const prefix = field(345, 155);
    const name = pending || (prefix ? `${prefix}/${field(0, 100)}` : field(0, 100));
    pending = null;
    if (type === "0") out.push({ path: name, content: Buffer.from(body) });
  }
  return out;
}

// ---- upload -----------------------------------------------------------------

const UPLOAD_PATH = /^\/v1\/vibe\/import-uploads\/vui_[A-Za-z0-9_-]{20,}$/;

// checkUploadAddress makes sure the project only ever goes to an OODA
// one-time upload address.
export function checkUploadAddress(raw) {
  let url;
  try {
    url = new URL(raw);
  } catch {
    url = null;
  }
  const local = url && (url.hostname === "localhost" || url.hostname.endsWith(".localhost") || url.hostname === "127.0.0.1" || url.hostname === "[::1]");
  if (!url || !(url.protocol === "https:" || (url.protocol === "http:" && local)) || !UPLOAD_PATH.test(url.pathname) || url.search || url.username) {
    throw new Error("That is not an OODA upload address. Call import_app_start again and use the upload_url it returns.");
  }
  return url.toString();
}

// upload sends the archive to the upload address and returns the import
// OODA reports.
export async function upload(url, body) {
  let res;
  try {
    res = await fetch(url, { method: "PUT", headers: { "Content-Type": "application/gzip" }, body });
  } catch (err) {
    throw new Error(`Couldn't reach OODA to upload the project: ${err.cause?.code || err.message}`);
  }
  const text = await res.text();
  let answer = null;
  try {
    answer = JSON.parse(text);
  } catch {
    answer = null;
  }
  if (!res.ok || answer?.error) {
    throw new Error(answer?.error || `The upload was refused (HTTP ${res.status}).`);
  }
  return answer?.data ?? {};
}

// ---- command line -----------------------------------------------------------

function mib(bytes) {
  if (bytes < 1024) return `${bytes} bytes`;
  if (bytes < 1 << 20) return `${(bytes / 1024).toFixed(1)} KiB`;
  return `${(bytes / (1 << 20)).toFixed(1)} MiB`;
}

function plural(n, word) {
  return `${n} ${word}${n === 1 ? "" : "s"}`;
}

function describe({ files, left, total, source }) {
  const lines = [`${plural(files.length, "file")}, ${mib(total)} (chosen by ${source === "git" ? "git" : "the folder's .gitignore files"}):`];
  if (files.length <= 80) {
    for (const f of files) lines.push(`  ${f.path}`);
  } else {
    const top = new Map();
    for (const f of files) {
      const key = f.path.includes("/") ? f.path.slice(0, f.path.indexOf("/") + 1) : f.path;
      top.set(key, (top.get(key) || 0) + 1);
    }
    for (const [key, n] of top) lines.push(key.endsWith("/") ? `  ${key} (${plural(n, "file")})` : `  ${key}`);
  }
  const out = [];
  if (left.secrets) out.push(`${plural(left.secrets, "secret file")} (${left.secretNames.slice(0, 8).join(", ")}${left.secretNames.length > 8 ? ", …" : ""})`);
  if (left.generated) out.push(`${left.generated} dependency, build or system ${left.generated === 1 ? "entry" : "entries"}`);
  if (left.ignored) out.push(`${left.ignored} ignored by .gitignore`);
  if (left.links) out.push(plural(left.links, "link"));
  if (out.length) lines.push(`Left out: ${out.join("; ")}.`);
  return lines.join("\n");
}

async function main(argv) {
  const args = { dir: ".", list: false, upload: "", git: true };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--list") args.list = true;
    else if (a === "--no-git") args.git = false;
    else if (a === "--upload") args.upload = argv[++i] || "";
    else if (a === "--help" || a === "-h") {
      console.log("Usage: node ooda-pack.mjs [folder] (--list | --upload <upload_url>) [--no-git]");
      return 0;
    } else if (a.startsWith("--")) throw new Error(`Unknown option ${a}.`);
    else args.dir = a;
  }
  if (typeof fetch !== "function") throw new Error("ooda-pack needs Node 18 or newer.");
  if (!args.list && !args.upload) throw new Error("Say --list to see what would be sent, or --upload <upload_url> to send it.");
  const target = args.upload ? checkUploadAddress(args.upload) : "";
  const project = await collectFiles(args.dir, { git: args.git });
  console.log(describe(project));
  if (!target) return 0;
  const archive = await packTarGz(args.dir, project.files);
  console.log(`Uploading ${mib(archive.length)} to OODA…`);
  const answer = await upload(target, archive);
  console.log(`Uploaded: ${answer.files ?? project.files.length} files. ${answer.message || "Now call import_app_finish."}`);
  if (answer.import_id) console.log(`import_id: ${answer.import_id}`);
  return 0;
}

if (import.meta.url === pathToFileURL(process.argv[1] || "").href || basename(process.argv[1] || "") === "ooda-pack.mjs") {
  main(process.argv.slice(2)).then(
    (code) => process.exit(code),
    (err) => {
      console.error(`ooda-pack: ${err.message}`);
      process.exit(1);
    },
  );
}
