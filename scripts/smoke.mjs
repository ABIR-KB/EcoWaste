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

async function checkMarketplace(userCookie) {
  const stamp = Date.now();
  const marker = `Market Smoke ${stamp}`;
  const encodedMarker = encodeURIComponent(marker);

  let response = await api("/api/lots");
  expectStatus(response, 401, "GET /api/lots without cookie → 401");

  const lots = [
    {
      material: "PAPER",
      quantity: 2.5,
      unit: "kg",
      location: `${marker} A`,
    },
    {
      material: "PAPER",
      quantity: 7,
      unit: "kg",
      location: `${marker} B`,
    },
    {
      material: "METAL",
      quantity: 4,
      unit: "kg",
      location: `${marker} C`,
    },
  ];
  const lotIds = [];

  for (const [index, lot] of lots.entries()) {
    response = await api("/api/lots", {
      method: "POST",
      cookie: userCookie,
      body: lot,
    });
    expectStatus(response, 201, `POST /api/lots marketplace fixture ${index + 1}`);
    lotIds.push(response.data.lot.id);
  }

  response = await api(`/api/lots?q=${encodedMarker}`, { cookie: userCookie });
  expectStatus(response, 200, "GET /api/lots by q");
  assert(response.data?.total === 3, "marketplace q filter returned wrong total");
  assert(response.data?.page === 1, "marketplace default page must be 1");
  assert(response.data?.pages === 1, "marketplace pages is wrong");
  assert(response.data?.items?.length === 3, "marketplace q filter lost items");
  assert(
    response.data.items.every((lot) => lot.status === "AVAILABLE"),
    "marketplace must default to AVAILABLE lots",
  );
  assert(
    response.data.items.every((lot) => typeof lot.sellerName === "string"),
    "marketplace items must include sellerName",
  );
  assert(
    !JSON.stringify(response.data).includes("@"),
    "marketplace list leaked an email address",
  );

  response = await api(
    `/api/lots?q=${encodedMarker}&material=PAPER`,
    { cookie: userCookie },
  );
  expectStatus(response, 200, "GET /api/lots material filter");
  assert(response.data?.total === 2, "material filter returned wrong total");
  assert(
    response.data.items.every((lot) => lot.material === "PAPER"),
    "material filter returned another material",
  );

  response = await api(
    `/api/lots?location=${encodeURIComponent(marker.toLowerCase())}`,
    { cookie: userCookie },
  );
  expectStatus(response, 200, "GET /api/lots location contains (case-insensitive)");
  assert(
    response.data?.total === 3,
    "location filter must be case-insensitive",
  );
  assert(
    response.data.items.every((lot) =>
      lot.location.toLowerCase().includes(marker.toLowerCase()),
    ),
    "location filter returned another location",
  );

  response = await api(`/api/lots?q=${encodedMarker}&sort=quantity`, {
    cookie: userCookie,
  });
  expectStatus(response, 200, "GET /api/lots sort by quantity");
  const quantities = response.data.items.map((lot) => lot.quantity);
  assert(
    quantities.every((quantity, index) => index === 0 || quantity <= quantities[index - 1]),
    "quantity sort must be descending",
  );

  response = await api(`/api/lots?q=${encodedMarker}&limit=2&page=2`, {
    cookie: userCookie,
  });
  expectStatus(response, 200, "GET /api/lots pagination");
  assert(response.data?.total === 3, "pagination total is wrong");
  assert(response.data?.page === 2, "pagination page is wrong");
  assert(response.data?.pages === 2, "pagination page count is wrong");
  assert(response.data?.items?.length === 1, "pagination returned wrong page size");

  response = await api(`/api/lots?q=${encodedMarker}&sort=oldest`, {
    cookie: userCookie,
  });
  expectStatus(response, 400, "GET /api/lots invalid sort → 400");

  response = await api(`/api/lots?q=${encodedMarker}&limit=0`, {
    cookie: userCookie,
  });
  expectStatus(response, 400, "GET /api/lots invalid limit → 400");

  response = await api("/api/lots?limit=50", { cookie: userCookie });
  expectStatus(response, 200, "GET /api/lots default status");
  assert(response.data?.total >= 1, "marketplace has no available lots");
  assert(
    response.data.items.every((lot) => lot.status === "AVAILABLE"),
    "default marketplace listing must exclude non-available lots",
  );

  response = await api("/api/lots?status=SOLD&limit=50", {
    cookie: userCookie,
  });
  expectStatus(response, 200, "GET /api/lots status=SOLD");
  assert(response.data?.total >= 1, "seed is missing SOLD lots");
  assert(
    response.data.items.every((lot) => lot.status === "SOLD"),
    "status filter returned another status",
  );

  response = await api(`/api/lots/${lotIds[0]}`, { cookie: userCookie });
  expectStatus(response, 200, "GET /api/lots/[id]");
  assert(
    typeof response.data?.lot?.sellerName === "string",
    "lot detail is missing sellerName",
  );
  assert(
    typeof response.data?.lot?.sellerId === "number",
    "lot detail is missing sellerId",
  );
  assert(
    !JSON.stringify(response.data).includes("@"),
    "lot detail leaked an email address",
  );

  response = await api(`/api/lots/${lotIds[0]}`);
  expectStatus(response, 401, "GET /api/lots/[id] without cookie → 401");

  response = await api("/api/lots/999999999", { cookie: userCookie });
  expectStatus(response, 404, "GET /api/lots/[id] missing → 404");

  response = await api("/api/lots/mine", { cookie: userCookie });
  expectStatus(response, 200, "GET /api/lots/mine beside /api/lots/[id]");

  for (const id of lotIds) {
    response = await api(`/api/lots/${id}`, {
      method: "DELETE",
      cookie: userCookie,
    });
    expectStatus(response, 200, `DELETE marketplace fixture ${id}`);
  }

  response = await api(`/api/lots?q=${encodedMarker}`, { cookie: userCookie });
  expectStatus(response, 200, "GET /api/lots after cleanup");
  assert(
    response.data?.total === 0,
    "removed lots must disappear from the default marketplace",
  );
}

