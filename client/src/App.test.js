import { buildGatewayList, cidToUrl, extractCid } from "./pinata";
import { addressHues, shortAddress } from "./wallet/connectors";

describe("pinata helpers", () => {
  it("extracts CIDs from ipfs:// and gateway URLs", () => {
    expect(extractCid("ipfs://bafyabc")).toBe("bafyabc");
    expect(extractCid("https://gateway.pinata.cloud/ipfs/QmXyz?x=1")).toBe("QmXyz");
    expect(extractCid("QmPlain")).toBe("QmPlain");
    expect(extractCid("")).toBe("");
  });

  it("builds gateway URLs", () => {
    expect(cidToUrl("ipfs://bafyabc", "https://ipfs.io/")).toBe("https://ipfs.io/ipfs/bafyabc");
  });

  it("puts the preferred gateway first without duplicates", () => {
    const list = buildGatewayList("https://ipfs.io/");
    expect(list[0]).toBe("https://ipfs.io");
    expect(new Set(list).size).toBe(list.length);
  });
});

describe("wallet helpers", () => {
  it("shortens addresses", () => {
    expect(shortAddress("0x1234567890abcdef1234567890abcdef12345678")).toBe("0x1234…5678");
  });

  it("derives stable hues", () => {
    const a = addressHues("0x1234567890abcdef1234567890abcdef12345678");
    expect(a).toEqual(addressHues("0x1234567890abcdef1234567890abcdef12345678"));
    a.forEach((h) => expect(h).toBeGreaterThanOrEqual(0));
  });
});
