/** Standalone preview of the objective JOURNEY slide (house style), one per page. Dev only. */
import "./index.css";
import { useState } from "react";
import { createRoot } from "react-dom/client";
import { ExplainerSlide } from "@/components/concepts/ConceptBeats";

const slides: Record<string, Record<string, unknown>> = {
  objective: {
    term: "Your job today 🏗️",
    text: "You're the crane driver! Each plan is a new number to build. Learn the crew's tricks and fill the whole city.",
    points: [
      "🧱 Make a floor: 10 rooms make 1 floor",
      "🏢 Make a tower: 10 floors make 1 tower",
      "0️⃣ Zero holds a place: 406 is not 46",
      "🔍 Compare: the biggest place wins",
    ],
    pointsLayout: "journey",
  },
  places: {
    term: "What you'll learn: ONES, TENS, HUNDREDS 🔢",
    text: "Every number is made of ones, tens and hundreds. A room is a ONE, a floor is a TEN, a tower is a HUNDRED!",
    diagram: "pv-places",
  },
  excited: {
    term: "🌟 You'll build a whole CITY!",
    text: "By tonight the city lights up, and YOU built every building. Your mission:",
    image: "/tiny/tower/skyline-finale.jpg",
    points: [
      "Stack rooms into floors, and floors into towers",
      "Build any number, from small to HUGE",
      "Light up the whole city and be a Tower Crew star!",
    ],
  },
  learn: {
    term: "What you'll learn today 🎯",
    text: "By the end you'll be a Tower Crew star. Today you will:",
    points: [
      "Build big numbers on the crane",
      "Trade 10 up to make floors and towers",
      "Give zero its very own place",
      "Compare two numbers, biggest place first",
    ],
  },
  recap: {
    term: "Look what you can do now! 🏆",
    text: "You built a whole city of numbers. Say each power out loud, like a real Tower Crew engineer!",
    points: [
      "🧱 You made tens: 10 ones make 1 ten",
      "🏢 You made hundreds: 10 tens make 1 hundred",
      "0️⃣ You placed zero: it holds a place",
      "🔍 You compared: biggest place first",
    ],
    pointsLayout: "journey",
  },
};

function App() {
  const which = new URLSearchParams(location.search).get("s") || "objective";
  const [cfg] = useState(slides[which] || slides.objective);
  return (
    <div style={{ minHeight: "100vh", background: "#eef3ef", display: "grid", placeItems: "center", padding: 24 }}>
      <div style={{ width: 900, height: 600, background: "#fff", borderRadius: 20, boxShadow: "0 10px 30px rgba(40,80,60,.18)", overflow: "hidden", position: "relative" }}>
        {/* @ts-expect-error preview passes plain props */}
        <ExplainerSlide {...cfg} />
      </div>
    </div>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
