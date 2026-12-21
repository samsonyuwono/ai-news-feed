import { XMLParser } from "fast-xml-parser";

const ARRAY_TAGS = ["item", "entry", "link", "author"];

const parser = new XMLParser({
  ignoreAttributes: false,
  attributeNamePrefix: "",
  parseTagValue: false,
  isArray: (name) => ARRAY_TAGS.includes(name),
});

export function parseXml(xml: string) {
  return parser.parse(xml);
}
