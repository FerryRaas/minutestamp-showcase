import { MOMENTS, momentMinute, type Moment } from "@/lib/moments/moments";
import { getHeldClaim } from "@/lib/registry/cached";

// The moments still free (2026-10-04, the owner's rule): one that is being claimed or entered
// leaves the lists, and returns only if its hold runs out. Each read is the day's cached one,
// revalidated whenever a claim on that day changes, so the lists follow the registry.

export async function availableMoments(moments: readonly Moment[] = MOMENTS): Promise<Moment[]> {
  const held = await Promise.all(moments.map((moment) => getHeldClaim(moment.date, momentMinute(moment))));
  return moments.filter((_, index) => held[index] === null);
}
