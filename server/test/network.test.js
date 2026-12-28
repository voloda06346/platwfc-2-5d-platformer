import test from "node:test";
import assert from "node:assert/strict";
import { broadcast, parseMessage, send } from "../network.js";

test("parseMessage accepts plain JSON objects", () => {
  assert.deepEqual(parseMessage(Buffer.from('{"type":"join","room":"lobby"}')), {
    type: "join",
    room: "lobby"
  });
});

test("parseMessage rejects malformed, primitive and array payloads", () => {
  assert.equal(parseMessage(Buffer.from("{broken")), null);
  assert.equal(parseMessage(Buffer.from("42")), null);
  assert.equal(parseMessage(Buffer.from('["join"]')), null);
});

test("send only writes to sockets that are open", () => {
  const sent = [];
  send({ readyState: 1, send: value => sent.push(value) }, { type: "ok" });
  send({ readyState: 3, send: value => sent.push(value) }, { type: "ignored" });
  assert.deepEqual(sent, ['{"type":"ok"}']);
});

test("broadcast skips closed sockets without interrupting open peers", () => {
  const sent = [];
  const clients = [
    { socket: { readyState: 1, send: value => sent.push(value) } },
    { socket: { readyState: 3, send: value => sent.push(value) } },
    { socket: { readyState: 1, send: value => sent.push(value) } }
  ];
  broadcast(clients, { type: "peer-left", id: "p1" });
  assert.equal(sent.length, 2);
  assert.equal(sent[0], sent[1]);
});
