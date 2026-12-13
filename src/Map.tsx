import { useEffect, useRef } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { Maximize2, LocateFixed } from "lucide-react";
import { type Point } from "./model";
import { regions } from "./regions";

export function MapView({
  point,
  onPick,
  expand,
}: {
  point: Point;
  onPick: (p: Point) => void;
  expand?: () => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const pick = useRef(onPick);
  pick.current = onPick;
  const map = useRef<L.Map | null>(null);
  const marker = useRef<L.Marker | null>(null);

  useEffect(() => {
    const m = L.map(ref.current!, {
      maxBounds: [
        [36, 10],
        [84, 190],
      ],
      zoomControl: false,
      scrollWheelZoom: !expand,
      attributionControl: false,
      minZoom: 3,
      maxZoom: 17,
      worldCopyJump: false,
    }).setView(point, 11);
    map.current = m;
    L.control
      .zoom({
        position: "topright",
        zoomInTitle: "Приблизить",
        zoomOutTitle: "Отдалить",
      })
      .addTo(m);
    const attr = L.control.attribution({ prefix: false }).addTo(m);
    attr.addAttribution(
      '<a target="_blank" rel="noopener" href="https://openfreemap.org/">OpenFreeMap</a> · <a target="_blank" rel="noopener" href="https://www.openstreetmap.org/copyright">© OpenStreetMap</a>',
    );
    const tiles = L.tileLayer(
      "https://tile.openstreetmap.org/{z}/{x}/{y}.png",
      { maxZoom: 17 },
    );
    const layers = regions.map((r) => {
      const center = m.project(r, 11);
      const bounds = L.latLngBounds(
        m.unproject(center.subtract([240, 150]), 11),
        m.unproject(center.add([240, 150]), 11),
      );
      return {
        bounds,
        layer: L.imageOverlay("/maps/" + r.id + ".webp", bounds),
      };
    });
    const dots = L.layerGroup(
      regions.map((r) =>
        L.circleMarker(r, {
          color: "#fff",
          fillColor: "#008769",
          fillOpacity: 1,
          radius: 7,
          weight: 2,
          bubblingMouseEvents: false,
        })
          .bindTooltip(r.city)
          .on("click", () => {
            pick.current(r);
            m.setView(r, 11);
          }),
      ),
    );
    function redraw() {
      const view = m.getBounds(),
        z = m.getZoom();
      let covered = false;
      for (const { layer, bounds } of layers) {
        if (z >= 10 && z <= 12 && bounds.contains(view)) {
          layer.addTo(m);
          covered = true;
        } else layer.remove();
      }
      if (!covered) tiles.addTo(m);
      else tiles.remove();
      if (z <= 8) dots.addTo(m);
      else dots.remove();
    }
    redraw();
    m.on("moveend resize", redraw);
    const pin = L.marker(point, {
      draggable: true,
      icon: L.divIcon({
        className: "pin",
        html: "<span></span>",
        iconSize: [32, 40],
        iconAnchor: [16, 37],
      }),
      title: "Место производства",
    }).addTo(m);
    marker.current = pin;
    const select = (v: L.LatLng) => {
      const { lat, lng } = v;
      if (lat >= 41 && lat <= 82 && lng >= 19 && lng <= 191)
        pick.current({ lat, lng });
    };
    pin.on("dragend", () => {
      const p = pin.getLatLng();
      pin.setLatLng(current.current);
      select(p);
    });
    m.on("click", (e) => select(e.latlng));
    const observer = new ResizeObserver(() => m.invalidateSize());
    observer.observe(ref.current!);
    return () => {
      observer.disconnect();
      m.remove();
    };
  }, []);
  const current = useRef(point);
  current.current = point;
  useEffect(() => {
    const m = map.current!;
    marker.current?.setLatLng(point);
    if (!m.getBounds().contains(point) || m.getZoom() <= 8)
      m.setView(point, 11, { animate: false });
    else if (expand) m.panTo(point, { animate: false });
  }, [point.lat, point.lng, !!expand]);
  return (
    <div className={"map " + (expand ? "mini" : "large")}>
      <div ref={ref} className="canvas" />
      {!expand && (
        <button
          className="float allCities"
          onClick={() =>
            map.current?.fitBounds(
              L.latLngBounds(regions.map((r) => L.latLng(r.lat, r.lng))),
              { padding: [35, 35] },
            )
          }
        >
          Все города
        </button>
      )}
      {expand ? (
        <button
          className="float"
          onClick={expand}
          title="Развернуть карту"
          aria-label="Развернуть карту"
        >
          <Maximize2 size={16} />
        </button>
      ) : (
        <button
          className="float"
          title="К выбранной точке"
          onClick={() => map.current?.setView(point, 11)}
        >
          <LocateFixed size={18} />
        </button>
      )}
    </div>
  );
}
