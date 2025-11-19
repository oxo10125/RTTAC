import React, { useState, useEffect, useRef } from 'react';
import { BrowserRouter, Routes, Route, NavLink } from 'react-router-dom';
import { Geolocation } from '@capacitor/geolocation';
import { Haptics } from '@capacitor/haptics';
import { LocalNotifications } from '@capacitor/local-notifications';
// import { highRiskLocations } from './data/locations'; // Removed: Locations fetched by native service
import { TrafficAlertService } from 'traffic-alert-service'; // Import our custom plugin
import { useWebSocket } from './hooks/useWebSocket';
import { useAudio } from './hooks/useAudio';
import app from './firebase'; // Import the initialized Firebase app
import { getFirestore, doc, onSnapshot } from "firebase/firestore"; // Import Firestore functions

// Page Components
import HomePage from './pages/HomePage';
import MapPage from './pages/MapPage';
import SettingsPage from './pages/SettingsPage';

import './App.css'; // Main App styles
import './styles/Navigation.css'; // New styles for navigation

// Removed: getDistanceInMeters and alert logic moved to native service


function App() {
  const {
    isConnected,
    alertData, // This is now legacy from WebSocket
    stats,
    logs,
    serverUrl,
    setServerUrl,
    connect,
    disconnect,
    testAlert
  } = useWebSocket();

  const {
    volume,
    isMuted,
    setVolume,
    toggleMute,
    playAlert
  } = useAudio();

  const [locationPermission, setLocationPermission] = useState(null);
  const [isVibrationEnabled, setIsVibrationEnabled] = useState(true); // New state for vibration
  const [firestoreAlert, setFirestoreAlert] = useState(null); // New state for Firestore alerts

  const toggleVibration = () => {
    setIsVibrationEnabled(prev => !prev);
  };

  // --- NEW: Firestore real-time listener ---
  useEffect(() => {
    const db = getFirestore(app);
    const intersectionId = "gaocui_173"; // Hardcoded for web testing
    const alertDocRef = doc(db, 'dynamic_intersection_alerts', intersectionId);

    console.log(`Subscribing to Firestore document: dynamic_intersection_alerts/${intersectionId}`);

    const unsubscribe = onSnapshot(alertDocRef, (docSnap) => {
      if (docSnap.exists()) {
        const dynamicAlert = docSnap.data();
        console.log("Received Firestore update:", dynamicAlert);
        if (dynamicAlert.risk_level === "HIGH" || dynamicAlert.risk_level === "DANGER") {
          // Trigger the alert!
          setFirestoreAlert(dynamicAlert);
        } else {
          setFirestoreAlert(null); // Risk cleared
        }
      } else {
        console.log("Target document does not exist.");
        setFirestoreAlert(null);
      }
    }, (error) => {
      console.error("Error listening to Firestore:", error);
    });

    // Cleanup subscription on component unmount
    return () => {
      console.log("Unsubscribing from Firestore.");
      unsubscribe();
    };
  }, []); // Empty dependency array means this runs once on mount

  // 請求權限 (地理位置 & 通知)
  useEffect(() => {
    const requestPermissions = async () => {
      try {
        // 請求位置權限
        console.log('檢查地理位置權限...');
        let permStatus = await Geolocation.checkPermissions();
        console.log('目前位置權限狀態:', permStatus.location);
        if (permStatus.location !== 'granted') {
          console.log('位置權限尚未授予，開始請求...');
          permStatus = await Geolocation.requestPermissions({ permissions: ['location'] });
          console.log('新的位置權限狀態:', permStatus.location);
        }
        setLocationPermission(permStatus.location);

        // 請求通知權限
        console.log('檢查通知權限...');
        let notifyPermStatus = await LocalNotifications.checkPermissions();
        console.log('目前通知權限狀態:', notifyPermStatus.display);
        if (notifyPermStatus.display !== 'granted') {
          console.log('通知權限尚未授予，開始請求...');
          notifyPermStatus = await LocalNotifications.requestPermissions();
          console.log('新的通知權限狀態:', notifyPermStatus.display);
        }

      } catch (error) {
        console.error('請求權限時發生錯誤:', error);
      }
    };

    requestPermissions();
  }, []);

  // 啟動/停止前景服務
  useEffect(() => {
    if (locationPermission !== 'granted') {
      console.log('尚未取得地理位置權限，無法啟動前景服務。');
      return;
    }

    const startService = async () => {
      try {
        console.log('正在啟動前景服務...');
        await TrafficAlertService.startForegroundService({
          apiUrl: '/locations.json', // TODO: Replace with actual backend API URL
          intervalSeconds: 10, // Check every 10 seconds
          notificationTitle: '高風險路口警示服務',
          notificationText: '正在背景監測高風險路口。',
        });
        console.log('前景服務已啟動。');
      } catch (error) {
        console.error('啟動前景服務時發生錯誤:', error);
      }
    };

    const stopService = async () => {
      try {
        console.log('正在停止前景服務...');
        await TrafficAlertService.stopForegroundService();
        console.log('前景服務已停止。');
      } catch (error) {
        console.error('停止前景服務時發生錯誤:', error);
      }
    };

    startService();

    return () => {
      stopService();
    };
  }, [locationPermission]);

  // 更新前景服務的震動/靜音設定
  useEffect(() => {
    if (locationPermission === 'granted') {
      TrafficAlertService.setVibrationEnabled({ enabled: isVibrationEnabled });
      TrafficAlertService.setMuteEnabled({ enabled: isMuted });
    }
  }, [isVibrationEnabled, isMuted, locationPermission]);


  // 當接收到警報時播放聲音 (UPDATED to use Firestore alert)
  useEffect(() => {
    if (firestoreAlert && !isMuted) {
      playAlert(firestoreAlert.risk_level);
    }
  }, [firestoreAlert, isMuted, playAlert]);

  return (
    <BrowserRouter>
      <div className="app">
        <div className="container">
          <Routes>
            <Route path="/" element={
              <HomePage
                isConnected={isConnected}
                alertData={firestoreAlert} // UPDATED to use Firestore alert
                stats={stats}
                serverUrl={serverUrl}
                setServerUrl={setServerUrl}
                connect={connect}
                disconnect={disconnect}
                testAlert={testAlert}
                volume={volume}
                isMuted={isMuted}
                setVolume={setVolume}
                toggleMute={toggleMute}
                isVibrationEnabled={isVibrationEnabled}
                toggleVibration={toggleVibration}
              />
            } />
            <Route path="/map" element={<MapPage />} />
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
