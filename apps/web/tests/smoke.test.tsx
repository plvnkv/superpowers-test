import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import App from "../src/App";

describe("web smoke", () => {
  it("renders app title", () => {
    render(<App />);
    expect(screen.getByRole("heading", { name: /photo organizer/i })).toBeInTheDocument();
  });
});
