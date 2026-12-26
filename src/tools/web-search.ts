export async function webSearch(query: string) {
  try {
    const url = new URL("https://en.wikipedia.org/w/api.php");

    url.search = new URLSearchParams({
      action: "query",
      list: "search",
      srsearch: query,
      format: "json",
      origin: "*",
    }).toString();

    const response = await fetch(url);

    if (!response.ok) {
      throw new Error(`HTTP error: ${response.status}`);
    }

    const data = await response.json();

    return data.query.search.slice(0, 5).map((item: any) => ({
      title: item.title,
      url: `https://en.wikipedia.org/wiki/${encodeURIComponent(item.title.replace(/ /g, "_"))}`,
      description: item.snippet.replace(/<[^>]*>/g, ""),
    }));
  } catch (error) {
    console.error("Web search failed:", error);
    return "Web search is currently unavailable.";
  }
}