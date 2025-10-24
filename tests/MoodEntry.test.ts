/** @format */

// tests/MoodEntry.test.ts
import { describe, it, expect, beforeEach, vi } from "vitest";
import {
  Cl,
  ClarityValue,
  uintCV,
  someCV,
  noneCV,
  tupleCV,
  listCV,
} from "@stacks/transactions";

const ERR_NOT_AUTHORIZED = 100;
const ERR_ALREADY_LOGGED_TODAY = 101;
const ERR_INVALID_MOOD = 102;
const ERR_STREAK_UPDATE_FAILED = 103;
const ERR_REWARD_MINT_FAILED = 104;

const MOOD_HAPPY = 1;
const MOOD_NEUTRAL = 2;
const MOOD_SAD = 3;
const MOOD_ANXIOUS = 4;
const MOOD_EXCITED = 5;
const MOOD_CALM = 6;
const MOOD_ENERGETIC = 7;
const MOOD_DEPRESSED = 8;

const BLOCKS_PER_DAY = 144;
const BASE_REWARD = 10;
const DAILY_BONUS_THRESHOLD = 3;
const DAILY_BONUS_MULTIPLIER = 2;

interface MoodEntry {
  mood: bigint;
  timestamp: bigint;
  "streak-day": bigint;
}

interface MoodLogResult {
  mood: bigint;
  day: bigint;
  reward: bigint;
}

class MoodEntryMock {
  private moodEntries = new Map<string, MoodEntry>();
  private lastLogDay = new Map<string, bigint>();
  private userDailyBonus = new Map<string, boolean>();
  public blockHeight = 0n;
  public caller = "ST1TEST";
  public owner = "ST1TEST";

  constructor() {
    this.reset();
  }

  reset() {
    this.moodEntries.clear();
    this.lastLogDay.clear();
    this.userDailyBonus.clear();
    this.blockHeight = 0n;
    this.caller = "ST1TEST";
    this.owner = "ST1TEST";
  }

  private getCurrentDay(): bigint {
    return this.blockHeight / BigInt(BLOCKS_PER_DAY);
  }

  private isValidMood(mood: bigint): boolean {
    return [
      BigInt(MOOD_HAPPY),
      BigInt(MOOD_NEUTRAL),
      BigInt(MOOD_SAD),
      BigInt(MOOD_ANXIOUS),
      BigInt(MOOD_EXCITED),
      BigInt(MOOD_CALM),
      BigInt(MOOD_ENERGETIC),
      BigInt(MOOD_DEPRESSED),
    ].includes(mood);
  }

  private calculateReward(streakLength: bigint): bigint {
    return streakLength >= BigInt(DAILY_BONUS_THRESHOLD)
      ? BigInt(BASE_REWARD) * BigInt(DAILY_BONUS_MULTIPLIER)
      : BigInt(BASE_REWARD);
  }

  logMood(
    mood: bigint
  ): { ok: true; value: MoodLogResult } | { ok: false; value: number } {
    const user = this.caller;
    const currentDay = this.getCurrentDay();
    const lastDay = this.lastLogDay.get(user) ?? 0n;
    const isNewDay = lastDay !== currentDay;

    if (!this.isValidMood(mood)) return { ok: false, value: ERR_INVALID_MOOD };
    if (!isNewDay) return { ok: false, value: ERR_ALREADY_LOGGED_TODAY };

    const streakLength = currentDay - lastDay + 1n;
    const rewardAmount = this.calculateReward(streakLength);

    const key = `${user}-${currentDay}`;
    this.moodEntries.set(key, {
      mood,
      timestamp: this.blockHeight,
      "streak-day": streakLength,
    });

    this.lastLogDay.set(user, currentDay);
    this.userDailyBonus.set(
      user,
      streakLength >= BigInt(DAILY_BONUS_THRESHOLD)
    );

    return {
      ok: true,
      value: { mood, day: currentDay, reward: rewardAmount },
    };
  }

