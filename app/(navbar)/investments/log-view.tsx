"use client";

import { useEffect } from "react";
import { logView } from "./actions";

/* Logs one view per page load. Logging during the server render wrote
   each view twice, as Next renders the dynamic part more than once. */
export default function LogView() {
  useEffect(() => {
    void logView();
  }, []);
  return null;
}
