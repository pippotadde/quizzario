// Types for dev/content-json.mjs.
import type { SubjectId } from "../shared/subjects";
export type ContentFile = { id: SubjectId; file: string; json: string };
export function buildContentJson(root: string, env?: NodeJS.ProcessEnv): Promise<ContentFile[]>;
