const storageKey = "excel-webapp.graph-menu.v1";

const examples = [3, 2, 4].map((count, district) => ({
  id: `district-${district + 1}`,
  name: `เขต ${district + 1}`,
  pcs: Array.from({ length: count }, (_, pc) => ({
    id: `district-${district + 1}-pc-${pc + 1}`,
    name: `PC${pc + 1}`,
  })),
}));

export function loadGraphMenu() {
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey));
    if (Array.isArray(saved) && saved.every((district) => Array.isArray(district?.pcs))) return saved;
  } catch {
    // The graph menu remains usable when browser storage is unavailable.
  }
  return examples;
}

export function saveGraphMenu(districts, strict = false) {
  try {
    localStorage.setItem(storageKey, JSON.stringify(districts));
  } catch (error) {
    if (strict) throw error;
    // Changes still apply for the current session.
  }
}
