import React, { useState } from "react";
import {
  loadJourneys,
  saveJourneys,
  loadTotals,
  saveTotals,
} from "../utils/storage.ts";
import {
  Navigation,
  Clock,
  IndianRupee,
  Leaf,
  Car,
  Bike,
  Bus,
  Train,
  Play,
  Square,
  MapPin,
  Flag, // Correct import for the Flag icon
  Route,
} from "lucide-react";
import GoogleMap from "../components/GoogleMap.tsx";

interface Route {
  id: string;
  type: string;
  name: string;
  co2: number;
  cost: number;
  time: number;
  icon: React.ReactNode;
  color: string;
  description: string;
}

interface RouteData {
  distance: number; // meters
  duration: number; // seconds
  durationText: string;
  mode: string;
}

interface TransportModeData {
  distance: number;
  duration: number;
  durationText: string;
  mode: string;
}

const Maps: React.FC = () => {
  const [source, setSource] = useState("");
  const [destination, setDestination] = useState("");
  const [showRoutes, setShowRoutes] = useState(false);
  const [routeData, setRouteData] = useState<RouteData | null>(null);
  const [allModesData, setAllModesData] = useState<TransportModeData[]>([]);

  // Journey tracking states
  const [isTracking, setIsTracking] = useState(false);
  const [trackingRouteId, setTrackingRouteId] = useState<string | null>(null);
  const [currentJourney, setCurrentJourney] = useState<{
    id: string;
    route: Route;
    startTime: Date;
    currentPosition: { lat: number; lng: number } | null;
    distanceTraveled: number;
    path: { lat: number; lng: number }[];
    source: string;
    destination: string;
    sourcePosition: { lat: number; lng: number } | null;
    destinationPosition: { lat: number; lng: number } | null;
    realTimeMetrics: {
      exactTime: number; // in minutes
      exactDistance: number; // in km
      exactCost: number; // in rupees
      exactCO2: number; // in kg
      averageSpeed: number; // in km/h
      remainingDistance: number; // in km
      estimatedArrival: Date | null;
    };
  } | null>(null);
  const [selectedRoute, setSelectedRoute] = useState<Route | null>(null);
  const [showMultipleRoutes, setShowMultipleRoutes] = useState(true);

  // Available route options
  const routes: Route[] = [
    {
      id: "1",
      type: "bike",
      name: "Bike",
      co2: 0,
      cost: 2.35, // ₹2.35 per km (₹94 for 40km)
      time: 35, // Will be calculated based on 45 km/h speed
      icon: <Bike className="w-5 h-5" />,
      color: "border-emerald-500 bg-gradient-to-br from-emerald-50 to-green-100 hover:from-emerald-100 hover:to-green-200 transition-all duration-300 transform hover:scale-105",
      description: "Eco-friendly cycling route with bike lanes",
    },
    {
      id: "2",
      type: "metro",
      name: "Metro / Train",
      co2: 0.3,
      cost: 20,
      time: 25,
      icon: <Train className="w-5 h-5" />,
      color: "border-blue-500 bg-gradient-to-br from-blue-50 to-indigo-100 hover:from-blue-100 hover:to-indigo-200 transition-all duration-300 transform hover:scale-105",
      description: "Fast metro/train with minimal transfers",
    },
    {
      id: "3",
      type: "bus",
      name: "Bus",
      co2: 0.8,
      cost: 15,
      time: 25, // Will be calculated based on 28 km/h speed
      icon: <Bus className="w-5 h-5" />,
      color: "border-purple-500 bg-gradient-to-br from-purple-50 to-violet-100 hover:from-purple-100 hover:to-violet-200 transition-all duration-300 transform hover:scale-105",
      description: "Public bus service with local stops",
    },
    {
      id: "4",
      type: "car",
      name: "Private Car",
      co2: 2.1,
      cost: 150,
      time: 20, // Will be calculated based on 30 km/h speed
      icon: <Car className="w-5 h-5" />,
      color: "border-red-500 bg-gradient-to-br from-red-50 to-rose-100 hover:from-red-100 hover:to-rose-200 transition-all duration-300 transform hover:scale-105",
      description: "Direct route (fuel + parking included)",
    },
  ];

  const handleFindRoutes = () => {
    if (source.trim() && destination.trim()) {
      setShowRoutes(true);
      setRouteData(null);
    }
  };

  const handleRouteCalculated = (data: RouteData) => {
    setRouteData(data);
  };

  const handleAllModesCalculated = (data: TransportModeData[]) => {
    setAllModesData(data);
  };

  const handleRouteSelected = (routeIndex: number, routeData: any) => {
    console.log('Route selected:', routeIndex, routeData);
    // You can add additional logic here to highlight the selected route
  };

  // ---- Calculations ----
  const calculateTransportTime = (distanceKm: number, mode: string): number => {
    const speeds = {
      bike: 45, // 40-50 km/h average
      metro: 35, // Metro/train speed
      bus: 28, // 25-30 km/h average for city buses
      car: 30, // 25-35 km/h average in city traffic
      walking: 5,
    };
    const speed = speeds[mode as keyof typeof speeds] || 20;
    return Math.round((distanceKm / speed) * 60);
  };

  const calculateCO2 = (distanceKm: number, mode: string): number => {
    const emissions = {
      bike: 0.02, // Manufacturing, maintenance, and food energy
      metro: 0.03,
      bus: 0.08,
      car: 0.12,
      walking: 0.01, // Food energy for walking
    };
    const rate = emissions[mode as keyof typeof emissions] ?? 0.1;
    return Math.round(distanceKm * rate * 10) / 10;
  };

  const calculateCost = (distanceKm: number, mode: string): number => {
    if (mode === 'bike') {
      return Math.round(2.35 * distanceKm); // ₹2.35 per km
    } else if (mode === 'metro') {
      return Math.round(10 + distanceKm * 2);
    } else if (mode === 'bus') {
      return Math.round(8 + distanceKm * 1.5);
    } else if (mode === 'car') {
      // Realistic car cost: 12-18 km/l efficiency, ₹84/l fuel
      // Average: 15 km/l = ₹5.6 per km + parking
      const fuelCost = Math.round(distanceKm * 5.6); // ₹5.6 per km
      const parkingCost = Math.ceil(distanceKm / 15) * 20; // ₹20 per 15km (parking)
      return fuelCost + parkingCost;
    } else if (mode === 'walking') {
      return 0;
    }
    return Math.round(10 * distanceKm); // fallback
  };

  const calculateEcoPoints = (
    distanceKm: number,
    mode: string
  ): number => {
    const pointsPer10Km: Record<string, number> = {
      metro: 3,
      bus: 2,
      bike: 1,
      car: 0.5,
      walking: 2,
    };
    const perKm = (pointsPer10Km[mode] ?? 1) / 10;
    return Math.max(0, Math.round(distanceKm * perKm));
  };

  const estimateCO2SavedVsCar = (distanceKm: number, mode: string): number => {
    const carCO2 = calculateCO2(distanceKm, "car");
    const modeCO2 = calculateCO2(distanceKm, mode);
    return Math.max(0, Math.round((carCO2 - modeCO2) * 10) / 10);
  };

  // ---- Journey Save ----
  // Journey tracking functions
  const startJourneyTracking = (route: Route) => {
    if (!navigator.geolocation) {
      alert("Geolocation is not supported by this browser.");
      return;
    }

    if (!source.trim() || !destination.trim()) {
      alert("Please enter both source and destination before starting the journey.");
      return;
    }

    setSelectedRoute(route);
    setTrackingRouteId(route.id);
    setIsTracking(true);
    
    const journeyId = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    const startTime = new Date();
    setCurrentJourney({
      id: journeyId,
      route,
      startTime,
      currentPosition: null,
      distanceTraveled: 0,
      path: [],
      source: source,
      destination: destination,
      sourcePosition: null,
      destinationPosition: null,
      realTimeMetrics: {
        exactTime: 0,
        exactDistance: 0,
        exactCost: 0,
        exactCO2: 0,
        averageSpeed: 0,
        remainingDistance: 0,
        estimatedArrival: null
      }
    });

    // Geocode source and destination to get coordinates
    const geocoder = new google.maps.Geocoder();
    
    // Geocode source
    geocoder.geocode({ address: source }, (results, status) => {
      if (status === 'OK' && results && results[0]) {
        const sourcePos = {
          lat: results[0].geometry.location.lat(),
          lng: results[0].geometry.location.lng()
        };
        setCurrentJourney(prev => prev ? { ...prev, sourcePosition: sourcePos } : null);
      }
    });

    // Geocode destination
    geocoder.geocode({ address: destination }, (results, status) => {
      if (status === 'OK' && results && results[0]) {
        const destPos = {
          lat: results[0].geometry.location.lat(),
          lng: results[0].geometry.location.lng()
        };
        setCurrentJourney(prev => prev ? { ...prev, destinationPosition: destPos } : null);
      }
    });

    // Start watching position
    navigator.geolocation.watchPosition(
      (position) => {
        const newPosition = {
          lat: position.coords.latitude,
          lng: position.coords.longitude
        };
        
        setCurrentJourney(prev => {
          if (!prev) return prev;
          
          const newPath = [...prev.path, newPosition];
          let newDistance = prev.distanceTraveled;
          
          // Calculate distance from previous position
          if (prev.path.length > 0) {
            const lastPos = prev.path[prev.path.length - 1];
            const distance = calculateDistance(
              lastPos.lat, lastPos.lng,
              newPosition.lat, newPosition.lng
            );
            newDistance += distance;
          }
          
          // Calculate real-time metrics
          const realTimeMetrics = calculateRealTimeMetrics(
            newDistance,
            prev.startTime,
            prev.route,
            newPosition,
            prev.destinationPosition
          );
          
          return {
            ...prev,
            currentPosition: newPosition,
            path: newPath,
            distanceTraveled: newDistance,
            realTimeMetrics
          };
        });
      },
      (error) => {
        console.error("Error getting location:", error);
        alert("Error getting your location. Please check location permissions.");
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 0
      }
    );
  };

  const stopJourneyTracking = () => {
    if (!currentJourney || !selectedRoute) return;

    setIsTracking(false);
    setTrackingRouteId(null);
    
    // Calculate final journey data
    const distanceKm = currentJourney.distanceTraveled / 1000;
    const co2Saved = estimateCO2SavedVsCar(distanceKm, selectedRoute.type);
    let ecoPts = calculateEcoPoints(distanceKm, selectedRoute.type);

    const verificationStatus = "unverified";

    // Save journey
    const journeys = loadJourneys();
    const now = new Date().toISOString();

    journeys.push({
      id: currentJourney.id,
      source,
      destination,
      mode: selectedRoute.type,
      distanceKm,
      co2Kg: calculateCO2(distanceKm, selectedRoute.type),
      co2SavedKg: co2Saved,
      points: ecoPts,
      ecoPoints: ecoPts,
      createdAt: now,
      verificationStatus,
    });
    saveJourneys(journeys);

    const totals = loadTotals();
    totals.points += ecoPts;
    totals.ecoPoints += ecoPts;
    totals.co2SavedKg =
      Math.round((totals.co2SavedKg + co2Saved) * 100) / 100;
    saveTotals(totals);

    alert(
      `Journey completed! Distance: ${distanceKm.toFixed(
        1
      )} km, Eco points: ${ecoPts}`
    );

    // Reset tracking state
    setCurrentJourney(null);
    setSelectedRoute(null);
  };

  const calculateDistance = (lat1: number, lng1: number, lat2: number, lng2: number): number => {
    const R = 6371e3; // Earth's radius in meters
    const φ1 = lat1 * Math.PI / 180;
    const φ2 = lat2 * Math.PI / 180;
    const Δφ = (lat2 - lat1) * Math.PI / 180;
    const Δλ = (lng2 - lng1) * Math.PI / 180;

    const a = Math.sin(Δφ/2) * Math.sin(Δφ/2) +
              Math.cos(φ1) * Math.cos(φ2) *
              Math.sin(Δλ/2) * Math.sin(Δλ/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));

    return R * c; // Distance in meters
  };

  // Real-time calculation functions
  const calculateRealTimeMetrics = (
    distanceTraveled: number,
    startTime: Date,
    route: Route,
    currentPosition: { lat: number; lng: number } | null,
    destinationPosition: { lat: number; lng: number } | null
  ) => {
    const now = new Date();
    const exactTime = Math.floor((now.getTime() - startTime.getTime()) / 60000); // minutes
    const exactDistance = distanceTraveled / 1000; // convert to km
    
    // Calculate average speed first
    const timeInHours = exactTime / 60;
    const averageSpeed = timeInHours > 0 ? exactDistance / timeInHours : 0;
    
    // Use enhanced real-time calculations
    const exactCost = calculateRealTimeCost(exactDistance, route.type, exactTime);
    const exactCO2 = calculateRealTimeCO2(exactDistance, route.type, averageSpeed);
    
    // Calculate remaining distance to destination
    let remainingDistance = 0;
    let estimatedArrival: Date | null = null;
    
    if (currentPosition && destinationPosition) {
      remainingDistance = calculateDistance(
        currentPosition.lat,
        currentPosition.lng,
        destinationPosition.lat,
        destinationPosition.lng
      ) / 1000; // convert to km
      
      // Estimate arrival time based on current average speed
      if (averageSpeed > 0) {
        const remainingTimeHours = remainingDistance / averageSpeed;
        estimatedArrival = new Date(now.getTime() + remainingTimeHours * 60 * 60 * 1000);
      }
    }
    
    return {
      exactTime,
      exactDistance,
      exactCost,
      exactCO2,
      averageSpeed,
      remainingDistance,
      estimatedArrival
    };
  };

  // Enhanced CO2 calculation with real-time factors
  const calculateRealTimeCO2 = (distanceKm: number, mode: string, averageSpeed: number): number => {
    const baseEmissions = {
      bike: 0.02, // Manufacturing, maintenance, and food energy
      metro: 0.03,
      bus: 0.08,
      car: 0.12,
      walking: 0.01, // Food energy for walking
    };
    
    let baseRate = baseEmissions[mode as keyof typeof baseEmissions] || 0.1;
    
    // Adjust for speed (higher speeds generally mean higher emissions for vehicles)
    if (mode === 'car' && averageSpeed > 0) {
      if (averageSpeed < 20) baseRate *= 1.2; // City driving, more emissions
      else if (averageSpeed > 60) baseRate *= 1.1; // Highway driving, slightly more
    }
    
    return Math.round(distanceKm * baseRate * 10) / 10;
  };

  // Enhanced cost calculation with real-time factors
  const calculateRealTimeCost = (distanceKm: number, mode: string, timeMinutes: number): number => {
    if (mode === 'bike') {
      return Math.round(2.35 * distanceKm); // ₹2.35 per km
    } else if (mode === 'metro') {
      return Math.round(10 + distanceKm * 2);
    } else if (mode === 'bus') {
      return Math.round(8 + distanceKm * 1.5);
    } else if (mode === 'car') {
      // Realistic car cost: 12-18 km/l efficiency, ₹84/l fuel
      // Average: 15 km/l = ₹5.6 per km + parking
      const fuelCost = Math.round(distanceKm * 5.6); // ₹5.6 per km
      const parkingCost = Math.ceil(timeMinutes / 60) * 20; // ₹20 per hour parking
      return fuelCost + parkingCost;
    } else if (mode === 'walking') {
      return 0;
    }
    return Math.round(10 * distanceKm); // fallback
  };

  const handleStartJourney = (route: Route) => {
    startJourneyTracking(route);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-green-50 to-blue-50 py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* --- Header --- */}
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold text-gray-900 mb-4">
            Find Your Green Route
          </h1>
          <p className="text-xl text-gray-600 max-w-2xl mx-auto">
            Discover eco-friendly travel options and make every journey count
            for the planet.
          </p>
        </div>

        {/* --- Inputs --- */}
        <div className="bg-white rounded-2xl shadow-xl p-8 mb-8">
          <div className="flex items-center justify-center mb-6">
            <div className="flex items-center space-x-4 bg-gray-50 rounded-full p-2">
              <div className="flex items-center space-x-2 px-4 py-2 bg-white rounded-full shadow-sm">
                <MapPin className="w-5 h-5 text-black" />
                <span className="text-sm font-medium text-gray-700">From</span>
              </div>
              <div className="w-8 h-0.5 bg-gray-300"></div>
              <div className="flex items-center space-x-2 px-4 py-2 bg-white rounded-full shadow-sm">
                <Flag className="w-5 h-5 text-black" />
                <span className="text-sm font-medium text-gray-700">To</span>
              </div>
            </div>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
            <div className="relative">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                <MapPin className="w-4 h-4 inline mr-1 text-black" />
                Starting Location
              </label>
              <input
                type="text"
                value={source}
                onChange={(e) => setSource(e.target.value)}
                placeholder="Enter starting location"
                className="w-full px-4 py-4 pl-12 border-2 border-gray-200 rounded-xl focus:ring-2 focus:ring-green-500 focus:border-green-500 transition-colors"
                disabled={isTracking}
              />
              <MapPin className="absolute left-4 top-11 w-4 h-4 text-black" />
            </div>
            <div className="relative">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                <Flag className="w-4 h-4 inline mr-1 text-black" />
                Destination
              </label>
              <input
                type="text"
                value={destination}
                onChange={(e) => setDestination(e.target.value)}
                placeholder="Enter destination"
                className="w-full px-4 py-4 pl-12 border-2 border-gray-200 rounded-xl focus:ring-2 focus:ring-green-500 focus:border-green-500 transition-colors"
                disabled={isTracking}
              />
              <Flag className="absolute left-4 top-11 w-4 h-4 text-black" />
            </div>
          </div>

          <button
            onClick={handleFindRoutes}
            disabled={!source.trim() || !destination.trim()}
            className="w-full bg-gradient-to-r from-emerald-500 to-green-600 hover:from-emerald-600 hover:to-green-700 disabled:from-gray-400 disabled:to-gray-500 text-white py-4 px-6 rounded-xl font-semibold transition-all duration-300 transform hover:scale-105 shadow-xl hover:shadow-2xl disabled:transform-none disabled:shadow-none"
          >
            Find Green Routes
          </button>
        </div>

        {/* --- Journey Tracking Status --- */}
        {isTracking && currentJourney && (
          <div className="bg-gradient-to-br from-emerald-500 via-blue-500 to-purple-600 rounded-2xl shadow-2xl p-4 mb-4 text-white border border-white/20 backdrop-blur-sm">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center space-x-2">
                <div className="w-3 h-3 bg-gradient-to-r from-yellow-300 to-orange-400 rounded-full animate-pulse shadow-lg"></div>
                <h2 className="text-lg font-bold bg-gradient-to-r from-white to-yellow-200 bg-clip-text text-transparent">Journey in Progress</h2>
              </div>
              <button
                onClick={stopJourneyTracking}
                className="flex items-center space-x-1 bg-gradient-to-r from-red-500 to-pink-500 hover:from-red-600 hover:to-pink-600 px-3 py-1 rounded-lg transition-all duration-300 transform hover:scale-105 shadow-lg text-sm"
              >
                <Square className="w-3 h-3" />
                <span>Stop</span>
              </button>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
              <div className="bg-white/20 rounded-md p-2">
                <div className="flex items-center space-x-1 mb-1">
                  <Navigation className="w-4 h-4" />
                  <span className="text-xs font-medium">Distance</span>
                </div>
                <p className="text-sm font-bold">{currentJourney.realTimeMetrics.exactDistance.toFixed(2)} km</p>
                {currentJourney.realTimeMetrics.remainingDistance > 0 && (
                  <p className="text-xs text-white/80">
                    {currentJourney.realTimeMetrics.remainingDistance.toFixed(1)} km to go
                  </p>
                )}
              </div>
              
              <div className="bg-white/20 rounded-md p-2">
                <div className="flex items-center space-x-1 mb-1">
                  <Clock className="w-4 h-4" />
                  <span className="text-xs font-medium">Time</span>
                </div>
                <p className="text-sm font-bold">{currentJourney.realTimeMetrics.exactTime} min</p>
                {currentJourney.realTimeMetrics.estimatedArrival && (
                  <p className="text-xs text-white/80">
                    ETA: {currentJourney.realTimeMetrics.estimatedArrival.toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}
                  </p>
                )}
              </div>
              
              <div className="bg-white/20 rounded-md p-2">
                <div className="flex items-center space-x-1 mb-1">
                  <Leaf className="w-4 h-4" />
                  <span className="text-xs font-medium">CO₂</span>
                </div>
                <p className="text-sm font-bold">{currentJourney.realTimeMetrics.exactCO2.toFixed(1)} kg</p>
                <p className="text-xs text-white/80">
                  {estimateCO2SavedVsCar(currentJourney.realTimeMetrics.exactDistance, selectedRoute?.type || 'car').toFixed(1)} kg saved
                </p>
              </div>
            </div>
            
            {/* Progress Bar */}
            <div className="bg-white/20 rounded-lg p-3 mt-4">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-medium">Journey Progress</span>
                <span className="text-xs font-bold">
                  {currentJourney.realTimeMetrics.remainingDistance > 0 
                    ? `${Math.round((1 - currentJourney.realTimeMetrics.remainingDistance / (currentJourney.realTimeMetrics.exactDistance + currentJourney.realTimeMetrics.remainingDistance)) * 100)}%`
                    : '100%'
                  }
                </span>
              </div>
              <div className="w-full bg-white/30 rounded-full h-2 mb-2">
                <div 
                  className="bg-gradient-to-r from-green-400 to-emerald-500 h-2 rounded-full transition-all duration-1000 ease-out"
                  style={{ 
                    width: `${currentJourney.realTimeMetrics.remainingDistance > 0 
                      ? Math.round((1 - currentJourney.realTimeMetrics.remainingDistance / (currentJourney.realTimeMetrics.exactDistance + currentJourney.realTimeMetrics.remainingDistance)) * 100)
                      : 100}%` 
                  }}
                ></div>
              </div>
              <div className="flex justify-between text-xs text-white/80">
                <span>Start</span>
                <span>{currentJourney.realTimeMetrics.remainingDistance > 0 ? 'In Progress' : 'Complete'}</span>
                <span>Destination</span>
              </div>
            </div>
          </div>
        )}

        {/* --- Interactive Route Map --- */}
        <div className="bg-white rounded-2xl shadow-xl p-8 mb-8">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-2xl font-bold text-gray-900">
              Interactive Route Map
            </h2>
            <div className="flex items-center space-x-4">
              {showRoutes && (
                <div className="flex items-center space-x-4">
                  <label className="inline-flex items-center space-x-2">
                    <input
                      type="checkbox"
                      className="h-4 w-4 text-black"
                      checked={showMultipleRoutes}
                      onChange={(e) => setShowMultipleRoutes(e.target.checked)}
                    />
                    <span className="text-sm text-gray-700">Show alternative routes</span>
                  </label>
                  <div className="flex items-center space-x-2">
                    <span className="text-sm text-gray-600">Map Style:</span>
                    <select className="text-sm border border-gray-300 rounded px-2 py-1">
                      <option value="default">Default</option>
                      <option value="satellite">Satellite</option>
                      <option value="terrain">Terrain</option>
                    </select>
                  </div>
                </div>
              )}
              {isTracking && (
                <div className="flex items-center space-x-2 text-black">
                  <div className="w-2 h-2 bg-black rounded-full animate-pulse"></div>
                  <span className="text-sm font-medium">Live Tracking</span>
                </div>
              )}
            </div>
          </div>
          
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Map Container */}
            <div className="lg:col-span-2">
              <div className="h-64 md:h-96 rounded-xl overflow-hidden border-2 border-gray-100">
                <GoogleMap
                  source={showRoutes ? source : undefined}
                  destination={showRoutes ? destination : undefined}
                  center={currentJourney?.currentPosition || { lat: 40.7128, lng: -74.006 }}
                  zoom={isTracking ? 15 : 13}
                  onRouteCalculated={handleRouteCalculated}
                  onAllModesCalculated={handleAllModesCalculated}
                  currentPosition={currentJourney?.currentPosition}
                  trackingPath={currentJourney?.path}
                  isTracking={isTracking}
                  sourcePosition={currentJourney?.sourcePosition}
                  destinationPosition={currentJourney?.destinationPosition}
                  showMultipleRoutes={showMultipleRoutes}
                  onRouteSelected={handleRouteSelected}
                />
              </div>
            </div>
            
            {/* Route Information Panel */}
            {showRoutes && (
              <div className="lg:col-span-1">
                <div className="bg-gradient-to-br from-gray-50 to-gray-100 rounded-xl p-6 h-full">
                  <h3 className="text-lg font-bold text-gray-900 mb-4">Route Details</h3>
                  
                  {routeData && (
                    <div className="space-y-4">
                      <div className="bg-white rounded-lg p-4 shadow-sm">
                        <div className="flex items-center justify-between mb-2">
                          <span className="text-sm font-medium text-gray-600">Distance</span>
                          <span className="text-lg font-bold text-black">
                            {(routeData.distance / 1000).toFixed(1)} km
                          </span>
                        </div>
                        <div className="flex items-center justify-between mb-2">
                          <span className="text-sm font-medium text-gray-600">Duration</span>
                          <span className="text-lg font-bold text-black">
                            {routeData.durationText}
                          </span>
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="text-sm font-medium text-gray-600">Mode</span>
                          <span className="text-lg font-bold text-black capitalize">
                            {routeData.mode}
                          </span>
                        </div>
                      </div>
                      
                      <div className="bg-white rounded-lg p-4 shadow-sm">
                        <h4 className="text-sm font-medium text-gray-700 mb-3">Environmental Impact</h4>
                        <div className="space-y-2">
                          <div className="flex items-center justify-between">
                            <span className="text-sm text-gray-600">CO₂ Emissions</span>
                            <span className="text-sm font-medium text-black">
                              {calculateCO2(routeData.distance / 1000, 'car').toFixed(1)} kg
                            </span>
                          </div>
                          <div className="flex items-center justify-between">
                            <span className="text-sm text-gray-600">vs. Car Savings</span>
                            <span className="text-sm font-medium text-black">
                              +{estimateCO2SavedVsCar(routeData.distance / 1000, 'bike').toFixed(1)} kg
                            </span>
                          </div>
                        </div>
                      </div>
                      
                    </div>
                  )}
                  
                  {!routeData && showRoutes && (
                    <div className="text-center py-8">
                      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-black mx-auto mb-4"></div>
                      <p className="text-gray-500">Calculating routes...</p>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* --- Enhanced Route Recommendations --- */}
        {showRoutes && (
          <div className="space-y-6">
            <div className="text-center">
              <h2 className="text-2xl font-bold text-gray-900 mb-2">
                Eco-Friendly Route Options
              </h2>
              <p className="text-gray-600">
                Compare different transportation modes and choose the most sustainable option
              </p>
            </div>
            
            {/* Route Comparison Summary */}
            {allModesData.length > 0 && (
              <div className="bg-gradient-to-r from-green-50 to-blue-50 rounded-2xl p-6 mb-6">
                <h3 className="text-lg font-bold text-gray-900 mb-4">Quick Comparison</h3>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  <div className="text-center">
                    <div className="text-2xl font-bold text-black">
                      {Math.min(...allModesData.map(d => d.duration / 60)).toFixed(0)} min
                    </div>
                    <div className="text-sm text-gray-600">Fastest Time</div>
                  </div>
                  <div className="text-center">
                    <div className="text-2xl font-bold text-black">
                      ₹{Math.min(...routes.map(r => calculateCost((allModesData.find(d => d.mode === (r.type === 'bike' ? 'bicycling' : r.type === 'metro' ? 'transit' : r.type === 'bus' ? 'transit' : 'driving'))?.distance || 10000) / 1000, r.type))).toFixed(0)}
                    </div>
                    <div className="text-sm text-gray-600">Lowest Cost</div>
                  </div>
                  <div className="text-center">
                    <div className="text-2xl font-bold text-black">
                      {Math.min(...routes.map(r => calculateCO2((allModesData.find(d => d.mode === (r.type === 'bike' ? 'bicycling' : r.type === 'metro' ? 'transit' : r.type === 'bus' ? 'transit' : 'driving'))?.distance || 10000) / 1000, r.type))).toFixed(1)} kg
                    </div>
                    <div className="text-sm text-gray-600">Lowest CO₂</div>
                  </div>
                </div>
              </div>
            )}
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {routes.map((route) => {
                const googleModeMap: Record<string, string> = {
                  bike: "bicycling",
                  metro: "transit",
                  bus: "transit",
                  car: "driving",
                };
                const googleMode = googleModeMap[route.type];
                const realData = allModesData.find(
                  (d) => d.mode === googleMode,
                );

                const distanceKm = (realData?.distance ?? routeData?.distance ?? 0) / 1000 || 10;
                const co2 = calculateCO2(distanceKm, route.type);
                const cost = calculateCost(distanceKm, route.type);
                // Use our calculated time for more realistic results
                // Google Maps API can be inaccurate for bus routes with many stops
                const time = calculateTransportTime(distanceKm, route.type);

                // Calculate eco-friendliness score (0-100)
                const ecoScore = Math.max(0, 100 - (co2 * 20) - (cost / 10));
                const isEcoFriendly = ecoScore > 70;
                const isMostEco = co2 === Math.min(...routes.map(r => calculateCO2(distanceKm, r.type)));
                const isFastest = time === Math.min(...routes.map(r => calculateTransportTime(distanceKm, r.type)));
                const isCheapest = cost === Math.min(...routes.map(r => calculateCost(distanceKm, r.type)));

                return (
                  <div
                    key={route.id}
                    className={`bg-white rounded-2xl shadow-xl border-2 ${route.color} p-6 transition-all duration-300 transform hover:scale-105 hover:shadow-2xl relative ${
                      isTracking && trackingRouteId === route.id ? 'ring-4 ring-blue-200 ring-opacity-50 animate-pulse' : ''
                    }`}
                  >
                    {/* Eco Badge */}
                    {isEcoFriendly && (
                      <div className="absolute -top-2 -right-2 bg-gradient-to-r from-green-500 to-emerald-500 text-white px-3 py-1 rounded-full text-xs font-bold shadow-lg">
                        🌱 ECO
                      </div>
                    )}
                    
                    {/* Best Option Badges */}
                    <div className="absolute -top-2 -left-2 flex flex-col space-y-1">
                      {route.type !== 'bike' && isMostEco && (
                        <div className="bg-green-500 text-white px-2 py-1 rounded-full text-xs font-bold">
                          Lowest CO₂
                        </div>
                      )}
                      {route.type !== 'bike' && isFastest && (
                        <div className="bg-blue-500 text-white px-2 py-1 rounded-full text-xs font-bold">
                          Fastest
                        </div>
                      )}
                      {isCheapest && (
                        <div className="bg-purple-500 text-white px-2 py-1 rounded-full text-xs font-bold">
                          Cheapest
                        </div>
                      )}
                    </div>

                    <div className="flex items-center justify-between mb-3 mt-4">
                      <div className="flex items-center space-x-3">
                        {route.icon}
                        <h3 className="font-bold">{route.name}</h3>
                      </div>
                      {isTracking && trackingRouteId === route.id && (
                        <div className="flex items-center space-x-1 bg-gradient-to-r from-red-500 to-pink-500 text-white px-2 py-1 rounded-full">
                          <div className="w-2 h-2 bg-white rounded-full animate-pulse"></div>
                          <span className="text-xs font-bold animate-pulse">LIVE</span>
                        </div>
                      )}
                    </div>
                    <p className="text-gray-600 mb-4">{route.description}</p>
                    
                    {/* Eco Score */}
                    <div className="mb-4">
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-sm font-medium text-gray-700">Eco-Friendliness</span>
                        <span className="text-sm font-bold text-black">{ecoScore.toFixed(0)}/100</span>
                      </div>
                      <div className="w-full bg-gray-200 rounded-full h-2">
                        <div 
                          className="bg-gradient-to-r from-red-400 via-yellow-400 to-green-500 h-2 rounded-full transition-all duration-500"
                          style={{ width: `${ecoScore}%` }}
                        ></div>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 md:grid-cols-4 text-center mb-4 gap-4">
                      <div>
                        <Navigation className="w-4 h-4 text-black mx-auto mb-1" />
                        <p className="text-sm font-medium text-gray-700">Distance</p>
                        <p className="text-lg font-bold text-black">{distanceKm.toFixed(1)} km</p>
                      </div>
                      <div>
                        <Leaf className="w-4 h-4 text-black mx-auto mb-1" />
                        <p className="text-sm font-medium text-gray-700">CO₂</p>
                        <p className="text-lg font-bold text-black">{co2}kg</p>
                      </div>
                      <div>
                        <IndianRupee className="w-4 h-4 text-black mx-auto mb-1" />
                        <p className="text-sm font-medium text-gray-700">Cost</p>
                        <p className="text-lg font-bold text-black">₹{cost}</p>
                      </div>
                      <div>
                        <Clock className="w-4 h-4 text-black mx-auto mb-1" />
                        <p className="text-sm font-medium text-gray-700">Time</p>
                        <p className="text-lg font-bold text-black">{time} min</p>
                      </div>
                    </div>

                    <button
                      onClick={() => handleStartJourney(route)}
                      disabled={isTracking && trackingRouteId !== route.id}
                      className={`w-full py-3 rounded-xl font-semibold transition-all duration-300 transform ${
                        isTracking && trackingRouteId === route.id
                          ? 'bg-gradient-to-r from-blue-500 to-indigo-600 text-white cursor-default shadow-lg'
                          : isTracking
                          ? 'bg-gradient-to-r from-gray-400 to-gray-500 text-gray-200 cursor-not-allowed'
                          : 'bg-gradient-to-r from-emerald-500 to-green-600 hover:from-emerald-600 hover:to-green-700 text-white hover:scale-105 shadow-lg hover:shadow-xl'
                      }`}
                    >
                      {isTracking && trackingRouteId === route.id ? (
                        <div className="flex items-center justify-center space-x-2">
                          <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                          <span className="animate-pulse">Tracking Active</span>
                        </div>
                      ) : isTracking ? (
                        <div className="flex items-center justify-center space-x-2">
                          <Square className="w-4 h-4" />
                          <span>Another Journey Active</span>
                        </div>
                      ) : (
                        <div className="flex items-center justify-center space-x-2">
                          <Play className="w-4 h-4" />
                          <span>Start Journey</span>
                        </div>
                      )}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default Maps;