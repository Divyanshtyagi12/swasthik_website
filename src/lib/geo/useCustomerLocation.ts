"use client";

import { useMemo, useState, useSyncExternalStore } from "react";

import { Coordinates, isValidCoordinates } from "@/lib/geo/distance";

/*
 * The customer's location, remembered in this browser only. Rounded to
 * about 100 m: close enough for "2.4 km away", without keeping a precise
 * position around.
 */

const STORAGE_KEY = "swasthik:location";

const listeners = new Set<() => void>();

function notify() {
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  window.addEventListener("storage", listener);

  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", listener);
  };
}

const getSnapshot = () => window.localStorage.getItem(STORAGE_KEY);

const getServerSnapshot = () => null;

function parse(raw: string | null): Coordinates | null {
  try {
    const value = raw ? JSON.parse(raw) : null;

    return value && isValidCoordinates(value.latitude, value.longitude)
      ? { latitude: value.latitude, longitude: value.longitude }
      : null;
  } catch {
    return null;
  }
}

const round = (value: number) => Math.round(value * 1000) / 1000;

const ERRORS: Record<number, string> = {
  1: "Location permission is turned off. Allow it for this site in your browser settings to see distances.",
  2: "Your location couldn't be found. Please try again.",
  3: "Finding your location took too long. Please try again.",
};

export function useCustomerLocation() {
  const raw = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

  const location = useMemo(() => parse(raw), [raw]);

  const [locating, setLocating] = useState(false);
  const [error, setError] = useState("");

  const locate = () => {
    if (!navigator.geolocation) {
      setError("This browser can't share its location.");
      return;
    }

    setLocating(true);
    setError("");

    navigator.geolocation.getCurrentPosition(
      (position) => {
        window.localStorage.setItem(
          STORAGE_KEY,
          JSON.stringify({
            latitude: round(position.coords.latitude),
            longitude: round(position.coords.longitude),
          })
        );

        notify();
        setLocating(false);
      },
      (positionError) => {
        setError(ERRORS[positionError.code] || "Your location couldn't be found.");
        setLocating(false);
      },
      // A city-level fix is enough, and arrives much faster than GPS.
      { enableHighAccuracy: false, timeout: 15000, maximumAge: 10 * 60 * 1000 }
    );
  };

  const clear = () => {
    window.localStorage.removeItem(STORAGE_KEY);
    setError("");
    notify();
  };

  return { location, locating, error, locate, clear };
}
