import { useMemo, useState } from "react";
import "./Calculate.css";
import Quotation from "./Quotation";
import type { Company } from "../login/Login";
import { NumberField, ResultCard, SelectField, TextField } from "./Fields";
import {
  ASSUMPTIONS,
  DEFAULT_SELF_USE,
  LABELS,
  calculateSystem,
  formatNumber,
  formatPayback,
  zar,
  type CalcInput,
  type GridConnection,
  type InstallationPreference,
  type PropertyType,
  type QuotationData,
  type SystemType,
  type WarningArea,
} from "./solarCalc";

// Every value the form collects, in one object.
interface FormState extends CalcInput {
  clientName: string;
  clientEmail: string;
  clientPhone: string;
  propertyAddress: string;
  propertyType: PropertyType;
  installationPreference: InstallationPreference;
}

const DEFAULTS: FormState = {
  clientName: "",
  clientEmail: "",
  clientPhone: "",
  propertyAddress: "",
  propertyType: "residential",
  gridConnection: "connected",
  systemType: "hybrid",
  installationPreference: "roof",

  yearUsageKwh: 8400,
  peakSunHours: 4,

  panelWatts: 500,
  panelPrice: 1800,

  systemDcVoltage: 48,
  batteryVoltage: 48,
  batteryAh: 100,
  batteryPrice: 11000,

  backupHours: 4,
  criticalLoadKw: 1.5,
  autonomyDays: 1,

  peakLoadKw: 3,
  inverterKw: 8,
  inverterPrice: 22000,

  // Placeholder installation costs. Replace with your real pricing.
  mountingCableCost: 10000,
  labourCost: 12000,
  dbComplianceCost: 6000,

  // Placeholder tariff. Replace with the client's actual rate.
  tariff: 3,
  exportRate: 0,
  selfUsePercent: DEFAULT_SELF_USE.hybrid,
};

const VOLTAGE_OPTIONS = [
  { value: 12, label: "12 V" },
  { value: 24, label: "24 V" },
  { value: 48, label: "48 V" },
];

// Turns a label map into <select> options.
const toOptions = <T extends string>(labels: Record<T, string>) =>
  (Object.keys(labels) as T[]).map((value) => ({
    value,
    label: labels[value],
  }));

const EMAIL_PATTERN = /^\S+@\S+\.\S+$/;
const PHONE_PATTERN = /^[+()\d\s-]{9,}$/;

interface CalculateProps {
  company?: Company;
  onQuotationSaved?: () => void;
}

