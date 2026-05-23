// ============================================================
// src/app/api/trpc/[trpc]/route.ts
// ============================================================
import { fetchRequestHandler } from "@trpc/server/adapters/fetch";
import { type NextRequest } from "next/server";
import { appRouter } from "@/server/api/root";
import { createTRPCContext } from "@/server/api/trpc";

const handler = (req: NextRequest) =>
  fetchRequestHandler({
    endpoint:      "/api/trpc",
    req,
    router:        appRouter,
    createContext: (opts) => createTRPCContext(undefined, opts),
    onError({ error }) {
      if (error.code === "INTERNAL_SERVER_ERROR") console.error("tRPC:", error);
    },
  });

export { handler as GET, handler as POST };

