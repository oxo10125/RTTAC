import React from 'react';
import Header from '../components/Header';
import AlertPanel from '../components/AlertPanel';
import ControlPanel from '../components/ControlPanel';
import StatsPanel from '../components/StatsPanel';
// LogPanel will be moved to SettingsPage

function HomePage({
  isConnected,
  alertData,
  stats,
  serverUrl,
  setServerUrl,
  connect,
  disconnect,
  testAlert,
  volume,
  isMuted,
  setVolume,
  toggleMute,
  isVibrationEnabled, // New prop for vibration control
  toggleVibration,    // New prop for vibration control
}) {
  return (
    <div className="home-page">
      <Header isConnected={isConnected} />
      <main className="main-content">
        <div className="alert-section">
          <AlertPanel alertData={alertData} />
        </div>
        
        <div className="side-panels">
          <ControlPanel
            isConnected={isConnected}
            serverUrl={serverUrl}
            volume={volume}
            isMuted={isMuted}
            onConnect={connect}
            onDisconnect={disconnect}
            onTestAlert={testAlert}
            onServerUrlChange={setServerUrl}
            onVolumeChange={setVolume}
            onToggleMute={toggleMute}
            // Pass vibration control props to ControlPanel
            isVibrationEnabled={isVibrationEnabled}
            onToggleVibration={toggleVibration}
          />
          
          <StatsPanel stats={stats} />
        </div>
        
        {/* LogPanel is moved to SettingsPage */}
      </main>
    </div>
  );
}

export default HomePage;
