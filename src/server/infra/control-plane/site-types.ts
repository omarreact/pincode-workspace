export const siteTypes = [
  { id: "html", label: "Standalone HTML", description: "Static HTML, CSS and JS", hosting: "vercel", framework: "other" },
  { id: "react", label: "React.js", description: "Vite + React 19 + TypeScript", hosting: "vercel", framework: "vite" },
  { id: "nextjs", label: "Next.js", description: "Next.js App Router + TypeScript", hosting: "vercel", framework: "nextjs" },
  { id: "wordpress", label: "WordPress", description: "PHP/MySQL CMS on a managed host or VPS", hosting: "external", framework: "other" },
  { id: "nodejs", label: "Node.js", description: "Serverless Node.js API and static frontend", hosting: "vercel", framework: "other" },
  { id: "php", label: "PHP", description: "PHP 8.3+ application on a PHP-capable host", hosting: "external", framework: "other" },
  { id: "headless-wordpress", label: "Headless WordPress", description: "Next.js Vercel frontend + separate WordPress CMS", hosting: "hybrid", framework: "nextjs" },
] as const;

export type SiteType = (typeof siteTypes)[number]["id"];
export type HostingMode = (typeof siteTypes)[number]["hosting"];
export interface SourceFile { path: string; content: string }
export function definition(type: SiteType) { return siteTypes.find(entry => entry.id === type)!; }

const css = "*,*::before,*::after{box-sizing:border-box}body{margin:0;background:#0c1915;color:#e6fcef;font:16px/1.7 system-ui,sans-serif}main{margin:auto;max-width:900px;padding:clamp(2rem,8vw,6rem) 1.5rem}h1{font-size:clamp(2.5rem,6vw,4.5rem);line-height:1.1}p{color:#bbd6c8}.eyebrow{color:#71e6ae;text-transform:uppercase;letter-spacing:.13em}a{color:#80f0c0}";
const json = (value: unknown) => JSON.stringify(value, null, 2) + "\n";
const doc = (title: string) => '<!doctype html><html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>' + title + '</title><link rel="stylesheet" href="/style.css"></head><body><main><div class="eyebrow">PINCODE IT</div><h1>' + title + '</h1><p>Your project has been initialized from the administration dashboard.</p><p id="status"></p></main><script defer src="/main.js"></script></body></html>\n';
const phpBridge = [
  "<?php",
  "/** Plugin Name: PINCODE IT Publish Bridge */",
  "if (!defined('ABSPATH')) { exit; }",
  "function pincode_revalidate_post($post_id) {",
  "  if (wp_is_post_revision($post_id) || wp_is_post_autosave($post_id)) { return; }",
  "  $post = get_post($post_id);",
  "  if (!$post || !in_array($post->post_type, array('post','page'), true)) { return; }",
  "  if (!in_array($post->post_status, array('publish','trash'), true)) { return; }",
  "  if (!defined('VERCEL_REVALIDATE_URL') || !defined('VERCEL_WEBHOOK_SECRET')) { return; }",
  "  wp_remote_post(VERCEL_REVALIDATE_URL, array('blocking'=>false, 'timeout'=>5, 'headers'=>array('Content-Type'=>'application/json', 'x-webhook-secret'=>VERCEL_WEBHOOK_SECRET), 'body'=>wp_json_encode(array('slug'=>$post->post_name,'postType'=>$post->post_type))));",
  "}",
  "add_action('save_post','pincode_revalidate_post',20);",
  "add_action('transition_post_status', function($new,$old,$post) { if ($new !== $old && in_array($new,array('publish','trash'),true)) { pincode_revalidate_post($post->ID); } },20,3);",
  "",
].join("\n");

