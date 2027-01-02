/**
 * 命途对决 — Host 半体
 *
 * 页面：/astral-duel/
 *  API：/astral-duel/api/status
 *       /astral-duel/api/submit   （管理员令牌；校验后提交并推送 cards.json）
 *       /astral-duel/api/parse    （把中文效果描述编译为引擎动作；公开、按 IP 限流）
 *
 * 不 import 任何 @deepseek-ai/* 包；只通过 ctx.webServer 与可选的 ctx.get("llm") 访问宿主能力。
 */
import { readFile, writeFile, rename, mkdir, unlink } from "node:fs/promises";
import vm from "node:vm";
import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join, resolve } from "node:path";
import { homedir, tmpdir } from "node:os";
import { randomBytes, createHash, timingSafeEqual } from "node:crypto";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import {
  buildParseSystemPrompt,
  buildParseUserPrompt,
  extractJson,
  normalizeParseResult,
  parseSystemAllowed,
} from "./parse.js";

export const name = "@dsh-external/dsh-astral-duel";
export const inject = ["webServer"];

const SERVER_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const DSH_HOME = process.env.DSH_HOME || join(homedir(), ".dsh");
const ADMIN_TOKEN_FILE = process.env.ASTRAL_DUEL_ADMIN_TOKEN_FILE || join(DSH_HOME, "astral-duel-admin-token.txt");
const PUBLIC_URL = process.env.ASTRAL_DUEL_PUBLIC_URL || "https://123.56.96.19:8080/astral-duel/";
const PREFIX = "/astral-duel";
const API_PREFIX = PREFIX + "/api";
const BRANCH = process.env.ASTRAL_DUEL_BRANCH || "main";
const MAX_BODY = 4 * 1024 * 1024;
const MAX_FAILS = 5;
const FAIL_WINDOW = 5 * 60 * 1000;
const DEFAULT_PROVIDER = "deepseek-official";
const DEFAULT_MODEL = "deepseek-flash";
const MAX_PARSE_BODY = 32 * 1024;
const MAX_PARSE_TEXT = 600;
const PARSE_LIMIT = 20;
const PARSE_WINDOW = 10 * 60 * 1000;
const PARSE_TIMEOUT = 45000;
const MAX_PARSE_ACTIVE = 2;
const PARSE_CORS_HEADERS = {
  "access-control-allow-origin": "*",
  "access-control-allow-methods": "POST, OPTIONS",
  "access-control-allow-headers": "content-type",
  "access-control-max-age": "600",
};
const execFileAsync = promisify(execFile);

function findSiteDir() {
  const candidates = [
    process.env.ASTRAL_DUEL_DIR,
    resolve(SERVER_ROOT, ".."),
    join(process.env.HOME || homedir(), "1", "astral-duel"),
    "/root/1/astral-duel",
  ].filter(Boolean);
  for (const dir of candidates) {
    try {
      if (existsSync(join(dir, "cards.json")) && existsSync(join(dir, "index.html"))) return resolve(dir);
    } catch {
      // ignore candidate
    }
  }
  return resolve(SERVER_ROOT, "..");
}

const SITE_DIR = findSiteDir();
const CARDS_FILE = join(SITE_DIR, "cards.json");
const VALIDATOR = join(SITE_DIR, "tools", "validate.cjs");

const STATIC_TYPES = new Map([
  ["index.html", "text/html; charset=utf-8"],
  ["cards.js", "text/javascript; charset=utf-8"],
  ["cards.json", "application/json; charset=utf-8"],
  ["rules.js", "text/javascript; charset=utf-8"],
  ["model.js", "text/javascript; charset=utf-8"],
  ["engine.js", "text/javascript; charset=utf-8"],
  ["portraits.js", "text/javascript; charset=utf-8"],
  ["ui.js", "text/javascript; charset=utf-8"],
  ["balance.js", "text/javascript; charset=utf-8"],
  ["game.css", "text/css; charset=utf-8"],
]);
const IMAGE_TYPES = {
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
  ".svg": "image/svg+xml",
};