async function checkOrders(outsiderCookie) {
  const stamp = Date.now();
  const marker = `Order Smoke ${stamp}`;

  let response = await api("/api/orders", {
    method: "POST",
    body: { lotId: 1 },
  });
  expectStatus(response, 401, "POST /api/orders without cookie → 401");

  response = await api("/api/orders/mine");
  expectStatus(response, 401, "GET /api/orders/mine without cookie → 401");

  response = await api("/api/auth/login", {
    method: "POST",
    body: { email: "user1@ecowaste.test", password: "User1234!" },
  });
  expectStatus(response, 200, "POST /api/auth/login order seller");
  const sellerCookie = sessionCookieFrom(response, "order seller login");

  response = await api("/api/auth/login", {
    method: "POST",
    body: { email: "user2@ecowaste.test", password: "User1234!" },
  });
  expectStatus(response, 200, "POST /api/auth/login order buyer");
  const buyerCookie = sessionCookieFrom(response, "order buyer login");

  response = await api("/api/orders/mine?as=invalid", {
    cookie: buyerCookie,
  });
  expectStatus(response, 400, "GET /api/orders/mine invalid as → 400");

  async function createFixtureLot(suffix, quantity) {
    const created = await api("/api/lots", {
      method: "POST",
      cookie: sellerCookie,
      body: {
        material: "PAPER",
        quantity,
        unit: "kg",
        location: `${marker} ${suffix}`,
      },
    });
    expectStatus(created, 201, `POST /api/lots order fixture ${suffix}`);

    return created.data.lot.id;
  }

  const soldLotId = await createFixtureLot("Sold", 21);

  response = await api("/api/orders", {
    method: "POST",
    cookie: sellerCookie,
    body: { lotId: soldLotId },
  });
  expectStatus(response, 403, "POST /api/orders own lot → 403");

  response = await api("/api/orders", {
    method: "POST",
    cookie: buyerCookie,
    body: { lotId: soldLotId },
  });
  expectStatus(response, 201, "POST /api/orders happy path");
  const activeOrder = response.data?.order;
  assert(activeOrder?.status === "PENDING", "new order must be PENDING");
  assert(
    activeOrder?.lot?.status === "RESERVED",
    "placing an order must reserve the lot",
  );
  assert(activeOrder?.completedAt === null, "new order has a completedAt");
  assert(
    activeOrder?.otherPartyName === "Alex Rivera",
    "buyer order is missing the seller name",
  );
  assert(
    !JSON.stringify(response.data).includes("@"),
    "order response leaked an email address",
  );

  response = await api("/api/orders", {
    method: "POST",
    cookie: buyerCookie,
    body: { lotId: soldLotId },
  });
  expectStatus(response, 409, "POST /api/orders double order → 409");

  response = await api("/api/orders", {
    method: "POST",
    cookie: outsiderCookie,
    body: { lotId: soldLotId },
  });
  expectStatus(response, 409, "POST /api/orders reserved by another → 409");

  response = await api("/api/orders/mine", { cookie: buyerCookie });
  expectStatus(response, 200, "GET /api/orders/mine default buyer");
  let listed = response.data?.orders?.find(
    (order) => order.id === activeOrder.id,
  );
  assert(listed, "buyer order is missing from GET /api/orders/mine");
  assert(
    listed.otherPartyName === "Alex Rivera",
    "buyer list has the wrong other party",
  );
  assert(
    typeof listed.lot?.location === "string" &&
      typeof listed.lot?.quantity === "number" &&
      typeof listed.lot?.material === "string",
    "order list is missing the lot summary",
  );
  assert(
    !JSON.stringify(response.data).includes("@"),
    "order list leaked an email address",
  );

  response = await api("/api/orders/mine?as=seller", {
    cookie: sellerCookie,
  });
  expectStatus(response, 200, "GET /api/orders/mine as seller");
  listed = response.data?.orders?.find(
    (order) => order.id === activeOrder.id,
  );
  assert(listed, "seller order is missing from GET /api/orders/mine?as=seller");
  assert(
    listed.otherPartyName === "Sam Chen",
    "seller list has the wrong other party",
  );
  assert(
    !JSON.stringify(response.data).includes("@"),
    "seller order list leaked an email address",
  );

  response = await api(`/api/orders/${activeOrder.id}/confirm-handover`, {
    method: "PATCH",
    cookie: outsiderCookie,
  });
  expectStatus(response, 403, "PATCH confirm as outsider → 403");

  response = await api(`/api/orders/${activeOrder.id}/confirm-handover`, {
    method: "PATCH",
    cookie: buyerCookie,
  });
  expectStatus(response, 403, "PATCH confirm as buyer → 403");

  response = await api(`/api/orders/${activeOrder.id}/confirm-handover`, {
    method: "PATCH",
    cookie: sellerCookie,
  });
  expectStatus(response, 200, "PATCH confirm handover");
  assert(
    response.data?.order?.status === "COMPLETED",
    "confirm must complete the order",
  );
  assert(
    typeof response.data?.order?.completedAt === "string",
    "completed order is missing completedAt",
  );
  assert(
    response.data?.order?.lot?.status === "SOLD",
    "confirm must mark the lot SOLD",
  );
  assert(
    response.data?.order?.otherPartyName === "Sam Chen",
    "seller confirm returned the wrong other party",
  );

  response = await api(`/api/orders/${activeOrder.id}/confirm-handover`, {
    method: "PATCH",
    cookie: sellerCookie,
  });
  expectStatus(response, 409, "PATCH confirm completed order → 409");

  response = await api(`/api/orders/${activeOrder.id}/cancel`, {
    method: "PATCH",
    cookie: buyerCookie,
  });
  expectStatus(response, 409, "PATCH cancel completed order → 409");

  response = await api(`/api/lots/${soldLotId}`, { cookie: sellerCookie });
  expectStatus(response, 200, "GET sold lot detail after handover");
  assert(
    response.data?.lot?.status === "SOLD",
    "lot detail did not show SOLD after handover",
  );

  response = await api("/api/orders/mine", { cookie: buyerCookie });
  expectStatus(response, 200, "GET /api/orders/mine after completion");
  listed = response.data?.orders?.find(
    (order) => order.id === activeOrder.id,
  );
  assert(
    listed?.status === "COMPLETED" && listed?.lot?.status === "SOLD",
    "buyer list did not update the completed order",
  );

  const cancelledLotId = await createFixtureLot("Cancelled", 13);

  response = await api("/api/orders", {
    method: "POST",
    cookie: buyerCookie,
    body: { lotId: cancelledLotId },
  });
  expectStatus(response, 201, "POST /api/orders cancel fixture");
  const cancelledOrder = response.data?.order;

  response = await api(`/api/orders/${cancelledOrder.id}/cancel`, {
    method: "PATCH",
    cookie: outsiderCookie,
  });
  expectStatus(response, 403, "PATCH cancel as outsider → 403");

  response = await api(`/api/orders/${cancelledOrder.id}/cancel`, {
    method: "PATCH",
    cookie: buyerCookie,
  });
  expectStatus(response, 200, "PATCH cancel as buyer");
  assert(
    response.data?.order?.status === "CANCELLED",
    "cancel must set the order CANCELLED",
  );
  assert(
    response.data?.order?.lot?.status === "AVAILABLE",
    "buyer cancel must restore the lot to AVAILABLE",
  );

  response = await api(`/api/lots/${cancelledLotId}`, {
    cookie: sellerCookie,
  });
  expectStatus(response, 200, "GET cancelled lot detail");
  assert(
    response.data?.lot?.status === "AVAILABLE",
    "lot detail did not return to AVAILABLE after buyer cancel",
  );

  const sellerCancelledLotId = await createFixtureLot("Seller Cancelled", 9);

  response = await api("/api/orders", {
    method: "POST",
    cookie: buyerCookie,
    body: { lotId: sellerCancelledLotId },
  });
  expectStatus(response, 201, "POST /api/orders seller-cancel fixture");
  const sellerCancelledOrder = response.data?.order;

  response = await api(`/api/orders/${sellerCancelledOrder.id}/cancel`, {
    method: "PATCH",
    cookie: sellerCookie,
  });
  expectStatus(response, 200, "PATCH cancel as seller");
  assert(
    response.data?.order?.status === "CANCELLED" &&
      response.data?.order?.lot?.status === "AVAILABLE",
    "seller cancel must cancel the order and restore the lot",
  );

  response = await api("/api/orders/999999999/confirm-handover", {
    method: "PATCH",
    cookie: sellerCookie,
  });
  expectStatus(response, 404, "PATCH confirm missing order → 404");

  response = await api("/api/orders/999999999/cancel", {
    method: "PATCH",
    cookie: buyerCookie,
  });
  expectStatus(response, 404, "PATCH cancel missing order → 404");

  for (const lotId of [cancelledLotId, sellerCancelledLotId]) {
    response = await api(`/api/lots/${lotId}`, {
      method: "DELETE",
      cookie: sellerCookie,
    });
    expectStatus(response, 200, `DELETE order fixture lot ${lotId}`);
  }

  response = await api(`/api/lots/${soldLotId}`, {
    method: "DELETE",
    cookie: sellerCookie,
  });
  expectStatus(response, 409, "DELETE sold order fixture → 409");
}

