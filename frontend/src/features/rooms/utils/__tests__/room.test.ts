import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { ApiError } from "@/api/request";
import type { Room, RoomStatus } from "@/features/rooms/types";
import { createRoom } from "@/features/rooms/utils/room";
import { applyChange } from "@/pattern/applyChange";
import { createExamplePattern } from "@/pattern/example";
import type { Pattern, PatternChange } from "@/pattern/types";
import type { ChosenSounds, Person, Place } from "@/store/types";
import { type FakeRooms, startFakeRooms } from "@/test/fakeRooms";

const PROJECT = "project";
const tempo = (value: number): PatternChange => ({ type: "tempo", tempo: value });

let database: { name: string; pattern: Pattern };
let rooms: FakeRooms;
let openRooms: Room[];
const getTicket = vi.fn<() => Promise<string>>();

/** A page with the beat open, which shows its own changes at once. */
const openPage = () => {
  const page = {
    pattern: database.pattern,
    statuses: [] as RoomStatus[],
    names: [] as string[],
    people: [] as readonly Person[],
    ownId: undefined as number | undefined,
    sounds: undefined as ChosenSounds | undefined,
    hasUnsavedChanges: false,
    change: (change: PatternChange) => {
      page.pattern = applyChange(page.pattern, change);
      page.room.change(change);
    },
    room: createRoom({
      pattern: database.pattern,
      getTicket,
      onPatternChange: (pattern) => {
        page.pattern = pattern;
      },
      onRename: (name) => {
        page.names.push(name);
      },
      onSoundsChange: (sounds) => {
        page.sounds = sounds;
      },
      onPeopleChange: (people, ownId) => {
        page.people = people;
        page.ownId = ownId;
      },
      onStatusChange: (status) => page.statuses.push(status),
      onUnsavedChange: (hasUnsavedChanges) => {
        page.hasUnsavedChanges = hasUnsavedChanges;
      },
    }),
  };
  openRooms.push(page.room);
  return page;
};

const openConnectedPage = async () => {
  const page = openPage();
  await vi.advanceTimersByTimeAsync(10);
  expect(page.statuses).toEqual(["open"]);
  return page;
};

const start = (options: { getLatency?: () => number; saveDelay?: number } = {}) => {
  rooms = startFakeRooms({
    load: () => database,
    save: (_, pattern) => {
      database = { ...database, pattern };
    },
    ...options,
  });
};

const getSentChanges = () =>
  rooms.messages.flatMap((message) => (message.type === "change" ? [message.change] : []));

const getPlaces = () =>
  rooms.messages.flatMap((message) => (message.type === "place" ? [message.place] : []));

beforeEach(() => {
  vi.useFakeTimers();
  database = { name: "Night bus", pattern: createExamplePattern() };
  openRooms = [];
  getTicket.mockReset().mockResolvedValue(PROJECT);
  start();
});

afterEach(() => {
  openRooms.forEach((room) => room.leave());
  vi.useRealTimers();
});

