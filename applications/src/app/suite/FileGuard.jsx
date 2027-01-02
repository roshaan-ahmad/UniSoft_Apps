"use client";
import { useEffect } from "react";

// Any picture over 300 KB is refused the moment it is chosen
export function FileGuard() {
  useEffect(() => {
    const check = (e) => {
      const input = e.target;
      if (input.type === "file" && input.files[0]?.size > 300_000) {
        window.alert(`This picture is ${Math.ceil(input.files[0].size / 1000)} KB. The limit is 300 KB. Please attach a smaller one.`);
        input.value = "";
      }
    };
    document.addEventListener("change", check, true);
    return () => document.removeEventListener("change", check, true);
  }, []);
  return null;
}
