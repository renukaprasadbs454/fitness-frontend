"use client";

import { useEffect, useRef, useState } from "react";

// The same formula and adjustments the FitNerve app uses (Mifflin-St Jeor).
const ACTIVITY = [
  ["Mostly sitting", 1.2],
  ["Lightly active", 1.375],
  ["Moderately active", 1.55],
  ["Active", 1.725],
  ["Very active", 1.9]
] as const;
const GOALS = [
  ["Lose weight", -500],
  ["Stay fit", 0],
  ["Get stronger", 200],
  ["Build muscle", 300]
] as const;
const SEXES = [
  ["Female", -161],
  ["Male", 5],
  ["Rather not say", -78]
] as const;

const bandOf = (bmi: number) => (bmi < 18.5 ? "Underweight" : bmi < 25 ? "Normal" : bmi < 30 ? "Overweight" : "Obese");

function useRolling(value: number) {
  const [shown, setShown] = useState(value);
  const current = useRef(value);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      current.current = value;
      setShown(value);
      return;
    }
    let frame = 0;
    const loop = () => {
      const gap = value - current.current;
      current.current = Math.abs(gap) < 1 ? value : current.current + gap * 0.18;
      setShown(Math.round(current.current));
      if (current.current !== value) frame = requestAnimationFrame(loop);
    };
    frame = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(frame);
  }, [value]);
  return shown;
}

function Range({ id, label, unit, min, max, value, onChange }: { id: string; label: string; unit: string; min: number; max: number; value: number; onChange: (value: number) => void }) {
  return (
    <div className="range">
      <label htmlFor={id}>{label}</label>
      <output htmlFor={id}>
        {value}
        {unit && ` ${unit}`}
      </output>
      <input id={id} type="range" min={min} max={max} value={value} onChange={(event) => onChange(Number(event.target.value))} style={{ "--at": `${((value - min) / (max - min)) * 100}%` } as React.CSSProperties} />
    </div>
  );
}

function Choice({ name, legend, options, value, onChange }: { name: string; legend: string; options: readonly (readonly [string, number])[]; value: number; onChange: (index: number) => void }) {
  return (
    <fieldset className="choice">
      <legend>{legend}</legend>
      {options.map(([label], i) => (
        <label key={label}>
          <input type="radio" name={name} checked={i === value} onChange={() => onChange(i)} />
          <span>{label}</span>
        </label>
      ))}
    </fieldset>
  );
}

export function Calculator() {
  const [height, setHeight] = useState(168);
  const [weight, setWeight] = useState(64);
  const [age, setAge] = useState(30);
  const [sex, setSex] = useState(0);
  const [activity, setActivity] = useState(1);
  const [goal, setGoal] = useState(0);

  const bmr = 10 * weight + 6.25 * height - 5 * age + SEXES[sex][1];
  const upkeep = Math.round(bmr * ACTIVITY[activity][1]);
  const target = Math.max(1200, upkeep + GOALS[goal][1]);
  const bmi = weight / (height / 100) ** 2;
  const shown = useRolling(target);

  return (
    <div className="calc">
      <form className="calc-form" onSubmit={(event) => event.preventDefault()}>
        <Range id="height" label="Height" unit="cm" min={130} max={210} value={height} onChange={setHeight} />
        <Range id="weight" label="Weight" unit="kg" min={35} max={160} value={weight} onChange={setWeight} />
        <Range id="age" label="Age" unit="" min={18} max={80} value={age} onChange={setAge} />
        <Choice name="sex" legend="Sex" options={SEXES} value={sex} onChange={setSex} />
        <Choice name="activity" legend="Your days are" options={ACTIVITY} value={activity} onChange={setActivity} />
        <Choice name="goal" legend="Goal" options={GOALS} value={goal} onChange={setGoal} />
      </form>
      <div className="calc-result">
        <p className="calc-label">Your daily target</p>
        <p className="calc-number">
          <span aria-hidden="true">{shown.toLocaleString("en-IN")}</span>
          <span className="sr" role="status">
            {target.toLocaleString("en-IN")}
          </span>{" "}
          <small>kcal</small>
        </p>
        <p className="calc-say">
          You use about {upkeep.toLocaleString("en-IN")} kcal a day{target === upkeep ? ", and this target keeps you there." : `, so this is ${Math.abs(target - upkeep).toLocaleString("en-IN")} ${target < upkeep ? "below" : "above"} that.`}
        </p>
        <div className="bmi">
          <p>
            BMI <b>{bmi.toFixed(1)}</b>, {bandOf(bmi).toLowerCase()} range
          </p>
          <div className="bmi-bar">
            <i style={{ left: `${Math.min(100, Math.max(0, ((bmi - 15) / 20) * 100))}%` }} />
          </div>
          <div className="bmi-scale" aria-hidden="true">
            <span style={{ left: "17.5%" }}>18.5</span>
            <span style={{ left: "50%" }}>25</span>
            <span style={{ left: "75%" }}>30</span>
          </div>
        </div>
        <p className="calc-fine">An estimate for adults, not medical advice. BMI doesn&apos;t account for muscle. Your coach can adjust the target with you.</p>
      </div>
    </div>
  );
}
