import "../fonts.css";
import "../styles.css";
import { createRoot } from "react-dom/client";
import { App } from "../App";
import { ownMemory, takeSeat } from "./frame";
import { reportErrors } from "./report";
import { Sandbox } from "./Sandbox";

const who = new URLSearchParams(location.search).get("as");
if (who) {
  ownMemory(who);
  takeSeat();
  reportErrors();
}
createRoot(document.getElementById("root")!).render(who ? <App /> : <Sandbox />);
