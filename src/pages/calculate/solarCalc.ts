// =====================================================
// solarCalc.ts
// Pure calculation logic, shared types and formatters.
// No React in here, so it can be unit tested on its own.
// =====================================================

export type SystemType = "grid-tied" | "hybrid" | "off-grid" | "unsure";
export type PropertyType =
  | "residential"
  | "commercial"
  | "agricultural"
  | "industrial"
  | "other";
export type GridConnection =
  | "connected"
  | "available"
  | "not-available"
  | "unsure";
export type InstallationPreference = "roof" | "ground" | "carport" | "unsure";

// Single source of truth for display labels (used by the form AND the PDF).
export const LABELS = {
  systemType: {
    "grid-tied": "Grid-tied",
    hybrid: "Hybrid",
    "off-grid": "Off-grid",
    unsure: "To be confirmed",
  } satisfies Record<SystemType, string>,
  propertyType: {
    residential: "Residential",
    commercial: "Commercial",
    agricultural: "Agricultural / Farm",
    industrial: "Industrial",
    other: "Other",
  } satisfies Record<PropertyType, string>,
  gridConnection: {
    connected: "Currently connected",
    available: "Connection available but inactive",
    "not-available": "No grid connection available",
    unsure: "Unsure",
  } satisfies Record<GridConnection, string>,
  installation: {
    roof: "Roof-mounted",
    ground: "Ground-mounted",
    carport: "Carport",
    unsure: "Not decided",
  } satisfies Record<InstallationPreference, string>,
};

// Calculation assumptions. Candidates for an "advanced settings" panel later.
export const ASSUMPTIONS = {
  performanceRatio: 0.8, // losses: heat, dust, cabling, inverter efficiency
  depthOfDischarge: 0.8, // usable fraction of nominal battery capacity
  inverterMargin: 1.25, // headroom on peak simultaneous load
  maxDcAcRatio: 1.5, // above this the array will clip noticeably
  vatRate: 0.15, // South African VAT
};

// Default self-consumption by system type, applied when the type changes.
export const DEFAULT_SELF_USE: Record<SystemType, number> = {
  "grid-tied": 50,
  hybrid: 70,
  "off-grid": 100,
  unsure: 70,
};

// -----------------------------------------------------
// Helpers
// -----------------------------------------------------

// Avoids 12.0000000001 rounding up to 13.
export const ceilSafe = (n: number): number => Math.ceil(Number(n.toFixed(6)));

export const formatNumber = (value: number, decimals = 2): string =>
  Number.isFinite(value) ? value.toFixed(decimals) : "0.00";

