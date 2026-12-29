import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { ApiError } from "@/api/request";
import type { SaveStatus } from "@/features/projects/types";
import { createAutosave } from "@/features/projects/utils/autosave";

interface Changes {
  name?: string;
  tempo?: number;
}

const save = vi.fn<(changes: Changes) => Promise<void>>();
const onStatusChange = vi.fn<(status: SaveStatus) => void>();

/** A request that ends when the test says so. */
const holdRequest = () => {
  const request: { resolve: () => void; reject: (error: Error) => void } = {
    resolve: vi.fn<() => void>(),
    reject: vi.fn<(error: Error) => void>(),
  };
  save.mockReturnValueOnce(
    new Promise((resolve, reject) => {
      request.resolve = resolve;
      request.reject = reject;
    }),
  );
  return request;
};

const start = () => createAutosave<Changes>(save, onStatusChange);

beforeEach(() => {
  vi.useFakeTimers();
  save.mockReset().mockResolvedValue();
  onStatusChange.mockReset();
});

afterEach(() => {
  vi.useRealTimers();
});

test("saves once, shortly after the last of several changes", async () => {
  const autosave = start();
  autosave.change({ tempo: 90 });
  await vi.advanceTimersByTimeAsync(700);
  autosave.change({ tempo: 91 });
  autosave.change({ name: "Night bus" });
  await vi.advanceTimersByTimeAsync(700);
  expect(save).not.toHaveBeenCalled();
  expect(autosave.isSaved()).toBe(false);

  await vi.advanceTimersByTimeAsync(100);

  expect(save).toHaveBeenCalledExactlyOnceWith({ tempo: 91, name: "Night bus" });
  expect(onStatusChange).toHaveBeenLastCalledWith("saved");
  expect(autosave.isSaved()).toBe(true);
});

test("never has two requests on their way, and sends later what changes meanwhile", async () => {
  const autosave = start();
  const first = holdRequest();
  autosave.change({ tempo: 90 });
  await vi.advanceTimersByTimeAsync(800);

  autosave.change({ tempo: 95 });
  await vi.advanceTimersByTimeAsync(5_000);
  expect(save).toHaveBeenCalledOnce();

  first.resolve();
  await vi.advanceTimersByTimeAsync(0);
  expect(onStatusChange).toHaveBeenLastCalledWith("saving");
  await vi.advanceTimersByTimeAsync(800);
  expect(save).toHaveBeenLastCalledWith({ tempo: 95 });
  expect(onStatusChange).toHaveBeenLastCalledWith("saved");
});

test("tries again after an error, each time later, with the newest changes", async () => {
  const autosave = start();
  save.mockRejectedValue(new TypeError());
  autosave.change({ tempo: 90, name: "Night bus" });
  await vi.advanceTimersByTimeAsync(800);
  expect(onStatusChange).toHaveBeenLastCalledWith("failed");

  await vi.advanceTimersByTimeAsync(2_000);
  expect(save).toHaveBeenCalledTimes(2);
  await vi.advanceTimersByTimeAsync(3_999);
  expect(save).toHaveBeenCalledTimes(2);

  save.mockResolvedValue();
  autosave.change({ tempo: 95 });
  expect(onStatusChange).toHaveBeenLastCalledWith("failed");
  await vi.advanceTimersByTimeAsync(800);
  expect(save).toHaveBeenLastCalledWith({ tempo: 95, name: "Night bus" });
  expect(onStatusChange).toHaveBeenLastCalledWith("saved");
});

test("what changes during a request that fails wins over what it was sending", async () => {
  const autosave = start();
  const first = holdRequest();
  autosave.change({ tempo: 90, name: "Night bus" });
  await vi.advanceTimersByTimeAsync(800);
  autosave.change({ tempo: 95 });
  first.reject(new TypeError());
  await vi.advanceTimersByTimeAsync(2_000);

  expect(save).toHaveBeenLastCalledWith({ tempo: 95, name: "Night bus" });
});

test("never waits more than 30 seconds to try again", async () => {
  save.mockRejectedValue(new TypeError());
  start().change({ tempo: 90 });
  await vi.advanceTimersByTimeAsync(10 * 60_000);

  save.mockClear();
  await vi.advanceTimersByTimeAsync(30_000);
  expect(save).toHaveBeenCalledOnce();
});

test("keeps trying when the session ends, because someone can sign in again in another tab", async () => {
  save.mockRejectedValueOnce(new ApiError(401));
  start().change({ tempo: 90 });
  await vi.advanceTimersByTimeAsync(800);
  expect(onStatusChange).toHaveBeenLastCalledWith("signedOut");

  await vi.advanceTimersByTimeAsync(2_000);
  expect(onStatusChange).toHaveBeenLastCalledWith("saved");
});

test("gives up on a project that was deleted", async () => {
  const autosave = start();
  save.mockRejectedValue(new ApiError(404));
  autosave.change({ tempo: 90 });
  await vi.advanceTimersByTimeAsync(800);
  expect(onStatusChange).toHaveBeenLastCalledWith("deleted");

  autosave.change({ tempo: 95 });
  await vi.advanceTimersByTimeAsync(60_000);
  expect(save).toHaveBeenCalledOnce();
  expect(onStatusChange).toHaveBeenLastCalledWith("deleted");
});

test("flush saves without waiting, including what changed during the request", async () => {
  const autosave = start();
  const first = holdRequest();
  autosave.change({ tempo: 90 });
  void autosave.flush();
  autosave.change({ tempo: 95 });
  const flushed = autosave.flush();
  expect(save).toHaveBeenCalledOnce();
  first.resolve();

  expect(await flushed).toBe(true);
  expect(save.mock.calls).toEqual([[{ tempo: 90 }], [{ tempo: 95 }]]);
});

test("flush tells that something could not be saved", async () => {
  const autosave = start();
  save.mockRejectedValue(new TypeError());
  autosave.change({ tempo: 90 });

  expect(await autosave.flush()).toBe(false);
});

test("does nothing else after stopping, even if a request was on its way", async () => {
  const autosave = start();
  const request = holdRequest();
  autosave.change({ tempo: 90 });
  await vi.advanceTimersByTimeAsync(800);

  autosave.stop();
  request.reject(new TypeError());
  await vi.advanceTimersByTimeAsync(60_000);

  expect(save).toHaveBeenCalledOnce();
});
