import { addDoc, collection, getDocs, orderBy, query, serverTimestamp } from 'firebase/firestore';
import { getDb } from '../firebase';
import { JourneyRecord, RouteMetrics, TravelMode } from '../types';

const COLLECTION = 'journeys';

// Fallback to localStorage when Firebase is not available
function getLocalJourneys(userId: string): JourneyRecord[] {
  try {
    const saved = localStorage.getItem(`journeys_${userId}`);
    return saved ? JSON.parse(saved) : [];
  } catch (e) {
    console.warn('Failed to load journeys from localStorage:', e);
    return [];
  }
}

function saveLocalJourney(userId: string, journey: JourneyRecord): void {
  try {
    const existing = getLocalJourneys(userId);
    existing.unshift(journey);
    localStorage.setItem(`journeys_${userId}`, JSON.stringify(existing));
  } catch (e) {
    console.warn('Failed to save journey to localStorage:', e);
  }
}

export async function saveJourney(params: {
  userId: string;
  sourceText: string;
  destinationText: string;
  mode: TravelMode;
  routeId: string;
  metrics: RouteMetrics;
  co2SavedKg?: number;
  media?: JourneyRecord['media'];
}): Promise<string> {
  const now = Date.now();
  const journeyData: JourneyRecord = {
    id: `local_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
    userId: params.userId,
    sourceText: params.sourceText,
    destinationText: params.destinationText,
    mode: params.mode,
    routeId: params.routeId,
    metrics: params.metrics,
    co2SavedKg: params.co2SavedKg ?? 0,
    media: params.media ?? [],
    startedAt: now,
    completedAt: now,
  };

  try {
    const db = getDb();
    const docRef = await addDoc(collection(db, COLLECTION), {
      ...journeyData,
      createdAt: serverTimestamp(),
    });
    return docRef.id;
  } catch (error) {
    console.warn('Firebase unavailable, saving to localStorage:', error);
    saveLocalJourney(params.userId, journeyData);
    return journeyData.id;
  }
}

export async function listJourneys(userId: string): Promise<JourneyRecord[]> {
  try {
    const db = getDb();
    const q = query(collection(db, COLLECTION), orderBy('createdAt', 'desc'));
    
    // Add timeout to prevent long loading
    const timeoutPromise = new Promise<never>((_, reject) => {
      setTimeout(() => reject(new Error('Firebase timeout')), 3000);
    });
    
    const snap = await Promise.race([getDocs(q), timeoutPromise]);
    const results: JourneyRecord[] = [];
    snap.forEach((docSnap) => {
      const data = docSnap.data() as any;
      if (data.userId !== userId) return;
      results.push({
        id: docSnap.id,
        userId: data.userId,
        sourceText: data.sourceText,
        destinationText: data.destinationText,
        mode: data.mode,
        routeId: data.routeId,
        metrics: data.metrics,
        co2SavedKg: data.co2SavedKg,
        startedAt: data.startedAt,
        completedAt: data.completedAt,
        media: data.media ?? [],
      });
    });
    return results;
  } catch (error) {
    console.warn('Firebase unavailable, loading from localStorage:', error);
    return getLocalJourneys(userId);
  }
}


