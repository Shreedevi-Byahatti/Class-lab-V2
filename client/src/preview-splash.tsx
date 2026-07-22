/** Preview the "You did it!" completion splash themed for the pizzeria (🍕, not 🤖). */
import "./fonts-self-hosted.css";
import "./fonts-noto-emoji.css";
import "./index.css";
import { createRoot } from "react-dom/client";
import { LevelCompleteSplash } from "@/components/workspace/LevelCompleteSplash";

function App() {
  return (
    <div style={{ position: "relative", width: "100vw", height: "100vh", background: "#1e1e2e" }}>
      <LevelCompleteSplash taskTitle="A family of four" isLastLevel={false} stars={3} mascot="🍕" onNext={() => {}} />
    </div>
  );
}

createRoot(document.getElementById("root")!).render(<App />);
