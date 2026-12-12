import type { ReactNode } from "react";
import { useParams } from "react-router-dom";
import { SkeletonList } from "./Skeleton";
import { bottlesForFlight, flightById, loadCustomFlight } from "../data/flights";
import { useBottlesReady } from "../lib/bottleStore";

// A flight can use bottles that only exist in the live catalog. Hold the tasting
// page until they have loaded; flights that already resolve render at once.
export default function WhenBottlesReady({ children }: { children: ReactNode }) {
  const { id } = useParams();
  const ready = useBottlesReady();
  const flight = id === "custom" ? loadCustomFlight() : id ? flightById(id) : null;
  if (!ready && flight && bottlesForFlight(flight).length < flight.bottleIds.length) {
    return <div className="screen"><SkeletonList rows={5} /></div>;
  }
  return <>{children}</>;
}