const zarFormatter = new Intl.NumberFormat("en-ZA", {
  style: "currency",
  currency: "ZAR",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export const zar = (value: number): string =>
  zarFormatter.format(Number.isFinite(value) ? value : 0);

// jsPDF's built-in fonts can't draw the non-breaking spaces that Intl inserts,
// which shows up as garbled characters. Swap them for normal spaces.
export const zarPdf = (value: number): string =>
  zar(value).replace(/[\u00A0\u202F]/g, " ");

export const formatPayback = (months: number | null): string => {
  if (months === null) return "Unable to calculate";
  const years = Math.floor(months / 12);
  const rest = months % 12;
  return `${years} yr ${rest} mo`;
};

// -----------------------------------------------------
// Calculation
// -----------------------------------------------------

export interface CalcInput {
  systemType: SystemType;
  gridConnection: GridConnection;

  yearUsageKwh: number; // total kWh over 12 months
  peakSunHours: number;

  panelWatts: number;
  panelPrice: number;

  systemDcVoltage: number; // inverter battery bus voltage
  batteryVoltage: number; // single battery nominal voltage
  batteryAh: number;
  batteryPrice: number;

  backupHours: number; // hybrid / unsure
  criticalLoadKw: number; // hybrid / unsure: loads kept on during an outage
  autonomyDays: number; // off-grid

  peakLoadKw: number;
  inverterKw: number;
  inverterPrice: number;

  mountingCableCost: number; // mounting structures, cabling, fixings
  labourCost: number; // installation labour
  dbComplianceCost: number; // DB board, protection, CoC and admin

  tariff: number; // R/kWh
  exportRate: number; // R/kWh
  selfUsePercent: number;
}

export type WarningArea = "system" | "battery" | "inverter";

export interface Warning {
  area: WarningArea;
  message: string;
}

export interface LineItem {
  description: string;
  detail?: string;
  qty: number;
  unitPrice: number;
  total: number;
}

export function calculateSystem(i: CalcInput) {
  const { performanceRatio: PR, depthOfDischarge: DOD } = ASSUMPTIONS;
  const warnings: Warning[] = [];
  const dailyKwh = i.yearUsageKwh / 365;

  // ---- Solar panels ----
  const requiredArrayKw =
    i.peakSunHours > 0 ? dailyKwh / (i.peakSunHours * PR) : 0;
  const panelCount =
    requiredArrayKw > 0 && i.panelWatts > 0
      ? ceilSafe((requiredArrayKw * 1000) / i.panelWatts)
      : 0;
  const arrayKw = (panelCount * i.panelWatts) / 1000;
  const dailyProductionKwh = arrayKw * i.peakSunHours * PR;

  // ---- Batteries ----
  const batteryRequired = i.systemType !== "grid-tied";

  // Off-grid is sized on daily usage x autonomy days.
  // Hybrid / unsure is sized on the critical load x backup hours.
  const targetUsableKwh = !batteryRequired
    ? 0
    : i.systemType === "off-grid"
      ? dailyKwh * i.autonomyDays
      : i.criticalLoadKw * i.backupHours;

  const unitKwh = (i.batteryVoltage * i.batteryAh) / 1000;
  const seriesCount = Math.max(1, ceilSafe(i.systemDcVoltage / i.batteryVoltage));
  const rawBatteries =
    unitKwh > 0 && targetUsableKwh > 0
      ? ceilSafe(targetUsableKwh / DOD / unitKwh)
      : 0;
  // Round up so the batteries form complete series strings.
  const batteryCount = Math.ceil(rawBatteries / seriesCount) * seriesCount;
  const installedBatteryKwh = batteryCount * unitKwh;
  const usableBatteryKwh = installedBatteryKwh * DOD;

  // ---- Inverters ----
  const requiredInverterKw = i.peakLoadKw * ASSUMPTIONS.inverterMargin;
  const inverterCount =
    i.peakLoadKw > 0 && i.inverterKw > 0
      ? ceilSafe(requiredInverterKw / i.inverterKw)
      : 0;
  const installedInverterKw = inverterCount * i.inverterKw;
  const dcAcRatio = installedInverterKw > 0 ? arrayKw / installedInverterKw : 0;

  // ---- Warnings (each tagged with the section it belongs to) ----
  if (i.batteryVoltage > i.systemDcVoltage) {
    warnings.push({
      area: "battery",
      message: "Battery voltage is higher than the system DC voltage.",
    });
  } else if (i.systemDcVoltage % i.batteryVoltage !== 0) {
    warnings.push({
      area: "battery",
      message:
        "System DC voltage is not a multiple of the battery voltage, so the batteries cannot be wired in series strings.",
    });
  }
  if (batteryRequired && i.systemType !== "off-grid") {
    if (batteryCount === 0) {
      warnings.push({
        area: "battery",
        message:
          "No batteries calculated. Enter a critical load and backup duration.",
      });
    }
    if (i.criticalLoadKw > i.peakLoadKw) {
      warnings.push({
        area: "battery",
        message: "Critical load is higher than the peak simultaneous load.",
      });
    }
  }
  if (dcAcRatio > ASSUMPTIONS.maxDcAcRatio) {
    warnings.push({
      area: "inverter",
      message: `Solar array is ${formatNumber(dcAcRatio, 1)}x the inverter capacity. Expect clipping; consider a larger inverter.`,
    });
  }
  if (
    (i.systemType === "grid-tied" || i.systemType === "hybrid") &&
    i.gridConnection === "not-available"
  ) {
    warnings.push({
      area: "system",
      message:
        "Grid-tied and hybrid systems need a grid connection, but none is available.",
    });
  }

  // ---- Costs ----
  const panelCost = panelCount * i.panelPrice;
  const batteryCost = batteryCount * i.batteryPrice;
  const inverterCost = inverterCount * i.inverterPrice;
  const installationCost =
    i.mountingCableCost + i.labourCost + i.dbComplianceCost;
  const subtotal = panelCost + batteryCost + inverterCost + installationCost;
  const vat = subtotal * ASSUMPTIONS.vatRate;
  const total = subtotal + vat;

  const items: LineItem[] = [
    {
      description: "Solar panels",
      detail: `${i.panelWatts} W each, ${formatNumber(arrayKw)} kWp installed`,
      qty: panelCount,
      unitPrice: i.panelPrice,
      total: panelCost,
    },
    {
      description: "Batteries",
      detail: `${i.batteryVoltage} V / ${i.batteryAh} Ah each, ${formatNumber(installedBatteryKwh)} kWh nominal`,
      qty: batteryCount,
      unitPrice: i.batteryPrice,
      total: batteryCost,
    },
    {
      description: "Inverters",
      detail: `${formatNumber(i.inverterKw, 1)} kW each`,
      qty: inverterCount,
      unitPrice: i.inverterPrice,
      total: inverterCost,
    },
  ].filter((item) => item.qty > 0);

  const fixedItems: [string, string, number][] = [
    ["Mounting structures & cabling", "Rails, fixings, DC/AC cabling", i.mountingCableCost],
    ["Installation labour", "Installation and commissioning", i.labourCost],
    ["DB board, protection & compliance", "Protection devices, CoC and admin", i.dbComplianceCost],
  ];
  fixedItems.forEach(([description, detail, cost]) => {
    if (cost > 0) {
      items.push({ description, detail, qty: 1, unitPrice: cost, total: cost });
    }
  });

  // ---- Return on investment (uses the VAT-inclusive total) ----
  const annualProduction = dailyProductionKwh * 365;
  const selfUseFraction = Math.min(1, Math.max(0, i.selfUsePercent / 100));
  const selfUsedKwh = Math.min(
    annualProduction * selfUseFraction,
    i.yearUsageKwh,
  );
  const canExport =
    i.systemType !== "off-grid" &&
    (i.gridConnection === "connected" || i.gridConnection === "available");
  const exportedKwh = canExport
    ? Math.max(annualProduction - selfUsedKwh, 0)
    : 0;
  const annualSavings = selfUsedKwh * i.tariff + exportedKwh * i.exportRate;
  const paybackMonths =
    total > 0 && annualSavings > 0
      ? Math.max(1, ceilSafe((total / annualSavings) * 12))
      : null;
  const annualRoiPct = total > 0 ? (annualSavings / total) * 100 : 0;

  return {
    dailyKwh,
    averageMonthlyKwh: i.yearUsageKwh / 12,
    requiredArrayKw,
    panelCount,
    arrayKw,
    dailyProductionKwh,
    annualProduction,
    batteryRequired,
    targetUsableKwh,
    batteryCount,
    seriesCount,
    installedBatteryKwh,
    usableBatteryKwh,
    requiredInverterKw,
    inverterCount,
    installedInverterKw,
    dcAcRatio,
    items,
    panelCost,
    batteryCost,
    inverterCost,
    installationCost,
    subtotal,
    vat,
    total,
    selfUsedKwh,
    exportedKwh,
    annualSavings,
    paybackMonths,
    annualRoiPct,
    warnings,
  };
}

export type SystemResult = ReturnType<typeof calculateSystem>;

// -----------------------------------------------------
// Data handed from Calculate -> Quotation (one object instead of 30 props)
// -----------------------------------------------------

export interface QuotationData {
  client: { name: string; email: string; phone: string };
  property: {
    address: string;
    type: PropertyType;
    gridConnection: GridConnection;
  };
  requirements: {
    systemType: SystemType;
    installationPreference: InstallationPreference;
    backupHours: number;
    criticalLoadKw: number;
    autonomyDays: number;
  };
  specs: {
    panelWatts: number;
    batteryVoltage: number;
    batteryAh: number;
    systemDcVoltage: number;
    inverterKw: number;
  };
  tariff: number;
  result: SystemResult;
}