import { describe, expect, it } from "vitest";
import { activeRunSelection, pickActiveRun, previewFromBlocks } from "./thread-listing.js";

describe("previewFromBlocks", () => {
  it("preserves literal URL paths in autolinks", () => {
    expect(previewFromBlocks([{ kind: "text", text: "Open <https://example.test/_draft_>" }])).toBe(
      "Open https://example.test/_draft_",
    );
  });
  it("preserves filenames while removing surrounding Markdown", () => {
    expect(previewFromBlocks([{ kind: "text", text: "Saved **monthly_sales_report.csv**" }])).toBe(
      "Saved monthly_sales_report.csv",
    );
  });
  it("returns the first text block with Markdown stripped", () => {
    expect(
      previewFromBlocks([
        { kind: "steps", steps: [{ label: "Read file", count: 1 }] },
        { kind: "text", text: "Created **Projects-CoS** as a **Project**" },
      ]),
    ).toBe("Created Projects-CoS as a Project");
  });

  it("returns empty when there is no text block", () => {
    expect(previewFromBlocks([{ kind: "steps", steps: [] }])).toBe("");
    expect(previewFromBlocks(undefined)).toBe("");
  });
});

describe("pickActiveRun", () => {
  it("returns undefined when no active runs exist", () => {
    expect(pickActiveRun([])).toBeUndefined();
  });

  it("prioritizes waiting_takeover over waiting_input, running, leased, and queued", () => {
    expect(
      pickActiveRun([
        { status: "queued" },
        { status: "running" },
        { status: "waiting_input" },
        { status: "waiting_takeover" },
      ]),
    ).toEqual({ status: "waiting_takeover" });
  });

  it("prioritizes waiting_input over running, leased, and queued", () => {
    expect(
      pickActiveRun([{ status: "queued" }, { status: "running" }, { status: "waiting_input" }]),
    ).toEqual({ status: "waiting_input" });
  });

  it("prioritizes running over leased and queued", () => {
    expect(
      pickActiveRun([{ status: "queued" }, { status: "leased" }, { status: "running" }]),
    ).toEqual({ status: "running" });
  });

  it("prioritizes leased over queued", () => {
    expect(pickActiveRun([{ status: "queued" }, { status: "leased" }])).toEqual({
      status: "leased",
    });
  });

  it("returns queued when only queued runs exist and keeps the first match on ties", () => {
    const first = { status: "queued", id: "newer" };
    const second = { status: "queued", id: "older" };
    expect(pickActiveRun([first, second])).toBe(first);
  });

  it("does not truncate activeRunSelection with take: 1", () => {
    expect("take" in activeRunSelection).toBe(false);
  });
});
