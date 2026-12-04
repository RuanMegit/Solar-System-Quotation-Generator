import { useState } from "react";
import "./Calculate.css";
import SolarSystemDiagram from "./SystemDiagram";

function Calculate() {
  // System configuration
  const [totalCost, setTotalCost] = useState<number>(15000);
  const [elecUsage, setElecUsage] = useState<number>(450);
  const [peakLoadKw, setPeakLoadKw] = useState<number>(3);
  const [panelWattage, setPanelWattage] = useState<number>(400);
  const [batteryVoltage, setBatteryVoltage] = useState<number>(24);
  const [averageSunHours, setAverageSunHours] = useState<number>(5);

  const [batteryType, setBatteryType] = useState<"lithium" | "lead-acid">(
    "lithium",
  );

  const [autonomyDays, setAutonomyDays] = useState<number>(2);
  const [systemLosses, setSystemLosses] = useState<number>(20);

  // Individual component capacities
  const [batteryUnitCapacityAh, setBatteryUnitCapacityAh] =
    useState<number>(100);

  const [inverterUnitCapacityKw, setInverterUnitCapacityKw] =
    useState<number>(5);

  // ROI inputs (South African Rand)
  const [electricityTariff, setElectricityTariff] = useState<number>(0);
  const [selfUsePercent, setSelfUsePercent] = useState<number>(60);
  const [exportRate, setExportRate] = useState<number>(0);

  // Daily electricity consumption
  const dailyConsumption = elecUsage > 0 ? elecUsage / 30 : 0;

  // Solar panel sizing
  const panelKw = panelWattage > 0 ? panelWattage / 1000 : 0;

  const energyPerPanelPerDay = panelKw * averageSunHours;

  // Account for system losses once
  const lossFactor = Math.max(0, Math.min(1, 1 - systemLosses / 100));

  // Required number of solar panels
  const panelCount =
    energyPerPanelPerDay > 0 && lossFactor > 0
      ? Math.ceil(dailyConsumption / (energyPerPanelPerDay * lossFactor))
      : 0;

  const totalPanelWatts = panelCount * panelWattage;

  // Estimated usable daily solar production
  const dailyProduction =
    (totalPanelWatts / 1000) * averageSunHours * lossFactor;

  // Battery bank sizing
  const dod = batteryType === "lithium" ? 0.8 : 0.5;
  const efficiency = batteryType === "lithium" ? 0.95 : 0.85;

  const batterySizeKwh =
    dod > 0 && efficiency > 0
      ? (dailyConsumption * autonomyDays) / (dod * efficiency)
      : 0;

  // Required battery bank capacity in Ah
  const batterySizeAh =
    batteryVoltage > 0
      ? Math.ceil((batterySizeKwh * 1000) / batteryVoltage)
      : 0;

  // Individual battery energy capacity
  const batteryUnitKwh = (batteryVoltage * batteryUnitCapacityAh) / 1000;

  // Usable energy from one individual battery
  const usableBatteryUnitKwh = batteryUnitKwh * dod * efficiency;

  // Number of individual batteries required
  const batteryCount =
    usableBatteryUnitKwh > 0
      ? Math.ceil((dailyConsumption * autonomyDays) / usableBatteryUnitKwh)
      : 0;

  // Inverter sizing
  const inverterSizeKw = peakLoadKw > 0 ? Math.ceil(peakLoadKw * 1.3) : 0;

  // Number of individual inverters required
  const inverterCount =
    inverterUnitCapacityKw > 0
      ? Math.ceil(inverterSizeKw / inverterUnitCapacityKw)
      : 0;

  // MPPT charge controller sizing
  const chargeSizeAmps =
    batteryVoltage > 0
      ? Math.ceil((totalPanelWatts / batteryVoltage) * 1.25)
      : 0;

  // ---------- ROI CALCULATIONS ----------

  // Annual household electricity consumption
  const annualUsage = dailyConsumption * 365;

  // Annual usable solar production
  const annualProduction = dailyProduction * 365;

  // Self-consumption percentage
  const selfUseFraction = Math.max(0, Math.min(1, selfUsePercent / 100));

  // Solar electricity consumed by the household
  const selfUsedKwh = Math.min(annualProduction * selfUseFraction, annualUsage);

  // Excess electricity exported to the grid
  const exportedKwh = Math.max(annualProduction - selfUsedKwh, 0);

  // Annual financial savings
  const annualSavings =
    selfUsedKwh * electricityTariff + exportedKwh * exportRate;

  // Estimated payback period in months
  const paybackMonths =
    totalCost > 0 && annualSavings > 0
      ? Math.ceil((totalCost / annualSavings) * 12)
      : null;

  // Convert months into years and remaining months
  const paybackYears =
    paybackMonths !== null ? Math.floor(paybackMonths / 12) : 0;

  const remainingMonths = paybackMonths !== null ? paybackMonths % 12 : 0;

  // Annual return on investment
  const annualRoiPct = totalCost > 0 ? (annualSavings / totalCost) * 100 : 0;

  // South African currency formatting
  const zar = new Intl.NumberFormat("en-ZA", {
    style: "currency",
    currency: "ZAR",
    maximumFractionDigits: 0,
  });

  return (
    <main className="calculator">
      {/* SYSTEM CONFIGURATION */}
      <section className="calculator-section">
        <h2>System Configuration</h2>

        <p className="section-description">
          Enter your electricity usage and select your preferred solar system
          specifications.
        </p>

        <div className="input-grid">
          <div className="input-group">
            <label htmlFor="ElecUsage">Monthly Electricity Usage (kWh)</label>
            <input
              type="number"
              id="ElecUsage"
              min="0"
              value={elecUsage}
              onChange={(e) =>
                setElecUsage(Math.max(0, Number(e.target.value)))
              }
            />
          </div>

          <div className="input-group">
            <label htmlFor="PeakLoad">Peak Simultaneous Load (kW)</label>
            <input
              type="number"
              id="PeakLoad"
              min="0"
              step="0.1"
              value={peakLoadKw}
              onChange={(e) =>
                setPeakLoadKw(Math.max(0, Number(e.target.value)))
              }
            />
          </div>

          <div className="input-group">
            <label htmlFor="PanelWattage">Solar Panel Wattage (W)</label>
            <input
              type="number"
              id="PanelWattage"
              min="1"
              value={panelWattage}
              onChange={(e) =>
                setPanelWattage(Math.max(0, Number(e.target.value)))
              }
            />
          </div>

          <div className="input-group">
            <label htmlFor="BatteryType">Battery Type</label>
            <select
              id="BatteryType"
              value={batteryType}
              onChange={(e) =>
                setBatteryType(e.target.value as "lithium" | "lead-acid")
              }
            >
              <option value="lithium">Lithium (LiFePO4)</option>
              <option value="lead-acid">Lead-Acid (AGM/GEL)</option>
            </select>
          </div>

          <div className="input-group">
            <label htmlFor="BatteryVoltage">Battery Voltage (V)</label>
            <select
              id="BatteryVoltage"
              value={batteryVoltage}
              onChange={(e) => setBatteryVoltage(Number(e.target.value))}
            >
              <option value={12}>12V</option>
              <option value={24}>24V</option>
              <option value={48}>48V</option>
            </select>
          </div>

          <div className="input-group">
            <label htmlFor="BatteryUnitCapacity">
              Individual Battery Capacity (Ah)
            </label>
            <input
              type="number"
              id="BatteryUnitCapacity"
              min="1"
              value={batteryUnitCapacityAh}
              onChange={(e) =>
                setBatteryUnitCapacityAh(Math.max(1, Number(e.target.value)))
              }
            />
          </div>

          <div className="input-group">
            <label htmlFor="InverterUnitCapacity">
              Individual Inverter Capacity (kW)
            </label>
            <input
              type="number"
              id="InverterUnitCapacity"
              min="0.1"
              step="0.1"
              value={inverterUnitCapacityKw}
              onChange={(e) =>
                setInverterUnitCapacityKw(Math.max(0.1, Number(e.target.value)))
              }
            />
          </div>

          <div className="input-group">
            <label htmlFor="SunHours">Average Sun Hours</label>
            <input
              type="number"
              id="SunHours"
              min="0.5"
              step="0.5"
              value={averageSunHours}
              onChange={(e) =>
                setAverageSunHours(Math.max(0, Number(e.target.value)))
              }
            />
          </div>

          <div className="input-group">
            <label htmlFor="AutonomyDays">Battery Autonomy (Days)</label>
            <input
              type="number"
              id="AutonomyDays"
              min="1"
              value={autonomyDays}
              onChange={(e) =>
                setAutonomyDays(Math.max(0, Number(e.target.value)))
              }
            />
          </div>

          <div className="input-group">
            <label htmlFor="SystemLosses">System Losses (%)</label>
            <input
              type="number"
              id="SystemLosses"
              min="0"
              max="90"
              value={systemLosses}
              onChange={(e) =>
                setSystemLosses(
                  Math.max(0, Math.min(90, Number(e.target.value))),
                )
              }
            />
          </div>
        </div>
      </section>

      {/* RECOMMENDED SYSTEM */}
      <section className="results-section">
        <div className="results-heading">
          <h2>Recommended System</h2>

          <p className="section-description">
            Your estimated solar system requirements.
          </p>
        </div>

        <div className="results-grid">
          <div className="result-card">
            <span className="result-label">Solar Panels</span>
            <strong>{panelCount} Panels</strong>
            <span className="result-detail">
              {totalPanelWatts.toLocaleString()} W total capacity
            </span>
          </div>

          <div className="result-card">
            <span className="result-label">Daily Production</span>
            <strong>{dailyProduction.toFixed(2)} kWh</strong>
            <span className="result-detail">Estimated per day</span>
          </div>

          <div className="result-card">
            <span className="result-label">Daily Consumption</span>
            <strong>{dailyConsumption.toFixed(2)} kWh</strong>
            <span className="result-detail">Average per day</span>
          </div>

          <div className="result-card">
            <span className="result-label">Battery Bank</span>
            <strong>{batterySizeKwh.toFixed(2)} kWh</strong>
            <span className="result-detail">
              {batterySizeAh.toLocaleString()} Ah @ {batteryVoltage} V
            </span>
          </div>

          <div className="result-card">
            <span className="result-label">Inverter</span>
            <strong>{inverterSizeKw} kW</strong>
            <span className="result-detail">Recommended inverter capacity</span>
          </div>

          <div className="result-card">
            <span className="result-label">Charge Controller</span>
            <strong>{chargeSizeAmps} A</strong>
            <span className="result-detail">MPPT charge controller</span>
          </div>
        </div>
      </section>

      {/* SOLAR SYSTEM DIAGRAM */}
      <section className="diagram-section">
        <h2>Your Solar System</h2>

        <SolarSystemDiagram
          panelCount={panelCount}
          batteryCount={batteryCount}
          inverterCount={inverterCount}
        />
      </section>

      {/* RETURN ON INVESTMENT */}
      <section className="roi-section">
        <div>
          <h2>Return on Investment</h2>

          <p className="section-description">
            Estimate your potential solar savings and system payback period.
          </p>
        </div>

        {/* ROI INPUTS */}
        <div className="input-grid">
          <div className="input-group">
            <label htmlFor="TotalCost">Total System Cost (R)</label>
            <input
              type="number"
              id="TotalCost"
              min="0"
              step="1000"
              value={totalCost}
              onChange={(e) =>
                setTotalCost(Math.max(0, Number(e.target.value)))
              }
            />
          </div>

          <div className="input-group">
            <label htmlFor="ElectricityTariff">
              Electricity Tariff (R/kWh)
            </label>
            <input
              type="number"
              id="ElectricityTariff"
              min="0"
              step="0.01"
              value={electricityTariff}
              onChange={(e) =>
                setElectricityTariff(Math.max(0, Number(e.target.value)))
              }
            />
          </div>

          <div className="input-group">
            <label htmlFor="SelfUse">Self-Consumption (%)</label>
            <input
              type="number"
              id="SelfUse"
              min="0"
              max="100"
              step="1"
              value={selfUsePercent}
              onChange={(e) =>
                setSelfUsePercent(
                  Math.max(0, Math.min(100, Number(e.target.value))),
                )
              }
            />
          </div>

          <div className="input-group">
            <label htmlFor="ExportRate">Export Tariff (R/kWh)</label>
            <input
              type="number"
              id="ExportRate"
              min="0"
              step="0.01"
              value={exportRate}
              onChange={(e) =>
                setExportRate(Math.max(0, Number(e.target.value)))
              }
            />
          </div>
        </div>

        {/* ROI RESULTS */}
        <div className="results-grid">
          <div className="result-card">
            <span className="result-label">Annual Savings</span>
            <strong>{zar.format(annualSavings)}</strong>
            <span className="result-detail">
              Estimated yearly electricity savings
            </span>
          </div>

          <div className="result-card">
            <span className="result-label">Payback Period</span>
            <strong>
              {paybackMonths !== null
                ? `${paybackYears} yr ${remainingMonths} mo`
                : "—"}
            </strong>
            <span className="result-detail">
              Estimated time to recover system cost
            </span>
          </div>

          <div className="result-card">
            <span className="result-label">Annual Return</span>
            <strong>{annualRoiPct.toFixed(1)}%</strong>
            <span className="result-detail">Annual savings ÷ system cost</span>
          </div>
        </div>

        <p className="section-description">
          Estimates exclude maintenance, battery replacements, electricity price
          increases and financing costs. Actual savings depend on household
          consumption, electricity tariffs and solar production.
        </p>
      </section>
    </main>
  );
}

export default Calculate;