describe("changes", () => {
  test("reach the other pages, and then the database", async () => {
    const [mine, other] = [await openConnectedPage(), await openConnectedPage()];
    mine.change(tempo(140));
    expect(mine.hasUnsavedChanges).toBe(true);
    expect(mine.room.isReceived()).toBe(false);

    await vi.advanceTimersByTimeAsync(55);
    expect(other.pattern.tempo).toBe(140);
    expect(mine.room.isReceived()).toBe(true);
    expect(mine.hasUnsavedChanges).toBe(true);

    await vi.advanceTimersByTimeAsync(20);
    expect(database.pattern.tempo).toBe(140);
    expect(mine.hasUnsavedChanges).toBe(false);
    expect(other.hasUnsavedChanges).toBe(false);
  });

  test("of a slider are sent a few times, always with its last value", async () => {
    const page = await openConnectedPage();
    for (const value of Array.from({ length: 40 }, (_, index) => 100 + index)) {
      page.change(tempo(value));
      await vi.advanceTimersByTimeAsync(5);
    }
    await vi.advanceTimersByTimeAsync(100);

    expect(getSentChanges().length).toBeLessThanOrEqual(5);
    expect(getSentChanges().at(-1)).toEqual(tempo(139));
    expect(database.pattern.tempo).toBe(139);
  });

  test("stay on screen while the server has not answered, whatever others do", async () => {
    start({ getLatency: () => 200 });
    const page = openPage();
    await vi.advanceTimersByTimeAsync(700);
    page.change(tempo(140));
    rooms.change(PROJECT, tempo(77));
    rooms.change(PROJECT, { type: "swing", swing: 0.3 });

    await vi.advanceTimersByTimeAsync(260);
    expect(page.pattern).toMatchObject({ tempo: 140, swing: 0.3 });
  });

  test("made before connecting are sent with the first connection", async () => {
    const page = openPage();
    page.change(tempo(140));
    await vi.advanceTimersByTimeAsync(100);

    expect(page.pattern.tempo).toBe(140);
    expect(database.pattern.tempo).toBe(140);
  });

  test("of the last moment are sent when leaving", async () => {
    const page = await openConnectedPage();
    page.change(tempo(140));
    page.room.leave();
    await vi.advanceTimersByTimeAsync(10);

    expect(database.pattern.tempo).toBe(140);
  });

  // Each page has a volume of its own, to know that nothing is lost, and all of them change the same steps.
  test.each(Array.from({ length: 25 }, (_, seed) => seed + 1))(
    "leave every page the same, with failures in between (%i)",
    async (seed) => {
      let state = seed * 7919;
      const random = (max: number) => {
        state = (state * 48_271) % 2_147_483_647;
        return state % max;
      };
      start({ getLatency: () => random(120), saveDelay: 300 });
      const { kick, snare } = database.pattern.tracks;
      const { lead } = database.pattern.melody;
      const pages = [
        { track: "kick" as const, volume: kick.volume, page: openPage() },
        { track: "snare" as const, volume: snare.volume, page: openPage() },
        { track: "lead" as const, volume: lead.volume, page: openPage() },
      ];

      for (let turn = 0; turn < 150; turn += 1) {
        const author = pages[random(pages.length)];
        if (!author) throw new Error("Missing page");
        const { page, track } = author;
        const action = random(20);
        if (action === 0) rooms.crash();
        else if (action === 1) rooms.disconnect(random(3));
        else if (action === 2) page.change({ type: "clear" });
        else if (action < 9) {
          author.volume = random(101) / 100;
          page.change({ type: "volume", track, volume: author.volume });
        } else
          page.change({ type: "step", track: "kick", step: random(16), isOn: random(2) === 1 });
        await vi.advanceTimersByTimeAsync(random(200));
      }
      await vi.advanceTimersByTimeAsync(30_000);

      pages.forEach(({ page }) => {
        expect(page.pattern).toEqual(database.pattern);
        expect(page.hasUnsavedChanges).toBe(false);
      });
      const { tracks, melody } = database.pattern;
      expect([tracks.kick.volume, tracks.snare.volume, melody.lead.volume]).toEqual(
        pages.map(({ volume }) => volume),
      );
    },
  );
});

