import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { describe, expect, it } from "vitest";
import { ToggleGroup } from "./ToggleGroup.tsx";

const OPTIONS = [
  { value: "1", label: "1" },
  { value: "2", label: "2" },
  { value: "4", label: "4+" },
] as const;

function Harness() {
  const [value, setValue] = useState<("1" | "2" | "4")[]>([]);
  return <ToggleGroup label="Rooms" options={OPTIONS} value={value} onValueChange={setValue} />;
}

describe("<ToggleGroup>", () => {
  it("is a named group of buttons, none pressed at first", () => {
    render(<Harness />);
    expect(screen.getByRole("group", { name: "Rooms" })).toBeInTheDocument();
    expect(screen.queryAllByRole("button", { pressed: true })).toHaveLength(0);
    expect(screen.getAllByRole("button")).toHaveLength(3);
  });

  it("presses any number at once, and a second press clears one", async () => {
    const user = userEvent.setup();
    render(<Harness />);
    await user.click(screen.getByRole("button", { name: "2" }));
    await user.click(screen.getByRole("button", { name: "4+" }));
    expect(screen.getAllByRole("button", { pressed: true }).map((b) => b.textContent)).toEqual(["2", "4+"]);
    await user.click(screen.getByRole("button", { name: "2" }));
    expect(screen.getAllByRole("button", { pressed: true }).map((b) => b.textContent)).toEqual(["4+"]);
  });
});
