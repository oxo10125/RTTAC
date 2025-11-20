import React, { useState, useEffect, useRef } from 'react';
import { BrowserRouter, Routes, Route, NavLink } from 'react-router-dom';
import { Geolocation } from '@capacitor/geolocation';
import { Haptics } from '@capacitor/haptics';
import { LocalNotifications } from '@capacitor/local-notifications';
import { highRiskLocations } from './data/locations'; // Re-enabled for dynamic intersection finding
import { useAudio } from './hooks/useAudio';
import { db } from './firebase'; // Import the initialized Firestore DB
import { doc, onSnapshot } from "firebase/firestore";

// Page Components
import HomePage from './pages/HomePage';
import MapPage from './pages/MapPage';
import SettingsPage from './pages/SettingsPage';

import './App.css';
import './styles/Navigation.css';

// Haversine formula to calculate distance between two lat/lon points in meters
function getDistanceInMeters(lat1, lon1, lat2, lon2) {
  const R = 6371e3; // metres
  const φ1 = lat1 * Math.PI/180;
  const φ2 = lat2 * Math.PI/180;
  const Δφ = (lat2-lat1) * Math.PI/180;
  const Δλ = (lon2-lon1) * Math.PI/180;

  const a = Math.sin(Δφ/2) * Math.sin(Δφ/2) +
            Math.cos(φ1) * Math.cos(φ2) *
            Math.sin(Δλ/2) * Math.sin(Δλ/2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));

  return R * c; // in metres
}

function App() {
  const [alertData, setAlertData] = useState(null); // For alerts from dynamic listener
  const [logs, setLogs] = useState([]);
  const [currentPosition, setCurrentPosition] = useState(null);
  const [closestIntersectionId, setClosestIntersectionId] = useState(null);

  const {
    volume,
    isMuted,
    setVolume,
    toggleMute,
    playAlert
  } = useAudio();

  const [locationPermission, setLocationPermission] = useState(null);
  const [isVibrationEnabled, setIsVibrationEnabled] = useState(true);

  const watchId = useRef(null);

  const addLog = (message, level = 'info') => {
    const newLog = { message: `[${new Date().toLocaleTimeString()}] ${message}`, level };
    setLogs(prev => [newLog, ...prev].slice(0, 100));
  };

  const toggleVibration = () => {
    setIsVibrationEnabled(prev => !prev);
  };

  // Effect for requesting permissions
  useEffect(() => {
    const requestPermissions = async () => {
      try {
        const permStatus = await Geolocation.requestPermissions({ permissions: ['location'] });
        setLocationPermission(permStatus.location);
        if (permStatus.location !== 'granted') {
          addLog('Location permission not granted.', 'critical');
        }
        await LocalNotifications.requestPermissions();
      } catch (error) {
        console.error('Error requesting permissions:', error);
        addLog('Error during permission request.', 'critical');
      }
    };
    requestPermissions();
  }, []);

  // Effect for watching GPS position
  useEffect(() => {
    if (locationPermission === 'granted') {
      addLog('Location permission granted. Starting GPS watch.', 'info');
      watchId.current = Geolocation.watchPosition({ enableHighAccuracy: true, timeout: 10000 }, (position, err) => {
        if (err) {
          console.error('Error watching position:', err);
          addLog(`GPS Error: ${err.message}`, 'critical');
          return;
        }
        setCurrentPosition(position.coords);
      });
    }
    return () => {
      if (watchId.current) {
        Geolocation.clearWatch({ id: watchId.current });
        addLog('Stopped GPS watch.', 'info');
      }
    };
  }, [locationPermission]);

  // Effect to find the closest intersection when position changes
  useEffect(() => {
    if (!currentPosition) return;

    let closest = null;
    let minDistance = Infinity;

    for (const location of highRiskLocations) {
      const distance = getDistanceInMeters(
        currentPosition.latitude,
        currentPosition.longitude,
        location.latitude,
        location.longitude
      );

      if (distance < minDistance) {
        minDistance = distance;
        closest = location;
      }
    }

    if (closest && minDistance <= closest.radius) {
      if (closest.id !== closestIntersectionId) {
        setClosestIntersectionId(closest.id);
        addLog(`Entered monitoring zone for: ${closest.name}`, 'info');
      }
    } else {
      if (closestIntersectionId !== null) {
        setClosestIntersectionId(null);
        addLog('Exited all monitoring zones.', 'info');
      }
    }
  }, [currentPosition, closestIntersectionId]);

  // Effect to dynamically subscribe to Firestore alerts for the closest intersection
  useEffect(() => {
    if (!closestIntersectionId) {
      setAlertData(null); // Clear alert if we are not in any zone
      return; // Do nothing if no intersection is close
    }

    addLog(`Subscribing to alerts for: ${closestIntersectionId}`, 'info');
    const alertDocRef = doc(db, 'dynamic_intersection_alerts', closestIntersectionId);

    const unsubscribe = onSnapshot(alertDocRef, (docSnap) => {
      if (docSnap.exists()) {
        const dynamicAlert = docSnap.data();
        if (dynamicAlert.risk_level === "HIGH" || dynamicAlert.risk_level === "DANGER") {
          setAlertData(dynamicAlert);
        } else {
          setAlertData(null); // Risk cleared
        }
      } else {
        addLog(`Document for ${closestIntersectionId} does not exist.`, 'warning');
        setAlertData(null);
      }
    }, (error) => {
      console.error("Error listening to Firestore:", error);
      addLog(`Firebase connection error for ${closestIntersectionId}.`, 'critical');
    });

    // Cleanup subscription on component unmount or when intersection changes
    return () => {
      addLog(`Unsubscribing from: ${closestIntersectionId}`, 'info');
      unsubscribe();
    };
  }, [closestIntersectionId]);

  // Effect for playing sound on new alert
  useEffect(() => {
    if (alertData && !isMuted) {
      playAlert(alertData.risk_level === "DANGER" ? 'critical' : 'warning');
    }
  }, [alertData, isMuted, playAlert]);
  
  return (
    <BrowserRouter>
      <div className="app">
        <div className="container">
          <Routes>
            <Route path="/" element={
              <HomePage
                alertData={alertData}
                // Passing empty stats object for compatibility. Can be built out later.
                stats={{ totalAlerts: 0, criticalAlerts: 0, lastAlert: null }}
                // testAlert is no longer relevant in this architecture
                testAlert={() => addLog('Test button is disabled in this architecture.', 'warning')}
                volume={volume}
                isMuted={isMuted}
                setVolume={setVolume}
                toggleMute={toggleMute}
                isVibrationEnabled={isVibrationEnabled}
                toggleVibration={toggleVibration}
              />
            } />
            <Route path="/map" element={<MapPage position={currentPosition} />} />
            <Route path="/settings" element={<SettingsPage logs={logs} />} />
          </Routes>
        </div>

        <nav className="bottom-nav">
          <NavLink to="/" className={({ isActive }) => isActive ? 'nav-item active' : 'nav-item'}>
            主畫面
          </NavLink>
          <NavLink to="/map" className={({ isActive }) => isActive ? 'nav-item active' : 'nav-item'}>
            地圖
          </NavLink>
          <NavLink to="/settings" className={({ isActive }) => isActive ? 'nav-item active' : 'nav-item'}>
            設定
          </NavLink>
        </nav>
      </div>
    </BrowserRouter>
  );
}

export default App;