function nextFiles(name: string): SourceFile[] {
  const pkg = { name, version: "1.0.0", private: true, scripts: { dev: "next dev", build: "next build", start: "next start", typecheck: "tsc --noEmit" },
    dependencies: { next: "16.3.7", react: "19.2.0", "react-dom": "19.2.0" },
    devDependencies: { typescript: "^5.9.3", "@types/react": "^19.2.0", "@types/react-dom": "^19.2.0", "@types/node": "^22.15.0" } };
  return [
    { path: "package.json", content: json(pkg) },
    { path: "tsconfig.json", content: json({ compilerOptions: { target:"ES2017", lib:["dom","dom.iterable","esnext"], strict:true, noEmit:true, esModuleInterop:true, module:"esnext", moduleResolution:"bundler", resolveJsonModule:true, isolatedModules:true, jsx:"react-jsx", skipLibCheck:true }, include:["next-env.d.ts","**/*.ts","**/*.tsx",".next/types/**/*.ts"], exclude:["node_modules"] }) },
    { path: "next.config.ts", content: 'import type { NextConfig } from "next";\nconst config: NextConfig = { poweredByHeader: false };\nexport default config;\n' },
    { path: "app/globals.css", content: css + "\n" },
    { path: "app/layout.tsx", content: 'import type { ReactNode } from "react";\nimport "./globals.css";\nexport const metadata = { title: ' + JSON.stringify(name) + ' };\nexport default function Layout({ children }: { children: ReactNode }) { return <html lang="en"><body>{children}</body></html>; }\n' },
    { path: "app/page.tsx", content: 'export default function Home() { return <main><div className="eyebrow">PINCODE IT / NEXT.JS</div><h1>' + name + '</h1><p>Deploy updates by pushing to GitHub. Your project is ready.</p></main>; }\n' },
    { path: ".gitignore", content: "node_modules\n.next\n.env*.local\n.vercel\n" },
  ];
}
function reactFiles(name: string): SourceFile[] {
  return [
    { path: "package.json", content: json({ name, version:"1.0.0", private:true, type:"module", scripts:{ dev:"vite", build:"tsc --noEmit && vite build", preview:"vite preview" }, dependencies:{ react:"19.2.0", "react-dom":"19.2.0" }, devDependencies:{ vite:"^7.1.0", "@vitejs/plugin-react":"^5.0.0", typescript:"^5.9.3", "@types/react":"^19.2.0", "@types/react-dom":"^19.2.0" } }) },
    { path: "tsconfig.json", content: json({ compilerOptions:{ target:"ES2022", lib:["ES2022","DOM","DOM.Iterable"], module:"ESNext", moduleResolution:"Bundler", jsx:"react-jsx", strict:true, skipLibCheck:true, noEmit:true }, include:["src","vite.config.ts"] }) },
    { path: "vite.config.ts", content: 'import { defineConfig } from "vite";\nimport react from "@vitejs/plugin-react";\nexport default defineConfig({ plugins: [react()] });\n' },
    { path: "index.html", content: '<!doctype html><html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>' + name + '</title></head><body><div id="root"></div><script type="module" src="/src/main.tsx"></script></body></html>\n' },
    { path: "src/main.tsx", content: 'import { createRoot } from "react-dom/client";\nimport App from "./App";\nimport "./style.css";\nconst element = document.getElementById("root");\nif (!element) throw new Error("Root node unavailable");\ncreateRoot(element).render(<App />);\n' },
    { path: "src/App.tsx", content: 'export default function App() { return <main><div className="eyebrow">PINCODE IT / REACT</div><h1>' + name + '</h1><p>Your React and Vite application is ready.</p></main>; }\n' },
    { path: "src/style.css", content: css + "\n" },
    { path: ".gitignore", content: "node_modules\ndist\n.vercel\n.env.local\n" },
  ];
}
export function starterFiles(type: SiteType, name: string): SourceFile[] {
  if (type === "nextjs") return nextFiles(name);
  if (type === "react") return reactFiles(name);
  if (type === "html") return [
    { path: "index.html", content: doc(name) }, { path: "style.css", content: css + "\n" },
    { path: "main.js", content: 'document.getElementById("status").textContent = "Static site ready.";\n' },
  ];
  if (type === "nodejs") return [
    { path: "index.html", content: doc(name) }, { path: "style.css", content: css + "\n" },
    { path: "main.js", content: 'fetch("/api/health").then(r=>r.json()).then(x=>{document.getElementById("status").textContent=x.status;}).catch(()=>{document.getElementById("status").textContent="API unavailable";});\n' },
    { path: "package.json", content: json({ name, version:"1.0.0", private:true, type:"module" }) },
    { path: "api/health.js", content: 'export function GET() { return Response.json({ status: "Node.js function is running", ready: true }); }\n' },
  ];
  if (type === "php") return [
    { path: "index.php", content: '<?php\ndeclare(strict_types=1);\nheader("X-Content-Type-Options: nosniff");\n$name = ' + JSON.stringify(name) + ';\n?><!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title><?= htmlspecialchars($name, ENT_QUOTES, "UTF-8") ?></title><link rel="stylesheet" href="/style.css"></head><body><main><div class="eyebrow">PINCODE IT / PHP</div><h1><?= htmlspecialchars($name, ENT_QUOTES, "UTF-8") ?></h1><p>PHP project ready for a PHP 8.3+ managed host or VPS.</p></main></body></html>\n' },
    { path: "style.css", content: css + "\n" },
    { path: "README.md", content: "# PHP hosting\n\nProvision a PHP 8.3+ host with HTTPS. Vercel does not natively install a traditional PHP application.\n" },
  ];
  if (type === "wordpress") return [
    { path: "README.md", content: "# WordPress origin\n\nInstall current WordPress on a PHP/MySQL-capable host, enable HTTPS, database backups, and WPGraphQL and official Cloudinary plugins as needed. Copy the bundled must-use plugin into wp-content/mu-plugins/. WordPress core and the database cannot be provisioned onto Vercel.\n" },
    { path: "wordpress/mu-plugins/pincode-publish.php", content: phpBridge },
    { path: ".gitignore", content: "wp-config.php\nwp-content/uploads/\n.env\n" },
  ];
  const files = nextFiles(name);
  const home = files.find(f => f.path === "app/page.tsx");
  if (home) home.content = 'import { getPosts } from "../lib/wordpress";\nexport default async function Home() { const posts = await getPosts(); return <main><div className="eyebrow">PINCODE IT / HEADLESS WORDPRESS</div><h1>' + name + '</h1><p>WPGraphQL publishing, Gutenberg editing, Vercel hosting.</p>{posts.map(post => <p key={post.slug}><a href={"/" + post.slug}>{post.title}</a></p>)}</main>; }\n';
  return [...files,
    { path: "lib/wordpress.ts", content: 'export interface Post { slug: string; title: string; content?: string | null }\ninterface GraphQLResponse { data?: { posts?: { nodes?: Post[] }; post?: Post | null }; errors?: { message: string }[] }\nexport async function wpFetch(query: string, variables: Record<string,string> = {}): Promise<GraphQLResponse> { const endpoint = process.env.WORDPRESS_GRAPHQL_URL; if (!endpoint) return { data: { posts: { nodes: [] } } }; const uri = new URL(endpoint); if (uri.protocol !== "https:") throw new Error("WordPress HTTPS required"); const response = await fetch(uri, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ query, variables }), signal: AbortSignal.timeout(8000), next: { tags: ["wordpress", "posts"], revalidate: 3600 } }); if (!response.ok) throw new Error("WPGraphQL HTTP "+response.status); const result = await response.json() as GraphQLResponse; if (result.errors?.length) throw new Error(result.errors.map(x => x.message).join("; ")); return result; }\nexport async function getPosts(): Promise<Post[]> { return (await wpFetch("query { posts(first:50) { nodes { slug title } } }")).data?.posts?.nodes ?? []; }\nexport async function getPost(slug:string): Promise<Post|null> { return (await wpFetch("query($slug:ID!) { post(id:$slug,idType:SLUG) { slug title content } }", {slug})).data?.post ?? null; }\n' },
    { path: "app/[slug]/page.tsx", content: 'import { notFound } from "next/navigation";\nimport { getPost, getPosts } from "../../lib/wordpress";\nexport const dynamicParams = true;\nexport async function generateStaticParams(){return (await getPosts()).map(post=>({slug:post.slug}));}\nexport default async function Post({params}:{params:Promise<{slug:string}>}) { const {slug}=await params; const post=await getPost(slug); if(!post)notFound(); return <main><a href="/">Home</a><h1>{post.title}</h1><article dangerouslySetInnerHTML={{__html:post.content??""}}/></main>; }\n' },
    { path: "app/api/revalidate/route.ts", content: 'import { timingSafeEqual } from "node:crypto";\nimport { revalidateTag } from "next/cache";\nexport async function POST(request:Request) { const expected=process.env.WORDPRESS_WEBHOOK_SECRET??""; const actual=request.headers.get("x-webhook-secret")??""; if(!expected||Buffer.byteLength(expected)!==Buffer.byteLength(actual)||!timingSafeEqual(Buffer.from(expected),Buffer.from(actual))) return Response.json({error:"Unauthorized"},{status:401}); const body=await request.json() as {slug?:string;postType?:string}; if(!body.slug||!/^[a-z0-9-]+$/.test(body.slug)||!["post","page"].includes(body.postType??"")) return Response.json({error:"Invalid post"},{status:400}); revalidateTag("wordpress","max"); revalidateTag("posts","max"); return Response.json({ok:true,slug:body.slug}); }\n' },
    { path: "wordpress/mu-plugins/pincode-publish.php", content: phpBridge },
    { path: ".env.example", content: "WORDPRESS_GRAPHQL_URL=\nWORDPRESS_WEBHOOK_SECRET=\nNEXT_PUBLIC_CLOUDINARY_CLOUD_NAME=\n" },
    { path: "wordpress/README.md", content: "# CMS origin\n\nInstall WordPress, WPGraphQL and the official Cloudinary plugin on a managed PHP/MySQL origin. Copy mu-plugins/pincode-publish.php to wp-content/mu-plugins and define VERCEL_REVALIDATE_URL and VERCEL_WEBHOOK_SECRET in wp-config.php. Configure WORDPRESS_GRAPHQL_URL and WORDPRESS_WEBHOOK_SECRET in Vercel. The PHP origin must be provisioned independently.\n" },
  ];
}
