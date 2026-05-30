export type CaptureDateInput = {
  exifDate: string | null;
  fileModifiedDate: string;
};

export function chooseCaptureDate(input: CaptureDateInput) {
  if (input.exifDate) {
    return {
      captureDate: input.exifDate,
      dateSource: "exif" as const
    };
  }

  return {
    captureDate: input.fileModifiedDate,
    dateSource: "file_modified" as const
  };
}
