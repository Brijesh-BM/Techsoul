/** Yields each CSV record (an array of strings) from a stream of byte chunks. */
export async function* parseCsv(chunks) {
  for await (const chunk of chunks) {
    for (const line of new TextDecoder().decode(chunk).split("\n")) {
      if (line) yield line.split(",");
    }
  }
}
