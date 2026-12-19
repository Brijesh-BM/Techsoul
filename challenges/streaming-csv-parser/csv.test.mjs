import assert from "node:assert/strict";
import { test } from "node:test";
import { parseCsv } from "./csv.mjs";

async function parse(...chunks) {
  const rows = [];
  for await (const row of parseCsv(chunks)) rows.push(row);
  return rows;
}
const bytes = (text) => new TextEncoder().encode(text);

const text = '﻿id,name,note\r\n1,"Rao, Asha","said ""hi""\nthen left"\r\n2,Zoë,\r\n3,,"€5"\r\n';
const expected = [["id", "name", "note"], ["1", "Rao, Asha", 'said "hi"\nthen left'], ["2", "Zoë", ""], ["3", "", "€5"]];

test("handles quotes, escapes, newlines inside fields, CRLF and a BOM", async () => {
  assert.deepEqual(await parse(bytes(text)), expected);
});

test("gives the same result wherever the chunks split", async () => {
  const all = bytes(text);
  for (let i = 1; i < all.length; i++) {
    assert.deepEqual(await parse(all.slice(0, i), all.slice(i)), expected, `split at byte ${i}`);
  }
  assert.deepEqual(await parse(...Array.from(all, (b) => Uint8Array.of(b))), expected);
});

test("a last record without a newline is still returned", async () => {
  assert.deepEqual(await parse(bytes("a,b\nc,d")), [["a", "b"], ["c", "d"]]);
  assert.deepEqual(await parse(bytes("a,\n")), [["a", ""]]);
});

test("yields records as they complete, without reading the whole stream", async () => {
  let pulled = 0;
  async function* source() {
    for (const part of ["a,b\n", "c,d\n", "e,f\n"]) {
      pulled++;
      yield bytes(part);
    }
  }
  const { value } = await parseCsv(source()).next();
  assert.deepEqual(value, ["a", "b"]);
  assert.equal(pulled, 1);
});
