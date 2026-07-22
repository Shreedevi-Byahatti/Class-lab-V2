/** Preview the New Room dialog: the grade-3 gate on Fraction Pizzeria + Grade 3 option. */
import "./fonts-self-hosted.css";
import "./fonts-noto-emoji.css";
import "./index.css";
import { createRoot } from "react-dom/client";
import { NewRoomDialog } from "@/components/rooms/NewRoomDialog";
function App() {
  return <div data-theme="dark"><NewRoomDialog onClose={() => {}} onCreated={() => {}} /></div>;
}
createRoot(document.getElementById("root")!).render(<App />);
