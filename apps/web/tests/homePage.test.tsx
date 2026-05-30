import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { HomePage } from "../src/pages/HomePage";
import { ALBUM_DRAG_MIME } from "../src/lib/dnd";

afterEach(() => {
  cleanup();
});

describe("home page", () => {
  const sampleAlbums = [
    { id: "album-1", title: "New Year", groupDate: "2024-01-01" },
    { id: "album-2", title: "Ski Trip", groupDate: "2024-01-01" },
    { id: "album-3", title: "Spring Picnic", groupDate: "2024-02-01" }
  ];

  it("renders date-group headers", () => {
    render(<HomePage initialAlbums={sampleAlbums} />);
    expect(screen.getByText(/2024-01-01/i)).toBeInTheDocument();
    expect(screen.getByText(/2024-02-01/i)).toBeInTheDocument();
  });

  it("renders draggable albums", () => {
    render(<HomePage initialAlbums={sampleAlbums} />);
    expect(screen.getByLabelText(/album card new year/i)).toHaveAttribute(
      "draggable",
      "true"
    );
  });

  it("writes drag payload on drag start", () => {
    render(
      <HomePage
        initialAlbums={[
          { id: "album-1", title: "New Year", groupDate: "2024-01-01" },
          { id: "album-2", title: "Spring Picnic", groupDate: "2024-02-01" }
        ]}
      />
    );

    const setData = vi.fn();
    const card = screen.getByLabelText(/album card new year/i);

    fireEvent.dragStart(card, {
      dataTransfer: {
        setData,
        effectAllowed: "none"
      }
    });

    expect(setData).toHaveBeenCalledWith(
      ALBUM_DRAG_MIME,
      JSON.stringify({ albumId: "album-1", groupDate: "2024-01-01" })
    );
  });

  it("moves album to target group on drop", () => {
    render(
      <HomePage
        initialAlbums={[
          { id: "album-1", title: "New Year", groupDate: "2024-01-01" },
          { id: "album-2", title: "Spring Picnic", groupDate: "2024-02-01" }
        ]}
      />
    );

    const januaryGroup = screen.getByLabelText("group 2024-01-01");
    const februaryGroup = screen.getByLabelText("group 2024-02-01");

    expect(januaryGroup).toHaveTextContent("New Year");
    expect(februaryGroup).toHaveTextContent("Spring Picnic");

    const getData = vi.fn((type: string) =>
      type === ALBUM_DRAG_MIME
        ? JSON.stringify({ albumId: "album-1", groupDate: "2024-01-01" })
        : ""
    );

    fireEvent.drop(februaryGroup, {
      dataTransfer: {
        getData
      }
    });

    expect(getData).toHaveBeenCalledWith(ALBUM_DRAG_MIME);

    expect(februaryGroup).toHaveTextContent("New Year");
  });

  it("does not change groups on malformed drop data", () => {
    render(
      <HomePage
        initialAlbums={[
          { id: "album-1", title: "New Year", groupDate: "2024-01-01" },
          { id: "album-2", title: "Spring Picnic", groupDate: "2024-02-01" }
        ]}
      />
    );

    const januaryGroup = screen.getByLabelText("group 2024-01-01");
    const februaryGroup = screen.getByLabelText("group 2024-02-01");

    fireEvent.drop(februaryGroup, {
      dataTransfer: {
        getData: () => ""
      }
    });

    expect(januaryGroup).toHaveTextContent("New Year");
    expect(februaryGroup).not.toHaveTextContent("New Year");
  });

  it("reorders within the same group on drop", () => {
    render(
      <HomePage
        initialAlbums={[
          { id: "album-1", title: "New Year", groupDate: "2024-01-01" },
          { id: "album-2", title: "Ski Trip", groupDate: "2024-01-01" }
        ]}
      />
    );

    const januaryGroup = screen.getByLabelText("group 2024-01-01");
    const before = januaryGroup.textContent ?? "";

    fireEvent.drop(januaryGroup, {
      dataTransfer: {
        getData: () => JSON.stringify({ albumId: "album-1", groupDate: "2024-01-01" })
      }
    });

    const after = januaryGroup.textContent ?? "";
    expect(before).not.toEqual(after);
    expect(after.indexOf("Ski Trip")).toBeLessThan(after.indexOf("New Year"));
  });
});
