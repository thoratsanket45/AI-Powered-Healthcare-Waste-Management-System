// Domain-based Environmental Impact & Eco-Score Calculator
// Computes CO2e footprint, cost estimate, recycling potential, SLA compliance, and eco-score
// from wasteType, quantity, unit, disposalMethod, urgency, and turnaround time.

const UNIT_TO_KG = {
  kg: 1.0,
  lbs: 0.4536,
  liters: 1.0,
  gallons: 3.785,
  boxes: 3.0,
  containers: 3.0,
  bags: 2.5,
  units: 0.5,
};

const SLA_HOURS_BY_URGENCY = {
  critical: 2,
  high: 6,
  medium: 24,
  low: 48,
};

const BASE_COST_PER_KG = {
  biohazardous: 4.5,
  pharmaceutical: 6.0,
  chemical: 7.5,
  general: 1.5,
};

function getMethodProfile(disposalMethod = '', wasteType = 'general') {
  const m = disposalMethod.toLowerCase();

  if (m.includes('recycl') || m.includes('distillation') || m.includes('return to manufacturer')) {
    return { emissionFactor: 0.25, costMultiplier: 0.7, methodScore: 100, recyclingPotential: 0.85 };
  }
  if (m.includes('autoclave') || m.includes('irradiation')) {
    return {
      emissionFactor: 0.45,
      costMultiplier: 1.0,
      methodScore: 86,
      recyclingPotential: wasteType === 'general' ? 0.6 : 0.35,
    };
  }
  if (m.includes('chemical')) {
    return { emissionFactor: 0.65, costMultiplier: 1.2, methodScore: 72, recyclingPotential: 0.3 };
  }
  if (m.includes('landfill') || m.includes('standard')) {
    return {
      emissionFactor: 0.85,
      costMultiplier: 0.9,
      methodScore: 58,
      recyclingPotential: wasteType === 'general' ? 0.45 : 0.15,
    };
  }
  if (m.includes('incinerat') || m.includes('destruction')) {
    return { emissionFactor: 1.65, costMultiplier: 1.35, methodScore: 48, recyclingPotential: 0.1 };
  }

  return {
    emissionFactor: 0.75,
    costMultiplier: 1.0,
    methodScore: 68,
    recyclingPotential: wasteType === 'general' ? 0.5 : 0.2,
  };
}

function calculateEnvironmentalImpact({
  wasteType = 'general',
  quantity = 0,
  unit = 'kg',
  disposalMethod = '',
  urgency = 'medium',
  createdAt,
  completedAt = new Date(),
}) {
  const unitFactor = UNIT_TO_KG[(unit || 'kg').toLowerCase()] ?? 1.0;
  const weightKg = Math.max(0.1, Number(quantity || 0) * unitFactor);

  const profile = getMethodProfile(disposalMethod, wasteType);
  const baseCost = BASE_COST_PER_KG[wasteType] ?? 2.5;

  const carbonFootprint = Number((weightKg * profile.emissionFactor).toFixed(2));
  const costEstimate = Number((weightKg * baseCost * profile.costMultiplier).toFixed(2));
  const recyclingPotential = profile.recyclingPotential;

  const slaTargetHours = SLA_HOURS_BY_URGENCY[urgency] ?? 24;
  let slaMet = true;
  if (createdAt && completedAt) {
    const elapsedHours = (new Date(completedAt).getTime() - new Date(createdAt).getTime()) / 3600000;
    slaMet = elapsedHours <= slaTargetHours;
  }

  const slaScore = slaMet ? 100 : 65;
  const ecoScore = Math.round(
    profile.methodScore * 0.45 + slaScore * 0.3 + recyclingPotential * 100 * 0.25
  );

  return {
    carbonFootprint,
    costEstimate,
    recyclingPotential,
    ecoScore: Math.max(0, Math.min(100, ecoScore)),
    slaMet,
    weightKg: Number(weightKg.toFixed(2)),
  };
}

module.exports = { calculateEnvironmentalImpact };
