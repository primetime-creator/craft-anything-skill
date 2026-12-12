import { crawl } from "./crawl.ts";
import { buildBlueprint } from "./blueprint.ts";
import { rebuild } from "./rebuild.ts";
import { rebrand } from "./rebrand.ts";
import { compare } from "./compare.ts";
import type { Brand, Blueprint, RunResult, SiteFile } from "./types.ts";

export { crawl, buildBlueprint, rebuild, rebrand, compare };
export type { Brand, Blueprint, RunResult, SiteFile };

export async function runCopyThat(siteUrl: string, brand?: Brand): Promise<RunResult> {
  const inventory = await crawl(siteUrl);
  if (inventory.pages.length === 0) {
    throw new Error(`could not fetch any page from ${siteUrl} — check the URL and that it is public`);
  }

  const blueprint = buildBlueprint(inventory);
  let files: SiteFile[] = rebuild(blueprint);
  const compareMd = compare(blueprint, files);
  if (brand) {
    files = rebrand(blueprint, files, brand);
  }

  files.push({ path: "blueprint.json", content: JSON.stringify(blueprint, null, 2) });
  files.push({ path: "compare.md", content: compareMd });

  return { blueprint, files, compareMd };
}