async function checkTimeline() {
  const stamp = Date.now();
  const marker = `Timeline Smoke ${stamp}`;

  let response = await api("/api/lots/1/timeline");
  expectStatus(response, 401, "GET /api/lots/[id]/timeline without cookie → 401");

  response = await api("/api/auth/login", {
    method: "POST",
    body: { email: "user1@ecowaste.test", password: "User1234!" },
  });
  expectStatus(response, 200, "POST /api/auth/login timeline seller");
  const sellerCookie = sessionCookieFrom(response, "timeline seller login");

  response = await api("/api/auth/login", {
    method: "POST",
    body: { email: "user2@ecowaste.test", password: "User1234!" },
  });
  expectStatus(response, 200, "POST /api/auth/login timeline buyer");
  const buyerCookie = sessionCookieFrom(response, "timeline buyer login");

  response = await api("/api/lots", {
    method: "POST",
    cookie: sellerCookie,
    body: {
      material: "PAPER",
      quantity: 17,
      unit: "kg",
      location: marker,
    },
  });
  expectStatus(response, 201, "POST /api/lots timeline fixture");
  const lotId = response.data?.lot?.id;

  response = await api(`/api/lots/${lotId}/timeline`, {
    cookie: sellerCookie,
  });
  expectStatus(response, 200, "GET /api/lots/[id]/timeline after create");
  assert(
    response.data?.events?.length === 2,
    "new lot timeline must have creation + label events",
  );
  assert(
    response.data.events[0]?.type === "LOT_CREATED" &&
      response.data.events[1]?.type === "LABEL_SET_MANUALLY",
    "new lot timeline has the wrong event types",
  );
  assert(
    response.data.events[0]?.note.includes(marker),
    "creation note is missing the lot location",
  );
  assert(
    response.data.events[1]?.note === "Material set manually to Paper.",
    "manual label note is unclear",
  );
  assert(
    response.data.events.every((event) => event.actorName === "Alex Rivera"),
    "creation events have the wrong actor",
  );

  response = await api("/api/lots/not-a-number/timeline", {
    cookie: sellerCookie,
  });
  expectStatus(response, 400, "GET /api/lots/[id]/timeline invalid id → 400");

  response = await api("/api/lots/999999999/timeline", {
    cookie: sellerCookie,
  });
  expectStatus(response, 404, "GET /api/lots/[id]/timeline missing lot → 404");

  response = await api("/api/orders", {
    method: "POST",
    cookie: buyerCookie,
    body: { lotId },
  });
  expectStatus(response, 201, "POST /api/orders first timeline order");

  response = await api(`/api/lots/${lotId}/timeline`, {
    cookie: sellerCookie,
  });
  expectStatus(response, 200, "GET timeline after first order");
  assert(
    response.data?.events?.length === 3 &&
      response.data.events[2]?.type === "ORDER_PLACED",
    "timeline is missing ORDER_PLACED",
  );
  assert(
    response.data.events[2]?.note === "Order placed by Sam Chen.",
    "ORDER_PLACED note is unclear",
  );

  // Find the pending order through the buyer list, then cancel it.
  response = await api("/api/orders/mine", { cookie: buyerCookie });
  expectStatus(response, 200, "GET buyer orders for timeline cancel");
  const pendingOrder = response.data?.orders?.find(
    (order) => order.lot.id === lotId && order.status === "PENDING",
  );
  assert(pendingOrder, "pending order is missing for timeline cancel");

  response = await api(`/api/orders/${pendingOrder.id}/cancel`, {
    method: "PATCH",
    cookie: buyerCookie,
  });
  expectStatus(response, 200, "PATCH cancel for timeline");

  response = await api(`/api/lots/${lotId}/timeline`, {
    cookie: sellerCookie,
  });
  expectStatus(response, 200, "GET timeline after cancel");
  assert(
    response.data?.events?.length === 4 &&
      response.data.events[3]?.type === "ORDER_CANCELLED",
    "timeline is missing ORDER_CANCELLED",
  );
  assert(
    response.data.events[3]?.note === "Order cancelled by Sam Chen.",
    "ORDER_CANCELLED note is unclear",
  );

  response = await api("/api/orders", {
    method: "POST",
    cookie: buyerCookie,
    body: { lotId },
  });
  expectStatus(response, 201, "POST /api/orders second timeline order");
  const secondOrderId = response.data?.order?.id;

  response = await api(`/api/lots/${lotId}/timeline`, {
    cookie: sellerCookie,
  });
  expectStatus(response, 200, "GET timeline after re-order");
  assert(
    response.data?.events?.length === 5 &&
      response.data.events[4]?.type === "ORDER_PLACED",
    "timeline is missing the second ORDER_PLACED",
  );

  response = await api(`/api/orders/${secondOrderId}/confirm-handover`, {
    method: "PATCH",
    cookie: sellerCookie,
  });
  expectStatus(response, 200, "PATCH confirm for timeline");

  response = await api(`/api/lots/${lotId}/timeline`, {
    cookie: sellerCookie,
  });
  expectStatus(response, 200, "GET final timeline");
  const events = response.data?.events ?? [];
  const types = events.map((event) => event.type);
  const expectedTypes = [
    "LOT_CREATED",
    "LABEL_SET_MANUALLY",
    "ORDER_PLACED",
    "ORDER_CANCELLED",
    "ORDER_PLACED",
    "HANDOVER_CONFIRMED",
  ];
  assert(
    types.length === expectedTypes.length &&
      types.every((type, index) => type === expectedTypes[index]),
    `timeline sequence is wrong: ${types.join(", ")}`,
  );
  assert(
    events.every(
      (event) =>
        typeof event.id === "number" &&
        typeof event.note === "string" &&
        typeof event.actorName === "string" &&
        !Number.isNaN(Date.parse(event.createdAt)),
    ),
    "timeline event shape is incomplete",
  );
  assert(
    events.every(
      (event, index) =>
        index === 0 ||
        Date.parse(event.createdAt) >= Date.parse(events[index - 1].createdAt),
    ),
    "timeline is not in chronological order",
  );
  assert(
    events[5]?.note === "Handover confirmed by Alex Rivera." &&
      events[5]?.actorName === "Alex Rivera",
    "HANDOVER_CONFIRMED note or actor is unclear",
  );
  assert(
    !JSON.stringify(response.data).includes("@"),
    "timeline leaked an email address",
  );

  const finalIds = events.map((event) => event.id).join(",");
  const repeat = await api(`/api/lots/${lotId}/timeline`, {
    cookie: sellerCookie,
  });
  expectStatus(repeat, 200, "GET timeline is repeatable");
  assert(
    repeat.data?.events?.map((event) => event.id).join(",") === finalIds,
    "timeline events changed between reads (not append-only)",
  );
}

async function main() {
  console.log(`Smoke testing ${BASE_URL}\n`);

  await checkHealth();
  const { userCookie } = await checkAuth();
  await checkLots(userCookie);
  await checkMarketplace(userCookie);
  await checkOrders(userCookie);
  await checkTimeline();

  // Add one function per feature as the feature ships.
  console.log("\nAll smoke checks passed.");
}

main().catch((error) => {
  console.error("\nSmoke test failed:", error.message);
  process.exitCode = 1;
});
