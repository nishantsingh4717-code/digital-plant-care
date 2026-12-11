import { useState } from "react";

function SoilMoistureChecker() {
  const [reading, setReading] = useState("");
  const [checked, setChecked] = useState(false);
  const value = Number(reading);

  let status = null;
  if (checked && reading !== "" && Number.isFinite(value) && value >= 0 && value <= 100) {
    if (value >= 75) {
      status = {
        title: "High moisture / possible overwatering",
        message: "Soil is very wet. Do not water now. Check pot drainage and let the top layer dry before watering again.",
        className: "moisture-high",
        icon: "⚠️",
      };
    } else if (value >= 35) {
      status = {
        title: "Moisture level looks suitable",
        message: "No immediate watering is suggested by this reading. Recheck according to your plant type.",
        className: "moisture-good",
        icon: "✅",
      };
    } else {
      status = {
        title: "Low soil moisture",
        message: "Soil may be dry. Check the plant's care needs and water if the soil is dry at root level.",
        className: "moisture-low",
        icon: "💧",
      };
    }
  }

  return (
    <section className="moisture-section" aria-labelledby="moisture-title">
      <div className="moisture-card">
        <span className="small-title">WATER & SOIL CHECK</span>
        <h2 id="moisture-title">Check Soil Moisture Level</h2>
        <p>Enter a reading from a soil-moisture sensor (0–100%). This manual checker does not measure water by itself.</p>
        <form className="moisture-form" onSubmit={(event) => { event.preventDefault(); setChecked(true); }}>
          <label htmlFor="moisture-reading">Soil moisture reading (%)</label>
          <input
            id="moisture-reading"
            type="number"
            min="0"
            max="100"
            step="1"
            value={reading}
            onChange={(event) => { setReading(event.target.value); setChecked(false); }}
            placeholder="For example, 82"
            required
          />
          <button type="submit" className="primary-button">Check level</button>
        </form>
        {checked && (!Number.isFinite(value) || value < 0 || value > 100) && (
          <p className="moisture-error">Enter a value between 0 and 100.</p>
        )}
        {status && (
          <div className={`moisture-result ${status.className}`} role="status">
            <strong>{status.icon} {status.title}</strong>
            <p>{status.message}</p>
            <small>Thresholds are general estimates; plant type, soil and sensor calibration affect interpretation.</small>
          </div>
        )}
      </div>
    </section>
  );
}

export default SoilMoistureChecker;
