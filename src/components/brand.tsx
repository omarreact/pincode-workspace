/** Official PINCODE IT mark. File is the public site asset, not a redraw. */
export function BrandMark({ className = "size-7" }: { className?: string }) {
  return (
    <img
      src="/brand/pincode-mark.svg"
      alt=""
      width={28}
      height={28}
      className={`${className} shrink-0`}
    />
  );
}

export function BrandLockup({ detail = "Team Workspace" }: { detail?: string }) {
  return (
    <span className="flex min-w-0 items-center gap-2.5">
      <BrandMark />
      <span className="min-w-0">
        <span className="pin-wordmark block text-ink">PINCODE IT</span>
        <span className="mt-1 block truncate text-xs text-muted">{detail}</span>
      </span>
    </span>
  );
}
