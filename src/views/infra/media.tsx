import MediaLibrary from "@/components/infra/media/MediaLibrary";
import { useInfraFlags } from "@/components/infra/use-flags";

/**
 * Cloudinary Media Library, ported from the admin app's /media page. Uploads go from the
 * browser straight to api.cloudinary.com with a signature from /api/infra/media/sign; the
 * security policy (server/middleware/security-headers.ts) allows exactly that host. Uploading
 * is still off unless the server sets CLOUDINARY_UPLOADS_ENABLED=true.
 */
export function InfraMediaPage() {
  const flags = useInfraFlags().data;
  const configured = Boolean(flags?.cloudinaryConfigured);
  return <main className="min-w-0 rounded-2xl bg-[#101714] px-4 py-8 text-[#f3f9f5] sm:px-7">
    <div className="mx-auto w-full min-w-0 max-w-7xl">
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#2e6045] pb-6">
        <div><p className="text-xs font-bold uppercase tracking-[.18em] text-[#75e7bf]">Infrastructure / Media</p>
          <h1 className="mt-3 text-2xl font-bold sm:text-4xl">Cloudinary Media Library</h1>
          <p className="mt-3 max-w-2xl text-sm leading-6 text-[#a8bfaf]">
            Images and videos live in Cloudinary, while GitHub manages code and Vercel runs the application.
            Confidential client documents are not stored in this public asset library.
          </p>
        </div>
      </div>
      {flags && <MediaLibrary configured={configured} canUpload={configured && Boolean(flags?.cloudinaryUploads)}/>}
    </div>
  </main>;
}
