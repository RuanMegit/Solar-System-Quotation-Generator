import "./SystemDiagram.css";

interface SolarSystemDiagramProps {
  panelCount: number;
  batteryCount: number;
  inverterCount: number;
}

function SolarSystemDiagram({
  panelCount,
  batteryCount,
  inverterCount,
}: SolarSystemDiagramProps) {
  const panels = Array.from(
    { length: Math.max(0, panelCount) },
    (_, index) => index,
  );

  const batteries = Array.from(
    { length: Math.max(0, batteryCount) },
    (_, index) => index,
  );

  const inverters = Array.from(
    { length: Math.max(0, inverterCount) },
    (_, index) => index,
  );

  return (
    <div className="solar-diagram">
      <div className="diagram-layout">
        {/* SOLAR PANELS */}
        <div className="diagram-group">
          {panels.map((panel) => (
            <svg
              key={panel}
              viewBox="0 0 50 40"
              className="diagram-component"
              aria-hidden="true"
            >
              <rect
                x="2"
                y="2"
                width="46"
                height="32"
                rx="2"
                className="diagram-panel"
              />

              <path
                d="M 17 2 V 34 M 33 2 V 34 M 2 18 H 48"
                className="diagram-panel-grid"
              />
            </svg>
          ))}
        </div>

        {/* CONNECTION */}
        <div className="diagram-connector" />

        {/* INVERTERS */}
        <div className="diagram-group">
          {inverters.map((inverter) => (
            <svg
              key={inverter}
              viewBox="0 0 40 55"
              className="diagram-component"
              aria-hidden="true"
            >
              <rect
                x="2"
                y="2"
                width="36"
                height="51"
                rx="5"
                className="diagram-equipment"
              />

              <rect
                x="8"
                y="9"
                width="24"
                height="16"
                rx="2"
                className="diagram-screen"
              />

              <circle cx="12" cy="36" r="2" className="diagram-indicator" />

              <circle cx="20" cy="36" r="2" className="diagram-indicator" />

              <circle cx="28" cy="36" r="2" className="diagram-indicator" />
            </svg>
          ))}
        </div>

        {/* CONNECTION */}
        <div className="diagram-connector" />

        {/* BATTERIES */}
        <div className="diagram-group">
          {batteries.map((battery) => (
            <svg
              key={battery}
              viewBox="0 0 40 50"
              className="diagram-component"
              aria-hidden="true"
            >
              <rect
                x="3"
                y="6"
                width="34"
                height="42"
                rx="5"
                className="diagram-equipment"
              />

              <rect
                x="13"
                y="2"
                width="14"
                height="4"
                rx="1"
                className="diagram-detail"
              />

              <path
                d="M 23 13 L 15 28 H 22 L 18 40 L 29 23 H 22 Z"
                className="diagram-battery-symbol"
              />
            </svg>
          ))}
        </div>
      </div>
    </div>
  );
}

export default SolarSystemDiagram;
