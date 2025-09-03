import React, { useEffect, useMemo, useState } from "react";
import {
  PieChart, Pie, Cell, ResponsiveContainer, Tooltip as RTooltip,
  LineChart, Line, XAxis, YAxis, CartesianGrid, Legend as RLegend
} from "recharts";

// ======= Storage keys =======
const LS = {
  expenses: "ionela-expenses-v1",
  holdings: "ionela-holdings-v1",
  schedule: "ionela-schedule-v1",
  financeGoal: "ionela-finance-goal-v1",
  habits: "ionela-habits-v1",
  weight: "ionela-weight-v1",
};

// ======= Utils =======
const uid = () => Math.random().toString(36).slice(2);
const toMin = (t) => { const [h, m] = t.split(":").map(Number); return h * 60 + m; };
const byTime = (a, b) => toMin(a.start) - toMin(b.start);
const dateKey = (d) => {
  const dt = new Date(d);
  const y = dt.getFullYear();
  const m = String(dt.getMonth() + 1).padStart(2, "0");
  const da = String(dt.getDate()).padStart(2, "0");
  return `${y}-${m}-${da}`;
};
const todayKey = () => dateKey(new Date());

// ======= Meals generator =======
const pick = (a) => a[Math.floor(Math.random() * a.length)];
const mealOptions = {
  breakfast: [
    { name: "4 eggs omelette + oats + omega-3", kcal: 650, p: 40, c: 55, f: 25 },
    { name: "Cottage cheese + honey + berries + 2 eggs", kcal: 520, p: 42, c: 35, f: 18 },
    { name: "Oat pancake + PB + fruit", kcal: 600, p: 28, c: 70, f: 18 },
    { name: "Soft eggs + avocado toast + omega-3", kcal: 540, p: 25, c: 45, f: 26 },
  ],
  snack: [
    { name: "Protein + nuts + apple", kcal: 320, p: 28, c: 22, f: 12 },
    { name: "Protein + dates + almonds", kcal: 360, p: 28, c: 35, f: 10 },
    { name: "Protein + banana + PB", kcal: 420, p: 30, c: 40, f: 12 },
    { name: "Protein + dried fruit", kcal: 360, p: 28, c: 45, f: 6 },
  ],
  lunch: [
    { name: "Chicken 200g + rice 150g + veg", kcal: 750, p: 55, c: 85, f: 15 },
    { name: "Beef 200g + potatoes + salad", kcal: 780, p: 50, c: 70, f: 28 },
    { name: "Turkey 200g + buckwheat 150g", kcal: 720, p: 55, c: 80, f: 12 },
    { name: "Salmon 200g + bulgur 150g", kcal: 820, p: 50, c: 70, f: 32 },
  ],
  dinner: [
    { name: "White fish 200g + potatoes + veg + Mg + D3", kcal: 620, p: 48, c: 60, f: 12 },
    { name: "Turkey 200g + pasta 150g + veg + Mg + D3", kcal: 700, p: 50, c: 80, f: 12 },
    { name: "Chicken 200g + buckwheat 150g + veg", kcal: 670, p: 52, c: 75, f: 10 },
    { name: "Beef 200g + rice 150g + veg", kcal: 760, p: 48, c: 80, f: 20 },
  ],
  bedtime: [
    { name: "Cottage cheese + collagen + zinc + ashwagandha", kcal: 300, p: 30, c: 15, f: 10 },
    { name: "Casein + nuts + collagen", kcal: 340, p: 32, c: 10, f: 16 },
    { name: "Cottage cheese + berries + collagen", kcal: 280, p: 28, c: 18, f: 6 },
    { name: "Protein + PB + collagen", kcal: 360, p: 32, c: 15, f: 14 },
  ],
};
const randomMeals = () => ({
  breakfast: pick(mealOptions.breakfast),
  snack: pick(mealOptions.snack),
  lunch: pick(mealOptions.lunch),
  dinner: pick(mealOptions.dinner),
  bedtime: pick(mealOptions.bedtime),
});
const genWeek = () =>
  ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d) => ({
    day: d,
    plan: randomMeals(),
  }));

// ======= Default day blocks (for first run) =======
const defaultBlocks = [
  { id: uid(), start: "07:00", end: "07:30", title: "Wake + Water", note: "500ml + stretch", mention: "@Me", remind: true, remindTime: "07:00", repeat: true },
  { id: uid(), start: "08:00", end: "09:00", title: "Gym (Push)", note: "Upper body", mention: "@Me", remind: true, remindTime: "07:50", repeat: true },
  { id: uid(), start: "10:00", end: "12:00", title: "Study English", note: "OET | Speaking", mention: "@Me", remind: false, repeat: true },
];

// ======= Theme (strict sporty) =======
const C = {
  bg: "#0B0F12",
  card: "#12171C",
  stroke: "#1E262E",
  text: "#E6EAEF",
  mute: "#90A0AE",
  brand: "#10B981",
  brand2: "#5EEAD4",
  danger: "#EF4444",
  accent: "#38BDF8",
};

// base style helpers
const card = { background: C.card, border: `1px solid ${C.stroke}`, borderRadius: 16, padding: 16, boxShadow: "0 1px 2px rgba(0,0,0,.35)" };
const input = { background: "#0E1318", color: C.text, border: `1px solid ${C.stroke}`, borderRadius: 10, padding: "10px 12px" };
const btn = (primary = false) => ({
  border: `1px solid ${primary ? C.brand2 : C.stroke}`,
  background: primary ? C.brand : "transparent",
  color: primary ? "#04130E" : C.text,
  borderRadius: 12,
  padding: "8px 12px",
  fontSize: 14,
  cursor: "pointer",
  boxShadow: primary ? "0 6px 14px rgba(16,185,129,.25)" : "none",
});

