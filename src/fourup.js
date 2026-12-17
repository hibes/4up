const { PDFDocument, PageSizes } = PDFLib;
const [width, height] = PageSizes.Letter;
const gap = 18; // Quarter-inch margins and gutters in PDF points.
const cellWidth = (width - 3 * gap) / 2;
const cellHeight = (height - 3 * gap) / 2;

async function addSheets(output, pages) {
  for (const page of pages) {
    const sheet = output.addPage(PageSizes.Letter);
    if (!page.node.Contents()) continue; // Preserve blank sheets.

    const copy = await output.embedPage(page);
    const scale = Math.min(cellWidth / copy.width, cellHeight / copy.height);
    const left = gap + (cellWidth - copy.width * scale) / 2;
    const bottom = gap + (cellHeight - copy.height * scale) / 2;

    for (const x of [left, left + cellWidth + gap]) {
      for (const y of [bottom, bottom + cellHeight + gap]) {
        sheet.drawPage(copy, { x, y, xScale: scale, yScale: scale });
      }
    }
  }
}

const drop = document.querySelector("#drop");
const input = document.querySelector("input[hidden]");
const duplex = document.querySelector("#duplex");

function showMode() {
  const two = location.hash === "#two";
  document.querySelector("#single").hidden = two;
  duplex.hidden = !two;
  for (const link of document.querySelectorAll("nav a")) {
    if (link.hash === (two ? "#two" : "#one")) link.setAttribute("aria-current", "page");
    else link.removeAttribute("aria-current");
  }
}

window.addEventListener("hashchange", showMode);
showMode();

duplex.onsubmit = event => {
  event.preventDefault();
  convert(duplex.elements.front.files[0], duplex.elements.back.files[0]);
};
duplex.onchange = ({ target }) => {
  target.previousElementSibling.textContent = target.files[0]?.name || "Choose PDF";
  duplex.querySelector("[role=status]").textContent = "";
};

drop.onclick = () => input.click();
input.onchange = () => {
  convert(input.files[0]);
  input.value = "";
};
drop.ondragover = event => {
  event.preventDefault();
  drop.classList.add("drag");
};
drop.ondragleave = () => drop.classList.remove("drag");
drop.ondrop = event => {
  event.preventDefault();
  drop.classList.remove("drag");
  convert(event.dataTransfer.files[0]);
};

async function convert(file, back) {
  const button = back ? duplex.querySelector("button") : drop;
  const status = back ? duplex.querySelector("[role=status]") : document.querySelector("#status");
  if (!file || button.disabled) return;
  button.disabled = true;
  status.textContent = "Preparing PDF…";

  try {
    const output = await PDFDocument.create();
    for (const inputFile of back ? [file, back] : [file]) {
      const source = await PDFDocument.load(await inputFile.arrayBuffer());
      const pages = source.getPages();
      if (back && pages.length !== 1) {
        status.textContent = inputFile.name + " must contain exactly one page.";
        return;
      }
      if (!pages.length) throw new Error("Empty PDF");
      await addSheets(output, pages);
    }

    const bytes = await output.save();
    const suffix = back ? "-4up-duplex.pdf" : "-4up.pdf";
    const link = document.createElement("a");
    link.download = file.name.replace(/\.pdf$/i, "") + suffix;
    link.href = URL.createObjectURL(new Blob([bytes], { type: "application/pdf" }));
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
    status.textContent = "Downloading " + link.download;
  } catch (error) {
    console.error(error);
    status.textContent = "Couldn’t convert this file. Choose a valid, unlocked PDF.";
  } finally {
    button.disabled = false;
  }
}
