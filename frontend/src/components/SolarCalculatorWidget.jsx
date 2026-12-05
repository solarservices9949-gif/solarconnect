import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ArrowRight, Calculator, Info, Leaf, Zap } from 'lucide-react';
import { apiRequest } from '../utils/api';
import { CAPACITY_OPTIONS, INDIAN_STATES, PROPERTY_TYPES, formatINR } from '../utils/constants';

export default function SolarCalculatorWidget({ compact = false }) {
  const [monthlyBill, setMonthlyBill] = useState(4000);
  const [capacityKw, setCapacityKw] = useState(3);
  const [systemType, setSystemType] = useState('On-Grid');
  const [location, setLocation] = useState('Maharashtra');
  const [propertyType, setPropertyType] = useState('Residential Independent House');
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    let active = true;
    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const data = await apiRequest('/public/calculate', {
          method: 'POST',
          body: JSON.stringify({
            monthlyBill: Number(monthlyBill),
            capacityKw: Number(capacityKw),
            systemType,
            location,
            propertyType,
          }),
        });
        if (active) setResult(data);
      } catch {
        // ignore transient error
      } finally {
        if (active) setLoading(false);
      }
    }, 150);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [monthlyBill, capacityKw, systemType, location, propertyType]);

  const recommendCapacity = (bill) => {
    const num = Number(bill);
    if (num <= 1800) setCapacityKw(1);
    else if (num <= 3200) setCapacityKw(2);
    else if (num <= 5000) setCapacityKw(3);
    else if (num <= 8500) setCapacityKw(5);
    else setCapacityKw(10);
  };

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xl sm:p-8">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-5">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-solar-greenSoft text-solar-green">
            <Calculator className="h-6 w-6" />
          </div>
          <div>
            <h3 className="font-display text-xl font-bold text-navy-900">
              Dynamic Solar Cost & Subsidy Calculator
            </h3>
            <p className="text-xs text-slate-500">
              Live backend estimates tailored to your monthly bill, system type, and state tariff
            </p>
          </div>
        </div>
        {loading && (
          <span className="rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-700">
            Recalculating...
          </span>
        )}
      </div>

      <div className="mt-6 grid gap-8 lg:grid-cols-12">
        {/* Inputs */}
        <div className="space-y-5 lg:col-span-5">
          <div>
            <div className="flex items-center justify-between">
              <label className="text-sm font-semibold text-navy-900">
                Monthly Electricity Bill
              </label>
              <span className="rounded-md bg-navy-900 px-2.5 py-0.5 text-sm font-bold text-solar-yellow">
                {formatINR(monthlyBill)}
              </span>
            </div>
            <input
              type="range"
              min="800"
              max="25000"
              step="200"
              value={monthlyBill}
              onChange={(e) => {
                const v = Number(e.target.value);
                setMonthlyBill(v);
                recommendCapacity(v);
              }}
              className="mt-2 h-2 w-full cursor-pointer appearance-none rounded-lg bg-slate-200 accent-solar-green"
            />
            <div className="mt-1 flex justify-between text-[11px] text-slate-400">
              <span>₹800</span>
              <span>₹12,500</span>
              <span>₹25,000+</span>
            </div>
          </div>

          <div>
            <label className="text-sm font-semibold text-navy-900">
              Solar Capacity (kW)
            </label>
            <div className="mt-2 grid grid-cols-5 gap-2">
              {CAPACITY_OPTIONS.map((kw) => (
                <button
                  key={kw}
                  type="button"
                  onClick={() => setCapacityKw(kw)}
                  className={`rounded-xl border py-2 text-sm font-bold transition ${
                    Number(capacityKw) === kw
                      ? 'border-solar-green bg-solar-green text-white shadow-sm'
                      : 'border-slate-200 bg-slate-50 text-navy-900 hover:border-solar-green/50'
                  }`}
                >
                  {kw} kW
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="text-sm font-semibold text-navy-900">System Type</label>
            <div className="mt-2 grid grid-cols-3 gap-2">
              {['On-Grid', 'Hybrid', 'Off-Grid'].map((type) => (
                <button
                  key={type}
                  type="button"
                  onClick={() => setSystemType(type)}
                  className={`rounded-xl border px-3 py-2 text-xs font-bold transition sm:text-sm ${
                    systemType === type
                      ? 'border-navy-900 bg-navy-900 text-solar-yellow'
                      : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-slate-300'
                  }`}
                >
                  {type}
                </button>
              ))}
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="text-xs font-semibold uppercase tracking-wide text-slate-600">
                Installation State
              </label>
              <select
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm font-medium text-navy-900 focus:border-solar-green focus:outline-none"
              >
                {INDIAN_STATES.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-xs font-semibold uppercase tracking-wide text-slate-600">
                Property Category
              </label>
              <select
                value={propertyType}
                onChange={(e) => setPropertyType(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm font-medium text-navy-900 focus:border-solar-green focus:outline-none"
              >
                {PROPERTY_TYPES.map((pt) => (
                  <option key={pt} value={pt}>
                    {pt}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Outputs */}
        <div className="flex flex-col justify-between gap-5 lg:col-span-7">
          {result ? (
            <>
              <div className="grid gap-3 sm:grid-cols-3">
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                  <p className="text-xs font-medium text-slate-500">Est. Installation Cost</p>
                  <p className="mt-1 font-display text-xl font-extrabold text-navy-900">
                    {formatINR(result.estimatedCost)}
                  </p>
                </div>
                <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-4">
                  <p className="text-xs font-medium text-emerald-700">
                    Est. Subsidy (If Eligible)
                  </p>
                  <p className="mt-1 font-display text-xl font-extrabold text-solar-green">
                    - {formatINR(result.estimatedSubsidy)}
                  </p>
                </div>
                <div className="rounded-xl border border-navy-900 bg-navy-900 p-4 text-white">
                  <p className="text-xs font-medium text-slate-300">Estimated Final Cost</p>
                  <p className="mt-1 font-display text-xl font-extrabold text-solar-yellow">
                    {formatINR(result.estimatedFinalCost)}
                  </p>
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-3">
                <div className="rounded-xl border border-slate-200 p-3.5">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-500">
                    <Zap className="h-3.5 w-3.5 text-solar-amber" /> Est. Monthly Savings
                  </div>
                  <p className="mt-1 text-lg font-bold text-navy-900">
                    {formatINR(result.estimatedMonthlySavings)}/mo
                  </p>
                </div>
                <div className="rounded-xl border border-slate-200 p-3.5">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-500">
                    <Leaf className="h-3.5 w-3.5 text-solar-green" /> Est. Annual Savings
                  </div>
                  <p className="mt-1 text-lg font-bold text-solar-green">
                    {formatINR(result.estimatedAnnualSavings)}/yr
                  </p>
                </div>
                <div className="rounded-xl border border-slate-200 p-3.5">
                  <p className="text-xs font-semibold text-slate-500">Est. Payback Period</p>
                  <p className="mt-1 text-lg font-bold text-navy-900">
                    {result.paybackYears} Years
                  </p>
                </div>
              </div>

              {!compact && result.projection && (
                <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-4">
                  <div className="mb-2 flex items-center justify-between">
                    <span className="text-xs font-bold uppercase tracking-wide text-navy-900">
                      25-Year Cumulative Savings vs Net Cost
                    </span>
                    <span className="text-xs text-slate-500">
                      ~{result.monthlyGenerationUnits} kWh/mo generation
                    </span>
                  </div>
                  <div className="h-48 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={result.projection.filter((_, i) => i % 2 === 0 || i === 25)}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                        <XAxis dataKey="year" tick={{ fontSize: 11 }} />
                        <YAxis
                          tick={{ fontSize: 11 }}
                          tickFormatter={(v) => `₹${Math.round(v / 100000)}L`}
                        />
                        <Tooltip
                          formatter={(value) => formatINR(value)}
                          contentStyle={{ borderRadius: '10px', fontSize: '12px' }}
                        />
                        <Area
                          type="monotone"
                          dataKey="cumulativeSavings"
                          name="Cumulative Savings"
                          stroke="#16A34A"
                          fill="#DCFCE7"
                          strokeWidth={2.5}
                        />
                        <Area
                          type="monotone"
                          dataKey="netInvestment"
                          name="Est. Net Cost"
                          stroke="#0B192C"
                          fill="transparent"
                          strokeDasharray="5 5"
                          strokeWidth={2}
                        />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              )}

              <div className="flex flex-col gap-3 rounded-xl border border-amber-200 bg-amber-50/70 p-3.5 text-xs text-amber-900 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-start gap-2">
                  <Info className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                  <p>
                    <strong>Estimate Notice:</strong> {result.subsidyNote} {result.disclaimer}
                  </p>
                </div>
                <Link
                  to={`/register-solar?capacity=${capacityKw}&systemType=${encodeURIComponent(systemType)}&bill=${monthlyBill}&state=${encodeURIComponent(location)}`}
                  className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-lg bg-solar-green px-4 py-2 text-xs font-bold text-white hover:bg-solar-greenDark"
                >
                  Proceed to Register <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </>
          ) : (
            <div className="flex h-64 items-center justify-center text-sm text-slate-400">
              Loading solar financial projection...
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
