export interface PageRegion {
  name: string;
  layout: string;
  children: string[];
}

export interface BlueprintPage {
  path: string;
  title: string;
  regions: PageRegion[];
}

export interface Tokens {
  colors: Record<string, string>;
  type: Record<string, string>;
  space: Record<string, string>;
  radius: Record<string, string>;
  shadows: Record<string, string>;
}

export interface ComponentShape {
  name: string;
  "used-on": string[];
  states: string[];
}

export interface Blueprint {
  source: string;
  mode: "full" | "structural";
  pages: BlueprintPage[];
  tokens: Tokens;
  components: ComponentShape[];
  responsive: { breakpoints: string[]; changes: string[] };
  interactions: string[];
  assets: { keep: string[]; placeholder: string[] };
}

export interface Inventory {
  base: string;
  origin: string;
  pages: { path: string; html: string }[];
  css: { url: string; text: string }[];
  assetUrls: string[];
}

export interface Brand {
  name: string;
  tagline: string;
  colors: { accent: string; bg: string; text: string };
  font: string;
  copy: Record<string, string>;
  logo: string;
}

export interface SiteFile {
  path: string;
  content: string;
}

export interface RunResult {
  blueprint: Blueprint;
  files: SiteFile[];
  compareMd: string;
}
