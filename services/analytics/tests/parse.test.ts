import { parseReferrer, parseUserAgent } from "../src/parse";

const agents = {
  chromeDesktop: "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/141.0 Safari/537.36",
  edge: "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/141.0 Safari/537.36 Edg/141.0",
  iphone: "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1",
  androidTablet: "Mozilla/5.0 (Linux; Android 14; SM-X700) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/141.0 Safari/537.36",
  firefox: "Mozilla/5.0 (X11; Linux x86_64; rv:145.0) Gecko/20100101 Firefox/145.0",
};

describe("parseUserAgent", () => {
  it.each([
    [agents.chromeDesktop, "Chrome", "desktop"],
    [agents.edge, "Edge", "desktop"],
    [agents.iphone, "Safari", "mobile"],
    [agents.androidTablet, "Chrome", "tablet"],
    [agents.firefox, "Firefox", "desktop"],
    ["curl/8.5.0", "Other", "bot"],
    ["", "Other", "unknown"],
  ])("parses %s", (userAgent, browser, device) => {
    expect(parseUserAgent(userAgent)).toEqual({ browser, device });
  });
});

describe("parseReferrer", () => {
  it("keeps only the host name", () => {
    expect(parseReferrer("https://news.ycombinator.com/item?id=1")).toBe("news.ycombinator.com");
  });

  it("returns direct for empty or invalid values", () => {
    expect(parseReferrer("")).toBe("direct");
    expect(parseReferrer("not a url")).toBe("direct");
  });
});
