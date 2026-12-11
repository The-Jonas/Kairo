import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App";
import "./styles/kairo.css";
import { polyfillCountryFlagEmojis } from "country-flag-emoji-polyfill";
import flagFontUrl from "country-flag-emoji-polyfill/dist/TwemojiCountryFlags.woff2?url";

// Windows' emoji font has no country flags; serve the bundled Twemoji flag font instead (no CDN).
if (polyfillCountryFlagEmojis("Twemoji Country Flags", flagFontUrl)) {
  void document.fonts.load('32px "Twemoji Country Flags"', "\u{1F1E7}\u{1F1F7}"); // ready before stickers draw flags on canvas
}

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