function readJson(req, limit) {
  return new Promise((resolvePromise, reject) => {
    let size = 0;
    const chunks = [];
    req.on("data", (chunk) => {
      size += chunk.length;
      if (size > limit) {
        reject(new Error("payload too large"));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on("end", () => {
      try {
        resolvePromise(JSON.parse(Buffer.concat(chunks).toString("utf8") || "{}"));
      } catch {
        reject(new Error("invalid JSON"));
      }
    });
    req.on("error", reject);
  });
}

function sendJson(res, status, value, extraHeaders = {}) {
  const body = JSON.stringify(value);
  res.writeHead(status, {
    "content-type": "application/json; charset=utf-8",
    "cache-control": "no-store",
    "x-content-type-options": "nosniff",
    ...extraHeaders,
  });
  res.end(body);
}

function sendText(res, status, body) {
  res.writeHead(status, {
    "content-type": "text/plain; charset=utf-8",
    "cache-control": "no-store",
    "x-content-type-options": "nosniff",
  });
  res.end(body);
}

function normalizeIp(value) {
  let ip = String(value || "").trim();
  if (!ip) return "unknown";
  if (ip.startsWith("::ffff:")) ip = ip.slice(7);
  if (ip.startsWith("[") && ip.includes("]")) ip = ip.slice(1, ip.indexOf("]"));
  const zone = ip.indexOf("%");
  if (zone >= 0) ip = ip.slice(0, zone);
  return ip;
}

function clientIp(req) {
  const real = req.headers["x-real-ip"];
  if (real) return normalizeIp(Array.isArray(real) ? real[0] : String(real).split(",")[0]);
  const forwarded = req.headers["x-forwarded-for"];
  if (forwarded) return normalizeIp((Array.isArray(forwarded) ? forwarded[0] : String(forwarded)).split(",")[0]);
  return normalizeIp(req.socket?.remoteAddress);
}

function hashSecret(value) {
  return createHash("sha256").update(String(value ?? "")).digest();
}

function secretEqual(a, b) {
  return timingSafeEqual(hashSecret(a), hashSecret(b));
}

async function ensureAdminToken() {
  if (process.env.ASTRAL_DUEL_ADMIN_TOKEN) return process.env.ASTRAL_DUEL_ADMIN_TOKEN;
  try {
    const existing = (await readFile(ADMIN_TOKEN_FILE, "utf8")).trim();
    if (existing) return existing;
  } catch (error) {
    if (error?.code !== "ENOENT") throw error;
  }
  const token = randomBytes(24).toString("base64url");
  await mkdir(dirname(ADMIN_TOKEN_FILE), { recursive: true });
  try {
    await writeFile(ADMIN_TOKEN_FILE, `${token}\n`, { encoding: "utf8", mode: 0o600, flag: "wx" });
    return token;
  } catch (error) {
    if (error?.code === "EEXIST") {
      const existing = (await readFile(ADMIN_TOKEN_FILE, "utf8")).trim();
      if (existing) return existing;
    }
    throw error;
  }
}

function gitEnv() {
  return {
    ...process.env,
    GIT_TERMINAL_PROMPT: "0",
    GIT_SSH_COMMAND: process.env.ASTRAL_DUEL_GIT_SSH_COMMAND || "ssh -i /root/.ssh/id_docflow -o IdentitiesOnly=yes -o BatchMode=yes",
  };
}

async function git(args, options = {}) {
  const { stdout } = await execFileAsync("git", ["-C", SITE_DIR, ...args], {
    env: gitEnv(),
    timeout: options.timeout || 60000,
    maxBuffer: 16 * 1024 * 1024,
  });
  return stdout.trim();
}

async function gitHead() {
  return git(["rev-parse", "HEAD"]);
}

function safeStatic(pathname) {
  let rel;
  if (pathname === PREFIX || pathname === PREFIX + "/") rel = "index.html";
  else if (pathname.startsWith(PREFIX + "/")) {
    try {
      rel = decodeURIComponent(pathname.slice(PREFIX.length + 1));
    } catch {
      return null;
    }
  } else return null;
  if (!rel || rel.includes("\0") || rel.startsWith("/") || rel.includes("..")) return null;
  if (STATIC_TYPES.has(rel)) return { rel, type: STATIC_TYPES.get(rel) };
  if (rel.startsWith("assets/")) {
    const match = /^assets\/[A-Za-z0-9_.-]+\.(jpg|jpeg|png|webp|svg)$/i.exec(rel);
    if (match) return { rel, type: IMAGE_TYPES[("." + match[1]).toLowerCase()] || "application/octet-stream" };
  }
  return null;
}

async function loadForgeRuntime() {
  const context = vm.createContext({ console });
  const rules = await readFile(join(SITE_DIR, "rules.js"), "utf8");
  const model = await readFile(join(SITE_DIR, "model.js"), "utf8");
  vm.runInContext(rules, context, { filename: "rules.js" });
  vm.runInContext(model, context, { filename: "model.js" });
  const forge = context.Forge;
  if (
    !forge ||
    typeof forge.allowed !== "function" ||
    typeof forge.validateCard !== "function" ||
    typeof forge.validateCustomRow !== "function" ||
    typeof forge.customProgramUsesTarget !== "function" ||
    !Array.isArray(forge.targetList) ||
    !Array.isArray(forge.minionOnly) ||
    typeof forge.playMode !== "function"
  ) {
    throw new Error("model.js 未导出 AI 解析所需的校验信息");
  }
  let derivatives=[];
  try{
    const cards=JSON.parse((await readFile(CARDS_FILE,"utf8")).replace(/^\uFEFF/,""));
    if(Array.isArray(cards))derivatives=cards.filter(c=>c&&c.type==="衍生物"&&!c.deleted);
  }catch{
    derivatives=[];
  }
  if(context.DB)context.DB.derivatives=derivatives;
  const baseTokens=Array.isArray(context.DB?.tokens) ? context.DB.tokens : [];
  return { forge, tokens: [...baseTokens, ...derivatives] };
}

function cleanMessage(value) {
  const text = String(value || "").replace(/[\r\n\t]+/g, " ").trim().slice(0, 120);
  return text || "编辑卡牌";
}

export function apply(ctx) {
  let chain = Promise.resolve();
  const authFailures = new Map();
  const parseBuckets = new Map();
  let parseActive = 0;

  function selectionOf() {
    try {
      const svc = ctx.get("agentDefaultModel");
      const sel = svc && typeof svc.currentSelection === "function" ? svc.currentSelection() : null;
      if (sel && sel.provider && sel.model) return sel;
    } catch {
      // Optional service: fall back to the default parse model.
    }
    return null;
  }

  function consumeParseQuota(ip) {
    const now = Date.now();
    const bucket = parseBuckets.get(ip);
    if (!bucket || now >= bucket.resetAt) {
      parseBuckets.set(ip, { count: 1, resetAt: now + PARSE_WINDOW });
      return true;
    }
    if (bucket.count >= PARSE_LIMIT) return false;
    bucket.count += 1;
    return true;
  }

  async function askParseModel(system, user) {
    let llm = ctx.get("llm");
    for (let attempt = 0; (!llm || typeof llm.stream !== "function") && attempt < 3; attempt++) {
      await new Promise((resolve) => setTimeout(resolve, 400));
      llm = ctx.get("llm");
    }
    if (!llm || typeof llm.stream !== "function") {
      const error = new Error("宿主大模型服务不可用。");
      error.status = 503;
      throw error;
    }
    const selection = selectionOf();
    const provider = selection?.provider || DEFAULT_PROVIDER;
    const model = selection?.model || DEFAULT_MODEL;
    const candidates = [
      { provider, model, reasoningEffort: "low" },
      { provider, model },
    ];
    if (provider !== DEFAULT_PROVIDER || model !== DEFAULT_MODEL) {
      candidates.push({ provider: DEFAULT_PROVIDER, model: DEFAULT_MODEL });
    }
    let lastError;
    for (const candidate of candidates) {
      try {
        let text = "";
        let finish = "";
        const options = {
          ...candidate,
          system,
          messages: [{ role: "user", content: [{ type: "text", text: user }] }],
          maxTokens: 2400,
          temperature: 0,
          signal: AbortSignal.timeout(PARSE_TIMEOUT),
        };
        for await (const chunk of llm.stream(options)) {
          if (chunk?.type === "text-delta" && chunk.text) text += chunk.text;
          if (chunk?.type === "finish" && chunk.reason) {
            finish = chunk.reason.kind || "";
            if (chunk.reason.kind === "error") {
              throw new Error(chunk.reason?.failure?.message || "模型返回错误");
            }
            if (chunk.reason.kind === "aborted") throw new Error("模型调用被取消");
          }
        }
        if (String(text || "").trim()) {
          return { text, finish, provider: candidate.provider, model: candidate.model };
        }
        lastError = new Error(`模型没有返回文本（finish=${finish || "unknown"}）`);
      } catch (error) {
        lastError = error;
      }
    }
    throw lastError || new Error("模型调用失败");
  }

  async function parseEffects(req, res) {
    const headers = PARSE_CORS_HEADERS;
    const ip = clientIp(req);
    let body;
    try {
      body = await readJson(req, MAX_PARSE_BODY);
    } catch (error) {
      sendJson(res, 400, { ok: false, error: error.message === "payload too large" ? "请求内容过大。" : "请求内容不是合法 JSON。" }, headers);
      return;
    }
    const text = String(body?.text ?? "").replace(/\r\n?/g, "\n").trim();
    if (!text) {
      sendJson(res, 400, { ok: false, error: "请先输入效果文字。" }, headers);
      return;
    }
    if (text.length > MAX_PARSE_TEXT) {
      sendJson(res, 400, { ok: false, error: `效果文字不能超过 ${MAX_PARSE_TEXT} 字。` }, headers);
      return;
    }
    const card = body?.card;
    if (!card || typeof card !== "object" || Array.isArray(card)) {
      sendJson(res, 400, { ok: false, error: "缺少当前卡牌信息。" }, headers);
      return;
    }
    if (!["随从", "法术", "祝福", "衍生物"].includes(card.type)) {
      sendJson(res, 400, { ok: false, error: "卡牌类型无效。" }, headers);
      return;
    }
    if (parseActive >= MAX_PARSE_ACTIVE) {
      sendJson(res, 429, { ok: false, error: "AI 解析服务正忙，请稍后再试。" }, headers);
      return;
    }
    if (!consumeParseQuota(ip)) {
      sendJson(res, 429, { ok: false, error: "AI 解析请求过多，请稍后再试。" }, headers);
      return;
    }
    parseActive += 1;
    try {
      const { forge, tokens } = await loadForgeRuntime();
      const cardContext = { ...card, target: typeof card.target === "string" ? card.target : "" };
      const allowed = parseSystemAllowed(forge, cardContext);
      const system = buildParseSystemPrompt({ forge, tokens, card: cardContext, allowed });
      const user = buildParseUserPrompt(text);
      let modelResult;
      try {
        modelResult = await askParseModel(system, user);
      } catch (error) {
        ctx.logger?.warn?.(`[dsh-astral-duel] ai parse model failed: ${String(error?.message || error)}`);
        if (error?.status === 503) {
          sendJson(res, 503, { ok: false, error: "AI 解析服务不可用。" }, headers);
        } else if (/abort|timeout|timed out/i.test(String(error?.message || error))) {
          sendJson(res, 504, { ok: false, error: "AI 解析超时，请稍后再试。" }, headers);
        } else {
          sendJson(res, 502, { ok: false, error: "AI 解析失败，请稍后再试。" }, headers);
        }
        return;
      }
      let raw;
      try {
        raw = extractJson(modelResult.text);
      } catch {
        sendJson(res, 502, { ok: false, error: "AI 返回的内容不是合法 JSON，请重试。" }, headers);
        return;
      }
      let result;
      try {
        result = normalizeParseResult(raw, { forge, tokens, card: cardContext });
      } catch (error) {
        sendJson(res, error?.status || 422, { ok: false, error: String(error?.message || error) }, headers);
        return;
      }
      sendJson(
        res,
        200,
        {
          ok: true,
          ...result,
          provider: modelResult.provider,
          model: modelResult.model,
        },
        headers,
      );
    } catch (error) {
      ctx.logger?.warn?.(`[dsh-astral-duel] ai parse failed: ${String(error?.message || error)}`);
      sendJson(res, 500, { ok: false, error: "AI 解析失败，请稍后再试。" }, headers);
    } finally {
      parseActive -= 1;
    }
  }

  async function exclusive(fn) {
    const previous = chain;
    let release;
    chain = new Promise((done) => {
      release = done;
    });
    await previous;
    try {
      return await fn();
    } finally {
      release();
    }
  }

  function authBlocked(ip) {
    const record = authFailures.get(ip);
    if (!record) return false;
    if (Date.now() >= record.until) {
      authFailures.delete(ip);
      return false;
    }
    return record.count >= MAX_FAILS;
  }

  function noteFailure(ip) {
    const now = Date.now();
    const record = authFailures.get(ip);
    if (!record || now >= record.until) {
      authFailures.set(ip, { count: 1, until: now + FAIL_WINDOW });
      return;
    }
    record.count += 1;
  }

  function clearFailures(ip) {
    authFailures.delete(ip);
  }

  async function requireToken(req, body, ip) {
    if (authBlocked(ip)) return { error: "尝试次数过多，请稍后再试。", status: 429 };
    const token = String(req.headers["x-astral-token"] || body?.token || "").trim();
    if (!token) {
      noteFailure(ip);
      return { error: "需要管理员令牌。", status: 401 };
    }
    const expected = await ensureAdminToken();
    if (!secretEqual(token, expected)) {
      noteFailure(ip);
      return { error: "管理员令牌不正确。", status: 401 };
    }
    clearFailures(ip);
    return { ok: true };
  }

  async function submit(req, res) {
    const ip = clientIp(req);
    if (authBlocked(ip)) {
      sendJson(res, 429, { ok: false, error: "尝试次数过多，请稍后再试。" });
      return;
    }
    let body;
    try {
      body = await readJson(req, MAX_BODY);
    } catch (error) {
      sendJson(res, 400, { ok: false, error: error.message === "payload too large" ? "提交内容过大。" : "提交内容不是合法 JSON。" });
      return;
    }
    try {
      const auth = await requireToken(req, body, ip);
      if (!auth.ok) {
        sendJson(res, auth.status, { ok: false, error: auth.error });
        return;
      }
      await exclusive(async () => {
        if (!Array.isArray(body.cards)) {
          sendJson(res, 400, { ok: false, error: "cards 必须是完整牌库数组。" });
          return;
        }
        if (typeof body.baseRevision !== "string" || !body.baseRevision) {
          sendJson(res, 400, { ok: false, error: "缺少页面版本号，请刷新页面后重试。" });
          return;
        }
        const head = await gitHead();
        if (body.baseRevision !== head) {
          sendJson(res, 409, { ok: false, error: "页面已过期：服务端牌库已更新，请刷新页面后重试。" });
          return;
        }
        const status = await git(["status", "--porcelain"]);
        if (status) {
          sendJson(res, 409, { ok: false, error: "服务器仓库有未提交改动，暂时不能提交。" });
          return;
        }
        await git(["fetch", "origin", BRANCH], { timeout: 90000 });
        const remoteHead = await git(["rev-parse", `origin/${BRANCH}`]);
        if (head !== remoteHead) {
          sendJson(res, 409, { ok: false, error: "服务器仓库与远端不同步，请先在服务器处理后再试。" });
          return;
        }
        const currentText = await readFile(CARDS_FILE, "utf8");
        const base = JSON.parse(currentText.replace(/^\uFEFF/, ""));
        const temp = join(tmpdir(), `astral-duel-${process.pid}-${randomBytes(6).toString("hex")}.json`);
        try {
          await writeFile(temp, JSON.stringify(body.cards), "utf8");
          try {
            const { stdout } = await execFileAsync(process.execPath, [VALIDATOR, temp], {
              cwd: SITE_DIR,
              timeout: 30000,
              maxBuffer: 8 * 1024 * 1024,
              env: process.env,
            });
            JSON.parse(stdout.trim());
          } catch (error) {
            let detail = "";
            try {
              const parsed = JSON.parse(String(error.stderr || "").trim());
              detail = parsed.error || "";
            } catch {
              detail = String(error.stderr || error.message || "").trim().slice(0, 600);
            }
            sendJson(res, 422, { ok: false, error: "牌库校验未通过：" + (detail || "未知错误") });
            return;
          }
        } finally {
          await unlink(temp).catch(() => {});
        }
        const changed = body.cards.filter((card, index) => JSON.stringify(card) !== JSON.stringify(base[index])).length;
        if (!changed) {
          sendJson(res, 400, { ok: false, error: "没有改动，无需提交。" });
          return;
        }
        if (body.dryRun) {
          sendJson(res, 200, { ok: true, dryRun: true, changed, revision: head });
          return;
        }
        const message = cleanMessage(body.message) || `编辑卡牌：${changed} 张`;
        const tmpCards = join(SITE_DIR, `.cards.${process.pid}.${randomBytes(4).toString("hex")}.tmp`);
        let wrote = false;
        let pushed = false;
        try {
          await writeFile(tmpCards, JSON.stringify(body.cards, null, 2) + "\n", "utf8");
          await rename(tmpCards, CARDS_FILE);
          wrote = true;
          await git(["add", "--", "cards.json"]);
          await git(["commit", "-m", message]);
          await git(["push", "origin", BRANCH], { timeout: 120000 });
          pushed = true;
          const nextHead = await gitHead();
          ctx.logger?.info?.(`[dsh-astral-duel] cards pushed ${nextHead.slice(0, 10)} (${changed})`);
          sendJson(res, 200, { ok: true, commit: nextHead, changed, revision: nextHead });
        } catch (error) {
          await unlink(tmpCards).catch(() => {});
          if (wrote && !pushed) await git(["reset", "--hard", head]).catch(() => {});
          const text = String(error?.message || error);
          if (/push|remote|rejected|fetch|ssh|permission/i.test(text)) {
            sendJson(res, 502, { ok: false, error: "推送到 GitHub 失败，已回滚本地牌库。请稍后重试。" });
          } else {
            sendJson(res, 500, { ok: false, error: "提交失败：" + text.slice(0, 400) });
          }
        }
      });
    } catch (error) {
      ctx.logger?.warn?.(`[dsh-astral-duel] submit failed: ${String(error?.message || error)}`);
      if (!res.headersSent) sendJson(res, 500, { ok: false, error: "提交失败，请稍后重试。" });
      else res.end();
    }
  }

  async function handle(req, res) {
    const url = new URL(req.url || "/", "http://localhost");
    const pathname = url.pathname;

    if (pathname === API_PREFIX + "/status") {
      try {
        const cards = JSON.parse((await readFile(CARDS_FILE, "utf8")).replace(/^\uFEFF/, ""));
        const head = await gitHead();
        sendJson(res, 200, {
          ok: true,
          cards: cards.length,
          revision: head,
          branch: await git(["rev-parse", "--abbrev-ref", "HEAD"]),
          publicUrl: PUBLIC_URL,
          aiParse: Boolean(ctx.get("llm")),
          model: selectionOf()?.model || DEFAULT_MODEL,
        });
      } catch (error) {
        sendJson(res, 500, { ok: false, error: "读取服务状态失败。" });
      }
      return;
    }

    if (pathname === API_PREFIX + "/submit") {
      if (req.method !== "POST") {
        sendJson(res, 405, { ok: false, error: "只支持 POST。" });
        return;
      }
      await submit(req, res);
      return;
    }

    if (pathname === API_PREFIX + "/parse") {
      if (req.method === "OPTIONS") {
        res.writeHead(204, PARSE_CORS_HEADERS);
        res.end();
        return;
      }
      if (req.method !== "POST") {
        sendJson(res, 405, { ok: false, error: "只支持 POST。" }, PARSE_CORS_HEADERS);
        return;
      }
      await parseEffects(req, res);
      return;
    }

    if (pathname.startsWith(API_PREFIX + "/")) {
      sendJson(res, 404, { ok: false, error: "API not found" });
      return;
    }

    if (req.method !== "GET" && req.method !== "HEAD") {
      sendText(res, 405, "method not allowed\n");
      return;
    }

    const entry = safeStatic(pathname);
    if (!entry) {
      sendText(res, 404, "not found\n");
      return;
    }
    let data;
    if (entry.rel === "index.html") {
      let head = "";
      try {
        head = await gitHead();
      } catch {
        head = "";
      }
      const script =
        "<script>window.__ASTRAL_DUEL_API__=" +
        JSON.stringify(API_PREFIX) +
        ";window.__ASTRAL_DUEL_REV__=" +
        JSON.stringify(head) +
        ";</script>";
      const html = (await readFile(join(SITE_DIR, "index.html"), "utf8")).replace("</head>", script + "\n</head>");
      res.writeHead(200, {
        "content-type": entry.type,
        "cache-control": "no-store",
        "x-content-type-options": "nosniff",
      });
      res.end(req.method === "HEAD" ? undefined : html);
      return;
    }
    data = await readFile(join(SITE_DIR, entry.rel));
    res.writeHead(200, {
      "content-type": entry.type,
      "cache-control": "no-store",
      "x-content-type-options": "nosniff",
    });
    res.end(req.method === "HEAD" ? undefined : data);
  }

  ensureAdminToken()
    .then(() => ctx.logger?.info?.(`[dsh-astral-duel] admin token file: ${process.env.ASTRAL_DUEL_ADMIN_TOKEN ? "env ASTRAL_DUEL_ADMIN_TOKEN" : ADMIN_TOKEN_FILE}`))
    .catch((error) => ctx.logger?.warn?.(`[dsh-astral-duel] token init failed: ${String(error?.message || error)}`));

  ctx.effect(
    () => ctx.webServer.register({ kind: "prefix", path: PREFIX, handler: handle }),
    "dsh-astral-duel: game + submit api",
  );
  ctx.logger?.info?.(`[dsh-astral-duel] mounted at ${PREFIX}/ · site ${SITE_DIR} · public ${PUBLIC_URL}`);
}
