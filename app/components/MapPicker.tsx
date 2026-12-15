
"use client";

import { useState, useEffect } from "react";
import {
  MapContainer,
  TileLayer,
  Marker,
  useMapEvents,
} from "react-leaflet";
import "leaflet/dist/leaflet.css";
import L from "leaflet";

const TEHRAN_BOUNDS: L.LatLngBoundsExpression = [
  [35.55, 51.15],
  [35.82, 51.65],
];

const tehranBounds = L.latLngBounds(TEHRAN_BOUNDS);

const customIcon = new L.Icon({
  iconUrl:
    "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png",
  iconRetinaUrl:
    "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png",
  shadowUrl:
    "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png",
  iconSize: [25, 41],
  iconAnchor: [12, 41],
});

function LocationMarker({
  onSelect,
  onInvalid,
}: {
  onSelect: (lat: number, lng: number) => void;
  onInvalid: () => void;
}) {
  const [position, setPosition] = useState<L.LatLng | null>(null);

  useMapEvents({
    click(e) {
      if (!tehranBounds.contains(e.latlng)) {
        onInvalid();
        return;
      }

      setPosition(e.latlng);
      onSelect(e.latlng.lat, e.latlng.lng);
    },
  });

  return position === null ? null : (
    <Marker position={position} icon={customIcon} />
  );
}

export default function MapPicker({
  onSelect,
}: {
  onSelect: (lat: number, lng: number) => void;
}) {
  const [isMounted, setIsMounted] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    setIsMounted(true);
  }, []);

  if (!isMounted) {
    return (
      <div className="h-64 bg-slate-100 rounded-xl animate-pulse flex items-center justify-center text-slate-400">
        در حال بارگذاری نقشه...
      </div>
    );
  }

  return (
    <div className="space-y-2">
      <div className="h-64 rounded-xl overflow-hidden border border-slate-200 z-0 relative">
        <MapContainer
          center={[35.6892, 51.389]}
          zoom={12}
          minZoom={10}
          maxZoom={18}
          maxBounds={TEHRAN_BOUNDS}
          maxBoundsViscosity={1}
          style={{ height: "100%", width: "100%" }}
        >
          <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />

          <LocationMarker
            onSelect={(lat, lng) => {
              setError("");
              onSelect(lat, lng);
            }}
            onInvalid={() => {
              setError("انتخاب موقعیت خارج از محدوده ارسال تهران مجاز نیست.");
            }}
          />
        </MapContainer>

        <div className="absolute top-2 right-2 bg-white/95 px-3 py-2 rounded-lg text-xs font-bold text-slate-700 shadow-sm z-[400]">
          محل تحویل را داخل تهران انتخاب کنید
        </div>
      </div>

      {error && (
        <div className="bg-red-50 text-red-600 border border-red-200 rounded-xl p-3 text-sm font-bold">
          {error}
        </div>
      )}
    </div>
  );
}
