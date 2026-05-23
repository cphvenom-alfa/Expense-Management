

// ============================================================
// src/app/api/auth/[...all]/route.ts
// ============================================================
import { auth } from "@/server/better-auth/config";
import { toNextJsHandler } from "better-auth/next-js";
export const { GET, POST } = toNextJsHandler(auth);

