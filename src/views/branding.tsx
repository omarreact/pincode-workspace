import { useQuery } from "@tanstack/react-query";
import { CreditCard, Download, FileText, Mail } from "lucide-react";
import { Button, Card, Empty, Page, PageSkeleton } from "@/components/ui";
import { saveBase64Pdf } from "@/lib/save-pdf";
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

// The app's security headers block inline PDF viewers, so PDFs are offered as downloads.
function PdfDownload({ b64, name, label, blurb }: { b64: string; name: string; label: string; blurb: string }) {
  return (
    <div className="flex flex-col items-start gap-4 rounded-2xl border border-line bg-surface-2 p-6">
      <p className="max-w-xl text-sm text-muted">{blurb}</p>
      <Button onClick={() => saveBase64Pdf(b64, name)}><Download className="size-4" aria-hidden /> {label}</Button>
    </div>
  );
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
            <TabsContent value="card"><PdfDownload b64={preview.data.card} name="ID card preview.pdf" label="Download ID card (PDF)" blurb="Mint gradient front with a black role pill and QR code, and a back with the member details. This copy uses your own details." /></TabsContent>
            <TabsContent value="letter"><PdfDownload b64={preview.data.letter} name="Joining letter preview.pdf" label="Download joining letter (PDF)" blurb="The A4 letter every new member receives, in the same mint and ink look. This copy uses your own details." /></TabsContent>
            <TabsContent value="email"><iframe title="Welcome email" srcDoc={preview.data.emailHtml} className="h-[44rem] w-full rounded-2xl border border-line bg-white" /></TabsContent>
          </Tabs>
        )}
      </Card>
    </Page>
  );
}