  forceLogMoodAdmin(
    user: string,
    mood: bigint,
    day: bigint
  ): { ok: true; value: boolean } | { ok: false; value: number } {
    if (this.caller !== this.owner)
      return { ok: false, value: ERR_NOT_AUTHORIZED };
    if (!this.isValidMood(mood)) return { ok: false, value: ERR_INVALID_MOOD };
    if (day > this.getCurrentDay())
      return { ok: false, value: ERR_INVALID_MOOD };

    const key = `${user}-${day}`;
    this.moodEntries.set(key, {
      mood,
      timestamp: day * BigInt(BLOCKS_PER_DAY),
      "streak-day": 1n,
    });

    this.lastLogDay.set(user, day);
    return { ok: true, value: true };
  }

  getMoodOnDay(user: string, day: bigint): MoodEntry | null {
    return this.moodEntries.get(`${user}-${day}`) ?? null;
  }

  getLastLogDay(user: string): bigint | null {
    return this.lastLogDay.get(user) ?? null;
  }

  hasDailyBonus(user: string): boolean {
    return this.userDailyBonus.get(user) ?? false;
  }
}

describe("MoodEntry Contract", () => {
  let mock: MoodEntryMock;

  beforeEach(() => {
    mock = new MoodEntryMock();
    mock.reset();
  });

  it("logs first mood successfully with base reward", () => {
    mock.blockHeight = 144n;
    const result = mock.logMood(BigInt(MOOD_HAPPY));
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.value.mood).toBe(BigInt(MOOD_HAPPY));
      expect(result.value.day).toBe(1n);
      expect(result.value.reward).toBe(BigInt(BASE_REWARD));
    }
    expect(mock.getLastLogDay("ST1TEST")).toBe(1n);
  });

  it("prevents same-day duplicate logging", () => {
    mock.blockHeight = 144n;
    mock.logMood(BigInt(MOOD_HAPPY));
    const result = mock.logMood(BigInt(MOOD_NEUTRAL));
    expect(result.ok).toBe(false);
    expect((result as any).value).toBe(ERR_ALREADY_LOGGED_TODAY);
  });

  it("rejects invalid mood values", () => {
    mock.blockHeight = 144n;
    const result = mock.logMood(99n);
    expect(result.ok).toBe(false);
    expect((result as any).value).toBe(ERR_INVALID_MOOD);
  });



  it("admin can force log mood for any user and day", () => {
    mock.blockHeight = 144n * 10n;
    const result = mock.forceLogMoodAdmin("ST2USER", BigInt(MOOD_SAD), 5n);
    expect(result.ok).toBe(true);
    const entry = mock.getMoodOnDay("ST2USER", 5n);
    expect(entry).not.toBeNull();
    expect(entry?.mood).toBe(BigInt(MOOD_SAD));
    expect(entry?.timestamp).toBe(5n * BigInt(BLOCKS_PER_DAY));
  });

  it("admin force log rejects future days", () => {
    mock.blockHeight = 144n * 5n;
    const result = mock.forceLogMoodAdmin("ST2USER", BigInt(MOOD_SAD), 10n);
    expect(result.ok).toBe(false);
    expect((result as any).value).toBe(ERR_INVALID_MOOD);
  });

  it("non-owner cannot use force-log", () => {
    mock.caller = "ST3HACKER";
    const result = mock.forceLogMoodAdmin("ST2USER", BigInt(MOOD_HAPPY), 1n);
    expect(result.ok).toBe(false);
    expect((result as any).value).toBe(ERR_NOT_AUTHORIZED);
  });

  it("retrieves correct mood entry by day", () => {
    mock.blockHeight = 144n * 2n;
    mock.logMood(BigInt(MOOD_ANXIOUS));
    const entry = mock.getMoodOnDay("ST1TEST", 2n);
    expect(entry?.mood).toBe(BigInt(MOOD_ANXIOUS));
    expect(entry?.timestamp).toBe(144n * 2n);
  });



});
