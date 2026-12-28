// The sentence the whole site takes apart, as Qwen3.5-2B reads it. Measured for this site (docs/SOURCES.md).

export const WORDS = ["The", " owl", " sleeps", " by", " day", " and", " hunts", " at"];
export const IDS = [760, 50514, 68967, 539, 1834, 321, 89632, 506];
export const MODEL = "Qwen3.5-2B";
/** What it expects next, and how sure it is. */
export const NEXT: [string, number][] = [[" night", 0.97], [" the", 0.0029], [" dusk", 0.0028], [" dawn", 0.0013]];
