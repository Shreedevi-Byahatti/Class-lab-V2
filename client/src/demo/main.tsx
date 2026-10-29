// LOCAL DEMO ONLY: entry for client/demo.html (`pnpm demo`). Nothing in the
// app imports this, and demo.html is not a build input, so it never ships.
import { createRoot } from "react-dom/client";
import { Launcher } from "./Launcher";

createRoot(document.getElementById("root")!).render(<Launcher />);
