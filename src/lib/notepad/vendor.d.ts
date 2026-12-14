declare module "turndown-plugin-gfm" {
  import type TurndownService from "turndown";
  export const gfm: TurndownService.Plugin;
  export const tables: TurndownService.Plugin;
  export const strikethrough: TurndownService.Plugin;
  export const taskListItems: TurndownService.Plugin;
}
declare module "turndown" {
  namespace TurndownService {
    type Plugin = (service: TurndownService) => void;
    interface Options { headingStyle?: string; codeBlockStyle?: string; bulletListMarker?: string; emDelimiter?: string }
  }
  class TurndownService {
    constructor(options?: TurndownService.Options);
    use(plugin: TurndownService.Plugin | TurndownService.Plugin[]): this;
    addRule(key: string, rule: { filter: string | ((node: Node) => boolean); replacement: (content: string, node: Node) => string }): this;
    turndown(html: string): string;
  }
  export default TurndownService;
}

declare module "qrcode" {
  export function toDataURL(text: string, options?: { margin?: number; width?: number; color?: { dark?: string; light?: string } }): Promise<string>;
}
