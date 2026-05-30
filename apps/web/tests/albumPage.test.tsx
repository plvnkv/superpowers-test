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
    vi.spyOn(api, "fetchAlbumPhotos").mockResolvedValue({
      photos: [{ id: "p1", src: "/photo-1.jpg" }],
      hasMore: false
    });

    render(<AlbumPage albumId="a1" />);

    const images = await screen.findAllByRole("img", { name: /photo tile/i });
    expect(images).toHaveLength(1);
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
  });
});
