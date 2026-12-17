import { inflateSync } from "node:zlib";
import { PDFDocument, PDFName } from "pdf-lib";
import { expect, test } from "vitest";
import { fourUp } from "../src/pdf.js";

async function pdf(...labels) {
  const doc = await PDFDocument.create();
  for (const label of labels) {
    const page = doc.addPage([300, 300]);
    if (label) page.drawText(label);
  }
  return new File([await doc.save()], "sample.pdf");
}

function streamText(stream) {
  return inflateSync(stream.contents).toString();
}

test("centers four copies of a square on Letter and keeps blank pages", async () => {
  const doc = await PDFDocument.load(await fourUp(await pdf("A", null)));
  expect(doc.getPageCount()).toBe(2);
  const [sheet, blank] = doc.getPages();
  expect(sheet.getSize()).toEqual({ width: 612, height: 792 });
  expect(blank.node.Contents()).toBeUndefined();
  const commands = streamText(sheet.node.Contents().lookup(0));
  expect(commands.match(/ Do/g)).toHaveLength(4);
  for (const x of [18, 315]) {
    for (const y of [63, 450]) {
      expect(commands).toContain(`1 0 0 1 ${x} ${y} cm`);
    }
  }
});

test("prints the front before the back", async () => {
  const bytes = await fourUp(await pdf("A"), await pdf("B"));
  const doc = await PDFDocument.load(bytes);
  expect(doc.getPageCount()).toBe(2);
  for (const [index, sheet] of doc.getPages().entries()) {
    const copies = sheet.node.Resources().lookup(PDFName.of("XObject"));
    expect(copies.keys()).toHaveLength(4);
    for (const key of copies.keys()) {
      expect(streamText(copies.lookup(key))).toContain(index === 0 ? "<41>" : "<42>");
    }
  }
});

test("rejects multiple pages on either side", async () => {
  const single = await pdf("A");
  const multi = await pdf("A", "B");
  await expect(fourUp(single, multi)).rejects.toThrow("exactly one page");
  await expect(fourUp(multi, single)).rejects.toThrow("exactly one page");
});

test("rejects invalid PDFs", async () => {
  await expect(fourUp(new File(["invalid"], "bad.pdf"))).rejects.toThrow();
});
