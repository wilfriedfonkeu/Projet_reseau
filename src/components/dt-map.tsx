"use client";

import { useCallback, useEffect, useRef } from "react";
import type {
  DivIcon,
  Icon as LeafletIcon,
  LayerGroup,
  Map as LeafletMap,
} from "leaflet";
import iconRetinaUrl from "leaflet/dist/images/marker-icon-2x.png";
import iconUrl from "leaflet/dist/images/marker-icon.png";
import shadowUrl from "leaflet/dist/images/marker-shadow.png";
import "leaflet/dist/leaflet.css";
import { useLang } from "@/src/lib/lang";

interface MapHotel {
  id: string;
  name: string;
  city: string;
  lat: number;
  lng: number;
  pricePerNight: number;
}

interface MapProps {
  hotels: MapHotel[];
  onSelectHotel?: (hotelId: string) => void;
  selectedHotelId?: string | null;
}

interface MapIcons {
  defaultIcon: LeafletIcon;
  selectedIcon: DivIcon;
}

type LeafletModule = typeof import("leaflet");

/**
 * Selon le bundler, un import d'asset retourne soit l'URL (Turbopack/Next 16),
 * soit un objet `StaticImageData` avec `.src` (webpack). On normalise les deux.
 */
function assetSrc(asset: unknown): string {
  if (typeof asset === "string") return asset;
  const src = (asset as { src?: unknown } | null)?.src;
  return typeof src === "string" ? src : "";
}

function getFocus(hotels: MapHotel[], selectedHotelId?: string | null) {
  const focused = hotels.find((hotel) => hotel.id === selectedHotelId) ?? hotels[0];
  const valid = Boolean(
    focused && Number.isFinite(focused.lat) && Number.isFinite(focused.lng)
  );
  return {
    lat: valid ? focused!.lat : 4.05,
    lng: valid ? focused!.lng : 9.7,
    zoom: valid ? 11 : 6,
  };
}

/** Icônes construites à partir des assets locaux fournis par Leaflet. */
function createIcons(L: LeafletModule): MapIcons {
  const markerIcon = assetSrc(iconUrl);
  const markerIconRetina = assetSrc(iconRetinaUrl);
  const markerShadow = assetSrc(shadowUrl);

  const defaultIcon = new L.Icon({
    iconRetinaUrl: markerIconRetina,
    iconUrl: markerIcon,
    shadowUrl: markerShadow,
    iconSize: [25, 41],
    iconAnchor: [12, 41],
    popupAnchor: [1, -34],
    shadowSize: [41, 41],
  });

  const wrapper = document.createElement("span");
  wrapper.style.position = "relative";
  wrapper.style.display = "block";
  wrapper.style.width = "25px";
  wrapper.style.height = "41px";
  wrapper.style.lineHeight = "0";

  const shadow = document.createElement("img");
  shadow.src = markerShadow;
  shadow.alt = "";
  shadow.style.position = "absolute";
  shadow.style.top = "30px";
  shadow.style.left = "-8px";
  shadow.style.width = "41px";
  shadow.style.height = "41px";

  const pin = document.createElement("img");
  pin.src = markerIcon;
  pin.alt = "";
  pin.style.position = "relative";
  pin.style.width = "25px";
  pin.style.height = "41px";
  pin.style.filter = "hue-rotate(-110deg) saturate(1.6)";
  wrapper.append(shadow, pin);

  const selectedIcon = L.divIcon({
    className: "dt-map-selected-marker",
    html: wrapper,
    iconSize: [25, 41],
    iconAnchor: [12, 41],
    popupAnchor: [1, -34],
  });

  return { defaultIcon, selectedIcon };
}

