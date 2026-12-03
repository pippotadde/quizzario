// Virtual modules of the web build (dev/vite-web.mjs).
declare module "virtual:qz-content" {
  import type { SubjectId } from "../../shared/subjects";
  /** URL of each subject's content JSON (/content/<id>.<hash>.json). */
  const CONTENT: Record<SubjectId, string>;
  export default CONTENT;
}
declare module "virtual:qz-fonts.css" {}
