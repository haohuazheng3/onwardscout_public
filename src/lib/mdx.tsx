import "server-only";
import type { ComponentPropsWithoutRef, ReactNode } from "react";
import { compileMDX } from "next-mdx-remote/rsc";
import rehypeSlug from "rehype-slug";
import remarkGfm from "remark-gfm";
import { Answer, Callout, DataPoint, MdxLink } from "@/components/blog/MdxBlocks";
import { DataTable, LiveList } from "@/components/blog/DataBlocks";
import { rehypeAutolink, type AutolinkTerm } from "./autolink";
import { getPost } from "./blog";

/*
 * Compiles one article body to React on the server (at build, and when an ISR page is
 * regenerated): GitHub-flavoured markdown (tables, task lists, autolinks), heading ids for the
 * table of contents (the same ids extractHeadings() computes), and automatic internal links.
 * JavaScript expressions in MDX are blocked (next-mdx-remote's default), so component
 * attributes are plain strings.
 */

/**
 * A link to an article that is not live yet (written in a later batch, or a draft) renders as
 * plain text, so a batch can be published without a single 404; it becomes a link on the
 * first build after the target goes live. Category hubs and every other path link as usual.
 */
function BodyLink(props: ComponentPropsWithoutRef<"a">) {
  const m = typeof props.href === "string" ? /^\/blog\/([^/?#]+)\/([^/?#]+)/.exec(props.href) : null;
  if (m && m[2] !== "page" && !getPost(m[1], m[2])) return <span>{props.children}</span>;
  return <MdxLink {...props} />;
}

export const MDX_COMPONENTS = {
  Callout,
  Answer,
  DataPoint,
  DataTable,
  LiveList,
  a: BodyLink,
};

export async function renderMdx(
  source: string,
  opts: { autolink?: AutolinkTerm[]; self?: string; components?: Record<string, (props: Record<string, string>) => ReactNode> } = {},
): Promise<ReactNode> {
  const { content } = await compileMDX({
    source,
    components: { ...MDX_COMPONENTS, ...(opts.components ?? {}) },
    options: {
      parseFrontmatter: false,
      mdxOptions: {
        format: "mdx",
        remarkPlugins: [remarkGfm],
        rehypePlugins: [rehypeSlug, [rehypeAutolink, { terms: opts.autolink ?? [], self: opts.self }]],
      },
    },
  });
  return content;
}
