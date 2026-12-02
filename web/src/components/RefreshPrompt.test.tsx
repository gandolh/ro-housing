import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { EMPTY_SEARCH } from "../lib/search.ts";
import { RefreshPrompt } from "./RefreshPrompt.tsx";

afterEach(() => {
  vi.restoreAllMocks();
});

async function openDialog() {
  const user = userEvent.setup();
  render(<RefreshPrompt search={{ ...EMPTY_SEARCH, q: "girocului" }} sources={[]} />);
  await user.click(screen.getByRole("button", { name: "Refresh prompt" }));
  return user;
}

describe("the Refresh prompt dialog", () => {
  it("shows the prompt and copies it", async () => {
    const user = await openDialog();
    const area = await screen.findByRole("textbox", { name: "Refresh prompt" });
    expect(area).toHaveAttribute("readonly");
    const writeText = vi.fn().mockResolvedValue(undefined);
    vi.spyOn(navigator, "clipboard", "get").mockReturnValue({ writeText } as unknown as Clipboard);
    await user.click(screen.getByRole("button", { name: "Copy" }));
    expect(writeText).toHaveBeenCalledWith((area as HTMLTextAreaElement).value);
    expect(writeText.mock.calls[0]?.[0]).toContain('words "girocului"');
    expect(await screen.findByText("Copied.")).toBeInTheDocument();
  });

  it("selects the text and says Ctrl+C when the clipboard throws", async () => {
    const user = await openDialog();
    const area = await screen.findByRole<HTMLTextAreaElement>("textbox", { name: "Refresh prompt" });
    vi.spyOn(navigator, "clipboard", "get").mockReturnValue({
      writeText: vi.fn().mockRejectedValue(new Error("denied")),
    } as unknown as Clipboard);
    await user.click(screen.getByRole("button", { name: "Copy" }));
    expect(await screen.findByText("Press Ctrl+C to copy.")).toBeInTheDocument();
    expect(area.selectionStart).toBe(0);
    expect(area.selectionEnd).toBe(area.value.length);
  });
});
