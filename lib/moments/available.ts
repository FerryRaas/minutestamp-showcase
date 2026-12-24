import { MOMENTS, momentMinute, type Moment } from "@/lib/moments/moments";
import { getHeldAmong } from "@/lib/registry/cached";

// The moments still free (2026-10-04, the owner's rule): one that is being claimed or entered
// leaves the lists, and returns only if its hold runs out. One cached read for them all,
// revalidated whenever a claim on any of their days changes, so the lists follow the registry.

export async function availableMoments(moments: readonly Moment[] = MOMENTS): Promise<Moment[]> {
  const held = await getHeldAmong(moments.map((moment) => ({ date: moment.date, minuteIndex: momentMinute(moment) })));
  const taken = new Set(held.map((minute) => `${minute.date} ${minute.minuteIndex}`));
  return moments.filter((moment) => !taken.has(`${moment.date} ${momentMinute(moment)}`));
}
