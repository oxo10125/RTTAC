import React, { useState, useEffect, useRef } from 'react';
import { MapContainer, TileLayer, Marker, CircleMarker, Popup, useMap } from 'react-leaflet';
import { Geolocation } from '@capacitor/geolocation';
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';
import 'leaflet.heat'; // Import the leaflet.heat library
import './MapPage.css';

// Fix for default marker icon issue with Webpack
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: require('leaflet/dist/images/marker-icon-2x.png'),
  iconUrl: require('leaflet/dist/images/marker-icon.png'),
  shadowUrl: require('leaflet/dist/images/marker-shadow.png'),
});

// Custom component to handle user location and map centering
function LocationMarker({ userLocation }) {
  const map = useMap();

  useEffect(() => {
    if (userLocation) {
      map.setView(userLocation, map.getZoom());
    }
  }, [userLocation, map]);

  return userLocation === null ? null : (
    <Marker position={userLocation}>
      <Popup>您在這裡</Popup>
    </Marker>
  );
}

// Custom Heatmap component to wrap L.heatLayer
function Heatmap({ points }) {
    const map = useMap();
    const heatLayerRef = useRef(null);

    useEffect(() => {
        // Remove the old layer if it exists
        if (heatLayerRef.current) {
            map.removeLayer(heatLayerRef.current);
        }

        if (points && points.length > 0) {
            // Create and add the new layer
            const heat = L.heatLayer(points, { radius: 30, blur: 25, max: 1.0 });
            map.addLayer(heat);
            heatLayerRef.current = heat;
        }

        // Cleanup function to remove layer on unmount
        return () => {
            if (heatLayerRef.current) {
                map.removeLayer(heatLayerRef.current);
            }
        };
    }, [points, map]); // Rerun effect if points or map instance changes

    return null; // This component does not render anything itself
}


function MapPage() {
  const [userLocation, setUserLocation] = useState(null);
  const [heatmapData, setHeatmapData] = useState([]);
  const [alertHistory, setAlertHistory] = useState([]);
  const defaultHsinchuLocation = [24.8037, 120.9683]; // Hsinchu City center

  // Effect for fetching user's location
  useEffect(() => {
    const requestLocation = async () => {
      try {
        let permStatus = await Geolocation.checkPermissions();
        if (permStatus.location !== 'granted') {
          await Geolocation.requestPermissions({ permissions: ['location'] });
        }
        const position = await Geolocation.getCurrentPosition();
        setUserLocation([position.coords.latitude, position.coords.longitude]);

        const watchId = Geolocation.watchPosition({}, (newPosition, err) => {
          if (err) {
            console.error('Error watching position:', err);
            return;
          }
          if (newPosition) {
            setUserLocation([newPosition.coords.latitude, newPosition.coords.longitude]);
          }
        });
        return () => Geolocation.clearWatch(watchId);
      } catch (error) {
        console.error('Error getting location:', error);
      }
    };
    requestLocation();
  }, []);

  // Effect for fetching heatmap and alert history data (hourly)
  useEffect(() => {
    const fetchMapData = async () => {
      const currentHour = new Date().getHours();
      console.log(`Fetching map data for hour: ${currentHour}`);

      // --- Mock Heatmap Data Fetch ---
      // In a real app, you would fetch from your API:
      // const heatmapResponse = await fetch(`/api/heatmap?hour=${currentHour}`);
      // const heatmapJson = await heatmapResponse.json();
      // For now, using placeholder data. The format is [lat, lng, intensity]
      const mockHeatmapData = [
        [24.8037, 120.9683, 0.8],
        [24.8045, 120.9712, 1.0],
        [24.8010, 120.9650, 0.5],
        [24.8080, 120.9750, 0.9],
      ];
      setHeatmapData(mockHeatmapData);
      console.log("Heatmap data updated.");

      // --- Mock Alert History Data Fetch ---
      // In a real app, you would fetch from your API:
      // const alertHistoryResponse = await fetch(`/api/alert-history`);
      // const alertHistoryJson = await alertHistoryResponse.json();
      // For now, using placeholder data.
      const mockAlertHistory = [
        {
          id: 'alert_loc_1',
          name: '中正路與復興路口',
          latitude: 24.8045,
          longitude: 120.9712,
          lastDayCount: 5,
          lastWeekCount: 32,
          lastAlertTime: new Date(Date.now() - 3600 * 1000 * 3).toLocaleString(), // 3 hours ago
        },
        {
          id: 'alert_loc_2',
          name: '光復路一段',
          latitude: 24.8080,
          longitude: 120.9750,
          lastDayCount: 2,
          lastWeekCount: 15,
          lastAlertTime: new Date(Date.now() - 3600 * 1000 * 24 * 2).toLocaleString(), // 2 days ago
        },
      ];
      setAlertHistory(mockAlertHistory);
      console.log("Alert history data updated.");
    };

    fetchMapData(); // Fetch data on component mount
    const intervalId = setInterval(fetchMapData, 1000 * 60 * 60); // Re-fetch every hour

    return () => clearInterval(intervalId); // Cleanup interval on unmount
  }, []);

  return (
    <div className="map-page-container">
      <MapContainer 
        center={userLocation || defaultHsinchuLocation} 
        zoom={14} 
        scrollWheelZoom={true}
        style={{ height: '100%', width: '100%' }}
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        
        <LocationMarker userLocation={userLocation} />

        <Heatmap points={heatmapData} />

        {alertHistory.map((alert) => (
          <CircleMarker
            key={alert.id}
            center={[alert.latitude, alert.longitude]}
            pathOptions={{ color: 'red', fillColor: 'red', fillOpacity: 0.7 }}
            radius={8}
          >
            <Popup>
              <h4>{alert.name}</h4>
              <p><strong>前一日警報次數:</strong> {alert.lastDayCount}</p>
              <p><strong>前一週警報次數:</strong> {alert.lastWeekCount}</p>
              <p><strong>最近一次警報:</strong> {alert.lastAlertTime}</p>
            </Popup>
          </CircleMarker>
        ))}
      </MapContainer>
    </div>
  );
}

export default MapPage;
