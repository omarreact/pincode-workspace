import MediaLibrary from "@/components/infra/media/MediaLibrary";
import { useInfraFlags } from "@/components/infra/use-flags";

/**
 * Cloudinary Media Library, ported from the admin app's /media page. Listing works here.
 * Uploads go from the browser straight to api.cloudinary.com, which this workspace's
 * security policy (server/middleware/security-headers.ts, protected) does not allow yet,
 * so uploading stays on the old admin app for now.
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
      {configured && flags?.cloudinaryUploads &&
        <p role="status" className="mt-6 rounded-xl border border-amber-400/30 bg-amber-900/20 p-4 text-sm text-amber-100">
          Uploads are switched on, but this workspace&apos;s security policy does not yet let the browser send files to
          Cloudinary. Upload from the old admin app (admin.pincodeit.com/media) until that is changed.
        </p>}
      {flags && <MediaLibrary configured={configured} canUpload={false}/>}
    </div>
  </main>;
}
