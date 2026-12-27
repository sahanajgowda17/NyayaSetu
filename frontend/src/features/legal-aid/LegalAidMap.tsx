import { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import type { LegalAidOffice } from '../../types/legal';
import { pickLang } from '../../types/legal';

interface LegalAidMapProps {
  offices: LegalAidOffice[];
  lang: string;
  focusedOfficeId: string | null;
  userCoords: { lat: number; lng: number } | null;
  onSelectOffice: (officeId: string) => void;
}

/**
 * Custom inline SVG marker icon so Leaflet works reliably under any subpath
 * (e.g. GitHub Pages /NyayaSetu/) without broken PNG asset paths.
 */
function createCivicIcon(active: boolean) {
  const fill = active ? '#9E772C' : '#0B2545';
  const svg = `
    <svg xmlns="http://www.w3.org/2000/svg" width="32" height="40" viewBox="0 0 32 40">
      <path d="M16 1C7.7 1 1 7.7 1 16c0 11 15 23 15 23s15-12 15-23C31 7.7 24.3 1 16 1z" fill="${fill}" stroke="#FFFFFF" stroke-width="2.5"/>
      <circle cx="16" cy="16" r="5.5" fill="#FAF8F4"/>
    </svg>`;
  return L.divIcon({
    html: svg,
    className: 'nyayasetu-map-pin',
    iconSize: [32, 40],
    iconAnchor: [16, 40],
    popupAnchor: [0, -36],
  });
}

function createUserIcon() {
  return L.divIcon({
    html: `<div style="width:16px;height:16px;border-radius:9999px;background:#1E6040;border:3px solid #FFFFFF;box-shadow:0 0 0 4px rgba(30,96,64,0.28);"></div>`,
    className: 'nyayasetu-user-pin',
    iconSize: [16, 16],
    iconAnchor: [8, 8],
  });
}

export function LegalAidMap({
  offices,
  lang,
  focusedOfficeId,
  userCoords,
  onSelectOffice,
}: LegalAidMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const layerRef = useRef<L.LayerGroup | null>(null);
  const markerMapRef = useRef<Map<string, L.Marker>>(new Map());

  const mappableOffices = offices.filter(
    (o): o is LegalAidOffice & { lat: number; lng: number } =>
      typeof o.lat === 'number' && typeof o.lng === 'number'
  );

  // Initialize map once
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;
    const map = L.map(containerRef.current, {
      center: [12.968, 77.588],
      zoom: 13,
      scrollWheelZoom: false,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 19,
    }).addTo(map);

    layerRef.current = L.layerGroup().addTo(map);
    mapRef.current = map;

    return () => {
      map.remove();
      mapRef.current = null;
      layerRef.current = null;
    };
  }, []);

  // Update markers whenever filtered offices, language, or user coords change
  useEffect(() => {
    const map = mapRef.current;
    const group = layerRef.current;
    if (!map || !group) return;

    group.clearLayers();
    markerMapRef.current.clear();

    const bounds: L.LatLngExpression[] = [];

    for (const office of mappableOffices) {
      const marker = L.marker([office.lat, office.lng], {
        icon: createCivicIcon(office.id === focusedOfficeId),
      });

      const title = pickLang(office.name, lang);
      const directionsUrl = `https://www.google.com/maps/dir/?api=1&destination=${office.lat},${office.lng}`;
      const safeAddress = office.address ?? 'Verify address on official portal';
      const safePhone = office.phone ?? office.helpline ?? '15100';

      const popupDiv = document.createElement('div');
      popupDiv.style.minWidth = '200px';
      popupDiv.style.fontFamily = 'Inter, sans-serif';

      const titleEl = document.createElement('div');
      titleEl.style.fontWeight = '700';
      titleEl.style.color = '#0B2545';
      titleEl.style.fontSize = '13px';
      titleEl.textContent = title;

      const addrEl = document.createElement('div');
      addrEl.style.fontSize = '11px';
      addrEl.style.color = '#334155';
      addrEl.style.marginTop = '4px';
      addrEl.textContent = safeAddress;

      const phoneEl = document.createElement('div');
      phoneEl.style.fontSize = '11px';
      phoneEl.style.marginTop = '4px';
      phoneEl.style.fontWeight = '600';
      phoneEl.textContent = `Tel: ${safePhone}`;

      const linkEl = document.createElement('a');
      linkEl.href = directionsUrl;
      linkEl.target = '_blank';
      linkEl.rel = 'noopener noreferrer';
      linkEl.style.display = 'inline-block';
      linkEl.style.marginTop = '6px';
      linkEl.style.fontSize = '11px';
      linkEl.style.fontWeight = '700';
      linkEl.style.color = '#9E772C';
      linkEl.textContent = 'Open Directions ↗';

      popupDiv.append(titleEl, addrEl, phoneEl, linkEl);
      marker.bindPopup(popupDiv);
      marker.on('click', () => onSelectOffice(office.id));
      marker.addTo(group);
      markerMapRef.current.set(office.id, marker);
      bounds.push([office.lat, office.lng]);
    }

    if (userCoords) {
      L.marker([userCoords.lat, userCoords.lng], { icon: createUserIcon() })
        .bindPopup('Your approximate location (local browser only)')
        .addTo(group);
      bounds.push([userCoords.lat, userCoords.lng]);
    }

    if (bounds.length > 0 && !focusedOfficeId) {
      map.fitBounds(L.latLngBounds(bounds).pad(0.25), { maxZoom: 14 });
    }
  }, [mappableOffices, lang, focusedOfficeId, userCoords, onSelectOffice]);

  // Fly to focused office
  useEffect(() => {
    if (!focusedOfficeId || !mapRef.current) return;
    const marker = markerMapRef.current.get(focusedOfficeId);
    const target = mappableOffices.find((o) => o.id === focusedOfficeId);
    if (target && marker) {
      mapRef.current.setView([target.lat, target.lng], 15, { animate: true });
      marker.openPopup();
    }
  }, [focusedOfficeId, mappableOffices]);

  return (
    <div
      ref={containerRef}
      role="region"
      aria-label="Interactive OpenStreetMap showing legal aid authorities and courts"
      className="h-[380px] w-full rounded-md border border-ivory-300 z-0"
    />
  );
}
