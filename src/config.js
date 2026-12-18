import { PageSizes } from "pdf-lib";

const defaultGap = 18;

export function getQueryParameters() {
  return window.location.search
    ? new URLSearchParams(window.location.search)
    : undefined;
}

export function getQueryParameter(key, defaultValue) {
  return getQueryParameters()?.get(key) ?? defaultValue;
}

export function getConfig(key, defaultValue) {
  return getQueryParameter(key) ?? localStorage.getItem(key) ?? defaultValue;
}

export function setConfig(key, value) {
  localStorage.setItem(key, value);
}

export function getGap() {
  const gap = getConfig("gap", defaultGap);

  if (typeof gap === "string") {
    return parseInt(gap, "10");
  } else if (typeof gap === "number") {
    return gap;
  }

  return defaultGap;
}

export function getPageSize() {
  let pageSizeName = getConfig("pageSizeName", "Letter");

  if (!PageSizes[pageSizeName]) {
    console.error(
      `unsupported page size name ${pageSizeName}, defaulting to letter`,
    );
    pageSizeName = "Letter";
  }

  const [width, height] = PageSizes[pageSizeName];

  return {
    height,
    pageSize: PageSizes[pageSizeName],
    width,
  };
}
