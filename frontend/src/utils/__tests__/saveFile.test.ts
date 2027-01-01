import { expect, test, vi } from "vitest";
import { saveFile } from "@/utils/saveFile";

test("downloads the file with its name, and lets go of it later", () => {
  vi.useFakeTimers();
  const file = new Blob(["png"]);
  const createObjectURL = vi.fn<typeof URL.createObjectURL>(() => "blob:poster");
  const revokeObjectURL = vi.fn<typeof URL.revokeObjectURL>();
  Object.assign(URL, { createObjectURL, revokeObjectURL });
  const downloads: string[] = [];
  vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(function click(
    this: HTMLAnchorElement,
  ) {
    downloads.push(`${this.href} as ${this.download}`);
  });

  saveFile(file, "Night bus.png");
  expect(createObjectURL).toHaveBeenCalledExactlyOnceWith(file);
  expect(downloads).toEqual(["blob:poster as Night bus.png"]);
  expect(revokeObjectURL).not.toHaveBeenCalled();

  vi.runAllTimers();
  expect(revokeObjectURL).toHaveBeenCalledExactlyOnceWith("blob:poster");
  vi.useRealTimers();
});