function buildPopupContent(
  hotel: MapHotel,
  isSelected: boolean,
  label: string,
  selectedLabel: string,
  perNight: string,
  onSelect?: () => void
): HTMLElement {
  const wrapper = document.createElement("div");
  wrapper.className = "text-center font-sans";

  const title = document.createElement("h4");
  title.className = "font-bold text-foreground";
  title.textContent = hotel.name;

  const city = document.createElement("p");
  city.className = "text-sm text-muted-foreground mb-2";
  city.textContent = hotel.city;

  const price = document.createElement("div");
  price.className = "font-bold text-brand mb-2";
  price.textContent = `${hotel.pricePerNight.toLocaleString()} ${perNight}`;

  wrapper.append(title, city, price);

  if (onSelect) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = `px-3 py-1 text-xs rounded font-bold w-full ${
      isSelected ? "bg-brand-dark text-white" : "bg-brand text-white"
    }`;
    button.textContent = isSelected ? selectedLabel : label;
    button.addEventListener("click", onSelect);
    wrapper.append(button);
  }

  return wrapper;
}

/**
 * Carte Leaflet pilotée de façon impérative : Leaflet n'est pas un composant
 * React et ne supporte pas les doubles initialisations du StrictMode. Le cycle
 * de vie de la carte est donc isolé dans une ref, et seuls les marqueurs sont
 * reconstruits quand les props changent.
 */
export function DtMap({ hotels, onSelectHotel, selectedHotelId }: MapProps) {
  const { t } = useLang();
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<LeafletMap | null>(null);
  const leafletRef = useRef<LeafletModule | null>(null);
  const layerRef = useRef<LayerGroup | null>(null);
  const iconsRef = useRef<MapIcons | null>(null);
  const selectRef = useRef(onSelectHotel);
  const renderRef = useRef<() => void>(() => undefined);
  const initialFocusRef = useRef(getFocus(hotels, selectedHotelId));

  const renderMarkers = useCallback(() => {
    const map = mapRef.current;
    const L = leafletRef.current;
    const layer = layerRef.current;
    const icons = iconsRef.current;
    if (!map || !L || !layer || !icons) return;

    layer.clearLayers();

    const focus = getFocus(hotels, selectedHotelId);
    map.invalidateSize();
    map.flyTo([focus.lat, focus.lng], focus.zoom, { duration: 0.8 });

    for (const hotel of hotels) {
      if (!Number.isFinite(hotel.lat) || !Number.isFinite(hotel.lng)) continue;
      const isSelected = selectedHotelId === hotel.id;
      const marker = L.marker([hotel.lat, hotel.lng], {
        icon: isSelected ? icons.selectedIcon : icons.defaultIcon,
      });
      marker.bindPopup(
        buildPopupContent(
          hotel,
          isSelected,
          t("map_select_hotel"),
          t("map_selected_hotel"),
          t("per_night"),
          onSelectHotel
            ? () => {
                selectRef.current?.(hotel.id);
              }
            : undefined
        )
      );
      layer.addLayer(marker);
    }
  }, [hotels, onSelectHotel, selectedHotelId, t]);

  useEffect(() => {
    selectRef.current = onSelectHotel;
  }, [onSelectHotel]);

  useEffect(() => {
    renderRef.current = renderMarkers;
    renderMarkers();
  }, [renderMarkers]);

  useEffect(() => {
    let cancelled = false;
    let created: LeafletMap | null = null;

    const init = async () => {
      const L = await import("leaflet");
      if (cancelled || !containerRef.current || mapRef.current) return;

      const icons = createIcons(L);
      const { lat, lng, zoom } = initialFocusRef.current;
      created = L.map(containerRef.current, { center: [lat, lng], zoom });
      L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        attribution:
          '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
      }).addTo(created);
      layerRef.current = L.layerGroup().addTo(created);
      iconsRef.current = icons;
      leafletRef.current = L;
      mapRef.current = created;

      // Le chargement de Leaflet est asynchrone : on applique le dernier rendu
      // connu (props + langue à jour) une fois la carte réellement montée.
      renderRef.current();
    };

    void init();

    return () => {
      cancelled = true;
      // En dev/StrictMode, une initialisation interrompue peut laisser un layer
      // partiel : on ne laisse pas l'erreur de teardown casser le montage suivant.
      try {
        created?.remove();
      } catch {
        // Carte déjà détachée ou marqueur partiellement initialisé.
      }
      mapRef.current = null;
      leafletRef.current = null;
      layerRef.current = null;
      iconsRef.current = null;
    };
  }, []);

  return (
    <div
      ref={containerRef}
      className="h-full w-full rounded-xl z-0 relative"
      aria-label={t("map_heading")}
    />
  );
}