// ================== APP ==================
export default function AppSport() {
  const [tab, setTab] = useState("day");

  // Nutrition
  const [weekMenu, setWeekMenu] = useState(() => genWeek());
  const [dayIdx, setDayIdx] = useState(0);

  // Budget
  const [expenses, setExpenses] = useState(() => {
    try { return JSON.parse(localStorage.getItem(LS.expenses) || "[]"); } catch { return []; }
  });
  useEffect(() => { localStorage.setItem(LS.expenses, JSON.stringify(expenses)); }, [expenses]);
  const [expenseForm, setExpenseForm] = useState({ date: dateKey(new Date()), category: "Food", amount: "", note: "" });
  const total = expenses.reduce((s, e) => s + Number(e.amount || 0), 0);
  const groupedByCat = Object.entries(
    expenses.reduce((acc, e) => { const k = e.category || "Other"; acc[k] = (acc[k] || 0) + Number(e.amount || 0); return acc; }, {})
  ).map(([name, value]) => ({ name, value }));
  const groupedByDateObj = expenses.reduce((acc, e) => { const k = e.date || dateKey(new Date()); acc[k] = (acc[k] || 0) + Number(e.amount || 0); return acc; }, {});
  const groupedByDate = Object.keys(groupedByDateObj).sort().map(k => ({ date: k, total: groupedByDateObj[k] }));

  // Investments
  const [holdings, setHoldings] = useState(() => {
    try { return JSON.parse(localStorage.getItem(LS.holdings) || "[]"); } catch { return []; }
  });
  useEffect(() => { localStorage.setItem(LS.holdings, JSON.stringify(holdings)); }, [holdings]);
  const [holdingForm, setHoldingForm] = useState({ asset: "MSCI World ETF", category: "ETF", amountInvested: "", currentValue: "", expectedAPY: "7" });
  const investedTotal = holdings.reduce((s, h) => s + Number(h.amountInvested || 0), 0);
  const currentTotal = holdings.reduce((s, h) => s + Number(h.currentValue || 0), 0);
  const profitTotal = currentTotal - investedTotal;
  const profitPctTotal = investedTotal > 0 ? (profitTotal / investedTotal) * 100 : 0;
  const byAsset = holdings.map(h => ({ name: h.asset, invested: Number(h.amountInvested || 0), current: Number(h.currentValue || 0), profit: Number(h.currentValue || 0) - Number(h.amountInvested || 0) }));
  const byCategory = Object.entries(holdings.reduce((acc, h) => { const k = h.category || "Other"; acc[k] = (acc[k] || 0) + Number(h.currentValue || 0); return acc; }, {})).map(([name, value]) => ({ name, value }));
  const projected12m = holdings.reduce((s, h) => s + Number(h.currentValue || 0) * (Number(h.expectedAPY || 0) / 100), 0);

  // Goal
  const [goal, setGoal] = useState(() => { try { return JSON.parse(localStorage.getItem(LS.financeGoal) || '{"target":10000}'); } catch { return { target: 10000 }; } });
  useEffect(() => { localStorage.setItem(LS.financeGoal, JSON.stringify(goal)); }, [goal]);

  // Schedule
  const [blocks, setBlocks] = useState(() => {
    try { return JSON.parse(localStorage.getItem(LS.schedule) || "null") || [...defaultBlocks].sort(byTime); } catch { return [...defaultBlocks].sort(byTime); }
  });
  useEffect(() => { localStorage.setItem(LS.schedule, JSON.stringify(blocks)); }, [blocks]);

  // Notifications
  function requestNoti() {
    if (!("Notification" in window)) return;
    if (Notification.permission === "default") Notification.requestPermission();
  }
  useEffect(() => {
    const id = setInterval(() => {
      const now = new Date(); const hh = String(now.getHours()).padStart(2, '0'); const mm = String(now.getMinutes()).padStart(2, '0'); const key = dateKey(now);
      setBlocks(prev => prev.map(b => {
        if (!b.remind) return b;
        const hit = (b.remindTime || b.start) === `${hh}:${mm}`;
        if (!hit) return b;
        if (b._lastFire === key && b._lastTime === (b.remindTime || b.start)) return b;
        if (("Notification" in window) && Notification.permission === "granted")
          new Notification(b.title || "Reminder", { body: `${b.remindTime || b.start} · ${b.note || ""} ${b.mention || ""}` });
        try { if (navigator.vibrate) navigator.vibrate(120); } catch {}
        return { ...b, _lastFire: key, _lastTime: b.remindTime || b.start };
      }));
    }, 15000);
    return () => clearInterval(id);
  }, []);

  // Agenda (today)
  const agenda = blocks
    .map(b => ({ id: b.id, time: b.remind && b.remindTime ? b.remindTime : b.start, title: b.title, note: b.note, mention: b.mention, fired: b._lastFire === todayKey() && b._lastTime === (b.remind ? b.remindTime : b.start) }))
    .sort((a, b) => toMin(a.time) - toMin(b.time));

  // Habits
  const [habits, setHabits] = useState(() => { try { return JSON.parse(localStorage.getItem(LS.habits) || "[]"); } catch { return []; } });
  useEffect(() => { localStorage.setItem(LS.habits, JSON.stringify(habits)); }, [habits]);
  const weekStart = (() => { const d = new Date(); const day = (d.getDay() + 6) % 7; d.setDate(d.getDate() - day); d.setHours(0, 0, 0, 0); return d; })();
  const weekDays = [...Array(7)].map((_, i) => { const d = new Date(weekStart); d.setDate(d.getDate() + i); return { label: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"][i], key: dateKey(d) }; });
  function addHabit() { const title = prompt('New habit name (e.g., "Gym", "English 30m")'); if (!title) return; setHabits(hs => [...hs, { id: uid(), title, days: {}, color: '#10B981' }]); }
  function toggleHabit(hid, dkey) { setHabits(hs => hs.map(h => h.id !== hid ? h : { ...h, days: { ...h.days, [dkey]: !h.days?.[dkey] } })); }
  function removeHabit(hid) { setHabits(hs => hs.filter(h => h.id !== hid)); }
  const habitStats = habits.map(h => { const done = weekDays.filter(d => h.days?.[d.key]).length; return { id: h.id, title: h.title, done, total: 7, pct: Math.round(done / 7 * 100) }; });

  // Weight
  const [weights, setWeights] = useState(() => { try { return JSON.parse(localStorage.getItem(LS.weight) || "[]"); } catch { return []; } });
  useEffect(() => { localStorage.setItem(LS.weight, JSON.stringify(weights)); }, [weights]);
  function addWeight() { const val = prompt('Enter weight in kg'); const n = Number(val); if (!n) return; const d = todayKey(); setWeights(prev => { const rest = prev.filter(x => x.date !== d); return [...rest, { date: d, kg: n }].sort((a, b) => a.date.localeCompare(b.date)); }); }
  const weightData = weights.map(w => ({ date: w.date.slice(5), kg: w.kg }));
  const currentWeight = weights.length ? weights[weights.length - 1].kg : 0;
  const [weightGoal, setWeightGoal] = useState(90);

  // FAB action
  function onFab() {
    if (tab === 'day') { setBlocks(bs => [...bs, { id: uid(), start: '08:00', end: '08:30', title: 'New task', note: '', mention: '@Me', remind: false, remindTime: '08:00', repeat: true }].sort(byTime)); }
    else if (tab === 'budget') { const today = dateKey(new Date()); setExpenseForm(f => ({ ...f, date: today })); alert('Add expense: fill amount → Add'); }
    else if (tab === 'invest') { setHoldingForm({ asset: "MSCI World ETF", category: "ETF", amountInvested: "", currentValue: "", expectedAPY: "7" }); alert('Add an asset: fill fields → Add'); }
    else if (tab === 'nutrition') { setWeekMenu(genWeek()); }
    else if (tab === 'habits') { addHabit(); }
    else if (tab === 'weight') { addWeight(); }
  }

  return (
    <div style={{ minHeight: "100vh", background: C.bg, color: C.text, fontFamily: "Inter, system-ui, -apple-system, Segoe UI, Roboto, Arial" }}>
      {/* Top bar */}
      <header style={{ position: 'sticky', top: 0, zIndex: 20, background: 'rgba(7,10,12,.75)', backdropFilter: 'blur(8px)', borderBottom: `1px solid ${C.stroke}` }}>
        <div style={{ maxWidth: 440, margin: '0 auto', padding: '12px 16px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ fontWeight: 800, letterSpacing: .3 }}>INNER GENIUS</div>
          <div style={{ display: 'flex', gap: 8 }}>
            <button onClick={requestNoti} style={btn(false)}>🔔 Notifications</button>
          </div>
        </div>
      </header>

      {/* Content */}
      <main style={{ maxWidth: 440, margin: "0 auto", padding: "12px 16px 110px" }}>
        {tab === 'day' && <DaySection C={C} card={card} input={input} btn={btn} blocks={blocks} setBlocks={setBlocks} />}
        {tab === 'agenda' && <AgendaSection C={C} card={card} agenda={agenda} />}
        {tab === 'nutrition' && <NutritionSection C={C} card={card} btn={btn} weekMenu={weekMenu} dayIdx={dayIdx} setDayIdx={setDayIdx} setWeekMenu={setWeekMenu} />}
        {tab === 'budget' && <BudgetSection C={C} card={card} input={input} btn={btn} expenses={expenses} setExpenses={setExpenses} expenseForm={expenseForm} setExpenseForm={setExpenseForm} total={total} groupedByCat={groupedByCat} groupedByDate={groupedByDate} />}
        {tab === 'invest' && <InvestSection C={C} card={card} input={input} btn={btn} holdings={holdings} setHoldings={setHoldings} holdingForm={holdingForm} setHoldingForm={setHoldingForm} investedTotal={investedTotal} currentTotal={currentTotal} profitTotal={profitTotal} profitPctTotal={profitPctTotal} byAsset={byAsset} byCategory={byCategory} projected12m={projected12m} />}
        {tab === 'goal' && <GoalSection C={C} card={card} goal={goal} setGoal={setGoal} currentTotal={currentTotal} />}
        {tab === 'habits' && <HabitsSection C={C} card={card} weekDays={weekDays} habits={habits} addHabit={addHabit} toggleHabit={toggleHabit} removeHabit={removeHabit} habitStats={habitStats} />}
        {tab === 'calendar' && <CalendarSection C={C} card={card} btn={btn} blocks={blocks} />}
        {tab === 'weight' && <WeightSection C={C} card={card} input={input} weights={weights} addWeight={addWeight} weightData={weightData} currentWeight={currentWeight} weightGoal={weightGoal} setWeightGoal={setWeightGoal} />}
      </main>

      {/* FAB */}
      <button onClick={onFab} title="Add" style={{ position: 'fixed', right: 18, bottom: 92, width: 58, height: 58, borderRadius: 999, background: C.brand, color: '#04130E', border: `1px solid ${C.brand2}`, fontSize: 30, boxShadow: '0 12px 20px rgba(16,185,129,.35)' }}>+</button>

      {/* Tab bar */}
      <nav style={{ position: 'fixed', left: 0, right: 0, bottom: 0, background: 'rgba(7,10,12,.9)', borderTop: `1px solid ${C.stroke}` }}>
        <div style={{ maxWidth: 440, margin: '0 auto', display: 'grid', gridTemplateColumns: 'repeat(9,1fr)', color: C.mute }}>
          {[
            ['day', '📅', 'Day'],
            ['agenda', '⏰', 'Agenda'],
            ['nutrition', '🍴', 'Food'],
            ['budget', '💰', 'Budget'],
            ['invest', '📈', 'Invest'],
            ['goal', '🎯', 'Goal'],
            ['habits', '✅', 'Habits'],
            ['calendar', '🗓️', 'Calendar'],
            ['weight', '⚖️', 'Weight'],
          ].map(([k, icon, label]) => {
            const active = tab === k;
            return (
              <button key={k} onClick={() => setTab(k)} style={{ padding: '8px 0 10px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 3, color: active ? C.brand : C.mute }}>
                <div style={{ fontSize: 18 }}>{icon}</div>
                <div style={{ fontSize: 11 }}>{label}</div>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}

// ======= Sections =======
function DaySection({ C, card, input, btn, blocks, setBlocks }) {
  function updateBlock(id, patch) { setBlocks(bs => bs.map(b => b.id === id ? { ...b, ...patch } : b).sort(byTime)); }
  function removeBlock(id) { setBlocks(bs => bs.filter(b => b.id !== id)); }
  function fireNotify(b) {
    if (("Notification" in window) && Notification.permission === "granted")
      new Notification(b.title || "Reminder", { body: `${b.remindTime || b.start} · ${b.note || ""} ${b.mention || ""}` });
    try { if (navigator.vibrate) navigator.vibrate(120); } catch {}
  }
  return (
    <div style={{ display: 'grid', gap: 12 }}>
      {blocks.map(b => (
        <div key={b.id} style={card}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, fontSize: 14 }}>
            <label style={{ display: 'flex', flexDirection: 'column' }}><span style={{ fontSize: 12, color: C.mute }}>Start</span><input type="time" value={b.start} onChange={e => updateBlock(b.id, { start: e.target.value, remindTime: e.target.value })} style={input} /></label>
            <label style={{ display: 'flex', flexDirection: 'column' }}><span style={{ fontSize: 12, color: C.mute }}>End</span><input type="time" value={b.end} onChange={e => updateBlock(b.id, { end: e.target.value })} style={input} /></label>
            <label style={{ gridColumn: '1 / -1', display: 'flex', flexDirection: 'column' }}><span style={{ fontSize: 12, color: C.mute }}>Title</span><input type="text" value={b.title} onChange={e => updateBlock(b.id, { title: e.target.value })} style={input} /></label>
            <label style={{ gridColumn: '1 / -1', display: 'flex', flexDirection: 'column' }}><span style={{ fontSize: 12, color: C.mute }}>Note</span><input type="text" value={b.note || ""} onChange={e => updateBlock(b.id, { note: e.target.value })} placeholder="Links, materials" style={input} /></label>
            <label style={{ gridColumn: '1 / -1', display: 'flex', flexDirection: 'column' }}><span style={{ fontSize: 12, color: C.mute }}>Mention</span><input type="text" value={b.mention || ""} onChange={e => updateBlock(b.id, { mention: e.target.value })} placeholder="@Me / @Team" style={input} /></label>
          </div>
          <div style={{ marginTop: 10, display: 'flex', alignItems: 'center', gap: 10, fontSize: 14 }}>
            <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}><input type="checkbox" checked={!!b.remind} onChange={e => updateBlock(b.id, { remind: e.target.checked })} /> Reminder</label>
            <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>Time <input type="time" value={b.remindTime || b.start} onChange={e => updateBlock(b.id, { remindTime: e.target.value })} style={{ ...input, padding: '6px 8px' }} /></label>
            <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}><input type="checkbox" checked={!!b.repeat} onChange={e => updateBlock(b.id, { repeat: e.target.checked })} /> Daily</label>
            <button onClick={() => fireNotify(b)} style={{ marginLeft: 'auto', ...btn(false) }}>Test</button>
            <button onClick={() => removeBlock(b.id)} style={{ ...btn(false), color: C.danger, borderColor: C.danger }}>Delete</button>
          </div>
        </div>
      ))}
    </div>
  );
}

function AgendaSection({ C, card, agenda }) {
  const today = new Date().toLocaleDateString("en-GB", { weekday: "long", day: "2-digit", month: "2-digit" });
  return (
    <div style={{ display: 'grid', gap: 12 }}>
      <div style={{ color: C.mute, fontSize: 14 }}>Agenda — {today}</div>
      <div style={{ ...card, padding: 0 }}>
        {agenda.map(item => (
          <div key={item.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, padding: 14, borderTop: `1px solid ${C.stroke}` }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, minWidth: 0 }}>
              <div style={{ width: 10, height: 10, borderRadius: 999, background: item.fired ? C.brand : C.stroke }} />
              <div style={{ fontFamily: 'ui-monospace, SFMono, Menlo, monospace', width: 56 }}>{item.time}</div>
              <div style={{ minWidth: 0 }}>
                <div style={{ fontWeight: 600 }}>{item.title} <span style={{ color: C.mute }}>{item.mention || ""}</span></div>
                {item.note && <div style={{ fontSize: 12, color: C.mute, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{item.note}</div>}
              </div>
            </div>
            <div style={{ fontSize: 12, color: C.mute }}>{item.fired ? "done" : "waiting"}</div>
          </div>
        ))}
        {agenda.length === 0 && (<div style={{ padding: 16, fontSize: 14, color: C.mute }}>No items</div>)}
      </div>
    </div>
  );
}

function NutritionSection({ C, card, btn, weekMenu, dayIdx, setDayIdx, setWeekMenu }) {
  const TARGET_LS = 'ionela-kcal-protein-target-v1';
  const [targets, setTargets] = useState(() => { try { return JSON.parse(localStorage.getItem(TARGET_LS) || '{"kcal":3200,"protein":160}'); } catch { return { kcal: 3200, protein: 160 }; } });
  useEffect(() => { localStorage.setItem(TARGET_LS, JSON.stringify(targets)); }, [targets]);

  const m = weekMenu[dayIdx].plan;
  const perMeal = [
    { key: 'breakfast', label: 'Breakfast', ...m.breakfast },
    { key: 'snack', label: 'Snack', ...m.snack },
    { key: 'lunch', label: 'Lunch', ...m.lunch },
    { key: 'dinner', label: 'Dinner', ...m.dinner },
    { key: 'bedtime', label: 'Before bed', ...m.bedtime },
  ];
  const totals = perMeal.reduce((acc, x) => ({ kcal: acc.kcal + (x.kcal || 0), p: acc.p + (x.p || 0), c: acc.c + (x.c || 0), f: acc.f + (x.f || 0) }), { kcal: 0, p: 0, c: 0, f: 0 });
  const kcalData = perMeal.map(x => ({ name: x.label, value: x.kcal }));
  const kcalPct = targets.kcal > 0 ? Math.min(100, Math.round(totals.kcal / targets.kcal * 100)) : 0;
  const protPct = targets.protein > 0 ? Math.min(100, Math.round(totals.p / targets.protein * 100)) : 0;

  const barBase = { height: 10, borderRadius: 8, background: '#182028', overflow: 'hidden' };
  const barFill = (pct, color) => ({ height: '100%', width: `${pct}%`, background: color });

  return (
    <div style={{ display: 'grid', gap: 12 }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div style={{ fontWeight: 800 }}>Food — Auto calories</div>
        <div style={{ display: 'flex', gap: 8 }}>
          <button disabled={dayIdx === 0} onClick={() => setDayIdx(i => i - 1)} style={btn(false)}>←</button>
          <span style={{ fontSize: 14, color: C.mute }}>Day {dayIdx + 1}</span>
          <button disabled={dayIdx === 6} onClick={() => setDayIdx(i => i + 1)} style={btn(false)}>→</button>
        </div>
      </div>

      <div style={{ ...card }}>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
          <label style={{ display: 'flex', flexDirection: 'column' }}>Target kcal
            <input type="number" value={targets.kcal} onChange={e => setTargets(t => ({ ...t, kcal: Number(e.target.value) || 0 }))} style={input} />
          </label>
          <label style={{ display: 'flex', flexDirection: 'column' }}>Target protein (g)
            <input type="number" value={targets.protein} onChange={e => setTargets(t => ({ ...t, protein: Number(e.target.value) || 0 }))} style={input} />
          </label>
        </div>
        <div style={{ display: 'grid', gap: 8, marginTop: 12 }}>
          <div style={{ display: 'grid', gridTemplateColumns: '80px 1fr auto', alignItems: 'center', gap: 8 }}>
            <div style={{ color: C.mute, fontSize: 12 }}>Kcal</div>
            <div style={barBase}><div style={barFill(kcalPct, C.brand)} /></div>
            <div style={{ fontFamily: 'ui-monospace, Menlo, monospace' }}>{totals.kcal} / {targets.kcal}</div>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '80px 1fr auto', alignItems: 'center', gap: 8 }}>
            <div style={{ color: C.mute, fontSize: 12 }}>Protein</div>
            <div style={barBase}><div style={barFill(protPct, '#38BDF8')} /></div>
            <div style={{ fontFamily: 'ui-monospace, Menlo, monospace' }}>{totals.p} g / {targets.protein} g</div>
          </div>
        </div>
      </div>

      {perMeal.map(x => (
        <div key={x.key} style={{ ...card }}>
          <div style={{ fontWeight: 700, marginBottom: 4 }}>{x.label}</div>
          <div style={{ fontSize: 14, color: '#C6D0DA' }}>{x.name}</div>
          <div style={{ marginTop: 6, fontSize: 12, color: C.mute }}>≈ {x.kcal} kcal · P{x.p} / C{x.c} / F{x.f}</div>
        </div>
      ))}

      <div style={{ ...card }}>
        <div style={{ fontWeight: 700, marginBottom: 6 }}>Calories by meal</div>
        <div style={{ height: 240 }}>
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie dataKey="value" data={kcalData} outerRadius={90} label>
                {kcalData.map((_, i) => (<Cell key={i} fill={["#10B981", "#38BDF8", "#F59E0B", "#EF4444", "#14B8A6"][i % 5]} />))}
              </Pie>
              <RTooltip formatter={(v) => `${v} kcal`} />
              <RLegend />
            </PieChart>
          </ResponsiveContainer>
        </div>
      </div>

      <button onClick={() => setWeekMenu(genWeek())} style={{ border: `1px solid ${C.brand2}`, background: C.brand, color: '#04130E', borderRadius: 12, padding: '12px' }}>Shuffle week 🔄</button>
    </div>
  );
}

function BudgetSection({ C, card, input, btn, expenses, setExpenses, expenseForm, setExpenseForm, total, groupedByCat, groupedByDate }) {
  const palette = ["#10B981", "#38BDF8", "#F59E0B", "#EF4444", "#22D3EE", "#8B5CF6", "#F97316", "#14B8A6"];
  function addExpense(e) { e.preventDefault(); if (!expenseForm.amount) return; setExpenses(prev => [...prev, { ...expenseForm, id: Date.now() }]); setExpenseForm(f => ({ ...f, amount: "", note: "" })); }
  function removeExpense(id) { setExpenses(prev => prev.filter(x => x.id !== id)); }
  return (
    <div style={{ display: 'grid', gap: 12 }}>
      <div style={{ fontWeight: 800 }}>Budget</div>
      <form onSubmit={addExpense} style={{ ...card }}>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, fontSize: 14 }}>
          <label style={{ display: 'flex', flexDirection: 'column' }}>Date<input type="date" value={expenseForm.date} onChange={e => setExpenseForm({ ...expenseForm, date: e.target.value })} style={input} /></label>
          <label style={{ display: 'flex', flexDirection: 'column' }}>Category<select value={expenseForm.category} onChange={e => setExpenseForm({ ...expenseForm, category: e.target.value })} style={input}><option>Food</option><option>Supplements</option><option>Transport</option><option>Gym</option><option>Fun</option><option>Education</option><option>Health</option><option>Other</option></select></label>
          <label style={{ display: 'flex', flexDirection: 'column' }}>Amount (£)<input type="number" step="0.01" value={expenseForm.amount} onChange={e => setExpenseForm({ ...expenseForm, amount: e.target.value })} style={input} /></label>
          <label style={{ gridColumn: '1 / -1', display: 'flex', flexDirection: 'column' }}>Note<input type="text" value={expenseForm.note} onChange={e => setExpenseForm({ ...expenseForm, note: e.target.value })} style={input} /></label>
        </div>
        <div style={{ display: 'flex', gap: 10, marginTop: 12 }}>
          <button type="submit" style={btn(true)}>Add</button>
        </div>
      </form>

      <div style={{ ...card }}>
        <div style={{ fontWeight: 700, marginBottom: 6 }}>Expenses</div>
        {expenses.length === 0 && <div style={{ fontSize: 14, color: C.mute }}>No expenses</div>}
        <div style={{ maxHeight: 280, overflow: 'auto' }}>
          {expenses.map(e => (
            <div key={e.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 14, borderTop: `1px solid ${C.stroke}`, padding: '6px 0' }}>
              <span><span style={{ color: C.mute }}>{e.date}</span> — {e.category} — {e.note}</span>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <span>{Number(e.amount).toFixed(2)} £</span>
                <button onClick={() => removeExpense(e.id)} style={btn(false)}>×</button>
              </div>
            </div>
          ))}
        </div>
        <div style={{ fontWeight: 700, marginTop: 8 }}>Total: {total.toFixed(2)} £</div>
      </div>

      <div style={{ ...card }}>
        <div style={{ fontWeight: 700, marginBottom: 6 }}>By category</div>
        <div style={{ height: 240 }}>
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie dataKey="value" data={groupedByCat} outerRadius={90} label>
                {groupedByCat.map((_, i) => (<Cell key={i} fill={palette[i % palette.length]} />))}
              </Pie>
              <RTooltip formatter={(v) => `${v} £`} />
              <RLegend />
            </PieChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div style={{ ...card }}>
        <div style={{ fontWeight: 700, marginBottom: 6 }}>By day</div>
        <div style={{ height: 240 }}>
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={groupedByDate} margin={{ top: 5, right: 10, left: 0, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" stroke={C.stroke} />
              <XAxis dataKey="date" stroke={C.mute} />
              <YAxis stroke={C.mute} />
              <RTooltip formatter={(v) => `${v} £`} />
              <Line type="monotone" dataKey="total" stroke="#38BDF8" dot={false} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}

function InvestSection({ C, card, input, btn, holdings, setHoldings, holdingForm, setHoldingForm, investedTotal, currentTotal, profitTotal, profitPctTotal, byAsset, byCategory, projected12m }) {
  const palette = ["#10B981", "#38BDF8", "#F59E0B", "#EF4444", "#22D3EE", "#8B5CF6", "#F97316", "#14B8A6"];
  function addHolding(e) { e.preventDefault(); if (!holdingForm.asset || !holdingForm.amountInvested || !holdingForm.currentValue) return; setHoldings(prev => [...prev, { ...holdingForm, id: Date.now() }]); setHoldingForm({ asset: "MSCI World ETF", category: "ETF", amountInvested: "", currentValue: "", expectedAPY: "7" }); }
  function removeHoldingByName(name) { setHoldings(prev => prev.filter(x => x.asset !== name)); }
  function loadPreset(type) {
    let preset = [];
    if (type === 'balanced') {
      preset = [
        { asset: "MSCI World ETF", category: "ETF", amountInvested: 1000, currentValue: 1000, expectedAPY: 7 },
        { asset: "S&P 500 ETF", category: "ETF", amountInvested: 1000, currentValue: 1000, expectedAPY: 7.5 },
        { asset: "EM ETF", category: "ETF", amountInvested: 500, currentValue: 500, expectedAPY: 8 },
        { asset: "Global Bond ETF", category: "Bonds", amountInvested: 800, currentValue: 800, expectedAPY: 3 },
        { asset: "REIT ETF", category: "REIT", amountInvested: 400, currentValue: 400, expectedAPY: 6 },
        { asset: "Cash Reserve", category: "Cash", amountInvested: 300, currentValue: 300, expectedAPY: 0.5 },
      ];
    } else if (type === 'growth') {
      preset = [
        { asset: "MSCI World ETF", category: "ETF", amountInvested: 1200, currentValue: 1200, expectedAPY: 7 },
        { asset: "S&P 500 ETF", category: "ETF", amountInvested: 1200, currentValue: 1200, expectedAPY: 7.5 },
        { asset: "EM ETF", category: "ETF", amountInvested: 800, currentValue: 800, expectedAPY: 8.5 },
        { asset: "Tech ETF", category: "ETF", amountInvested: 1000, currentValue: 1000, expectedAPY: 9 },
        { asset: "REIT ETF", category: "REIT", amountInvested: 300, currentValue: 300, expectedAPY: 6 },
        { asset: "Cash Reserve", category: "Cash", amountInvested: 200, currentValue: 200, expectedAPY: 0.5 },
      ];
    } else {
      preset = [
        { asset: "MSCI World ETF", category: "ETF", amountInvested: 800, currentValue: 800, expectedAPY: 6 },
        { asset: "Global Bond ETF", category: "Bonds", amountInvested: 1200, currentValue: 1200, expectedAPY: 3 },
        { asset: "REIT ETF", category: "REIT", amountInvested: 400, currentValue: 400, expectedAPY: 5 },
        { asset: "Cash Reserve", category: "Cash", amountInvested: 600, currentValue: 600, expectedAPY: 0.5 },
      ];
    }
    setHoldings(preset.map(x => ({ ...x, id: Date.now() + Math.random() })));
  }

  return (
    <div style={{ display: 'grid', gap: 12 }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div style={{ fontWeight: 800 }}>Invest</div>
        <div style={{ display: 'flex', gap: 8 }}>
          <button onClick={() => loadPreset('conservative')} style={btn(false)}>Cons.</button>
          <button onClick={() => loadPreset('balanced')} style={btn(false)}>Bal.</button>
          <button onClick={() => loadPreset('growth')} style={btn(false)}>Growth</button>
        </div>
      </div>

      <form onSubmit={addHolding} style={{ ...card }}>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, fontSize: 14 }}>
          <label style={{ display: 'flex', flexDirection: 'column' }}>Asset<input type="text" value={holdingForm.asset} onChange={e => setHoldingForm({ ...holdingForm, asset: e.target.value })} style={input} placeholder="MSCI World ETF" /></label>
          <label style={{ display: 'flex', flexDirection: 'column' }}>Category<select value={holdingForm.category} onChange={e => setHoldingForm({ ...holdingForm, category: e.target.value })} style={input}><option>ETF</option><option>Stocks</option><option>Bonds</option><option>REIT</option><option>Crypto</option><option>Cash</option></select></label>
          <label style={{ display: 'flex', flexDirection: 'column' }}>Invested (£)<input type="number" step="0.01" value={holdingForm.amountInvested} onChange={e => setHoldingForm({ ...holdingForm, amountInvested: e.target.value })} style={input} /></label>
          <label style={{ display: 'flex', flexDirection: 'column' }}>Current (£)<input type="number" step="0.01" value={holdingForm.currentValue} onChange={e => setHoldingForm({ ...holdingForm, currentValue: e.target.value })} style={input} /></label>
          <label style={{ gridColumn: '1 / -1', display: 'flex', flexDirection: 'column' }}>Expected APY %<input type="number" step="0.1" value={holdingForm.expectedAPY} onChange={e => setHoldingForm({ ...holdingForm, expectedAPY: e.target.value })} style={input} /></label>
        </div>
        <div style={{ display: 'flex', gap: 10, marginTop: 12 }}>
          <button type="submit" style={btn(true)}>Add</button>
        </div>
      </form>

      <div style={{ ...card }}>
        <div style={{ fontWeight: 700, marginBottom: 6 }}>Portfolio</div>
        {byAsset.length === 0 && <div style={{ fontSize: 14, color: C.mute }}>Add an asset or use presets</div>}
        <div style={{ maxHeight: 280, overflow: 'auto' }}>
          {byAsset.map(h => {
            const profitPct = h.invested > 0 ? h.profit / h.invested * 100 : 0;
            return (
              <div key={h.name + Math.random()} style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr 1.4fr auto', alignItems: 'center', gap: 8, fontSize: 14, borderTop: `1px solid ${C.stroke}`, padding: '6px 0' }}>
                <div style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{h.name}</div>
                <div style={{ textAlign: 'right' }}>{h.invested.toFixed(2)} £</div>
                <div style={{ textAlign: 'right' }}>{h.current.toFixed(2)} £</div>
                <div style={{ textAlign: 'right', color: h.profit >= 0 ? C.brand : C.danger }}>{h.profit.toFixed(2)} £ ({profitPct.toFixed(1)}%)</div>
                <button onClick={() => removeHoldingByName(h.name)} style={btn(false)}>×</button>
              </div>
            );
          })}
        </div>
        <div style={{ fontSize: 14, marginTop: 6 }}>Total: {currentTotal.toFixed(2)} £ (invested {investedTotal.toFixed(2)} £) — {profitTotal >= 0 ? "plus" : "minus"} {Math.abs(profitTotal).toFixed(2)} £ ({profitPctTotal.toFixed(1)}%)</div>
        <div style={{ fontSize: 12, color: C.mute }}>12m projection (hypothetical): ≈ {projected12m.toFixed(2)} £</div>
      </div>

      <div style={{ ...card }}>
        <div style={{ fontWeight: 700, marginBottom: 6 }}>By category</div>
        <div style={{ height: 220 }}>
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie dataKey="value" data={byCategory} outerRadius={90} label>
                {byCategory.map((_, i) => (<Cell key={i} fill={["#10B981", "#38BDF8", "#F59E0B", "#EF4444", "#22D3EE", "#8B5CF6", "#F97316", "#14B8A6"][i % 8]} />))}
              </Pie>
              <RTooltip formatter={(v) => `${v} £`} />
              <RLegend />
            </PieChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}

function GoalSection({ C, card, goal, setGoal, currentTotal }) {
  const percent = goal.target > 0 ? (currentTotal / goal.target) * 100 : 0;
  const data = [{ name: "Portfolio", value: currentTotal }, { name: "Left", value: Math.max(goal.target - currentTotal, 0) }];
  return (
    <div style={{ display: 'grid', gap: 12 }}>
      <div style={{ fontWeight: 800 }}>Goal</div>
      <div style={{ ...card }}>
        <label style={{ fontSize: 14 }}>Target (£)
          <input type="number" value={goal.target} onChange={e => setGoal({ target: Number(e.target.value) })} style={{ display: 'block', marginTop: 8, width: '100%', ...input }} />
        </label>
      </div>
      <div style={{ ...card }}>
        <div style={{ fontWeight: 700, marginBottom: 6 }}>Progress</div>
        <div style={{ height: 240 }}>
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie dataKey="value" data={data} innerRadius={60} outerRadius={100} label>
                <Cell fill="#10B981" /><Cell fill="#23313D" />
              </Pie>
              <RTooltip />
            </PieChart>
          </ResponsiveContainer>
        </div>
        <div style={{ marginTop: 6, fontSize: 14 }}>{currentTotal.toFixed(2)} £ of {goal.target.toFixed(2)} £ — {percent.toFixed(1)}%</div>
      </div>
    </div>
  );
}

function HabitsSection({ C, card, weekDays, habits, addHabit, toggleHabit, removeHabit, habitStats }) {
  return (
    <div style={{ display: 'grid', gap: 12 }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div style={{ fontWeight: 800 }}>Habits</div>
        <button onClick={addHabit} style={{ border: `1px solid ${C.brand2}`, background: C.brand, color: '#04130E', borderRadius: 12, padding: '8px 12px' }}>Add habit</button>
      </div>

      <div style={{ ...card, overflowX: 'auto' }}>
        <div style={{ display: 'grid', gridTemplateColumns: `2fr repeat(${weekDays.length}, 1fr)`, gap: 8, alignItems: 'center' }}>
          <div style={{ color: C.mute, fontSize: 12 }}>Habit</div>
          {weekDays.map(d => (<div key={d.key} style={{ textAlign: 'center', color: C.mute, fontSize: 12 }}>{d.label}</div>))}
          {habits.map(h => (
            <React.Fragment key={h.id}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <div style={{ width: 8, height: 8, borderRadius: 999, background: h.color }} />
                <div style={{ fontWeight: 600 }}>{h.title}</div>
                <button onClick={() => removeHabit(h.id)} style={{ marginLeft: 8, border: `1px solid ${C.stroke}`, background: 'transparent', color: C.mute, borderRadius: 8, padding: '4px 8px' }}>×</button>
              </div>
              {weekDays.map(d => (
                <div key={d.key} style={{ textAlign: 'center' }}>
                  <button onClick={() => toggleHabit(h.id, d.key)} style={{ width: 28, height: 28, borderRadius: 8, border: `1px solid ${C.stroke}`, background: h.days?.[d.key] ? C.brand : 'transparent', color: h.days?.[d.key] ? '#04130E' : C.mute }}>{h.days?.[d.key] ? '✓' : ''}</button>
                </div>
              ))}
            </React.Fragment>
          ))}
          {habits.length === 0 && <div style={{ gridColumn: `1 / ${weekDays.length + 1}`, color: C.mute, fontSize: 14 }}>No habits yet</div>}
        </div>
      </div>

      {habitStats.length > 0 && (
        <div style={{ ...card }}>
          <div style={{ fontWeight: 700, marginBottom: 8 }}>This week</div>
          <div style={{ display: 'grid', gap: 6 }}>
            {habitStats.map(s => (
              <div key={s.id} style={{ display: 'grid', gridTemplateColumns: '1fr auto', alignItems: 'center', gap: 10 }}>
                <div style={{ color: C.mute }}>{s.title}</div>
                <div style={{ fontWeight: 700 }}>{s.done}/{s.total} ({s.pct}%)</div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function CalendarSection({ C, card, btn, blocks }) {
  const [cursor, setCursor] = useState(() => { const d = new Date(); d.setDate(1); d.setHours(0, 0, 0, 0); return d; });
  const year = cursor.getFullYear(); const month = cursor.getMonth();
  const firstDay = new Date(year, month, 1); const offset = (firstDay.getDay() + 6) % 7; // Monday-first
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const cells = [...Array(offset).fill(null), ...Array(daysInMonth).fill(0).map((_, i) => i + 1)];
  const monthLabel = cursor.toLocaleString('en-GB', { month: 'long', year: 'numeric' });

  function prev() { const d = new Date(cursor); d.setMonth(d.getMonth() - 1); setCursor(d); }
  function next() { const d = new Date(cursor); d.setMonth(d.getMonth() + 1); setCursor(d); }

  // simple dot for today (as schedule is daily)
  const blocksByDate = useMemo(() => {
    const map = {};
    blocks.forEach(() => { const k = todayKey(); map[k] = (map[k] || 0) + 1; });
    return map;
  }, [blocks]);

  return (
    <div style={{ display: 'grid', gap: 12 }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <button onClick={prev} style={btn(false)}>←</button>
        <div style={{ fontWeight: 800 }}>{monthLabel}</div>
        <button onClick={next} style={btn(false)}>→</button>
      </div>

      <div style={{ ...card }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7,1fr)', gap: 8, textAlign: 'center', color: C.mute, fontSize: 12, marginBottom: 8 }}>
          {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map(d => <div key={d}>{d}</div>)}
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7,1fr)', gap: 8 }}>
          {cells.map((n, idx) => {
            if (n === null) return <div key={'e' + idx} />;
            const k = `${year}-${String(month + 1).padStart(2, '0')}-${String(n).padStart(2, '0')}`;
            const has = blocksByDate[k] > 0;
            return (
              <div key={k} style={{ border: `1px solid ${C.stroke}`, borderRadius: 12, padding: '10px 6px', minHeight: 54, background: '#0E1318' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div style={{ fontFamily: 'ui-monospace, SFMono, Menlo, monospace', color: C.mute }}>{n}</div>
                  {has && <div title="schedule items" style={{ width: 8, height: 8, borderRadius: 999, background: C.accent }} />}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function WeightSection({ C, card, input, weights, addWeight, weightData, currentWeight, weightGoal, setWeightGoal }) {
  return (
    <div style={{ display: 'grid', gap: 12 }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div style={{ fontWeight: 800 }}>Weight</div>
        <div style={{ display: 'flex', gap: 8 }}>
          <button onClick={addWeight} style={{ border: `1px solid ${C.brand2}`, background: C.brand, color: '#04130E', borderRadius: 12, padding: '8px 12px' }}>Add weight</button>
        </div>
      </div>

      <div style={{ ...card }}>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
          <div>
            <div style={{ color: '#C6D0DA', fontSize: 12 }}>Current</div>
            <div style={{ fontWeight: 900, fontSize: 28 }}>{currentWeight || '—'} kg</div>
          </div>
          <label style={{ display: 'flex', flexDirection: 'column' }}>Goal (kg)
            <input type="number" value={weightGoal} onChange={e => setWeightGoal(Number(e.target.value) || 0)} style={input} />
          </label>
        </div>
      </div>

      <div style={{ ...card }}>
        <div style={{ fontWeight: 700, marginBottom: 6 }}>Trend</div>
        <div style={{ height: 260 }}>
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={weightData} margin={{ top: 5, right: 10, left: 0, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" stroke={C.stroke} />
              <XAxis dataKey="date" stroke={C.mute} />
              <YAxis stroke={C.mute} domain={["auto", "auto"]} />
              <RTooltip />
              <Line type="monotone" dataKey="kg" stroke="#10B981" dot={true} />
              {weightGoal > 0 && (
                <Line
                  type="monotone"
                  data={[{ date: weightData[0]?.date || '', kg: weightGoal }, { date: weightData[weightData.length - 1]?.date || '', kg: weightGoal }]}
                  dataKey="kg"
                  stroke="#6366F1"
                  dot={false}
                />
              )}
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
