"use client";

import { FormEvent, useState } from "react";

import {
  Coordinates,
  googleMapsUrl,
  isValidCoordinates,
} from "@/lib/geo/distance";

const GEOLOCATION_ERRORS: Record<number, string> = {
  1: "Location permission was denied. Allow it in your browser, or enter the coordinates yourself.",
  2: "Your location couldn't be found. Try again, or enter the coordinates yourself.",
  3: "Finding your location took too long. Try again.",
};

/*
 * Pin a centre on the map: from the device's GPS (best done while at the
 * centre) or by pasting coordinates copied from Google Maps.
 */

export default function LocationPicker({
  value,
  editable,
  onSave,
}: {
  value?: Partial<Coordinates>;
  editable: boolean;
  onSave: (coordinates: Coordinates) => Promise<void>;
}) {
  const [latitude, setLatitude] = useState(value?.latitude?.toString() || "");
  const [longitude, setLongitude] = useState(
    value?.longitude?.toString() || ""
  );

  const [locating, setLocating] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);

  const lat = Number(latitude);
  const lng = Number(longitude);

  const valid =
    latitude.trim() !== "" &&
    longitude.trim() !== "" &&
    isValidCoordinates(lat, lng);

  const useCurrentLocation = () => {
    if (!navigator.geolocation) {
      setError("This browser can't share its location.");
      return;
    }

    setLocating(true);
    setError("");
    setSaved(false);

    navigator.geolocation.getCurrentPosition(
      (position) => {
        setLatitude(position.coords.latitude.toFixed(6));
        setLongitude(position.coords.longitude.toFixed(6));
        setLocating(false);
      },
      (positionError) => {
        setError(
          GEOLOCATION_ERRORS[positionError.code] ||
            "Your location couldn't be found."
        );
        setLocating(false);
      },
      { enableHighAccuracy: true, timeout: 15000 }
    );
  };

  // Google Maps copies coordinates as "28.98, 77.70"; accept that pasted
  // into either box.
  const handlePaste = (text: string) => {
    const match = text.match(/(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)/);

    if (!match) {
      return false;
    }

    setLatitude(match[1]);
    setLongitude(match[2]);
    setSaved(false);

    return true;
  };

  const save = async (event: FormEvent) => {
    event.preventDefault();

    if (!valid) {
      setError("Enter a valid latitude and longitude.");
      return;
    }

    setSaving(true);
    setError("");

    try {
      await onSave({ latitude: lat, longitude: lng });
      setSaved(true);
    } catch (error) {
      setError(error instanceof Error ? error.message : "Failed to save");
    } finally {
      setSaving(false);
    }
  };

  const inputClass =
    "mt-1 w-full rounded border px-3 py-2 disabled:bg-gray-50 disabled:text-gray-600";

  return (
    <form onSubmit={save} className="space-y-4">
      {editable && (
        <div className="text-sm text-gray-600">
          <p>Customers see how far your centre is from them. Either:</p>
          <ul className="mt-1 list-disc pl-5">
            <li>
              press <span className="font-medium">Use my current location</span>{" "}
              while you are at the centre, or
            </li>
            <li>
              in Google Maps, right-click your centre, click the coordinates to
              copy them, and paste them below.
            </li>
          </ul>
        </div>
      )}

      <fieldset disabled={!editable || saving} className="grid gap-4 sm:grid-cols-2">
        <label className="block text-sm font-medium">
          Latitude
          <input
            value={latitude}
            onChange={(event) => {
              setSaved(false);
              setLatitude(event.target.value);
            }}
            onPaste={(event) => {
              if (handlePaste(event.clipboardData.getData("text"))) {
                event.preventDefault();
              }
            }}
            inputMode="decimal"
            placeholder="28.984500"
            className={inputClass}
          />
        </label>

        <label className="block text-sm font-medium">
          Longitude
          <input
            value={longitude}
            onChange={(event) => {
              setSaved(false);
              setLongitude(event.target.value);
            }}
            onPaste={(event) => {
              if (handlePaste(event.clipboardData.getData("text"))) {
                event.preventDefault();
              }
            }}
            inputMode="decimal"
            placeholder="77.706400"
            className={inputClass}
          />
        </label>
      </fieldset>

      <div className="flex flex-wrap items-center gap-4 text-sm">
        {editable && (
          <button
            type="button"
            onClick={useCurrentLocation}
            disabled={locating || saving}
            className="rounded border px-4 py-2 font-medium hover:bg-gray-50 disabled:text-gray-400"
          >
            {locating ? "Finding location..." : "Use my current location"}
          </button>
        )}

        {valid && (
          <a
            href={googleMapsUrl({ latitude: lat, longitude: lng })}
            target="_blank"
            rel="noreferrer"
            className="font-medium text-blue-600 underline"
          >
            Check on Google Maps
          </a>
        )}
      </div>

      {editable && (
        <div className="flex items-center gap-4">
          <button
            type="submit"
            disabled={saving || !valid}
            className="rounded bg-blue-600 px-4 py-2 font-medium text-white disabled:bg-gray-400"
          >
            {saving ? "Saving..." : "Save location"}
          </button>

          {saved && <span className="text-sm text-green-700">Saved</span>}
        </div>
      )}

      {error && <p className="text-sm text-red-600">{error}</p>}
    </form>
  );
}
