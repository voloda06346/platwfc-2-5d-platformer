import test from "node:test";
import assert from "node:assert/strict";
import { RoomManager } from "../rooms.js";

function client(id, name = "Player") {
  return {
    id,
    name,
    roomId: null,
    state: { x: 1, y: 2, z: 3, facing: 0.5, speed: 4, grounded: true, action: "run" }
  };
}

test("joins players to a normalized room and snapshots their state", () => {
  const rooms = new RoomManager();
  const first = client("a", "Alpha");
  const second = client("b", "Beta");

  assert.equal(rooms.join(first, "friends room")?.id, "friendsroom");
  assert.equal(rooms.join(second, "friends room")?.id, "friendsroom");
  assert.deepEqual(rooms.snapshot("friendsroom").map(player => player.name), ["Alpha", "Beta"]);
  assert.deepEqual(rooms.peers("friendsroom", "a").map(player => player.id), ["b"]);
});

test("enforces the 16-player room capacity", () => {
  const rooms = new RoomManager();
  for (let index = 0; index < 16; index += 1) {
    assert.ok(rooms.join(client(String(index)), "full-room"));
  }
  assert.equal(rooms.join(client("overflow"), "full-room"), null);
  assert.equal(rooms.snapshot("full-room").length, 16);
});

test("removes empty rooms after the final player leaves", () => {
  const rooms = new RoomManager();
  const player = client("solo");
  rooms.join(player, "solo-room");

  const result = rooms.leave(player);
  assert.equal(result.roomId, "solo-room");
  assert.equal(result.remaining.length, 0);
  assert.equal(player.roomId, null);
  assert.equal(rooms.rooms.has("solo-room"), false);
});

test("leaving twice is safe", () => {
  const rooms = new RoomManager();
  const player = client("once");
  assert.equal(rooms.leave(player), null);
  rooms.join(player, "one");
  assert.ok(rooms.leave(player));
  assert.equal(rooms.leave(player), null);
});
