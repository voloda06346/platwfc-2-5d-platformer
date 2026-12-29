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

test("moving a player between rooms removes the old membership", () => {
  const rooms = new RoomManager();
  const player = client("traveller");
  const oldPeer = client("old-peer");
  rooms.join(player, "first");
  rooms.join(oldPeer, "first");

  rooms.join(player, "second");

  assert.deepEqual(rooms.peers("first", "old-peer").map(peer => peer.id), []);
  assert.deepEqual(rooms.peers("second", "traveller"), []);
  assert.equal(rooms.rooms.get("first").clients.has("traveller"), false);
  assert.equal(player.roomId, "second");
});

test("rejoining the same room does not consume another capacity slot", () => {
  const rooms = new RoomManager();
  const player = client("same");
  rooms.join(player, "lobby");
  for (let index = 0; index < 15; index += 1) rooms.join(client(String(index)), "lobby");

  assert.ok(rooms.join(player, "lobby"));
  assert.equal(rooms.snapshot("lobby").length, 16);
});

test("a full destination room rejects a new player without losing old membership", () => {
  const rooms = new RoomManager();
  const player = client("waiting");
  rooms.join(player, "source");
  for (let index = 0; index < 16; index += 1) rooms.join(client("full-" + index), "destination");

  assert.equal(rooms.join(player, "destination"), null);
  assert.equal(player.roomId, "source");
  assert.equal(rooms.rooms.get("source").clients.has("waiting"), true);
});

test("room identifiers are normalized and bounded", () => {
  const rooms = new RoomManager();
  const player = client("normalized");
  const room = rooms.join(player, "room name/with spaces and a very long suffix");
  assert.equal(room.id, "roomnamewithspacesandaver");
  assert.ok(room.id.length <= 24);
});

test("leaving a room clears the membership even if the room was already removed", () => {
  const rooms = new RoomManager();
  const player = client("orphan");
  rooms.join(player, "orphan-room");
  rooms.rooms.delete("orphan-room");

  assert.equal(rooms.leave(player), null);
  assert.equal(player.roomId, null);
});
