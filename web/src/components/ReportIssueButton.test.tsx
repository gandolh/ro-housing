import { render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ApiError, api } from "../api.ts";
import { ReportIssueButton } from "./ReportIssueButton.tsx";

vi.mock("../api.ts", async (importOriginal) => {
  const actual = await importOriginal<typeof import("../api.ts")>();
  return { ...actual, api: { ...actual.api, getIssuesStatus: vi.fn(), submitIssue: vi.fn() } };
});

const getIssuesStatus = vi.mocked(api.getIssuesStatus);

describe("the Report button", () => {
  beforeEach(() => {
    getIssuesStatus.mockReset();
  });

  it("shows the counter when the API answers", async () => {
    getIssuesStatus.mockResolvedValue({ count: 2, max: 10 });
    render(<ReportIssueButton />);
    expect(await screen.findByRole("button", { name: "Report (2/10)" })).toBeInTheDocument();
  });

  it("is hidden when the API answers 404, as on the VPS", async () => {
    getIssuesStatus.mockRejectedValue(new ApiError(404, { error: "Not Found" }));
    const { container } = render(<ReportIssueButton />);
    await waitFor(() => expect(container).toBeEmptyDOMElement());
  });

  it("stays, without a counter, when the API fails another way", async () => {
    getIssuesStatus.mockRejectedValue(new ApiError(500, { error: "boom" }));
    render(<ReportIssueButton />);
    await waitFor(() => expect(getIssuesStatus).toHaveBeenCalled());
    expect(screen.getByRole("button", { name: "Report (—/—)" })).toBeInTheDocument();
  });
});
