// Fills in the newest sysupgrade links when a visitor opens the home page.
// Each release folder on dl.owlos.dev has a latest.json that names the current file.
// If it can't be read or looks wrong, the link written in the HTML stays as it is.

const RELEASES = {
  osr: "https://dl.owlos.dev/osr/latest.json",
  msr: "https://dl.owlos.dev/v0.5/latest.json",
};

export default {
  async fetch(request, env) {
    // The browser's cached copy may show an older release, so always send the full page.
    const headers = new Headers(request.headers);
    headers.delete("If-None-Match");
    headers.delete("If-Modified-Since");
    const [page, ...results] = await Promise.all([
      env.ASSETS.fetch(new Request(request, { headers })),
      ...Object.entries(RELEASES).map(([name, url]) => latestRelease(name, url)),
    ]);

    const releases = results.filter(Boolean);
    const language = new URL(request.url).pathname.startsWith("/id") ? "id" : "en";
    const rewriter = new HTMLRewriter();
    for (const release of releases) {
      const target = `[data-latest="${release.name}"]`;
      rewriter
        .on(`${target} a`, { element: (link) => void link.setAttribute("href", release.url) })
        .on(`${target} span`, { element: (label) => void label.setInnerContent(describe(release, language)) });
    }
    const updated = rewriter.transform(page);
    const response = new Response(updated.body, updated);
    response.headers.delete("ETag");
    // Shows which links were updated, for checking the live site: curl -I https://www.owlos.dev/
    response.headers.set("X-Latest-Firmware", releases.map(({ name, version }) => `${name}=${version}`).join(", ") || "none");
    return response;
  },
};

async function latestRelease(name, manifestUrl) {
  try {
    const response = await fetch(manifestUrl, {
      cf: { cacheTtl: 60, cacheEverything: true },
      signal: AbortSignal.timeout(2000),
    });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const { version, url, size } = await response.json();
    const file = new URL(url, manifestUrl).href;
    const folder = new URL(".", manifestUrl).href;
    if (!file.startsWith(folder) || !file.endsWith(".bin")) throw new Error(`unexpected file ${file}`);
    if (!/^\d+(\.\d+)+$/.test(version)) throw new Error(`unexpected version ${version}`);
    if (!(size > 0)) throw new Error(`unexpected size ${size}`);
    return { name, url: file, version, size };
  } catch (error) {
    console.error(`${manifestUrl}: ${error.message}`);
    return null;
  }
}

function describe({ name, version, size }, language) {
  // OwlOS-OSR versions end with the build number: 1.26.12067 is v1.26 build 12067.
  const label = name === "osr" ? version.replace(/\.(\d+)$/, " build $1") : version;
  const megabytes = new Intl.NumberFormat(language, { minimumFractionDigits: 1, maximumFractionDigits: 1 }).format(size / 1e6);
  return `v${label}, ${megabytes} MB`;
}
