const BASE_URL = process.env.SMOKE_BASE_URL ?? "http://localhost:3000";
const SESSION_COOKIE = "ecowaste_session";

async function api(path, { method = "GET", body, cookie } = {}) {
  const headers = {};

  if (body !== undefined) {
    headers["Content-Type"] = "application/json";
  }

  if (cookie) {
    headers.Cookie = cookie;
  }

  const response = await fetch(`${BASE_URL}${path}`, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  });

  const text = await response.text();
  let data = null;

  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = text;
  }

  return {
    status: response.status,
    data,
    setCookies:
      typeof response.headers.getSetCookie === "function"
        ? response.headers.getSetCookie()
        : [],
  };
}

function expectStatus(response, expected, label) {
  if (response.status !== expected) {
    throw new Error(
      `${label}: expected HTTP ${expected}, got ${response.status} — ${JSON.stringify(response.data)}`,
    );
  }

  console.log(`ok  ${label}`);
}

function assert(condition, message) {
  if (!condition) {
    throw new Error(message);
  }
}

function sessionCookieFrom(response, label) {
  const raw = response.setCookies.find((value) =>
    value.startsWith(`${SESSION_COOKIE}=`),
  );

  assert(raw, `${label}: no ${SESSION_COOKIE} cookie was set`);

  const pair = raw.split(";")[0];
  const value = pair.slice(SESSION_COOKIE.length + 1);

  assert(value.length > 20, `${label}: session cookie is empty`);

  return pair;
}

async function checkHealth() {
  const response = await api("/api/health");
  expectStatus(response, 200, "GET /api/health");
  assert(response.data?.status === "ok", "health response is not ok");
}

async function checkAuth() {
  const stamp = Date.now();
  const email = `smoke.${stamp}@ecowaste.test`;
  const password = "SmokePass123!";
  const newPassword = "SmokePass456!";

  let response = await api("/api/me");
  expectStatus(response, 401, "GET /api/me without cookie → 401");

  response = await api("/api/auth/register", {
    method: "POST",
    body: { name: "Smoke User", email, password, role: "OFFICER" },
  });
  expectStatus(response, 201, "POST /api/auth/register");
  assert(response.data?.user?.role === "USER", "registration must create USER");
  assert(
    response.data?.user?.email === email,
    "registration did not return the user",
  );
  assert(
    !("passwordHash" in (response.data?.user ?? {})),
    "registration leaked passwordHash",
  );

  response = await api("/api/auth/register", {
    method: "POST",
    body: { name: "Smoke Duplicate", email, password },
  });
  expectStatus(response, 409, "POST /api/auth/register duplicate → 409");

  response = await api("/api/auth/login", {
    method: "POST",
    body: { email, password },
  });
  expectStatus(response, 200, "POST /api/auth/login");
  let userCookie = sessionCookieFrom(response, "login");
  const loginCookieHeader = response.setCookies.find((value) =>
    value.startsWith(`${SESSION_COOKIE}=`),
  );
  assert(
    /HttpOnly/i.test(loginCookieHeader ?? ""),
    "session cookie must be HttpOnly",
  );
  assert(
    /Max-Age=86400/i.test(loginCookieHeader ?? ""),
    "session cookie must last 1 day",
  );

  response = await api("/api/me", { cookie: userCookie });
  expectStatus(response, 200, "GET /api/me with cookie");
  assert(response.data?.user?.email === email, "GET /api/me returned wrong user");

  response = await api("/api/me", {
    method: "PATCH",
    cookie: userCookie,
    body: { name: "Smoke User Updated" },
  });
  expectStatus(response, 200, "PATCH /api/me name");
  assert(
    response.data?.user?.name === "Smoke User Updated",
    "name update was not saved",
  );

  response = await api("/api/me", {
    method: "PATCH",
    cookie: userCookie,
    body: { currentPassword: "wrong-password", newPassword },
  });
  expectStatus(response, 400, "PATCH /api/me wrong current password → 400");

  response = await api("/api/me", {
    method: "PATCH",
    cookie: userCookie,
    body: { currentPassword: password, newPassword },
  });
  expectStatus(response, 200, "PATCH /api/me password");

  response = await api("/api/officer/stats", { cookie: userCookie });
  expectStatus(response, 403, "GET /api/officer/stats as USER → 403");

  response = await api("/api/auth/logout", {
    method: "POST",
    cookie: userCookie,
  });
  expectStatus(response, 200, "POST /api/auth/logout");
  const logoutCookie = response.setCookies.find((value) =>
    value.startsWith(`${SESSION_COOKIE}=`),
  );
  assert(
    /Max-Age=0/i.test(logoutCookie ?? ""),
    "logout must expire the session cookie",
  );

  response = await api("/api/auth/login", {
    method: "POST",
    body: { email, password },
  });
  expectStatus(response, 401, "POST /api/auth/login old password → 401");

  response = await api("/api/auth/login", {
    method: "POST",
    body: { email, password: newPassword },
  });
  expectStatus(response, 200, "POST /api/auth/login new password");
  userCookie = sessionCookieFrom(response, "second login");

  response = await api("/api/auth/login", {
    method: "POST",
    body: { email: "officer@ecowaste.test", password: "Officer123!" },
  });
  expectStatus(response, 200, "POST /api/auth/login officer");
  const officerCookie = sessionCookieFrom(response, "officer login");

  response = await api("/api/officer/stats", { cookie: officerCookie });
  expectStatus(response, 200, "GET /api/officer/stats as OFFICER");
  assert(
    typeof response.data?.users === "number",
    "officer stats response is missing counts",
  );

  response = await api("/api/me", { cookie: userCookie });
  expectStatus(response, 200, "GET /api/me after password change");
}

async function main() {
  console.log(`Smoke testing ${BASE_URL}\n`);

  await checkHealth();
  await checkAuth();

  // Add one function per feature as the feature ships.
  console.log("\nAll smoke checks passed.");
}

main().catch((error) => {
  console.error("\nSmoke test failed:", error.message);
  process.exitCode = 1;
});
