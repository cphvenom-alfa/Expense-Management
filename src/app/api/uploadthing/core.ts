
// ============================================================
// src/app/api/uploadthing/core.ts
// ============================================================
// biome-ignore assist/source/organizeImports: <explanation>
import { createUploadthing, type FileRouter } from "uploadthing/next";
import { auth } from "@/server/better-auth/config";
import { headers } from "next/headers";

const f = createUploadthing();
async function getUser() {
  const session = await auth.api.getSession({ headers: await headers() });
  return session?.user;
}

export const ourFileRouter = {
  profileImage: f({ image: { maxFileSize: "4MB", maxFileCount: 1 } })
    .middleware(async () => {
      const user = await getUser();
      if (!user) throw new Error("Unauthorized");
      return { userId: user.id };
    })
    .onUploadComplete(async ({ file }: { file: { url: string } }) => ({ url: file.url })),

  receiptUpload: f({ image: { maxFileSize: "8MB", maxFileCount: 1 }, pdf: { maxFileSize: "8MB", maxFileCount: 1 } })
    .middleware(async () => {
      const user = await getUser();
      if (!user) throw new Error("Unauthorized");
      return { userId: user.id };
    })
    .onUploadComplete(
      async ({ file }: { file: { url: string; name: string } }) => ({ url: file.url, name: file.name })
    ),

  invoiceUpload: f({ image: { maxFileSize: "8MB", maxFileCount: 1 }, pdf: { maxFileSize: "8MB", maxFileCount: 1 } })
    .middleware(async () => {
      const user = await getUser();
      if (!user) throw new Error("Unauthorized");
      return { userId: user.id };
    })
    .onUploadComplete(
      async ({ file }: { file: { url: string; name: string } }) => ({ url: file.url, name: file.name })
    ),
} satisfies FileRouter;

export type OurFileRouter = typeof ourFileRouter;


