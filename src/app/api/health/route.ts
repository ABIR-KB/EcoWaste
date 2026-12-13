import { route } from "@/lib/http";

export const GET = route(async () => ({
  status: "ok",
  service: "ecowaste",
  timestamp: new Date().toISOString(),
}));
