## click to paint 🎨

Pick a color from the top strip, then click a square. Everyone shares one canvas and one brush.

<a href="https://guttulasuresh--117b3d40dbcc11f182981607ee4eb77e.web.val.run/tap">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="https://guttulasuresh--117b3d40dbcc11f182981607ee4eb77e.web.val.run/canvas.svg?theme=dark">
    <img ismap src="https://guttulasuresh--117b3d40dbcc11f182981607ee4eb77e.web.val.run/canvas.svg?theme=light" width="846" alt="Shared pixel canvas. Pick a color, then click a square.">
  </picture>
</a>
// github-place: a shared pixel canvas for a GitHub profile README.
//
// How it works: the README shows one SVG image (<img ismap>) wrapped in a link
// to /tap. When someone clicks the image, the browser opens /tap?x,y with the
// click position. We paint that square (or pick a color from the palette strip)
// and redirect back to the profile. GitHub re-fetches the SVG, so everyone sees
// the same canvas.
//
// Why the brush color is shared: GitHub loads README images through its "camo"
// proxy, so the SVG request never comes from the visitor. The image can't know
// who is looking at it, so there is one brush for everyone (like ericc-ch's).
//
// On Val Town this file is the whole val: the default export at the bottom is
// the HTTP handler. Locally, test.ts calls createHandler() with an in-memory DB.

// ---------- settings ----------

export const PALETTE = [
  "#2b283b", // ink
  "#c74b50", // red
