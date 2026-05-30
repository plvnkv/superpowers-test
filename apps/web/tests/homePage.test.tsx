import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import App from "../src/App";

afterEach(() => {
  cleanup();
});

describe("home page", () => {
  it("renders date-group headers", () => {
    render(<App />);
    expect(screen.getByText(/2024-01-01/i)).toBeInTheDocument();
  });

  it("renders draggable albums", () => {
    render(<App />);
    expect(screen.getByLabelText(/album card/i)).toHaveAttribute("draggable", "true");
  });
});
