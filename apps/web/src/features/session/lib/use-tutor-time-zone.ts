import { resolveTimeZone } from "~/shared/lib/time-zone";
import { useSessionStore } from "../model";

export function useTutorTimeZone(): string {
  const timeZone = useSessionStore((state) => state.user?.timeZone);

  return resolveTimeZone(timeZone);
}
