/* Which set of table dimensions is in force: compact, unfolded, full, or wide.
 * Follows the viewport as it resizes, turns or unfolds. */

import {
  COMPACT,
  COMPACT_QUERY,
  FULL,
  UNFOLDED,
  UNFOLDED_QUERY,
  WIDE,
  WIDE_QUERY,
  type Metrics,
} from "./metrics";
import { useMediaQuery } from "./useMediaQuery";

export function useMetrics(): Metrics {
  const unfolded = useMediaQuery(UNFOLDED_QUERY);
  const compact = useMediaQuery(COMPACT_QUERY);
  const wide = useMediaQuery(WIDE_QUERY);

  if (unfolded) return UNFOLDED;
  if (compact) return COMPACT;
  if (wide) return WIDE;
  return FULL;
}
