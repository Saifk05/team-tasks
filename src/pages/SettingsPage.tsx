// src/pages/SettingsPage.tsx
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import "../styles/settings.css";

export default function SettingsPage() {
  const navigate = useNavigate();
  const [score, setScore] = useState(0);
  const [position, setPosition] = useState({ top: "50%", left: "50%" });

  function moveButton() {
    const top = Math.floor(Math.random() * 80) + 10; // between 10% and 90%
    const left = Math.floor(Math.random() * 80) + 10;
    setPosition({ top: `${top}%`, left: `${left}%` });
    setScore((s) => s + 1);
  }

  function resetScore() {
    setScore(0);
    setPosition({ top: "50%", left: "50%" });
  }

  return (
    <div className="settings-page">
      {/* Back button */}
      <header className="settings-head">
        <button className="link-btn" onClick={() => navigate("/")}>
          ← Back
        </button>
        <h1>Profile & Fun Zone ⚙️🎮</h1>
        <div />
      </header>

      <section className="settings-section">
        <p>Here you can adjust your profile and preferences. (Coming soon)</p>
      </section>

      <h2>Mini Game 🎯</h2>
      <p>Click the moving button to score points!</p>
      <div className="game-area">
        <button
          className="game-button"
          style={{ top: position.top, left: position.left }}
          onClick={moveButton}
        >
          🎯 Click Me
        </button>
      </div>

      <div className="score-board">
        <b>Score:</b> {score}
        <button onClick={resetScore} className="reset-btn">
          Reset
        </button>
      </div>
    </div>
  );
}
