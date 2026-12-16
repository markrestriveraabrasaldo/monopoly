import "./fonts.css";
import "./styles.css";
import { createRoot } from "react-dom/client";
import { App } from "./App";
import { reloadOnMissingPart } from "./lib/missingPart";

reloadOnMissingPart();
createRoot(document.getElementById("root")!).render(<App />);
