import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { AlbumPage } from "../src/pages/AlbumPage";
import * as api from "../src/lib/api";

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe("album page", () => {
  it("renders photo tiles", async () => {
    const fetchSpy = vi.spyOn(api, "fetchAlbumPhotos").mockResolvedValue({
      photos: [{ id: "p1", src: "/photo-1.jpg" }],
      hasMore: false
    });

    render(<AlbumPage albumId="a1" />);

    const images = await screen.findAllByRole("img", { name: /photo tile/i });
    expect(images).toHaveLength(1);
    expect(fetchSpy).toHaveBeenCalledWith({ albumId: "a1", offset: 0, limit: 12 });
  });

  it("shows load more control for pagination", async () => {
    const fetchSpy = vi
      .spyOn(api, "fetchAlbumPhotos")
      .mockResolvedValueOnce({
        photos: [{ id: "p1", src: "/photo-1.jpg" }],
        hasMore: true
      })
      .mockResolvedValueOnce({
        photos: [{ id: "p2", src: "/photo-2.jpg" }],
        hasMore: false
      });

    render(<AlbumPage albumId="a1" />);

    const loadMore = await screen.findByRole("button", { name: /load more/i });
    fireEvent.click(loadMore);

    await waitFor(() => {
      expect(screen.getAllByRole("img", { name: /photo tile/i })).toHaveLength(2);
    });
    expect(fetchSpy).toHaveBeenCalledTimes(2);
    expect(fetchSpy).toHaveBeenNthCalledWith(1, { albumId: "a1", offset: 0, limit: 12 });
    expect(fetchSpy).toHaveBeenNthCalledWith(2, { albumId: "a1", offset: 1, limit: 12 });
  });

  it("reloads from offset zero when album changes", async () => {
    const fetchSpy = vi.spyOn(api, "fetchAlbumPhotos").mockResolvedValue({
      photos: [{ id: "p1", src: "/photo-1.jpg" }],
      hasMore: false
    });

    const { rerender } = render(<AlbumPage albumId="a1" />);

    await screen.findAllByRole("img", { name: /photo tile/i });

    rerender(<AlbumPage albumId="a2" />);

    await waitFor(() => {
      expect(fetchSpy).toHaveBeenNthCalledWith(2, {
        albumId: "a2",
        offset: 0,
        limit: 12
      });
    });
  });

  it("shows recoverable error when loading fails", async () => {
    vi.spyOn(api, "fetchAlbumPhotos").mockRejectedValue(new Error("network"));

    render(<AlbumPage albumId="a1" />);

    expect(await screen.findByRole("alert")).toHaveTextContent(/unable to load photos/i);
    expect(screen.getByRole("button", { name: /load more/i })).toBeInTheDocument();
  });
});
