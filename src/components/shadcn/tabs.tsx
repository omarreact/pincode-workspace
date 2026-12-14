import * as TabsPrimitive from "@radix-ui/react-tabs";
import * as React from "react";
import { cn } from "@/components/ui";

export const Tabs = TabsPrimitive.Root;

// The active pill is one element that slides between triggers, not a background on each trigger.
export const TabsList = React.forwardRef<React.ElementRef<typeof TabsPrimitive.List>, React.ComponentPropsWithoutRef<typeof TabsPrimitive.List>>(({ className, children, ...props }, ref) => {
  const local = React.useRef<HTMLDivElement | null>(null);
  const pill = React.useRef<HTMLSpanElement | null>(null);
  const setRefs = (node: HTMLDivElement | null) => {
    local.current = node;
    if (typeof ref === "function") ref(node);
    else if (ref) (ref as React.MutableRefObject<HTMLDivElement | null>).current = node;
  };
  React.useLayoutEffect(() => {
    const list = local.current;
    const el = pill.current;
    if (!list || !el) return;
    const place = () => {
      const active = list.querySelector<HTMLElement>('[data-state="active"]');
      if (!active) return;
      el.style.width = `${active.offsetWidth}px`;
      el.style.transform = `translateX(${active.offsetLeft}px)`;
    };
    place();
    const raf = requestAnimationFrame(() => el.classList.add("ready"));
    const mo = new MutationObserver(place);
    mo.observe(list, { attributes: true, attributeFilter: ["data-state"], subtree: true, childList: true });
    const ro = new ResizeObserver(place);
    ro.observe(list);
    return () => {
      cancelAnimationFrame(raf);
      mo.disconnect();
      ro.disconnect();
    };
  }, []);
  return (
    <TabsPrimitive.List ref={setRefs} className={cn("relative inline-flex h-11 max-w-full items-center gap-1 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden rounded-full bg-surface-2 p-1 text-muted", className)} {...props}>
      <span ref={pill} className="pin-tab-pill" aria-hidden />
      {children}
    </TabsPrimitive.List>
  );
});
TabsList.displayName = "TabsList";
export const TabsTrigger = React.forwardRef<React.ElementRef<typeof TabsPrimitive.Trigger>, React.ComponentPropsWithoutRef<typeof TabsPrimitive.Trigger>>(({ className, ...props }, ref) => (
  <TabsPrimitive.Trigger
    ref={ref}
    className={cn(
      "relative z-10 inline-flex cursor-pointer items-center justify-center gap-2 rounded-full px-4 py-1.5 text-sm font-medium whitespace-nowrap transition-colors focus-visible:ring-2 focus-visible:ring-accent focus-visible:outline-none disabled:pointer-events-none disabled:opacity-50 data-[state=active]:text-bg",
      className,
    )}
    {...props}
  />
));
TabsTrigger.displayName = "TabsTrigger";
export const TabsContent = React.forwardRef<React.ElementRef<typeof TabsPrimitive.Content>, React.ComponentPropsWithoutRef<typeof TabsPrimitive.Content>>(({ className, ...props }, ref) => (
  <TabsPrimitive.Content ref={ref} className={cn("mt-4 focus-visible:outline-none", className)} {...props} />
));
TabsContent.displayName = "TabsContent";
