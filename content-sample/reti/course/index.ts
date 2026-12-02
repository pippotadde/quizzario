// Sample course: one chapter.
import type { CourseItem } from "../../../shared/content-types";
import c01 from "./c01";

export const CO_PARTS: Record<number, string> = { 1: "Parte di esempio" };
export const COURSE: CourseItem[] = [c01];
