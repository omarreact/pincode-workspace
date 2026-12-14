import { useQuery } from "@tanstack/react-query";
import { CreditCard, FileText, Mail } from "lucide-react";
import { useEffect, useMemo } from "react";
import { Card, Empty, Page, PageSkeleton } from "@/components/ui";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/shadcn/tabs";
import { errText } from "@/lib/workspace/format";
import { getBrandingPreview } from "@/server/fns";

const SWATCHES = [
  { name: "Mint green", hex: "#008F64", note: "Accent, links, charts" },
  { name: "Mint tint", hex: "#DFF8EF", note: "Chips, soft panels" },
  { name: "Ink", hex: "#101714", note: "Text, primary buttons" },
  { name: "Muted", hex: "#4F6A5E", note: "Secondary text" },
  { name: "Page", hex: "#ECEEED", note: "Page background" },
  { name: "Line", hex: "#E3E8E5", note: "Borders" },
];

function pdfUrl(b64: string) {
  const bytes = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
  return URL.createObjectURL(new Blob([bytes], { type: "application/pdf" }));
}

function PdfFrame({ b64, title, className }: { b64: string; title: string; className: string }) {
  const url = useMemo(() => pdfUrl(b64), [b64]);
  useEffect(() => () => URL.revokeObjectURL(url), [url]);
  return <iframe title={title} src={url} className={className} />;
}

// Brand reference for admins: the palette, type, and a live preview of the print and email designs.
export function BrandingPage() {
  const preview = useQuery({ queryKey: ["branding-preview"], queryFn: () => getBrandingPreview(), staleTime: 60_000 });
  return (
    <Page title="Branding" lede="Colours, type and the documents every new member receives. Previews use your own details.">
      <Card>
        <h2 className="mb-4 text-base font-semibold">Colours</h2>
        <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
          {SWATCHES.map((swatch) => (
            <div key={swatch.hex} className="overflow-hidden rounded-2xl border border-line">
              <div className="h-16" style={{ background: swatch.hex }} />
              <div className="p-3">
                <p className="text-sm font-semibold">{swatch.name}</p>
                <p className="font-mono text-xs text-muted">{swatch.hex}</p>
                <p className="mt-1 text-xs text-muted">{swatch.note}</p>
              </div>
            </div>
          ))}
        </div>
      </Card>
      <Card>
        <h2 className="mb-4 text-base font-semibold">Type</h2>
        <p className="text-4xl font-bold tracking-tight">Coding Made Simple.</p>
        <p className="mt-2 text-sm text-muted">Inter, bold for titles with tight spacing, regular for body text. Buttons are pills, cards use large rounded corners.</p>
      </Card>
      <Card>
        <h2 className="mb-4 text-base font-semibold">Previews</h2>
        {preview.isPending ? <PageSkeleton stats={0} /> : preview.isError ? (
          <Empty title="Previews could not load" body={errText(preview.error)} />
        ) : (
          <Tabs defaultValue="card">
            <TabsList>
              <TabsTrigger value="card"><CreditCard className="size-4" aria-hidden /> Staff ID card</TabsTrigger>
              <TabsTrigger value="letter"><FileText className="size-4" aria-hidden /> Joining letter</TabsTrigger>
              <TabsTrigger value="email"><Mail className="size-4" aria-hidden /> Welcome email</TabsTrigger>
            </TabsList>
            <TabsContent value="card"><PdfFrame b64={preview.data.card} title="Staff ID card" className="h-[34rem] w-full rounded-2xl border border-line" /></TabsContent>
            <TabsContent value="letter"><PdfFrame b64={preview.data.letter} title="Joining letter" className="h-[44rem] w-full rounded-2xl border border-line" /></TabsContent>
            <TabsContent value="email"><iframe title="Welcome email" srcDoc={preview.data.emailHtml} className="h-[44rem] w-full rounded-2xl border border-line bg-white" /></TabsContent>
          </Tabs>
        )}
      </Card>
    </Page>
  );
}
