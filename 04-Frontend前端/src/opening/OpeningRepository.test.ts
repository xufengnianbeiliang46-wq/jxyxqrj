import { describe, expect, it } from "vitest";
import { MemoryGameStorage } from "../game/GameRepository";
import { createOpeningRecord } from "./OpeningBook";
import { OpeningRepository } from "./OpeningRepository";

describe("OpeningRepository", () => {
  it("saves and lists opening records", () => {
    const repository = new OpeningRepository(new MemoryGameStorage());
    const opening = createOpeningRecord({
      name: "中炮开局",
      moves: ["炮二平五", "马8进7"],
      fen: "fen-a",
      tags: ["中炮"],
      usageCount: 3,
      winRate: 66.7
    });

    repository.saveOpening(opening);

    expect(repository.listOpenings()).toHaveLength(1);
    expect(repository.listOpenings()[0]).toMatchObject({
      name: "中炮开局",
      usageCount: 3,
      winRate: 66.7
    });
  });

  it("searches by name, move text, tag, and fen", () => {
    const repository = new OpeningRepository(new MemoryGameStorage());
    const cannonOpening = createOpeningRecord({
      name: "中炮开局",
      moves: ["炮二平五", "马8进7"],
      fen: "fen-cannon",
      tags: ["中炮", "屏风马"]
    });
    const bishopOpening = createOpeningRecord({
      name: "飞相局",
      moves: ["相三进五"],
      fen: "fen-bishop",
      tags: ["稳健"]
    });

    repository.saveOpening(cannonOpening);
    repository.saveOpening(bishopOpening);

    expect(repository.searchOpening("中炮").map((opening) => opening.id)).toEqual([cannonOpening.id]);
    expect(repository.searchOpening("相三进五").map((opening) => opening.id)).toEqual([bishopOpening.id]);
    expect(repository.searchOpening("fen-cannon").map((opening) => opening.id)).toEqual([cannonOpening.id]);
  });

  it("favorites and deletes opening records", () => {
    const repository = new OpeningRepository(new MemoryGameStorage());
    const opening = createOpeningRecord({
      name: "起马局",
      moves: ["马二进三"],
      fen: "fen-knight"
    });

    repository.saveOpening(opening);
    const favorited = repository.favoriteOpening(opening.id, true);

    expect(favorited?.isFavorite).toBe(true);
    expect(repository.listOpenings()[0].isFavorite).toBe(true);

    repository.deleteOpening(opening.id);

    expect(repository.listOpenings()).toEqual([]);
  });
});
