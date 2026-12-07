import { useEffect, useState } from "react";
import { CAMPUS_LAT, CAMPUS_LNG, distanceMeters, isInsideCampus } from "./campus";

export { CAMPUS_LAT, CAMPUS_LNG, CAMPUS_RADIUS_M, distanceMeters } from "./campus";

export type CampusGate =
  | { status: "checking" }
  | { status: "inside"; lat: number; lng: number; distance: number; accuracy: number }
  | { status: "outside"; distance: number; accuracy: number }
  | { status: "denied" }
  | { status: "unsupported" };

export function useCampusGate(): { gate: CampusGate; retry: () => void } {
  const [gate, setGate] = useState<CampusGate>({ status: "checking" });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!("geolocation" in navigator)) {
      setGate({ status: "unsupported" });
      return;
    }
    let cancelled = false;

    const read = (highAccuracy: boolean) => {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          if (cancelled) return;
          const { latitude, longitude, accuracy: rawAccuracy } = pos.coords;
          const accuracy = Math.max(0, Math.round(rawAccuracy || 0));
          const distance = Math.round(distanceMeters(latitude, longitude, CAMPUS_LAT, CAMPUS_LNG));
          setGate(
            isInsideCampus(latitude, longitude, accuracy)
              ? { status: "inside", lat: latitude, lng: longitude, distance, accuracy }
              : { status: "outside", distance, accuracy },
          );
        },
        (err) => {
          if (cancelled) return;
          // Mara ya kwanza tunatafuta GPS sahihi; ikishindikana kwa muda,
          // jaribu tena kwa usahihi wa chini kabla ya kumwambia mtumiaji.
          if (highAccuracy && (err.code === err.TIMEOUT || err.code === err.POSITION_UNAVAILABLE)) {
            read(false);
            return;
          }
          setGate({ status: "denied" });
        },
        {
          enableHighAccuracy: highAccuracy,
          timeout: highAccuracy ? 20000 : 15000,
          maximumAge: 0,
        },
      );
    };

    read(true);
    return () => {
      cancelled = true;
    };
  }, [attempt]);

  const retry = () => {
    setGate({ status: "checking" });
    setAttempt((n) => n + 1);
  };

  return { gate, retry };
}
