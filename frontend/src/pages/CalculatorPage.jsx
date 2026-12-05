import React, { useEffect } from 'react';
import SolarCalculatorWidget from '../components/SolarCalculatorWidget';

export default function CalculatorPage() {
  useEffect(() => {
    document.title = 'Solar Cost & Savings Calculator – SolarConnect';
  }, []);

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="mb-8 max-w-3xl">
        <span className="text-xs font-bold uppercase tracking-widest text-solar-green">
          Interactive Solar Estimator
        </span>
        <h1 className="mt-1 font-display text-3xl font-extrabold text-navy-900 sm:text-4xl">
          Solar Cost, Subsidy & 25-Year Savings Calculator
        </h1>
        <p className="mt-2 text-sm text-slate-600">
          Adjust your average monthly electricity bill, solar capacity, system architecture, and
          state location to preview installation cost, indicative subsidy eligibility, and payback
          timeline.
        </p>
      </div>

      <SolarCalculatorWidget />
    </div>
  );
}
