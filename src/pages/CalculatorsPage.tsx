import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle, ArrowRight, Plus, Trash2 } from 'lucide-react';
import { useApp } from '../contexts/AppContext';
import { SeoHead } from '../components/SeoHead';

interface ApplianceRow {
  id: string;
  name: string;
  watts: number;
  qty: number;
  surge: number;
}

const PRESET_HOME: ApplianceRow[] = [
  { id: '1', name: 'Inverter Air Conditioner (1.5 HP)', watts: 1100, qty: 2, surge: 1.5 },
  { id: '2', name: 'Refrigerator (Double Door)', watts: 180, qty: 1, surge: 3.0 },
  { id: '3', name: 'LED Lighting & Ceiling Fans', watts: 35, qty: 10, surge: 1.0 },
  { id: '4', name: 'Water Pump (0.5 HP)', watts: 400, qty: 1, surge: 3.0 },
  { id: '5', name: 'Wi-Fi Router, TV & Laptops', watts: 220, qty: 1, surge: 1.1 },
  { id: '6', name: 'Rice Cooker / Kettle', watts: 900, qty: 1, surge: 1.0 },
];

const PRESET_SHOP: ApplianceRow[] = [
  { id: '1', name: 'Commercial AC Unit (2 HP)', watts: 1650, qty: 2, surge: 1.8 },
  { id: '2', name: 'Desktop PCs & POS Terminals', watts: 200, qty: 4, surge: 1.1 },
  { id: '3', name: 'Display Chillers / Freezers', watts: 350, qty: 2, surge: 3.0 },
  { id: '4', name: 'Shop LED Panels', watts: 40, qty: 16, surge: 1.0 },
  { id: '5', name: 'CCTV, Printer & Router', watts: 300, qty: 1, surge: 1.2 },
];

function getCatalogInverterLabel(kw: number, lang: 'en' | 'my'): string {
  if (kw <= 1.5) return lang === 'my' ? '1.5KW ပါဝါစတေရှင် (XT-PS-1500)' : '1.5KW Powerstation (XT-PS-1500)';
  if (kw <= 3) return lang === 'my' ? '3KW All In One (THE KING)' : '3KW All In One (THE KING)';
  if (kw <= 6) return lang === 'my' ? '6KW All In One (THE KING)' : '6KW All In One (THE KING)';
  if (kw <= 10) return lang === 'my' ? '10KW All In One သို့မဟုတ် 10KW Hybrid Inverter' : '10KW All In One (THE KING) or 10KW Hybrid Inverter';
  if (kw <= 15) return lang === 'my' ? '15KW Hybrid ဆိုလာအင်ဗာတာ' : '15KW Hybrid Solar Inverter';
  if (kw <= 30) return lang === 'my' ? '2× 15KW Hybrid ဆိုလာအင်ဗာတာ' : '2× 15KW Hybrid Solar Inverter (Parallel)';
  if (kw <= 45) return lang === 'my' ? '3× 15KW Hybrid ဆိုလာအင်ဗာတာ (3-Phase 45KW)' : '3× 15KW Hybrid Solar Inverter (45KW 3-Phase)';
  if (kw <= 130) return lang === 'my' ? '130KW 3-Phase Hybrid ဆိုလာအင်ဗာတာ' : '130KW Industrial 3-Phase Hybrid Inverter';
  return lang === 'my' ? '150KW 3-Phase Hybrid ဆိုလာအင်ဗာတာ' : '150KW Industrial 3-Phase Hybrid Inverter';
}

