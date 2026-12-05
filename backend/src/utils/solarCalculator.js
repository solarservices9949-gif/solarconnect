const LOCATION_FACTORS = {
  Rajasthan: { yieldPerKwMonth: 142, tariffPerUnit: 7.8 },
  Gujarat: { yieldPerKwMonth: 138, tariffPerUnit: 7.2 },
  Maharashtra: { yieldPerKwMonth: 128, tariffPerUnit: 8.6 },
  Karnataka: { yieldPerKwMonth: 126, tariffPerUnit: 7.9 },
  'Tamil Nadu': { yieldPerKwMonth: 128, tariffPerUnit: 7.4 },
  Telangana: { yieldPerKwMonth: 130, tariffPerUnit: 7.6 },
  'Andhra Pradesh': { yieldPerKwMonth: 130, tariffPerUnit: 7.5 },
  Delhi: { yieldPerKwMonth: 120, tariffPerUnit: 8.2 },
  'Uttar Pradesh': { yieldPerKwMonth: 120, tariffPerUnit: 7.3 },
  Haryana: { yieldPerKwMonth: 122, tariffPerUnit: 7.4 },
  Punjab: { yieldPerKwMonth: 118, tariffPerUnit: 7.1 },
  'Madhya Pradesh': { yieldPerKwMonth: 132, tariffPerUnit: 7.5 },
  Kerala: { yieldPerKwMonth: 122, tariffPerUnit: 7.6 },
  'West Bengal': { yieldPerKwMonth: 114, tariffPerUnit: 8.1 },
  Bihar: { yieldPerKwMonth: 116, tariffPerUnit: 7.4 },
  Odisha: { yieldPerKwMonth: 120, tariffPerUnit: 6.8 },
  Other: { yieldPerKwMonth: 122, tariffPerUnit: 7.5 },
};

const BASE_RATE_PER_KW = {
  1: 65000,
  2: 61000,
  3: 58000,
  5: 55000,
  10: 52000,
};

function interpolateOnGridRatePerKw(capacityKw) {
  if (capacityKw <= 1) return 65000;
  if (capacityKw <= 2) return 61000;
  if (capacityKw <= 3) return 58000;
  if (capacityKw <= 5) return 55000;
  if (capacityKw < 10) return 53500;
  return 52000;
}

function estimatePmSuryaGharSubsidy(capacityKw, systemType, propertyType = 'Residential') {
  const isResidential = String(propertyType).toLowerCase().includes('residential') ||
    String(propertyType).toLowerCase().includes('house') ||
    String(propertyType).toLowerCase().includes('apartment');

  if (!isResidential) {
    return {
      subsidy: 0,
      note: 'PM Surya Ghar central residential subsidy applies only to residential households/housing societies.',
    };
  }

  if (systemType === 'Off-Grid') {
    return {
      subsidy: 0,
      note: 'Off-grid systems are not covered under PM Surya Ghar grid-connected rooftop subsidy.',
    };
  }

  let subsidy = 0;
  if (capacityKw <= 2) {
    subsidy = Math.round(capacityKw * 30000);
  } else if (capacityKw <= 3) {
    subsidy = Math.round(60000 + (capacityKw - 2) * 18000);
  } else {
    subsidy = 78000;
  }

  const note = systemType === 'Hybrid'
    ? 'Hybrid grid-interactive systems may qualify up to ₹78,000 subject to MNRE/DISCOM net-metering approval.'
    : 'Estimated central subsidy under PM Surya Ghar: Muft Bijli Yojana (subject to official portal approval).';

  return { subsidy, note };
}

function calculateSolarEstimate({
  monthlyBill = 3500,
  capacityKw = 3,
  systemType = 'On-Grid',
  location = 'Maharashtra',
  propertyType = 'Residential Independent House',
}) {
  const bill = Math.max(500, Number(monthlyBill) || 3500);
  const kw = Math.max(1, Math.min(50, Number(capacityKw) || 3));
  const loc = LOCATION_FACTORS[location] || LOCATION_FACTORS.Other;

  const onGridRate = BASE_RATE_PER_KW[kw] || interpolateOnGridRatePerKw(kw);
  let systemAdderPerKw = 0;
  if (systemType === 'Hybrid') systemAdderPerKw = 32000;
  if (systemType === 'Off-Grid') systemAdderPerKw = 26000;

  const estimatedCost = Math.round(kw * (onGridRate + systemAdderPerKw));
  const { subsidy, note: subsidyNote } = estimatePmSuryaGharSubsidy(kw, systemType, propertyType);
  const estimatedFinalCost = Math.max(0, estimatedCost - subsidy);

  const monthlyGenerationUnits = Math.round(kw * loc.yieldPerKwMonth);
  const grossGenerationValue = Math.round(monthlyGenerationUnits * loc.tariffPerUnit);

  // Realistic bill offset: On-Grid can offset up to ~95% of bill via net metering (plus surplus export credit at lower feed-in tariff)
  const utilizationFactor = systemType === 'Off-Grid' ? 0.85 : 0.94;
  const directBillOffset = Math.min(bill * utilizationFactor, grossGenerationValue);
  const surplusUnits = Math.max(0, monthlyGenerationUnits - bill / loc.tariffPerUnit);
  const exportCredit = systemType === 'On-Grid' ? Math.round(surplusUnits * 2.5) : 0;

  const estimatedMonthlySavings = Math.round(directBillOffset + exportCredit);
  const estimatedAnnualSavings = estimatedMonthlySavings * 12;
  const paybackYears = estimatedAnnualSavings > 0
    ? Number((estimatedFinalCost / estimatedAnnualSavings).toFixed(1))
    : 0;

  const co2OffsetKgPerYear = Math.round(monthlyGenerationUnits * 12 * 0.82);

  // 25-year projection array for Recharts
  const projection = [];
  let cumulativeSavings = 0;
  for (let year = 0; year <= 25; year += 1) {
    if (year > 0) {
      const degradation = Math.pow(0.995, year - 1);
      const tariffInflation = Math.pow(1.04, year - 1);
      cumulativeSavings += Math.round(estimatedAnnualSavings * degradation * tariffInflation);
    }
    projection.push({
      year: `Yr ${year}`,
      yearNum: year,
      netInvestment: estimatedFinalCost,
      cumulativeSavings,
      netBenefit: cumulativeSavings - estimatedFinalCost,
    });
  }

  return {
    inputs: {
      monthlyBill: bill,
      capacityKw: kw,
      systemType,
      location,
      propertyType,
    },
    estimatedCost,
    estimatedSubsidy: subsidy,
    subsidyNote,
    estimatedFinalCost,
    monthlyGenerationUnits,
    estimatedMonthlySavings,
    estimatedAnnualSavings,
    paybackYears,
    co2OffsetKgPerYear,
    tariffPerUnit: loc.tariffPerUnit,
    projection,
    disclaimer:
      'All costs, subsidy figures, generation yields, and savings are indicative estimates only. Final pricing and subsidy disbursement depend on site survey, hardware selection, DISCOM net-metering policy, and official approval on pmsuryaghar.gov.in.',
  };
}

module.exports = {
  LOCATION_FACTORS,
  calculateSolarEstimate,
  estimatePmSuryaGharSubsidy,
};