describe("without a connection", () => {
  test("keeps only the last change of each thing, and sends them when it is back", async () => {
    const page = await openConnectedPage();
    rooms.isDown = true;
    rooms.disconnect();
    const others: PatternChange[] = [
      { type: "step", track: "kick", step: 1, isOn: true },
      { type: "step", track: "kick", step: 2, isOn: true },
      { type: "volume", track: "kick", volume: 0.1 },
      { type: "volume", track: "snare", volume: 0.2 },
      { type: "restore", pattern: database.pattern },
      { type: "restore", pattern: database.pattern },
    ];
    [120, 130, 140].forEach((value) => page.change(tempo(value)));
    others.forEach(page.change);
    await vi.advanceTimersByTimeAsync(5_000);
    expect(page.statuses.at(-1)).toBe("lost");
    expect(getSentChanges()).toEqual([]);

    rooms.isDown = false;
    await vi.advanceTimersByTimeAsync(10_000);
    expect(page.statuses.at(-1)).toBe("open");
    expect(getSentChanges()).toEqual([tempo(140), ...others]);
    expect(database.pattern).toEqual(page.pattern);
  });

  test("sends again what the server lost before saving it", async () => {
    const page = await openConnectedPage();
    page.change(tempo(140));
    await vi.advanceTimersByTimeAsync(55);
    expect(page.room.isReceived()).toBe(true);

    rooms.crash();
    await vi.advanceTimersByTimeAsync(1_100);
    expect(database.pattern.tempo).toBe(140);
    expect(page.hasUnsavedChanges).toBe(false);
  });

  test("tries again later each time, at most every 10 seconds, and at once with a network", async () => {
    getTicket.mockRejectedValue(new TypeError());
    openPage();
    await vi.advanceTimersByTimeAsync(0);
    const waits = [1_000, 2_000, 4_000, 8_000, 10_000, 10_000];
    for (const [index, wait] of waits.entries()) {
      await vi.advanceTimersByTimeAsync(wait - 1);
      expect(getTicket).toHaveBeenCalledTimes(index + 1);
      await vi.advanceTimersByTimeAsync(1);
      expect(getTicket).toHaveBeenCalledTimes(index + 2);
    }

    window.dispatchEvent(new Event("online"));
    expect(getTicket).toHaveBeenCalledTimes(waits.length + 2);
    // While it asks, there is no reason to ask twice.
    window.dispatchEvent(new Event("online"));
    expect(getTicket).toHaveBeenCalledTimes(waits.length + 2);
  });

  test("starts again with short waits after connecting", async () => {
    getTicket.mockRejectedValueOnce(new TypeError()).mockRejectedValueOnce(new TypeError());
    const page = openPage();
    await vi.advanceTimersByTimeAsync(3_100);
    expect(page.statuses.at(-1)).toBe("open");

    rooms.disconnect();
    await vi.advanceTimersByTimeAsync(1_010);
    expect(page.statuses.at(-1)).toBe("open");
  });

  test("finds out that it was lost without a notice", async () => {
    const page = await openConnectedPage();
    await vi.advanceTimersByTimeAsync(60_000);
    expect(rooms.connectionCount).toBe(1);

    rooms.isSilent = true;
    await vi.advanceTimersByTimeAsync(30_500);
    expect(page.statuses.at(-1)).toBe("lost");
    rooms.isSilent = false;
    await vi.advanceTimersByTimeAsync(1_100);
    expect(page.statuses.at(-1)).toBe("open");
  });

  test("notices at once that the network is gone, whatever was still arriving", async () => {
    start({ getLatency: () => 100 });
    const page = openPage();
    // The welcome is on its way.
    await vi.advanceTimersByTimeAsync(250);
    window.dispatchEvent(new Event("offline"));
    await vi.advanceTimersByTimeAsync(500);
    expect(page.statuses).toEqual(["lost"]);

    await vi.advanceTimersByTimeAsync(1_000);
    expect(page.statuses).toEqual(["lost", "open"]);
  });

  test("checks the connection when someone comes back to the page", async () => {
    await openConnectedPage();
    document.dispatchEvent(new Event("visibilitychange"));
    await vi.advanceTimersByTimeAsync(10);

    expect(rooms.messages.at(-1)).toEqual({ type: "ping" });
  });
});

