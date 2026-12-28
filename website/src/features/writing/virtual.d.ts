declare module "virtual:post-frontmatter" {
  const files: Readonly<Record<string, import("./posts").FrontmatterModule>>;
  export default files;
}

declare module "virtual:post-bodies" {
  const modules: Readonly<Record<string, import("mdx/types").MDXContent>>;
  export default modules;
}
