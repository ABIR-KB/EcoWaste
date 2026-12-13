const BASE_URL = process.env.SMOKE_BASE_URL ?? "http://localhost:3000";

async function checkHealth() {
  const response = await fetch(`${BASE_URL}/api/health`);
  const body = await response.json();

  if (!response.ok || body.status !== "ok") {
    throw new Error(
      `Health check failed (${response.status}): ${JSON.stringify(body)}`,
    );
  }

  console.log(`ok  GET /api/health (${body.service})`);
}

async function main() {
  console.log(`Smoke testing ${BASE_URL}\n`);
  await checkHealth();

  // Add one function per feature as the feature ships.
  console.log("\nAll smoke checks passed.");
}

main().catch((error) => {
  console.error("\nSmoke test failed:", error.message);
  process.exitCode = 1;
});
