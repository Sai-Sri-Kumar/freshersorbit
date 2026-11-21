import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import test from "node:test";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const ts = require("typescript");
const state = { auth: null, admin: null, refresh: null, clientCreated: 0 };

class CookieJar {
  constructor() { this.values = new Map(); }
  getAll() { return [...this.values.values()].map((cookie) => ({ ...cookie })); }
  set(nameOrCookie, value, options = {}) {
    const cookie = typeof nameOrCookie === "string"
      ? { name: nameOrCookie, value, ...options }
      : { ...nameOrCookie };
    this.values.set(cookie.name, cookie);
  }
}

class FakeResponse {
  constructor(body = null, init = {}) {
    this.body = body;
    this.status = init.status ?? 200;
    this.headers = new Headers(init.headers);
    this.cookies = new CookieJar();
  }
  static next(options = {}) {
    const response = new FakeResponse();
    response.forwardedCookie = options.request?.headers?.get("cookie") ?? "";
    return response;
  }
  static redirect(url) {
    return new FakeResponse(null, { status: 307, headers: { location: String(url) } });
  }
}

class FakeRequest {
  constructor(pathname, cookie = "session=old") {
    this.url = `https://freshersorbit.test${pathname}`;
    this.nextUrl = { pathname };
    this.headers = new Headers({ cookie });
    this.cookies = {
      getAll: () => this.headers.get("cookie").split("; ").filter(Boolean).map((pair) => {
        const [name, ...rest] = pair.split("=");
        return { name, value: rest.join("=") };
      }),
      set: (name, value) => {
        const cookies = this.cookies.getAll().filter((cookie) => cookie.name !== name);
        cookies.push({ name, value });
        this.headers.set("cookie", cookies.map((cookie) => `${cookie.name}=${cookie.value}`).join("; "));
      },
    };
  }
}

function loadTypeScriptModule(relativePath, moduleMocks = {}) {
  const source = readFileSync(resolve(process.cwd(), relativePath), "utf8");
  const { outputText } = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
  });
  const loadedModule = { exports: {} };
  const localRequire = (specifier) => {
    if (specifier in moduleMocks) return moduleMocks[specifier];
    return require(specifier);
  };
  new Function("require", "module", "exports", outputText)(localRequire, loadedModule, loadedModule.exports);
  return loadedModule.exports;
}

const ssrMock = {
  createServerClient(_url, _key, { cookies }) {
    state.clientCreated += 1;
    state.cookies = cookies;
    return {
      auth: {
        async getUser() {
          if (state.refresh) cookies.setAll([state.refresh]);
          return state.auth;
        },
      },
      from() {
        return { select() { return { eq() { return { single: async () => state.admin }; } }; } };
      },
    };
  },
};

process.env.NEXT_PUBLIC_SUPABASE_URL = "https://example.supabase.co";
process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY = "test-publishable-key";
const server = loadTypeScriptModule("lib/supabase/server.ts", {
  "@supabase/ssr": ssrMock,
  "next/server": { NextRequest: FakeRequest, NextResponse: FakeResponse },
  "next/headers": { cookies: async () => ({}) },
});
const proxyModule = loadTypeScriptModule("proxy.ts", {
  "next/server": { NextResponse: FakeResponse },
  "@/lib/supabase/server": server,
});

function configure({ user = null, userError = null, admin = null, adminError = null, refresh = null } = {}) {
  state.auth = { data: { user }, error: userError };
  state.admin = { data: admin, error: adminError };
  state.refresh = refresh;
  state.clientCreated = 0;
}

const refreshedCookie = {
  name: "sb-session",
  value: "new-token",
  options: { path: "/", httpOnly: true, secure: true, sameSite: "lax" },
};

test("Proxy matcher covers admin routes only", () => {
  assert.equal(proxyModule.config.matcher, "/admin/:path*");
});

test("login and auth callback allowlist bypasses Supabase checks", async () => {
  configure();
  for (const path of ["/admin/login", "/admin/login/help", "/admin/auth/callback", "/admin/auth/callback/provider"]) {
    const response = await proxyModule.proxy(new FakeRequest(path));
    assert.equal(response.status, 200);
  }
  assert.equal(state.clientCreated, 0);
});

test("unauthenticated visitor redirects with a refreshed cookie and safe redirect destination", async () => {
  configure({ refresh: refreshedCookie });
  const response = await proxyModule.proxy(new FakeRequest("/admin/jobs"));
  assert.equal(response.status, 307);
  const destination = new URL(response.headers.get("location"));
  assert.equal(destination.pathname, "/admin/login");
  assert.equal(destination.searchParams.get("redirect_to"), "/admin/jobs");
  assert.equal(response.cookies.getAll()[0].value, "new-token");
  assert.equal(response.cookies.getAll()[0].httpOnly, true);
});

test("unsafe redirect destinations fall back to the admin root", async () => {
  configure();
  const response = await proxyModule.proxy(new FakeRequest("/\\evil.example/path"));
  assert.equal(new URL(response.headers.get("location")).searchParams.get("redirect_to"), "/admin");
});

test("authenticated non-admin receives 403 and keeps Supabase cookies", async () => {
  configure({ user: { id: "user-1" }, adminError: new Error("not found"), refresh: refreshedCookie });
  const response = await proxyModule.proxy(new FakeRequest("/admin/jobs"));
  assert.equal(response.status, 403);
  assert.equal(response.body, "Forbidden");
  assert.equal(response.cookies.getAll()[0].value, "new-token");
});

test("authorized admin receives refreshed cookies and downstream request cookie", async () => {
  configure({ user: { id: "admin-1" }, admin: { id: "admin-1" }, refresh: refreshedCookie });
  const response = await proxyModule.proxy(new FakeRequest("/admin/jobs"));
  assert.equal(response.status, 200);
  assert.equal(response.cookies.getAll()[0].value, "new-token");
  assert.match(response.forwardedCookie, /sb-session=new-token/);
});

test("session-clearing cookies propagate on redirects", async () => {
  configure({ refresh: { name: "sb-session", value: "", options: { path: "/", maxAge: 0 } } });
  const response = await proxyModule.proxy(new FakeRequest("/admin/jobs"));
  assert.equal(response.status, 307);
  assert.equal(response.cookies.getAll()[0].maxAge, 0);
});