function Calculate({ company, onQuotationSaved }: CalculateProps) {
  const [form, setForm] = useState<FormState>(DEFAULTS);

  const set = <K extends keyof FormState>(key: K, value: FormState[K]) =>
    setForm((current) => ({ ...current, [key]: value }));

  // Changing the system type also resets self-consumption to a sensible default.
  const changeSystemType = (systemType: SystemType) =>
    setForm((current) => ({
      ...current,
      systemType,
      selfUsePercent: DEFAULT_SELF_USE[systemType],
    }));

  const result = useMemo(() => calculateSystem(form), [form]);

  // Shows the warnings that belong to one section.
  const warningsFor = (area: WarningArea) => {
    const list = result.warnings.filter((w) => w.area === area);
    if (list.length === 0) return null;

    return (
      <ul className="warning-list" role="alert">
        {list.map((w) => (
          <li key={w.message}>{w.message}</li>
        ))}
      </ul>
    );
  };

  // -----------------------------------------------------
  // Validation
  // -----------------------------------------------------

  const email = form.clientEmail.trim();
  const phone = form.clientPhone.trim();
  const emailError =
    email && !EMAIL_PATTERN.test(email)
      ? "Enter a valid email address."
      : undefined;
  const phoneError =
    phone && !PHONE_PATTERN.test(phone)
      ? "Enter a valid phone number."
      : undefined;

  const blockers: string[] = [];
  if (!form.clientName.trim()) blockers.push("Enter the client's name.");
  if (emailError) blockers.push(emailError);
  if (phoneError) blockers.push(phoneError);
  if (form.yearUsageKwh <= 0)
    blockers.push("Enter a 12-month electricity usage above zero.");
  if (form.peakSunHours <= 0) blockers.push("Enter peak sun hours above zero.");
  if (form.peakLoadKw <= 0)
    blockers.push("Enter a peak simultaneous load above zero.");

  const showBackupInputs =
    form.systemType !== "grid-tied" && form.systemType !== "off-grid";
  const isOffGrid = form.systemType === "off-grid";

  // -----------------------------------------------------
  // Data for the quotation
  // -----------------------------------------------------

  const quotationData: QuotationData = {
    client: {
      name: form.clientName,
      email: form.clientEmail,
      phone: form.clientPhone,
    },
    property: {
      address: form.propertyAddress,
      type: form.propertyType,
      gridConnection: form.gridConnection,
    },
    requirements: {
      systemType: form.systemType,
      installationPreference: form.installationPreference,
      backupHours: form.backupHours,
      criticalLoadKw: form.criticalLoadKw,
      autonomyDays: form.autonomyDays,
    },
    specs: {
      panelWatts: form.panelWatts,
      batteryVoltage: form.batteryVoltage,
      batteryAh: form.batteryAh,
      systemDcVoltage: form.systemDcVoltage,
      inverterKw: form.inverterKw,
    },
    tariff: form.tariff,
    result,
  };

  return (
    <main className="calculator">
      {/* ---------- 1. CLIENT AND PROPERTY ---------- */}
      <section className="calculator-section">
        <h2>Client & Property</h2>

        <p className="section-description">
          The client's contact details and basic property information.
        </p>

        <div className="input-grid">
          <TextField
            id="ClientName"
            label="Client Name"
            placeholder="Enter client's full name"
            value={form.clientName}
            onChange={(v) => set("clientName", v)}
          />
          <TextField
            id="ClientEmail"
            label="Email Address"
            type="email"
            placeholder="Enter email address"
            value={form.clientEmail}
            error={emailError}
            onChange={(v) => set("clientEmail", v)}
          />
          <TextField
            id="ClientPhone"
            label="Contact Number"
            type="tel"
            placeholder="Enter contact number"
            value={form.clientPhone}
            error={phoneError}
            onChange={(v) => set("clientPhone", v)}
          />
          <TextField
            id="PropertyAddress"
            label="Property Address"
            placeholder="Enter property address"
            value={form.propertyAddress}
            onChange={(v) => set("propertyAddress", v)}
          />
          <SelectField
            id="PropertyType"
            label="Property Type"
            value={form.propertyType}
            options={toOptions(LABELS.propertyType)}
            onChange={(v) => set("propertyType", v)}
          />
          <SelectField
            id="GridConnection"
            label="Grid Connection"
            value={form.gridConnection}
            options={toOptions(LABELS.gridConnection)}
            onChange={(v: GridConnection) => set("gridConnection", v)}
          />
        </div>
      </section>

      {/* ---------- 2. SYSTEM TYPE AND ENERGY USAGE ---------- */}
      <section className="calculator-section">
        <h2>System Type & Energy Usage</h2>

        <p className="section-description">
          What the client wants, and how much electricity they use. Everything
          below is sized from this.
        </p>

        <div className="input-grid">
          <SelectField
            id="SystemType"
            label="Required System Type"
            value={form.systemType}
            options={toOptions(LABELS.systemType)}
            onChange={changeSystemType}
          />
          <SelectField
            id="InstallationPreference"
            label="Preferred Installation Location"
            value={form.installationPreference}
            options={toOptions(LABELS.installation)}
            onChange={(v) => set("installationPreference", v)}
          />
          <NumberField
            id="ElecUsage"
            label="12 Month Electricity Usage (kWh)"
            value={form.yearUsageKwh}
            onChange={(v) => set("yearUsageKwh", v)}
          />
        </div>

        {warningsFor("system")}

        <div className="results-grid results-grid--spaced">
          <ResultCard
            label="Average Monthly Consumption"
            value={`${formatNumber(result.averageMonthlyKwh)} kWh`}
            detail="Annual usage divided by 12 months"
          />
          <ResultCard
            label="Daily Electricity Consumption"
            value={`${formatNumber(result.dailyKwh)} kWh`}
            detail="Annual usage divided by 365 days"
          />
        </div>
      </section>

      {/* ---------- 3. SOLAR PANELS ---------- */}
      <section className="calculator-section">
        <h2>Solar Panels</h2>

        <p className="section-description">
          Panels are sized so the array covers the daily consumption, allowing
          for a {ASSUMPTIONS.performanceRatio * 100}% performance ratio.
        </p>

        <div className="input-grid">
          <NumberField
            id="PanelWattage"
            label="Solar Panel Wattage (W)"
            value={form.panelWatts}
            min={1}
            onChange={(v) => set("panelWatts", v)}
          />
          <NumberField
            id="PanelPrice"
            label="Price per Solar Panel (R)"
            value={form.panelPrice}
            step={0.01}
            onChange={(v) => set("panelPrice", v)}
          />
          <NumberField
            id="SunHours"
            label="Average Peak Sun Hours per Day"
            value={form.peakSunHours}
            max={12}
            step={0.5}
            onChange={(v) => set("peakSunHours", v)}
          />
        </div>

        <div className="results-grid results-grid--spaced">
          <ResultCard
            label="Required Solar Array"
            value={
              result.requiredArrayKw > 0
                ? `${formatNumber(result.requiredArrayKw)} kWp`
                : "—"
            }
            detail="Before rounding to whole panels"
          />
          <ResultCard
            label="Recommended Solar Panels"
            value={result.panelCount > 0 ? `${result.panelCount} panels` : "—"}
            detail={`${formatNumber(result.arrayKw)} kWp installed`}
          />
          <ResultCard
            label="Daily Solar Production"
            value={
              result.panelCount > 0
                ? `${formatNumber(result.dailyProductionKwh)} kWh`
                : "—"
            }
            detail="Installed array, sun hours and performance ratio"
          />
          <ResultCard
            label="Solar Panel Cost"
            value={zar(result.panelCost)}
            detail={`${result.panelCount} × ${zar(form.panelPrice)}, excl. VAT`}
          />
        </div>
      </section>

      {/* ---------- 4. BATTERIES ---------- */}
      <section className="calculator-section">
        <h2>Batteries</h2>

        {!result.batteryRequired ? (
          <p className="section-description">
            Grid-tied systems have no battery storage. Choose Hybrid or Off-grid
            under System Type if the client needs batteries.
          </p>
        ) : (
          <>
            <p className="section-description">
              {isOffGrid
                ? "Off-grid batteries are sized to cover the average daily consumption for the selected number of days."
                : "Batteries are sized to run the critical load for the backup duration. Only include the appliances that must stay on during an outage."}
            </p>

            <div className="input-grid">
              {showBackupInputs && (
                <>
                  <NumberField
                    id="CriticalLoad"
                    label="Critical Load During Outage (kW)"
                    value={form.criticalLoadKw}
                    step={0.1}
                    onChange={(v) => set("criticalLoadKw", v)}
                  />
                  <NumberField
                    id="BackupHours"
                    label="Required Backup Duration (Hours)"
                    value={form.backupHours}
                    max={24}
                    step={0.5}
                    onChange={(v) => set("backupHours", v)}
                  />
                </>
              )}
              {isOffGrid && (
                <NumberField
                  id="AutonomyDays"
                  label="Required Battery Autonomy (Days)"
                  value={form.autonomyDays}
                  min={1}
                  max={7}
                  onChange={(v) => set("autonomyDays", v)}
                />
              )}
              <SelectField
                id="SystemDcVoltage"
                label="Inverter Battery Voltage (V)"
                value={form.systemDcVoltage}
                options={VOLTAGE_OPTIONS}
                onChange={(v) => set("systemDcVoltage", v)}
              />
              <SelectField
                id="BatteryVoltage"
                label="Individual Battery Voltage (V)"
                value={form.batteryVoltage}
                options={VOLTAGE_OPTIONS}
                onChange={(v) => set("batteryVoltage", v)}
              />
              <NumberField
                id="BatteryUnitCapacity"
                label="Individual Battery Capacity (Ah)"
                value={form.batteryAh}
                min={1}
                onChange={(v) => set("batteryAh", v)}
              />
              <NumberField
                id="BatteryPrice"
                label="Price per Battery (R)"
                value={form.batteryPrice}
                step={0.01}
                onChange={(v) => set("batteryPrice", v)}
              />
            </div>

            {warningsFor("battery")}

            <div className="results-grid results-grid--spaced">
              <ResultCard
                label="Recommended Batteries"
                value={`${result.batteryCount} batteries`}
                detail={`${formatNumber(result.installedBatteryKwh)} kWh nominal, in strings of ${result.seriesCount}`}
              />
              <ResultCard
                label="Usable Battery Capacity"
                value={`${formatNumber(result.usableBatteryKwh)} kWh`}
                detail={`Target: ${formatNumber(result.targetUsableKwh)} kWh usable`}
              />
              <ResultCard
                label="Battery Cost"
                value={zar(result.batteryCost)}
                detail={`${result.batteryCount} × ${zar(form.batteryPrice)}, excl. VAT`}
              />
            </div>

            <p className="section-description section-note">
              Battery quantities are energy estimates. The final bank must be
              checked for series/parallel wiring, inverter DC limits and the
              manufacturer's requirements.
            </p>
          </>
        )}
      </section>

      {/* ---------- 5. INVERTERS ---------- */}
      <section className="calculator-section">
        <h2>Inverters</h2>

        <p className="section-description">
          Inverters are sized on the peak simultaneous load plus a{" "}
          {Math.round((ASSUMPTIONS.inverterMargin - 1) * 100)}% margin.
        </p>

        <div className="input-grid">
          <NumberField
            id="PeakLoad"
            label="Peak Simultaneous Load (kW)"
            value={form.peakLoadKw}
            step={0.1}
            onChange={(v) => set("peakLoadKw", v)}
          />
          <NumberField
            id="InverterUnitCapacity"
            label="Individual Inverter Capacity (kW)"
            value={form.inverterKw}
            min={0.1}
            step={0.1}
            onChange={(v) => set("inverterKw", v)}
          />
          <NumberField
            id="InverterPrice"
            label="Price per Inverter (R)"
            value={form.inverterPrice}
            step={0.01}
            onChange={(v) => set("inverterPrice", v)}
          />
        </div>

        {warningsFor("inverter")}

        <div className="results-grid results-grid--spaced">
          <ResultCard
            label="Required Inverter Capacity"
            value={
              result.requiredInverterKw > 0
                ? `${formatNumber(result.requiredInverterKw, 1)} kW`
                : "—"
            }
            detail="Peak load plus sizing margin"
          />
          <ResultCard
            label="Recommended Inverters"
            value={
              result.inverterCount > 0 ? `${result.inverterCount} units` : "—"
            }
            detail={`${formatNumber(result.installedInverterKw, 1)} kW combined`}
          />
          <ResultCard
            label="Inverter Cost"
            value={zar(result.inverterCost)}
            detail={`${result.inverterCount} × ${zar(form.inverterPrice)}, excl. VAT`}
          />
        </div>

        <p className="section-description section-note">
          The final design must also check inverter surge capacity, solar string
          voltage, MPPT limits, roof space, shading, orientation, wiring and
          protection.
        </p>
      </section>

      {/* ---------- 6. INSTALLATION ---------- */}
      <section className="calculator-section">
        <h2>Installation</h2>

        <p className="section-description">
          Fixed installation costs, entered excluding VAT.
        </p>

        <div className="input-grid">
          <NumberField
            id="MountingCost"
            label="Mounting & Cabling (R)"
            value={form.mountingCableCost}
            step={0.01}
            onChange={(v) => set("mountingCableCost", v)}
          />
          <NumberField
            id="LabourCost"
            label="Installation Labour (R)"
            value={form.labourCost}
            step={0.01}
            onChange={(v) => set("labourCost", v)}
          />
          <NumberField
            id="DbComplianceCost"
            label="DB Board, Protection & CoC (R)"
            value={form.dbComplianceCost}
            step={0.01}
            onChange={(v) => set("dbComplianceCost", v)}
          />
        </div>

        <div className="results-grid results-grid--spaced">
          <ResultCard
            label="Installation Cost"
            value={zar(result.installationCost)}
            detail="Mounting, labour and compliance, excl. VAT"
          />
        </div>
      </section>

      {/* ---------- 7. COST SUMMARY ---------- */}
      <section className="calculator-section">
        <h2>Cost Summary</h2>

        <p className="section-description">
          Every component and installation cost added together, with{" "}
          {ASSUMPTIONS.vatRate * 100}% VAT.
        </p>

        <div className="results-grid">
          <ResultCard
            label="Equipment"
            value={zar(
              result.panelCost + result.batteryCost + result.inverterCost,
            )}
            detail="Panels, batteries and inverters"
          />
          <ResultCard
            label="Installation"
            value={zar(result.installationCost)}
            detail="Mounting, labour and compliance"
          />
          <ResultCard
            label="Subtotal (excl. VAT)"
            value={zar(result.subtotal)}
          />
          <ResultCard
            label={`VAT (${ASSUMPTIONS.vatRate * 100}%)`}
            value={zar(result.vat)}
          />
          <ResultCard
            label="Total Including VAT"
            value={zar(result.total)}
            detail="Total system investment"
          />
        </div>
      </section>

      {/* ---------- 8. FINANCIAL ANALYSIS ---------- */}
      <section className="roi-section">
        <h2>Financial Analysis</h2>

        <p className="section-description">
          Estimate potential electricity savings and the time needed to recover
          the investment (VAT included).
        </p>

        <div className="input-grid">
          <NumberField
            id="ElectricityTariff"
            label="Electricity Tariff (R/kWh)"
            value={form.tariff}
            step={0.01}
            onChange={(v) => set("tariff", v)}
          />
          <NumberField
            id="SelfUse"
            label="Self-Consumption (%)"
            value={form.selfUsePercent}
            max={100}
            onChange={(v) => set("selfUsePercent", v)}
          />
          <NumberField
            id="ExportRate"
            label="Export Tariff (R/kWh)"
            value={form.exportRate}
            step={0.01}
            onChange={(v) => set("exportRate", v)}
          />
        </div>

        <div className="results-grid">
          <ResultCard
            label="Estimated Annual Solar Production"
            value={`${formatNumber(result.annualProduction)} kWh`}
            detail="Based on the installed solar array"
          />
          <ResultCard
            label="Estimated Annual Savings"
            value={zar(result.annualSavings)}
            detail="Self-consumption plus any export income"
          />
          <ResultCard
            label="Estimated Payback Period"
            value={formatPayback(result.paybackMonths)}
            detail={
              result.paybackMonths !== null
                ? "Estimated time to recover the investment"
                : "Enter a tariff and system cost above zero"
            }
          />
          <ResultCard
            label="Estimated Annual Return"
            value={`${formatNumber(result.annualRoiPct, 1)}%`}
            detail="Annual savings divided by total investment"
          />
        </div>

        <p className="section-description section-note">
          These figures are estimates, not guaranteed savings. They exclude
          maintenance, battery replacement, financing costs, tariff increases
          and changes in consumption. Export income is only counted for
          grid-connected, non-off-grid systems and depends on the provider's
          approved export agreement. Self-consumption is an assumption.
        </p>
      </section>

      {/* ---------- 9. QUOTATION ---------- */}
      <Quotation
        data={quotationData}
        blockers={blockers}
        company={company}
        onSaved={onQuotationSaved}
      />
    </main>
  );
}

export default Calculate;
