/*
 * Search over centres and their tests.
 *
 * Every word in the query must appear somewhere in the centre's details
 * or the test's (in any order), so "sugar meerut" finds Blood Sugar Test
 * at a Meerut centre. Matching ignores case, accents and punctuation.
 */

export const MAX_QUERY_LENGTH = 100;

/*
 * Common short names people type for tests. Each word also matches the
 * phrases listed for it, so "CBC" finds "Complete Blood Count".
 */

const ALIASES: Record<string, string[]> = {
  cbc: ["complete blood count", "blood count"],
  tsh: ["thyroid"],
  t3: ["thyroid"],
  t4: ["thyroid"],
  lft: ["liver function"],
  kft: ["kidney function"],
  rft: ["kidney function", "renal function"],
  hba1c: ["glycosylated", "haemoglobin a1c", "hemoglobin a1c"],
  glucose: ["sugar"],
  sugar: ["glucose"],
  diabetes: ["sugar", "glucose", "hba1c"],
  cholesterol: ["lipid"],
  ecg: ["electrocardiogram"],
  ekg: ["ecg", "electrocardiogram"],
  vit: ["vitamin"],
  checkup: ["check up", "health package"],
};

export function normalize(text: string) {
  return text
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

/*
 * The query's words, each with the alternatives it may match.
 */

export function parseQuery(query: string): string[][] {
  const words = normalize(query.slice(0, MAX_QUERY_LENGTH))
    .split(" ")
    .filter(Boolean);

  return words.map((word) => [word, ...(ALIASES[word] || [])]);
}

function matchesAll(text: string, terms: string[][]) {
  return terms.every((options) =>
    options.some((option) => text.includes(option))
  );
}

interface SearchableCentre {
  name: string;
  description?: string;
  address: {
    addressLine: string;
    city: string;
    state: string;
    pincode: string;
  };
}

interface SearchableTest {
  serviceId: { name: string; category?: string; description?: string } | null;
}

export function centreText(centre: SearchableCentre) {
  const { address } = centre;

  return normalize(
    [
      centre.name,
      address.addressLine,
      address.city,
      address.state,
      address.pincode,
    ].join(" ")
  );
}

export function testText(test: SearchableTest) {
  return normalize(
    [test.serviceId?.name, test.serviceId?.category].filter(Boolean).join(" ")
  );
}

/*
 * The tests to show for a centre, or null to hide the centre.
 *
 * A centre that matches on its own (its name or area) keeps all its
 * tests. Otherwise only the tests that, together with the centre's
 * details, match every word.
 */

export function searchCentre<T extends SearchableTest>(
  centre: SearchableCentre,
  tests: T[],
  terms: string[][]
): T[] | null {
  if (terms.length === 0) {
    return tests;
  }

  const ownText = centreText(centre);

  if (matchesAll(ownText, terms)) {
    return tests;
  }

  const matching = tests.filter((test) =>
    matchesAll(`${ownText} ${testText(test)}`, terms)
  );

  return matching.length > 0 ? matching : null;
}
