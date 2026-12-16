import { renderToStaticMarkup } from "react-dom/server";
import { Home } from "./Home";

/** The start page as plain markup, put into index.html when the app is built (see vite.config.ts). */
export const firstPicture = (): string => renderToStaticMarkup(<Home />);
