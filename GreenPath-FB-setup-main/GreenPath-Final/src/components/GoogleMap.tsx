import React, { useEffect, useRef, useState } from 'react';
import { Wrapper, Status } from '@googlemaps/react-wrapper';

interface RouteData {
  distance: number; // in meters
  duration: number; // in seconds
  durationText: string;
  mode: string;
}

interface TransportModeData {
  distance: number;
  duration: number;
  durationText: string;
  mode: string;
}

interface GoogleMapProps {
  center?: google.maps.LatLngLiteral;
  zoom?: number;
  source?: string;
  destination?: string;
  onMapLoad?: (map: google.maps.Map) => void;
  onRouteCalculated?: (routeData: RouteData) => void;
  onAllModesCalculated?: (allModesData: TransportModeData[]) => void;
  currentPosition?: { lat: number; lng: number } | null;
  trackingPath?: { lat: number; lng: number }[];
  isTracking?: boolean;
  sourcePosition?: { lat: number; lng: number } | null;
  destinationPosition?: { lat: number; lng: number } | null;
  selectedRouteType?: string;
  showMultipleRoutes?: boolean;
  onRouteSelected?: (routeIndex: number, routeData: any) => void;
}

const MapComponent: React.FC<GoogleMapProps> = ({ 
  center = { lat: 40.7128, lng: -74.0060 }, // Default to NYC
  zoom = 13,
  source,
  destination,
  onMapLoad,
  onRouteCalculated,
  onAllModesCalculated,
  currentPosition,
  trackingPath = [],
  isTracking = false,
  sourcePosition,
  destinationPosition,
  selectedRouteType,
  showMultipleRoutes = false,
  onRouteSelected
}) => {
  const ref = useRef<HTMLDivElement>(null);
  const [map, setMap] = useState<google.maps.Map>();
  const [directionsRenderer, setDirectionsRenderer] = useState<google.maps.DirectionsRenderer | null>(null);
  const [routeRenderers, setRouteRenderers] = useState<google.maps.DirectionsRenderer[]>([]);
  const [markers, setMarkers] = useState<google.maps.Marker[]>([]);
  const [trackingPolyline, setTrackingPolyline] = useState<google.maps.Polyline | null>(null);
  const [currentLocationMarker, setCurrentLocationMarker] = useState<google.maps.Marker | null>(null);
  const [sourceMarker, setSourceMarker] = useState<google.maps.Marker | null>(null);
  const [destinationMarker, setDestinationMarker] = useState<google.maps.Marker | null>(null);
  const [routeInfoWindows, setRouteInfoWindows] = useState<google.maps.InfoWindow[]>([]);
  const [selectedRouteIndex, setSelectedRouteIndex] = useState<number>(0);

  useEffect(() => {
    if (ref.current && !map) {
      const newMap = new window.google.maps.Map(ref.current, {
        center,
        zoom,
        styles: [
          {
            featureType: 'poi',
            elementType: 'labels',
            stylers: [{ visibility: 'off' }]
          },
          {
            featureType: 'transit',
            elementType: 'labels',
            stylers: [{ visibility: 'on' }]
          },
          {
            featureType: 'road',
            elementType: 'geometry',
            stylers: [{ color: '#f5f5f5' }]
          },
          {
            featureType: 'water',
            elementType: 'geometry',
            stylers: [{ color: '#c9d2d8' }]
          }
        ],
        mapTypeControl: true,
        streetViewControl: false,
        fullscreenControl: true,
        zoomControl: true,
        mapTypeControlOptions: {
          style: google.maps.MapTypeControlStyle.HORIZONTAL_BAR,
          position: google.maps.ControlPosition.TOP_CENTER,
        },
        zoomControlOptions: {
          position: google.maps.ControlPosition.RIGHT_CENTER,
        }
      });
      setMap(newMap);
      if (onMapLoad) {
        onMapLoad(newMap);
      }
    }
  }, [ref, map, center, zoom, onMapLoad]);

  // Update map center when current position changes during tracking
  useEffect(() => {
    if (map && currentPosition && isTracking) {
      map.setCenter(currentPosition);
      map.setZoom(15);
    }
  }, [map, currentPosition, isTracking]);

  // Handle tracking path visualization
  useEffect(() => {
    if (map && trackingPath.length > 0) {
      // Clear existing tracking polyline
      if (trackingPolyline) {
        trackingPolyline.setMap(null);
      }

      // Create new polyline for tracking path
      const path = trackingPath.map(point => new google.maps.LatLng(point.lat, point.lng));
      const polyline = new google.maps.Polyline({
        path: path,
        geodesic: true,
        strokeColor: '#10B981',
        strokeOpacity: 0.8,
        strokeWeight: 4,
        map: map
      });
      setTrackingPolyline(polyline);
    }
  }, [map, trackingPath]);

  // Handle current position marker during tracking
  useEffect(() => {
    if (map && currentPosition && isTracking) {
      // Clear existing current location marker
      if (currentLocationMarker) {
        currentLocationMarker.setMap(null);
      }

      // Create new current location marker
      const marker = new google.maps.Marker({
        position: currentPosition,
        map: map,
        title: 'Your current location',
        icon: {
          url: 'data:image/svg+xml;charset=UTF-8,' + encodeURIComponent(`
            <svg width="32" height="32" viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
              <circle cx="16" cy="16" r="12" fill="#10B981" stroke="white" stroke-width="4"/>
              <circle cx="16" cy="16" r="6" fill="white"/>
              <circle cx="16" cy="16" r="3" fill="#10B981"/>
            </svg>
          `),
          scaledSize: new google.maps.Size(32, 32),
          anchor: new google.maps.Point(16, 16)
        },
        animation: google.maps.Animation.BOUNCE
      });
      setCurrentLocationMarker(marker);
    }
  }, [map, currentPosition, isTracking]);

  // Handle source and destination markers during tracking
  useEffect(() => {
    if (map && isTracking) {
      // Clear existing source and destination markers
      if (sourceMarker) sourceMarker.setMap(null);
      if (destinationMarker) destinationMarker.setMap(null);

      // Add source marker
      if (sourcePosition) {
        const source = new google.maps.Marker({
          position: sourcePosition,
          map: map,
          title: 'Journey Start',
          icon: {
            url: 'data:image/svg+xml;charset=UTF-8,' + encodeURIComponent(`
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                <circle cx="12" cy="12" r="10" fill="#10B981" stroke="white" stroke-width="2"/>
                <text x="12" y="16" text-anchor="middle" fill="white" font-size="12" font-weight="bold">S</text>
              </svg>
            `),
            scaledSize: new google.maps.Size(24, 24)
          }
        });
        setSourceMarker(source);
      }

      // Add destination marker
      if (destinationPosition) {
        const destination = new google.maps.Marker({
          position: destinationPosition,
          map: map,
          title: 'Journey End',
          icon: {
            url: 'data:image/svg+xml;charset=UTF-8,' + encodeURIComponent(`
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                <circle cx="12" cy="12" r="10" fill="#EF4444" stroke="white" stroke-width="2"/>
                <text x="12" y="16" text-anchor="middle" fill="white" font-size="12" font-weight="bold">E</text>
              </svg>
            `),
            scaledSize: new google.maps.Size(24, 24)
          }
        });
        setDestinationMarker(destination);
      }
    }
  }, [map, isTracking, sourcePosition, destinationPosition]);

  // Add markers and routes when source and destination are provided
  useEffect(() => {
    if (map && source && destination && !isTracking) {
      // Clear existing markers
      markers.forEach(marker => marker.setMap(null));
      
      // Create geocoder
      const geocoder = new google.maps.Geocoder();
      const newMarkers: google.maps.Marker[] = [];
      let sourcePosition: google.maps.LatLng | null = null;
      let destPosition: google.maps.LatLng | null = null;

      // Geocode source
      geocoder.geocode({ address: source }, (results: google.maps.GeocoderResult[] | null, status: google.maps.GeocoderStatus) => {
        if (status === 'OK' && results && results[0]) {
          sourcePosition = results[0].geometry.location;
          const sourceMarker = new google.maps.Marker({
            position: sourcePosition,
            map,
            title: `From: ${source}`,
            icon: {
              url: 'data:image/svg+xml;charset=UTF-8,' + encodeURIComponent(`
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                  <circle cx="12" cy="12" r="10" fill="#10B981" stroke="white" stroke-width="2"/>
                  <text x="12" y="16" text-anchor="middle" fill="white" font-size="12" font-weight="bold">A</text>
                </svg>
              `),
              scaledSize: new google.maps.Size(24, 24)
            }
          });
          newMarkers.push(sourceMarker);
          
          // Draw route if destination is also available
          if (destPosition) {
            drawRoute(map, sourcePosition, destPosition);
            calculateAllTransportModes(map, sourcePosition, destPosition);
          }
        }
      });

      // Geocode destination
      geocoder.geocode({ address: destination }, (results: google.maps.GeocoderResult[] | null, status: google.maps.GeocoderStatus) => {
        if (status === 'OK' && results && results[0]) {
          destPosition = results[0].geometry.location;
          const destMarker = new google.maps.Marker({
            position: destPosition,
            map,
            title: `To: ${destination}`,
            icon: {
              url: 'data:image/svg+xml;charset=UTF-8,' + encodeURIComponent(`
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                  <circle cx="12" cy="12" r="10" fill="#EF4444" stroke="white" stroke-width="2"/>
                  <text x="12" y="16" text-anchor="middle" fill="white" font-size="12" font-weight="bold">B</text>
                </svg>
              `),
              scaledSize: new google.maps.Size(24, 24)
            }
          });
          newMarkers.push(destMarker);
          
          // Draw route if source is also available
          if (sourcePosition) {
            drawRoute(map, sourcePosition, destPosition);
            calculateAllTransportModes(map, sourcePosition, destPosition);
          }
          
          // Fit map to show both markers
          if (newMarkers.length === 2) {
            const bounds = new google.maps.LatLngBounds();
            newMarkers.forEach(marker => {
              const position = marker.getPosition();
              if (position) bounds.extend(position);
            });
            map.fitBounds(bounds);
          }
        }
      });

      setMarkers(newMarkers);
    }
  }, [map, source, destination]);

  // Function to draw route between two points and calculate distance/time
  const drawRoute = (map: google.maps.Map, start: google.maps.LatLng, end: google.maps.LatLng, routeIndex: number = 0) => {
    const directionsService = new google.maps.DirectionsService();
    
    // Clear existing route renderers
    if (routeIndex === 0) {
      routeRenderers.forEach(renderer => renderer.setMap(null));
      setRouteRenderers([]);
    }

    const directionsRenderer = new google.maps.DirectionsRenderer({
      suppressMarkers: true, // We're using custom markers
      polylineOptions: {
        strokeColor: routeIndex === 0 ? '#10B981' : routeIndex === 1 ? '#3B82F6' : '#8B5CF6',
        strokeWeight: routeIndex === 0 ? 6 : 4,
        strokeOpacity: routeIndex === 0 ? 1.0 : 0.7,
        zIndex: routeIndex === 0 ? 1000 : 500
      }
    });

    directionsRenderer.setMap(map);

    // Add click listener for route selection
    directionsRenderer.addListener('click', () => {
      if (onRouteSelected) {
        onRouteSelected(routeIndex, { start, end });
      }
      setSelectedRouteIndex(routeIndex);
    });

    directionsService.route(
      {
        origin: start,
        destination: end,
        travelMode: google.maps.TravelMode.DRIVING,
        provideRouteAlternatives: showMultipleRoutes,
      },
      (result: google.maps.DirectionsResult | null, status: google.maps.DirectionsStatus) => {
        if (status === 'OK' && result) {
          if (showMultipleRoutes && result.routes.length > 1) {
            // Handle multiple routes
            result.routes.forEach((route, index) => {
              if (index === 0) {
                directionsRenderer.setDirections(result);
                setRouteRenderers(prev => [...prev, directionsRenderer]);
              } else {
                const altRenderer = new google.maps.DirectionsRenderer({
                  suppressMarkers: true,
                  polylineOptions: {
                    strokeColor: index === 1 ? '#3B82F6' : '#8B5CF6',
                    strokeWeight: 4,
                    strokeOpacity: 0.7,
                    zIndex: 500
                  }
                });
                altRenderer.setMap(map);
                altRenderer.setDirections({ ...result, routes: [route] });
                altRenderer.addListener('click', () => {
                  if (onRouteSelected) {
                    onRouteSelected(index, { start, end, route });
                  }
                  setSelectedRouteIndex(index);
                });
                setRouteRenderers(prev => [...prev, altRenderer]);
              }
            });
          } else {
            directionsRenderer.setDirections(result);
            setRouteRenderers(prev => [...prev, directionsRenderer]);
          }
          
          // Extract route data from first route
          const route = result.routes[0];
          const leg = route.legs[0];
          
          if (
            leg &&
            leg.distance &&
            typeof leg.distance.value === 'number' &&
            leg.duration &&
            typeof leg.duration.value === 'number' &&
            typeof leg.duration.text === 'string' &&
            typeof onRouteCalculated === 'function'
          ) {
            const routeData: RouteData = {
              distance: leg.distance.value, // in meters
              duration: leg.duration.value, // in seconds
              durationText: leg.duration.text,
              mode: 'driving'
            };
            onRouteCalculated(routeData);
          }
        }
      }
    );
  };

  // Function to calculate all transport modes
  const calculateAllTransportModes = (_map: google.maps.Map, start: google.maps.LatLng, end: google.maps.LatLng) => {
    const directionsService = new google.maps.DirectionsService();
    const allModesData: TransportModeData[] = [];
    let completedRequests = 0;
    const totalRequests = 4; // driving, transit, bicycling, walking

    const transportModes = [
      { mode: google.maps.TravelMode.DRIVING, name: 'driving' },
      { mode: google.maps.TravelMode.TRANSIT, name: 'transit' },
      { mode: google.maps.TravelMode.BICYCLING, name: 'bicycling' },
      { mode: google.maps.TravelMode.WALKING, name: 'walking' }
    ];

    transportModes.forEach(({ mode, name }) => {
      directionsService.route(
        {
          origin: start,
          destination: end,
          travelMode: mode,
          transitOptions: mode === google.maps.TravelMode.TRANSIT ? {
            modes: [google.maps.TransitMode.BUS, google.maps.TransitMode.SUBWAY],
            routingPreference: google.maps.TransitRoutePreference.FEWER_TRANSFERS
          } : undefined
        },
        (result: google.maps.DirectionsResult | null, status: google.maps.DirectionsStatus) => {
          completedRequests++;
          
          if (status === 'OK' && result) {
            const route = result.routes[0];
            const leg = route.legs[0];
            
            if (leg && leg.distance && leg.duration) {
              allModesData.push({
                distance: leg.distance.value,
                duration: leg.duration.value,
                durationText: leg.duration.text,
                mode: name
              });
            }
          }

          // When all requests are completed, send the data
          if (completedRequests === totalRequests && onAllModesCalculated) {
            onAllModesCalculated(allModesData);
          }
        }
      );
    });
  };

  return <div ref={ref} className="w-full h-full rounded-xl" />;
};

const render = (status: Status): React.ReactElement => {
  switch (status) {
    case Status.LOADING:
      return (
        <div className="w-full h-full flex items-center justify-center bg-gray-100 rounded-xl">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-green-600 mx-auto mb-4"></div>
            <p className="text-gray-600">Loading map...</p>
          </div>
        </div>
      );
    case Status.FAILURE:
      return (
        <div className="w-full h-full flex items-center justify-center bg-gray-100 rounded-xl">
          <div className="text-center">
            <p className="text-red-600 mb-2">Failed to load map</p>
            <p className="text-gray-500 text-sm">Please check your internet connection</p>
          </div>
        </div>
      );
    default:
      return (
        <div className="w-full h-full flex items-center justify-center bg-gray-100 rounded-xl">
          <div className="text-center">
            <p className="text-gray-600">Initializing map...</p>
          </div>
        </div>
      );
  }
};

const GoogleMap: React.FC<GoogleMapProps> = (props) => {
  return (
    <Wrapper apiKey={import.meta.env.VITE_GOOGLE_MAPS_API_KEY || ""} render={render}>
      <MapComponent {...props} />
    </Wrapper>
  );
};

export default GoogleMap;
