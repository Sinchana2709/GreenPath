interface Journey {
  id: string;
  source: string;
  destination: string;
  mode: string;
  distanceKm: number;
  co2Kg: number;
  co2SavedKg: number;
  points: number;
  ecoPoints: number;
  createdAt: string;
  mediaUrls?: string[];
  verificationType?: any;
  verificationStatus: string;
  ticketMeta?: { reference?: string; note?: string };
}

interface Totals {
  points: number;
  ecoPoints: number;
  co2SavedKg: number;
}

export const loadJourneys = (): Journey[] => {
  try {
    const savedJourneys = localStorage.getItem("journeys");
    return savedJourneys ? JSON.parse(savedJourneys) : [];
  } catch (e) {
    console.error("Failed to load journeys from localStorage", e);
    return [];
  }
};

export const saveJourneys = (journeys: Journey[]): void => {
  try {
    localStorage.setItem("journeys", JSON.stringify(journeys));
  } catch (e) {
    console.error("Failed to save journeys to localStorage", e);
  }
};

export const loadTotals = (): Totals => {
  try {
    const savedTotals = localStorage.getItem("totals");
    return savedTotals ? JSON.parse(savedTotals) : { points: 0, ecoPoints: 0, co2SavedKg: 0 };
  } catch (e) {
    console.error("Failed to load totals from localStorage", e);
    return { points: 0, ecoPoints: 0, co2SavedKg: 0 };
  }
};

export const saveTotals = (totals: Totals): void => {
  try {
    localStorage.setItem("totals", JSON.stringify(totals));
  } catch (e) {
    console.error("Failed to save totals to localStorage", e);
  }
};