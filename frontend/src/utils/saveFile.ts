/** Large files can still be on their way to the disk right after the click. */
const TIME_TO_SAVE = 10_000;

/** Downloads something that was made in the browser. */
export const saveFile = (file: Blob, name: string): void => {
  const link = document.createElement("a");
  link.href = URL.createObjectURL(file);
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), TIME_TO_SAVE);
};