export function CalculatorsPage() {
  const { lang, t } = useApp();
  const [activeTab, setActiveTab] = useState<'system' | 'battery' | 'inverter'>('system');

  // A. Solar System Calculator state (strictly 640W or 630W Bifacial panels)
  const [panelTypeWatts, setPanelTypeWatts] = useState<640 | 630>(640);
  const [dailyKwh, setDailyKwh] = useState(18);
  const [peakLoadKw, setPeakLoadKw] = useState(4.5);
  const [sunHours, setSunHours] = useState(4.5);
  const [autonomyDays, setAutonomyDays] = useState(1.0);
  const [sysEfficiency, setSysEfficiency] = useState(80);
  const [sysDod, setSysDod] = useState(80);

  const sysResult = useMemo(() => {
    const eff = Math.max(0.5, Math.min(0.98, sysEfficiency / 100));
    const dod = Math.max(0.3, Math.min(0.95, sysDod / 100));
    const psh = Math.max(1.5, Math.min(8, sunHours));
    const load = Math.max(0.5, dailyKwh);
    const panelKw = load / (psh * eff);
    const panelCount = Math.ceil((panelKw * 1000) / panelTypeWatts);
    const inverterKw = Math.max(peakLoadKw * 1.25, panelKw * 0.85);
    const stdInverterSizes = [3, 6, 10, 15, 30, 45, 130, 150];
    const recInverter =
      stdInverterSizes.find((s) => s >= inverterKw) || Math.ceil(inverterKw / 15) * 15;
    const batteryKwh = (load * Math.max(0.25, autonomyDays)) / (dod * eff);
    return {
      panelKw: panelKw.toFixed(2),
      panelCount,
      rawInverterKw: inverterKw.toFixed(2),
      recInverter,
      batteryKwh: batteryKwh.toFixed(1),
      modules400Ah: Math.ceil(batteryKwh / 21),
    };
  }, [dailyKwh, peakLoadKw, sunHours, autonomyDays, sysEfficiency, sysDod, panelTypeWatts]);

  // B. Battery Calculator state
  const [batVoltage, setBatVoltage] = useState(51.2);
  const [batAh, setBatAh] = useState(400);
  const [batCount, setBatCount] = useState(1);
  const [batDod, setBatDod] = useState(80);
  const [batEff, setBatEff] = useState(92);

  const batResult = useMemo(() => {
    const nominalKwh = (batVoltage * batAh * Math.max(1, batCount)) / 1000;
    const usableKwh = nominalKwh * (batDod / 100) * (batEff / 100);
    return {
      nominalKwh: nominalKwh.toFixed(2),
      usableKwh: usableKwh.toFixed(2),
      totalAhAtVoltage: Math.round(batAh * Math.max(1, batCount)),
      runtime1kw: usableKwh.toFixed(1),
      runtime2kw: (usableKwh / 2).toFixed(1),
    };
  }, [batVoltage, batAh, batCount, batDod, batEff]);

  // C. Inverter Calculator state
  const [appliances, setAppliances] = useState<ApplianceRow[]>(PRESET_HOME);

  const invResult = useMemo(() => {
    const runningWatts = appliances.reduce((sum, a) => sum + Math.max(0, a.watts) * Math.max(0, a.qty), 0);
    // Conservative estimate: all running loads plus the single largest incremental motor starting surge
    const largestExtraSurge = appliances.reduce((max, a) => {
      if (a.qty <= 0 || a.watts <= 0) return max;
      const extra = a.watts * Math.max(0, a.surge - 1);
      return Math.max(max, extra);
    }, 0);
    const totalPeakSurge = runningWatts + largestExtraSurge;
    const requiredContKw = (runningWatts * 1.25) / 1000;
    const requiredForSurgeKw = totalPeakSurge / 2000; // assuming typical 2x short-term inverter surge rating
    const minKw = Math.max(requiredContKw, requiredForSurgeKw);
    const stdSizes = [1.5, 3, 6, 10, 15, 30, 45, 130, 150];
    const recommendedKw = stdSizes.find((s) => s >= minKw) || Math.ceil(minKw / 15) * 15;

    return {
      runningWatts: Math.round(runningWatts),
      largestExtraSurge: Math.round(largestExtraSurge),
      totalPeakSurge: Math.round(totalPeakSurge),
      minKw: minKw.toFixed(2),
      recommendedKw,
    };
  }, [appliances]);

  const updateAppliance = (id: string, patch: Partial<ApplianceRow>) => {
    setAppliances((prev) => prev.map((a) => (a.id === id ? { ...a, ...patch } : a)));
  };

  const addAppliance = () => {
    setAppliances((prev) => [
      ...prev,
      { id: String(Date.now()), name: '', watts: 100, qty: 1, surge: 1.0 },
    ]);
  };

  const removeAppliance = (id: string) => {
    setAppliances((prev) => prev.filter((a) => a.id !== id));
  };

  const quoteSummaryLink = () => {
    if (activeTab === 'system') {
      const msg = `Preliminary Solar System Estimate: Daily ${dailyKwh} kWh, ${sunHours}h sun, ~${sysResult.panelKw} kW PV (${sysResult.panelCount}x ${panelTypeWatts}W Bifacial), ${getCatalogInverterLabel(sysResult.recInverter, 'en')}, ~${sysResult.batteryKwh} kWh battery (${sysResult.modules400Ah}x 51.2V 400Ah [21 kWh] modules).`;
      return `/quote?type=system_quote&capacity=${encodeURIComponent(
        `${sysResult.recInverter} kW / ${sysResult.batteryKwh} kWh`
      )}&message=${encodeURIComponent(msg)}`;
    }
    if (activeTab === 'battery') {
      const msg = `Preliminary Battery Estimate: ${batCount}× ${batVoltage}V ${batAh}Ah = ${batResult.nominalKwh} kWh nominal (${batResult.usableKwh} kWh usable at ${batDod}% DoD).`;
      return `/quote?type=system_quote&capacity=${encodeURIComponent(
        `${batResult.nominalKwh} kWh Battery Bank`
      )}&message=${encodeURIComponent(msg)}`;
    }
    const msg = `Preliminary Inverter Estimate: Continuous ${invResult.runningWatts}W, Peak Surge ${invResult.totalPeakSurge}W, Recommended ${getCatalogInverterLabel(invResult.recommendedKw, 'en')}.`;
    return `/quote?type=system_quote&capacity=${encodeURIComponent(
      `${invResult.recommendedKw} kW Hybrid Solar System`
    )}&message=${encodeURIComponent(msg)}`;
  };

  const inputClass =
    'w-full h-11 px-3.5 text-sm font-mono tabular-nums text-[#102D50] bg-white border border-[#102D50]/18 rounded-lg focus:border-[#2391FF] focus:outline-none';

  return (
    <>
      <SeoHead
        title={`${t.calculators.title} | XING TAI Solar Service Center`}
        description={t.calculators.subtitle}
      />

      <section className="bg-[#102D50] text-white py-10 sm:py-14 lg:py-16">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8">
          <p className="text-xs font-medium text-[#2391FF]">{t.nav.calculators}</p>
          <h1 className="mt-2 text-2xl sm:text-4xl font-bold tracking-tight">
            {t.calculators.title}
          </h1>
          <p className="mt-3 text-sm sm:text-base text-white/78 max-w-2xl leading-relaxed">
            {t.calculators.subtitle}
          </p>
        </div>
      </section>

      <section className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-6 sm:space-y-8">
        {/* Prominent Engineering Disclaimer */}
        <div className="p-4 sm:p-5 bg-amber-50 border border-amber-200 rounded-xl flex items-start gap-3 text-amber-950">
          <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
          <div className="text-xs sm:text-sm leading-relaxed">
            <p className="font-semibold">{t.calculators.disclaimerTitle}</p>
            <p className="mt-1 text-amber-900/90">{t.calculators.disclaimerBody}</p>
          </div>
        </div>

        {/* Tool Tabs */}
        <div className="grid grid-cols-1 sm:inline-flex w-full sm:w-auto gap-1 p-1 bg-[#F5F7FA] rounded-lg border border-[#102D50]/10">
          {(
            [
              { id: 'system', label: t.calculators.tabSystem },
              { id: 'battery', label: t.calculators.tabBattery },
              { id: 'inverter', label: t.calculators.tabInverter },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`px-4 py-2.5 text-xs sm:text-sm font-semibold rounded-md transition-colors cursor-pointer text-center ${
                activeTab === tab.id
                  ? 'bg-white text-[#102D50] shadow-xs'
                  : 'text-[#102D50]/65 hover:text-[#102D50]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* A. Solar System Calculator */}
        {activeTab === 'system' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-8 items-start">
            <div className="lg:col-span-7 bg-white border border-[#102D50]/12 rounded-xl p-4 sm:p-6 lg:p-8 space-y-5">
              <div>
                <label className="block text-xs font-semibold text-[#102D50] mb-2">
                  {t.calculators.sys.panelType}
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {([640, 630] as const).map((watts) => (
                    <button
                      key={watts}
                      type="button"
                      onClick={() => setPanelTypeWatts(watts)}
                      className={`h-11 px-3.5 text-left rounded-lg border text-xs sm:text-sm font-semibold transition-colors cursor-pointer flex items-center justify-between ${
                        panelTypeWatts === watts
                          ? 'bg-[#102D50] text-white border-[#102D50]'
                          : 'bg-[#F5F7FA] text-[#102D50] border-[#102D50]/15 hover:bg-[#EDF2F7]'
                      }`}
                    >
                      <span>{watts}W Bifacial</span>
                      <span className={`font-mono text-[11px] ${panelTypeWatts === watts ? 'text-[#7CC2FF]' : 'text-[#102D50]/55'}`}>
                        {watts === 640 ? 'XT-PV-640B' : 'XT-PV-630B'}
                      </span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div>
                  <label className="block text-xs font-semibold text-[#102D50] mb-1.5">
                    {t.calculators.sys.dailyKwh}
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={500}
                    step={0.5}
                    value={dailyKwh}
                    onChange={(e) => setDailyKwh(Math.max(0.5, Number(e.target.value) || 0))}
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#102D50] mb-1.5">
                    {t.calculators.sys.peakLoadKw}
                  </label>
                  <input
                    type="number"
                    min={0.5}
                    max={200}
                    step={0.5}
                    value={peakLoadKw}
                    onChange={(e) => setPeakLoadKw(Math.max(0.5, Number(e.target.value) || 0))}
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#102D50] mb-1.5">
                    {t.calculators.sys.sunHours}
                  </label>
                  <input
                    type="number"
                    min={1.5}
                    max={8}
                    step={0.1}
                    value={sunHours}
                    onChange={(e) => setSunHours(Math.max(1.5, Number(e.target.value) || 4))}
                    className={inputClass}
                  />
                  <p className="mt-1 text-[11px] text-[#102D50]/55">
                    Myitkyina avg: ~4.5h (dry) / ~3.2–3.8h (monsoon conservative)
                  </p>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#102D50] mb-1.5">
                    {t.calculators.sys.autonomyDays}
                  </label>
                  <input
                    type="number"
                    min={0.25}
                    max={5}
                    step={0.25}
                    value={autonomyDays}
                    onChange={(e) => setAutonomyDays(Math.max(0.25, Number(e.target.value) || 1))}
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#102D50] mb-1.5">
                    {t.calculators.sys.efficiency}
                  </label>
                  <input
                    type="number"
                    min={50}
                    max={98}
                    step={1}
                    value={sysEfficiency}
                    onChange={(e) => setSysEfficiency(Math.max(50, Math.min(98, Number(e.target.value) || 80)))}
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#102D50] mb-1.5">
                    {t.calculators.sys.dod}
                  </label>
                  <input
                    type="number"
                    min={30}
                    max={95}
                    step={5}
                    value={sysDod}
                    onChange={(e) => setSysDod(Math.max(30, Math.min(95, Number(e.target.value) || 80)))}
                    className={inputClass}
                  />
                  <p className="mt-1 text-[11px] text-[#102D50]/55">
                    LiFePO4 typical: 80%–90% · Lead-Acid: 50%
                  </p>
                </div>
              </div>

              <div className="pt-5 border-t border-[#102D50]/10 text-xs text-[#102D50]/70 space-y-1.5 break-words leading-relaxed">
                <p className="font-semibold text-[#102D50]">{t.calculators.formulasTitle}</p>
                <p className="font-mono break-words">
                  PV Array (kW) = Daily_kWh ÷ (Peak_Sun_Hours × System_Efficiency)
                </p>
                <p className="font-mono break-words">
                  Battery Nominal (kWh) = (Daily_kWh × Autonomy_Days) ÷ (DoD × Efficiency)
                </p>
                <p className="font-mono break-words">
                  Inverter (kW) = max(Peak_Load × 1.25, PV_Array × 0.85) → rounded to standard size
                </p>
              </div>
            </div>

            <div className="lg:col-span-5 bg-[#102D50] text-white rounded-xl p-5 sm:p-6 lg:p-8 space-y-5">
              <p className="text-xs font-medium text-[#7CC2FF]">{t.common.preliminaryEstimate}</p>
              <div className="space-y-4 divide-y divide-white/12">
                <div className="pb-4">
                  <p className="text-xs text-white/70">{t.calculators.sys.estPanel}</p>
                  <p className="mt-1 font-mono tabular-nums text-3xl font-bold text-white">
                    {sysResult.panelKw} kW
                  </p>
                  <p className="mt-1 text-xs text-white/75 font-mono tabular-nums">
                    ≈ {sysResult.panelCount} × {panelTypeWatts}W Bifacial {lang === 'my' ? 'ဆိုလာပြား' : 'panels'}
                  </p>
                </div>
                <div className="py-4">
                  <p className="text-xs text-white/70">{t.calculators.sys.estInverter}</p>
                  <p className="mt-1 font-mono tabular-nums text-3xl font-bold text-[#2391FF]">
                    {sysResult.recInverter} kW
                  </p>
                  <p className="mt-1 text-xs text-white/80 leading-relaxed">
                    {getCatalogInverterLabel(sysResult.recInverter, lang)}
                  </p>
                  <p className="mt-0.5 text-[11px] text-white/55 font-mono tabular-nums">
                    Min calculated: {sysResult.rawInverterKw} kW
                  </p>
                </div>
                <div className="pt-4">
                  <p className="text-xs text-white/70">{t.calculators.sys.estBattery}</p>
                  <p className="mt-1 font-mono tabular-nums text-3xl font-bold text-white">
                    {sysResult.batteryKwh} kWh
                  </p>
                  <p className="mt-1 text-xs text-white/70 font-mono tabular-nums">
                    ≈ {sysResult.modules400Ah} × 51.2V / 400Ah (21 kWh)
                  </p>
                </div>
              </div>

              <Link
                to={quoteSummaryLink()}
                className="w-full h-11 inline-flex items-center justify-center gap-2 text-sm font-semibold text-white bg-[#2391FF] hover:bg-[#127CE6] rounded-lg"
              >
                {t.calculators.sendToQuote}
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
        )}

        {/* B. Battery Bank Calculator */}
        {activeTab === 'battery' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-8 items-start">
            <div className="lg:col-span-7 bg-white border border-[#102D50]/12 rounded-xl p-4 sm:p-6 lg:p-8 space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div>
                  <label className="block text-xs font-semibold text-[#102D50] mb-1.5">
                    {t.calculators.bat.voltage}
                  </label>
                  <select
                    value={batVoltage}
                    onChange={(e) => {
                      const nextV = Number(e.target.value);
                      setBatVoltage(nextV);
                      setBatAh(nextV === 6.4 ? 360 : 400);
                    }}
                    className={inputClass}
                  >
                    <option value={6.4}>6.4V (1.5KW Powerstation · 360Ah)</option>
                    <option value={12}>12V (3KW All-In-One · 400Ah)</option>
                    <option value={24}>24V (6KW All-In-One · 400Ah)</option>
                    <option value={51.2}>51.2V (XING TAI 400Ah · 21 kWh)</option>
                    <option value={384}>384V (High-Voltage MPPT HVC120A · 400Ah)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#102D50] mb-1.5">
                    {t.calculators.bat.capacityAh}
                  </label>
                  <input
                    type="number"
                    min={10}
                    max={2000}
                    step={10}
                    value={batAh}
                    onChange={(e) => setBatAh(Math.max(10, Number(e.target.value) || 100))}
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#102D50] mb-1.5">
                    {t.calculators.bat.count}
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={32}
                    step={1}
                    value={batCount}
                    onChange={(e) => setBatCount(Math.max(1, Math.round(Number(e.target.value) || 1)))}
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#102D50] mb-1.5">
                    {t.calculators.bat.dod}
                  </label>
                  <input
                    type="number"
                    min={30}
                    max={95}
                    step={5}
                    value={batDod}
                    onChange={(e) => setBatDod(Math.max(30, Math.min(95, Number(e.target.value) || 80)))}
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#102D50] mb-1.5">
                    {t.calculators.bat.efficiency}
                  </label>
                  <input
                    type="number"
                    min={70}
                    max={99}
                    step={1}
                    value={batEff}
                    onChange={(e) => setBatEff(Math.max(70, Math.min(99, Number(e.target.value) || 92)))}
                    className={inputClass}
                  />
                </div>
              </div>

              <div className="pt-5 border-t border-[#102D50]/10 text-xs text-[#102D50]/70 space-y-1.5 break-words leading-relaxed">
                <p className="font-semibold text-[#102D50]">{t.calculators.formulasTitle}</p>
                <p className="font-mono break-words">
                  Total Nominal Energy (kWh) = (Voltage × Ah × Battery_Count) ÷ 1,000
                </p>
                <p className="font-mono break-words">
                  Usable AC Energy (kWh) = Nominal_kWh × (DoD ÷ 100) × (Inverter_Eff ÷ 100)
                </p>
                <p className="font-mono break-words">
                  Runtime (hours) = Usable_kWh ÷ Continuous_Load_kW
                </p>
              </div>
            </div>

            <div className="lg:col-span-5 bg-[#102D50] text-white rounded-xl p-5 sm:p-6 lg:p-8 space-y-5">
              <p className="text-xs font-medium text-[#7CC2FF]">{t.common.preliminaryEstimate}</p>
              <div className="space-y-4 divide-y divide-white/12">
                <div className="pb-4">
                  <p className="text-xs text-white/70">{t.calculators.bat.totalNominal}</p>
                  <p className="mt-1 font-mono tabular-nums text-3xl font-bold text-white">
                    {batResult.nominalKwh} kWh
                  </p>
                  <p className="mt-1 text-xs text-white/65 font-mono tabular-nums">
                    {batVoltage}V · {batResult.totalAhAtVoltage} Ah (parallel equivalent)
                  </p>
                </div>
                <div className="py-4">
                  <p className="text-xs text-white/70">{t.calculators.bat.usableEnergy}</p>
                  <p className="mt-1 font-mono tabular-nums text-3xl font-bold text-[#2391FF]">
                    {batResult.usableKwh} kWh
                  </p>
                  <p className="mt-1 text-xs text-white/65 font-mono tabular-nums">
                    At {batDod}% DoD &amp; {batEff}% inverter efficiency
                  </p>
                </div>
                <div className="pt-4 grid grid-cols-2 gap-4">
                  <div>
                    <p className="text-xs text-white/70">{t.calculators.bat.runtime1kw}</p>
                    <p className="mt-1 font-mono tabular-nums text-xl font-bold">
                      ~{batResult.runtime1kw} h
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-white/70">{t.calculators.bat.runtime2kw}</p>
                    <p className="mt-1 font-mono tabular-nums text-xl font-bold">
                      ~{batResult.runtime2kw} h
                    </p>
                  </div>
                </div>
              </div>

              <Link
                to={quoteSummaryLink()}
                className="w-full h-11 inline-flex items-center justify-center gap-2 text-sm font-semibold text-white bg-[#2391FF] hover:bg-[#127CE6] rounded-lg"
              >
                {t.calculators.sendToQuote}
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
        )}

        {/* C. Inverter Capacity Calculator */}
        {activeTab === 'inverter' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-8 items-start">
            <div className="lg:col-span-8 bg-white border border-[#102D50]/12 rounded-xl p-4 sm:p-6 lg:p-8 space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => setAppliances(PRESET_HOME)}
                    className="h-10 sm:h-9 px-3 text-xs font-semibold text-[#102D50] bg-[#F5F7FA] border border-[#102D50]/14 rounded-lg hover:bg-[#EDF2F7] cursor-pointer"
                  >
                    {t.calculators.inv.presetHome}
                  </button>
                  <button
                    type="button"
                    onClick={() => setAppliances(PRESET_SHOP)}
                    className="h-10 sm:h-9 px-3 text-xs font-semibold text-[#102D50] bg-[#F5F7FA] border border-[#102D50]/14 rounded-lg hover:bg-[#EDF2F7] cursor-pointer"
                  >
                    {t.calculators.inv.presetShop}
                  </button>
                </div>
                <button
                  type="button"
                  onClick={addAppliance}
                  className="w-full sm:w-auto h-10 sm:h-9 px-3 inline-flex items-center justify-center gap-1.5 text-xs font-semibold text-white bg-[#102D50] hover:bg-[#0B203A] rounded-lg cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  {t.calculators.inv.addAppliance}
                </button>
              </div>

              {/* Mobile Appliance Cards */}
              <div className="md:hidden space-y-3">
                {appliances.map((row) => (
                  <div key={row.id} className="p-3.5 rounded-xl border border-[#102D50]/12 bg-[#F5F7FA]/60 space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex-1 min-w-0">
                        <label className="block text-[11px] font-semibold text-[#102D50]/65 mb-1">
                          {t.calculators.inv.applianceName}
                        </label>
                        <input
                          type="text"
                          value={row.name}
                          onChange={(e) => updateAppliance(row.id, { name: e.target.value })}
                          placeholder="Appliance name"
                          className="w-full h-10 px-2.5 text-sm bg-white border border-[#102D50]/15 rounded-md focus:border-[#2391FF] focus:outline-none"
                        />
                      </div>
                      <button
                        type="button"
                        onClick={() => removeAppliance(row.id)}
                        aria-label="Remove row"
                        className="mt-5 p-2 text-[#102D50]/50 hover:text-rose-600 cursor-pointer shrink-0"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                    <div className="grid grid-cols-2 gap-2.5">
                      <div>
                        <label className="block text-[11px] font-semibold text-[#102D50]/65 mb-1">
                          {t.calculators.inv.watts}
                        </label>
                        <input
                          type="number"
                          min={0}
                          max={50000}
                          value={row.watts}
                          onChange={(e) => updateAppliance(row.id, { watts: Math.max(0, Number(e.target.value) || 0) })}
                          className="w-full h-10 px-2.5 text-sm font-mono tabular-nums bg-white border border-[#102D50]/15 rounded-md"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-[#102D50]/65 mb-1">
                          {t.calculators.inv.qty}
                        </label>
                        <input
                          type="number"
                          min={0}
                          max={500}
                          value={row.qty}
                          onChange={(e) => updateAppliance(row.id, { qty: Math.max(0, Number(e.target.value) || 0) })}
                          className="w-full h-10 px-2.5 text-sm font-mono tabular-nums bg-white border border-[#102D50]/15 rounded-md"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-[#102D50]/65 mb-1">
                        {t.calculators.inv.surgeFactor}
                      </label>
                      <select
                        value={row.surge}
                        onChange={(e) => updateAppliance(row.id, { surge: Number(e.target.value) })}
                        className="w-full h-10 px-2.5 text-xs font-mono border border-[#102D50]/15 rounded-md bg-white"
                      >
                        <option value={1}>1.0× (Resistive)</option>
                        <option value={1.1}>1.1× (Electronics)</option>
                        <option value={1.2}>1.2× (Light motor)</option>
                        <option value={1.5}>1.5× (Inverter AC)</option>
                        <option value={1.8}>1.8× (2HP AC)</option>
                        <option value={2.5}>2.5× (Compressor)</option>
                        <option value={3}>3.0× (Pump/Fridge)</option>
                      </select>
                    </div>
                  </div>
                ))}
              </div>

              {/* Desktop Appliance Table */}
              <div className="hidden md:block overflow-x-auto">
                <table className="w-full min-w-[540px] text-xs text-left">
                  <thead>
                    <tr className="border-b border-[#102D50]/12 text-[#102D50]/65">
                      <th className="py-2 pr-2 font-semibold">{t.calculators.inv.applianceName}</th>
                      <th className="py-2 px-2 font-semibold w-28">{t.calculators.inv.watts}</th>
                      <th className="py-2 px-2 font-semibold w-20">{t.calculators.inv.qty}</th>
                      <th className="py-2 px-2 font-semibold w-28">{t.calculators.inv.surgeFactor}</th>
                      <th className="py-2 pl-2 w-10" />
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#102D50]/8">
                    {appliances.map((row) => (
                      <tr key={row.id}>
                        <td className="py-2 pr-2">
                          <input
                            type="text"
                            value={row.name}
                            onChange={(e) => updateAppliance(row.id, { name: e.target.value })}
                            placeholder="Appliance name"
                            className="w-full h-9 px-2.5 text-sm border border-[#102D50]/15 rounded-md focus:border-[#2391FF] focus:outline-none"
                          />
                        </td>
                        <td className="py-2 px-2">
                          <input
                            type="number"
                            min={0}
                            max={50000}
                            value={row.watts}
                            onChange={(e) => updateAppliance(row.id, { watts: Math.max(0, Number(e.target.value) || 0) })}
                            className="w-full h-9 px-2 text-sm font-mono tabular-nums border border-[#102D50]/15 rounded-md"
                          />
                        </td>
                        <td className="py-2 px-2">
                          <input
                            type="number"
                            min={0}
                            max={500}
                            value={row.qty}
                            onChange={(e) => updateAppliance(row.id, { qty: Math.max(0, Number(e.target.value) || 0) })}
                            className="w-full h-9 px-2 text-sm font-mono tabular-nums border border-[#102D50]/15 rounded-md"
                          />
                        </td>
                        <td className="py-2 px-2">
                          <select
                            value={row.surge}
                            onChange={(e) => updateAppliance(row.id, { surge: Number(e.target.value) })}
                            className="w-full h-9 px-2 text-xs font-mono border border-[#102D50]/15 rounded-md bg-white"
                          >
                            <option value={1}>1.0× (Resistive)</option>
                            <option value={1.1}>1.1× (Electronics)</option>
                            <option value={1.2}>1.2× (Light motor)</option>
                            <option value={1.5}>1.5× (Inverter AC)</option>
                            <option value={1.8}>1.8× (2HP AC)</option>
                            <option value={2.5}>2.5× (Compressor)</option>
                            <option value={3}>3.0× (Pump/Fridge)</option>
                          </select>
                        </td>
                        <td className="py-2 pl-2 text-right">
                          <button
                            type="button"
                            onClick={() => removeAppliance(row.id)}
                            aria-label="Remove row"
                            className="p-1.5 text-[#102D50]/45 hover:text-rose-600 cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="pt-4 border-t border-[#102D50]/10 text-xs text-[#102D50]/70 space-y-1.5 break-words leading-relaxed">
                <p className="font-semibold text-[#102D50]">{t.calculators.formulasTitle}</p>
                <p className="font-mono break-words">Continuous_W = Σ (Watts × Qty)</p>
                <p className="font-mono break-words">
                  Peak_Surge_W = Continuous_W + max(Watts × (Surge_Factor − 1))
                </p>
                <p className="font-mono break-words">
                  Min_Inverter_kW = max(Continuous_W × 1.25 ÷ 1000, Peak_Surge_W ÷ 2000)
                </p>
              </div>
            </div>

            <div className="lg:col-span-4 bg-[#102D50] text-white rounded-xl p-5 sm:p-6 lg:p-8 space-y-5">
              <p className="text-xs font-medium text-[#7CC2FF]">{t.common.preliminaryEstimate}</p>
              <div className="space-y-4 divide-y divide-white/12">
                <div className="pb-4">
                  <p className="text-xs text-white/70">{t.calculators.inv.totalRunning}</p>
                  <p className="mt-1 font-mono tabular-nums text-2xl font-bold">
                    {invResult.runningWatts.toLocaleString('en-US')} W
                  </p>
                </div>
                <div className="py-4">
                  <p className="text-xs text-white/70">{t.calculators.inv.peakSurge}</p>
                  <p className="mt-1 font-mono tabular-nums text-2xl font-bold">
                    {invResult.totalPeakSurge.toLocaleString('en-US')} W
                  </p>
                  <p className="mt-1 text-xs text-white/60 font-mono">
                    +{invResult.largestExtraSurge.toLocaleString('en-US')} W motor start
                  </p>
                </div>
                <div className="pt-4">
                  <p className="text-xs text-white/70">{t.calculators.inv.recommended}</p>
                  <p className="mt-1 font-mono tabular-nums text-3xl font-bold text-[#2391FF]">
                    ≥ {invResult.recommendedKw} kW
                  </p>
                  <p className="mt-1 text-xs text-white/85 leading-relaxed">
                    {getCatalogInverterLabel(invResult.recommendedKw, lang)}
                  </p>
                  <p className="mt-1.5 text-xs text-white/65 leading-relaxed">
                    {t.calculators.inv.headroom}
                  </p>
                </div>
              </div>

              <Link
                to={quoteSummaryLink()}
                className="w-full h-11 inline-flex items-center justify-center gap-2 text-sm font-semibold text-white bg-[#2391FF] hover:bg-[#127CE6] rounded-lg"
              >
                {t.calculators.sendToQuote}
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
        )}
      </section>
    </>
  );
}
