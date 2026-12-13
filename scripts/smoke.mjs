const BASE_URL = process.env.SMOKE_BASE_URL ?? "http://localhost:3000";
const SESSION_COOKIE = "ecowaste_session";

async function api(path, { method = "GET", body, cookie } = {}) {
  const headers = {};
  const isFormData = body instanceof FormData;

  if (body !== undefined && !isFormData) {
    headers["Content-Type"] = "application/json";
  }

  if (cookie) {
    headers.Cookie = cookie;
  }

  const response = await fetch(`${BASE_URL}${path}`, {
    method,
    headers,
    body:
      body === undefined
        ? undefined
        : isFormData
          ? body
          : JSON.stringify(body),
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

  return { userCookie };
}

const PNG_PIXEL = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAusB9WlKfK0AAAAASUVORK5CYII=",
  "base64",
);

async function checkLots(userCookie) {
  let response = await api("/api/lots/mine");
  expectStatus(response, 401, "GET /api/lots/mine without cookie → 401");

  let form = new FormData();
  form.append("image", new Blob([PNG_PIXEL], { type: "image/png" }), "pixel.png");

  response = await api("/api/classify", {
    method: "POST",
    body: form,
  });
  expectStatus(response, 401, "POST /api/classify without cookie → 401");

  form = new FormData();
  form.append(
    "image",
    new Blob(["not an image"], { type: "text/plain" }),
    "note.txt",
  );

  response = await api("/api/classify", {
    method: "POST",
    body: form,
    cookie: userCookie,
  });
  expectStatus(response, 400, "POST /api/classify wrong type → 400");

  form = new FormData();
  form.append(
    "image",
    new Blob([Buffer.alloc(5 * 1024 * 1024 + 1)], { type: "image/png" }),
    "too-large.png",
  );

  response = await api("/api/classify", {
    method: "POST",
    body: form,
    cookie: userCookie,
  });
  expectStatus(response, 400, "POST /api/classify over 5 MB → 400");

  form = new FormData();
  form.append("image", new Blob([PNG_PIXEL], { type: "image/png" }), "pixel.png");

  response = await api("/api/classify", {
    method: "POST",
    body: form,
    cookie: userCookie,
  });
  expectStatus(response, 200, "POST /api/classify");
  const classify = response.data;
  assert(classify?.stub === true, "classify must report the stub");
  assert(classify?.aiLabel === null, "stub must return a null label");
  assert(classify?.aiConfidence === 0, "stub must return 0 confidence");
  assert(
    typeof classify?.photoPath === "string" &&
      classify.photoPath.startsWith("/api/uploads/"),
    "classify did not return a photoPath",
  );

  const photo = await fetch(`${BASE_URL}${classify.photoPath}`);
  assert(photo.status === 200, `uploaded photo: expected 200, got ${photo.status}`);
  assert(
    photo.headers.get("content-type") === "image/png",
    "uploaded photo has the wrong content type",
  );
  const photoBytes = Buffer.from(await photo.arrayBuffer());
  assert(photoBytes.equals(PNG_PIXEL), "uploaded photo bytes changed");

  response = await api("/api/uploads/..%2F..%2Fpackage.json");
  expectStatus(response, 404, "GET /api/uploads traversal → 404");

  response = await api("/api/uploads/missing.png");
  expectStatus(response, 404, "GET /api/uploads missing file → 404");

  const baseLot = {
    material: "PAPER",
    quantity: 12.5,
    unit: "kg",
    location: "Smoke Yard A",
    photoPath: classify.photoPath,
    aiLabel: null,
    aiConfidence: null,
  };

  response = await api("/api/lots", {
    method: "POST",
    body: baseLot,
  });
  expectStatus(response, 401, "POST /api/lots without cookie → 401");

  response = await api("/api/lots", {
    method: "POST",
    cookie: userCookie,
    body: { ...baseLot, quantity: 0 },
  });
  expectStatus(response, 400, "POST /api/lots quantity 0 → 400");

  response = await api("/api/lots", {
    method: "POST",
    cookie: userCookie,
    body: { ...baseLot, material: "BANANA" },
  });
  expectStatus(response, 400, "POST /api/lots bad material → 400");

  response = await api("/api/lots", {
    method: "POST",
    cookie: userCookie,
    body: baseLot,
  });
  expectStatus(response, 201, "POST /api/lots manual label");
  const manualLot = response.data?.lot;
  assert(manualLot?.status === "AVAILABLE", "new lot must be AVAILABLE");
  assert(manualLot?.photoPath === classify.photoPath, "lot lost its photo path");
  assert(manualLot?.aiLabel === null, "manual lot aiLabel must be null");

  response = await api("/api/lots", {
    method: "POST",
    cookie: userCookie,
    body: {
      material: "PAPER",
      quantity: 3,
      unit: "kg",
      location: "Smoke Yard B",
      aiLabel: "PAPER",
      aiConfidence: 0.4,
    },
  });
  expectStatus(response, 201, "POST /api/lots confirmed label");
  const confirmedLot = response.data?.lot;

  response = await api("/api/lots", {
    method: "POST",
    cookie: userCookie,
    body: {
      material: "METAL",
      quantity: 4,
      unit: "kg",
      location: "Smoke Yard C",
      aiLabel: "PAPER",
      aiConfidence: 0.3,
    },
  });
  expectStatus(response, 201, "POST /api/lots corrected label");
  const correctedLot = response.data?.lot;

  response = await api("/api/lots/mine", { cookie: userCookie });
  expectStatus(response, 200, "GET /api/lots/mine");
  assert(Array.isArray(response.data?.lots), "mine did not return a lots array");
  assert(
    response.data.lots.some((lot) => lot.id === manualLot.id),
    "mine did not include the new lot",
  );

  response = await api(`/api/lots/${manualLot.id}`, {
    method: "PATCH",
    cookie: userCookie,
    body: { quantity: 7.25, location: "Smoke Yard A2" },
  });
  expectStatus(response, 200, "PATCH /api/lots/[id]");
  assert(response.data?.lot?.quantity === 7.25, "quantity update was not saved");
  assert(
    response.data?.lot?.location === "Smoke Yard A2",
    "location update was not saved",
  );

  response = await api(`/api/lots/${manualLot.id}`, {
    method: "PATCH",
    cookie: userCookie,
    body: {},
  });
  expectStatus(response, 400, "PATCH /api/lots/[id] empty body → 400");

  response = await api("/api/auth/login", {
    method: "POST",
    body: { email: "user2@ecowaste.test", password: "User1234!" },
  });
  expectStatus(response, 200, "POST /api/auth/login second user");
  const otherCookie = sessionCookieFrom(response, "second user login");

  response = await api(`/api/lots/${manualLot.id}`, {
    method: "PATCH",
    cookie: otherCookie,
    body: { quantity: 1 },
  });
  expectStatus(response, 403, "PATCH another user's lot → 403");

  response = await api(`/api/lots/${manualLot.id}`, {
    method: "DELETE",
    cookie: otherCookie,
  });
  expectStatus(response, 403, "DELETE another user's lot → 403");

  response = await api(`/api/lots/${correctedLot.id}`, {
    method: "DELETE",
    cookie: userCookie,
  });
  expectStatus(response, 200, "DELETE /api/lots/[id]");
  assert(response.data?.lot?.status === "REMOVED", "remove must set REMOVED");

  response = await api(`/api/lots/${correctedLot.id}`, {
    method: "PATCH",
    cookie: userCookie,
    body: { quantity: 2 },
  });
  expectStatus(response, 409, "PATCH removed lot → 409");

  response = await api(`/api/lots/${correctedLot.id}`, {
    method: "DELETE",
    cookie: userCookie,
  });
  expectStatus(response, 409, "DELETE removed lot → 409");

  response = await api(`/api/lots/${confirmedLot.id}`, {
    method: "DELETE",
    cookie: userCookie,
  });
  expectStatus(response, 200, "DELETE confirmed-label lot");

  response = await api("/api/lots/mine", { cookie: userCookie });
  expectStatus(response, 200, "GET /api/lots/mine after remove");
  assert(
    response.data.lots.some(
      (lot) => lot.id === correctedLot.id && lot.status === "REMOVED",
    ),
    "removed lot must remain in the seller's history",
  );
}

async function main() {
  console.log(`Smoke testing ${BASE_URL}\n`);

  await checkHealth();
  const { userCookie } = await checkAuth();
  await checkLots(userCookie);

  // Add one function per feature as the feature ships.
  console.log("\nAll smoke checks passed.");
}

main().catch((error) => {
  console.error("\nSmoke test failed:", error.message);
  process.exitCode = 1;
});