describe("ends", () => {
  test.each(["full", "removed", "deleted", "outdated"] as const)(
    "when the room says goodbye (%s)",
    async (reason) => {
      const page = await openConnectedPage();
      rooms.sayGoodbye(reason);
      await vi.advanceTimersByTimeAsync(60_000);

      expect(page.statuses).toEqual(["open", reason]);
      expect(rooms.connectionCount).toBe(1);
    },
  );

  test("when the project is not there", async () => {
    getTicket.mockRejectedValue(new ApiError(404));
    const page = openPage();
    await vi.advanceTimersByTimeAsync(60_000);

    expect(page.statuses).toEqual(["deleted"]);
    expect(getTicket).toHaveBeenCalledOnce();
  });

  test("but not when the session does, because someone can sign in again in another tab", async () => {
    getTicket.mockRejectedValueOnce(new ApiError(401));
    const page = openPage();
    await vi.advanceTimersByTimeAsync(1_100);

    expect(page.statuses).toEqual(["signedOut", "open"]);
  });

  test("when leaving, even while asking for a ticket", async () => {
    const page = openPage();
    page.room.leave();
    await vi.advanceTimersByTimeAsync(60_000);
    window.dispatchEvent(new Event("online"));

    expect(rooms.connectionCount).toBe(0);
    expect(getTicket).toHaveBeenCalledOnce();
  });
});

describe("before leaving", () => {
  test("waits until the server has every change", async () => {
    const page = await openConnectedPage();
    expect(await page.room.waitUntilReceived()).toBeUndefined();

    page.change(tempo(140));
    const received = page.room.waitUntilReceived();
    // Without waiting for the next time to send.
    await vi.advanceTimersByTimeAsync(5);
    expect((await received)?.tempo).toBe(140);
    expect(page.room.isReceived()).toBe(true);
  });

  test("does not wait for a connection that is lost", async () => {
    const page = await openConnectedPage();
    rooms.isSilent = true;
    page.change(tempo(140));
    const received = page.room.waitUntilReceived();
    rooms.disconnect();

    await received;
    await page.room.waitUntilReceived();
    expect(page.room.isReceived()).toBe(false);
  });
});

test("says the name of the beat, and when it changes", async () => {
  const page = await openConnectedPage();
  rooms.sendToAll({ type: "renamed", name: "Day bus" });
  await vi.advanceTimersByTimeAsync(10);

  expect(page.names).toEqual(["Night bus", "Day bus"]);
});

describe("people", () => {
  const kick: Place = { section: "drums", cell: { row: 0, step: 3 } };
  test("see who is there and where, and who leaves", async () => {
    const [mine, other] = [await openConnectedPage(), await openConnectedPage()];
    expect(mine.people.map(({ id }) => id)).toEqual([mine.ownId, other.ownId]);

    other.room.moveTo(kick);
    await vi.advanceTimersByTimeAsync(55);
    expect(mine.people.map(({ place }) => place)).toEqual([null, kick]);

    other.room.leave();
    await vi.advanceTimersByTimeAsync(10);
    expect(mine.people).toHaveLength(1);
  });

  test("only get the last place of someone who moves fast", async () => {
    const page = await openConnectedPage();
    [0, 1, 2].forEach((step) => page.room.moveTo({ section: "drums", cell: { row: 0, step } }));
    page.room.moveTo(kick);
    await vi.advanceTimersByTimeAsync(200);
    page.change(tempo(140));
    await vi.advanceTimersByTimeAsync(200);

    expect(getPlaces()).toEqual([kick]);
  });

  test("are gone without a connection, and see this page where it was when it is back", async () => {
    const page = await openConnectedPage();
    page.room.moveTo(kick);
    await vi.advanceTimersByTimeAsync(55);
    rooms.disconnect();
    expect([page.people, page.ownId]).toEqual([[], undefined]);

    await vi.advanceTimersByTimeAsync(1_100);
    expect(page.people).toHaveLength(1);
    expect(getPlaces()).toEqual([kick, kick]);
  });
});

test("the sounds of the beat arrive with it, and when the owner changes one", async () => {
  const page = await openConnectedPage();
  expect(page.sounds).toEqual({});

  const sounds = { kick: { id: "door", name: "Door" } };
  rooms.sendToAll({ type: "sounds", sounds });
  await vi.advanceTimersByTimeAsync(10);
  expect(page.sounds).toEqual(sounds);
});
