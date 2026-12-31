/** Every `<img>` tag in a page body, in document order. */
export const imageTags = (body) =>
  [...body.matchAll(/<img\b[^>]*>/g)].map((match) => match[0])

/**
 * The checks one prerendered `<img>` tag has to pass on its own. Which image
 * may claim priority depends on the rest of the page, so that stays with the
 * caller.
 */
export const assertImageTag = ({ tag, page }) => {
  const loading = tag.match(/\sloading="([^"]*)"/)?.[1]
  if (loading !== 'lazy' && loading !== 'eager') {
    throw new Error(
      `Prerendered ${page} has an image with loading="${loading ?? ''}"; every image must declare lazy or eager: ${tag}`,
    )
  }
  if ((loading === 'eager') !== /\sfetchpriority="high"/i.test(tag)) {
    throw new Error(
      `Prerendered ${page} has an image whose loading and fetchpriority disagree; an eager image must be fetchpriority="high" and a lazy one must not be: ${tag}`,
    )
  }
  // Intrinsic dimensions are what stop the page reflowing when an image
  // arrives, and they cost nothing: Sanity reports them with the asset.
  if (!/\swidth="\d+"/.test(tag) || !/\sheight="\d+"/.test(tag)) {
    throw new Error(
      `Prerendered ${page} has an image without intrinsic width and height, so the page shifts when it loads: ${tag}`,
    )
  }
  // Alt text is the only description a crawler or screen reader gets of a
  // photo. The attribute must be there, but it may be empty: alt="" is how a
  // decorative image says so, like a wing sibling's thumbnail, which its
  // heading already names. A missing alt makes a screen reader read the URL.
  if (!/\salt="/.test(tag)) {
    throw new Error(
      `Prerendered ${page} has an image without an alt attribute; describe it, or give it alt="" if it is decorative: ${tag}`,
    )
  }
  // A srcset without sizes makes the browser assume the image spans the
  // whole viewport, so a phone downloads the largest file.
  if (/\ssrcset="/i.test(tag) && !/\ssizes="[^"]+"/.test(tag)) {
    throw new Error(
      `Prerendered ${page} has a responsive image without sizes, so every screen fetches its largest file: ${tag}`,
    )
  }
}
