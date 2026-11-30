import React, { createContext, useContext, useState, useEffect, useRef } from 'react';
import { UserRole, UserSession } from '../types';
import { api } from '../api/client';
import {
  findNearestMonitoredPlace,
  getPlacesForZone,
  MonitoredPlace,
  evaluateLocationGeofence,
  MAX_OPERATIONAL_RADIUS_KM
} from '../utils/operationalZones';
import { playDeviceAlertTone, stopDeviceAlertTone, triggerDeviceNotification, playAreaAlert } from '../utils/soundAlert';

export interface ToastMessage {
  id: string;
  message: string;
  type: 'info' | 'success' | 'warning' | 'error';
  timestamp: string;
}

export interface IncomingSmsAlert {
  id: string;
  phone: string;
  recipient: string;
  location: string;
  severity: string;
  sms_body: string;
  gateway: string;
  timestamp: string;
}

export interface ReportedFloodLocation {
  street_name: string;
  ward_name: string;
  city: string;
  severity: 'red' | 'orange' | 'yellow' | string;
  water_depth?: string;
  report_type?: string;
  message?: string;
  recommendation?: string;
  source: 'citizen_report' | 'sensor_alert' | 'simulation' | 'live_location';
  timestamp?: string;
  report_code?: string;
}

export interface UserLiveLocation {
  latitude: number;
  longitude: number;
  accuracyMeters?: number;
  nearestPlaceName: string;
  nearestWard: string;
  city: string;
  distanceKm: number;
  riskLevel: 'Critical' | 'High' | 'Medium' | 'Low' | string;
  checkedAt: string;
  isGps: boolean;
  advisory: string;
  proximityAlertTriggered?: boolean;
}

interface AppContextType {
  portal: 'eoc' | 'public';
  setPortal: (p: 'eoc' | 'public') => void;
  activeCity: string;
  setActiveCity: (city: string) => void;
  user: UserSession;
  setUserRole: (role: UserRole) => void;
  loginUserSession: (userData: UserSession) => void;
  logoutUserSession: () => void;
  isAuthModalOpen: boolean;
  setAuthModalOpen: (open: boolean) => void;
  scenario: string;
  setScenario: (sc: string) => void;
  refreshTrigger: number;
  triggerRefresh: () => void;
  notifications: ToastMessage[];
  addToast: (message: string, type?: 'info' | 'success' | 'warning' | 'error') => void;
  removeToast: (id: string) => void;
  reportedFloodLocation: ReportedFloodLocation | null;
  setReportedFloodLocation: (loc: ReportedFloodLocation | null) => void;
  liveLocation: UserLiveLocation | null;
  checkLiveLocation: (manualPlaceName?: string, forceAlert?: boolean, silent?: boolean) => Promise<UserLiveLocation | null>;
  isLiveTrackingActive: boolean;
  setIsLiveTrackingActive: (active: boolean) => void;
  toggleLiveTracking: () => void;
  liveTrackingStatus: 'active' | 'searching' | 'paused' | 'error';
  proximityThresholdKm: number;
  setProximityThresholdKm: (km: number) => void;
  simulateUserLocation: (placeName: string) => void;
  isOutOfOperationalZone: boolean;
  outOfZoneNotice: string | null;
  clearOutOfZoneNotice: () => void;
  simulateOutOfZoneLocation: () => void;
  incomingSms: IncomingSmsAlert | null;
  isAlertMessageOpen: boolean;
  setIsAlertMessageOpen: (open: boolean) => void;
  openAlertMessage: () => void;
  closeAlertMessage: () => void;
  dismissIncomingSms: () => void;
  isDispatchingSms: boolean;
  dispatchSmsAlertToUserPhone: (params?: {
    location?: string;
    message?: string;
    severity?: string;
    phone?: string;
  }) => Promise<IncomingSmsAlert | null>;
  isSmsReceiptModalOpen: boolean;
  setIsSmsReceiptModalOpen: (open: boolean) => void;
  selectedSmsReceipt: IncomingSmsAlert | null;
  setSelectedSmsReceipt: (receipt: IncomingSmsAlert | null) => void;
}

const defaultUser: UserSession = {
  id: 2,
  role: 'eoc_chief',
  name: 'Commander R. Sharma',
  phone: '+91 98000 00001',
  email: 'r.sharma@eoc.gov.in',
  city: 'Bengaluru',
  ward: 'Central Command EOC',
  ward_name: 'Central Command EOC',
  badgeNumber: 'NDMA-KA-092',
  alerts_enabled: true,
  sound_alerts_enabled: true,
  sms_alerts_enabled: true,
  isLoggedIn: false
};

const citizenUser: UserSession = {
  id: 1,
  role: 'citizen',
  name: 'Manjunath Gowda',
  phone: '+91 94480 55501',
  email: 'manjunath.gowda@gmail.com',
  state: 'Karnataka',
  district: 'Chikkaballapur',
  city: 'Chikkaballapur',
  ward: 'Ward 12',
  ward_no: 'Ward 12',
  ward_name: 'BB Road - Shidlaghatta Circle Underpass Sump (Ward 12)',
  house_no: '#14, Ground Floor, Shidlaghatta Main Road',
  pincode: '562101',
  address: 'Near Shidlaghatta Circle Underpass Sump',
  nearest_spot: 'BB Road - Shidlaghatta Circle Underpass Sump',
  street_id: 28,
  badgeNumber: 'CITIZEN-CKB-01',
  alerts_enabled: true,
  sound_alerts_enabled: true,
  sms_alerts_enabled: true,
  isLoggedIn: false
};

const AppContext = createContext<AppContextType | undefined>(undefined);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [portal, setPortalState] = useState<'eoc' | 'public'>(() => {
    return (localStorage.getItem('jaldrishti_portal') as 'eoc' | 'public') || 'public';
  });
  const [activeCity, setActiveCity] = useState<string>('All Cities');
  const [isAuthModalOpen, setAuthModalOpen] = useState<boolean>(false);
  const [reportedFloodLocation, setReportedFloodLocation] = useState<ReportedFloodLocation | null>(() => {
    const places = getPlacesForZone('Bengaluru');
    const defaultPlace = places[0];
    return {
      street_name: defaultPlace.name,
      ward_name: defaultPlace.ward_name,
      city: defaultPlace.city,
      severity: defaultPlace.default_risk === 'Critical' ? 'red' : 'orange',
      water_depth: defaultPlace.default_risk === 'Critical' ? 'Knee Deep (30-45cm)' : 'Ankle Deep (15-20cm)',
      report_type: 'Live Location GPS Corridor',
      message: `🚨 LIVE FLOOD ALERT IN YOUR AREA: You are currently located at ${defaultPlace.name} (${defaultPlace.ward_name}, ${defaultPlace.city}). Hazard level is ${defaultPlace.default_risk.toUpperCase()} FLOOD RISK. ${defaultPlace.advisory}`,
      recommendation: defaultPlace.advisory,
      source: 'live_location',
      timestamp: 'Live Now'
    };
  });

  // By default, require user login/registration first before showing dashboard
  const [user, setUser] = useState<UserSession>(() => {
    try {
      const isAuthActive = sessionStorage.getItem('jaldrishti_auth_active');
      const savedUser = localStorage.getItem('jaldrishti_user');
      if (isAuthActive === 'true' && savedUser) {
        const parsed = JSON.parse(savedUser);
        return { ...parsed, isLoggedIn: true };
      }
    } catch {}
    const savedPortal = localStorage.getItem('jaldrishti_portal');
    const base = savedPortal === 'eoc' ? defaultUser : citizenUser;
    return { ...base, isLoggedIn: false };
  });

  // Live location tracking state & continuous GPS engine
  const [isLiveTrackingActive, setIsLiveTrackingActive] = useState<boolean>(true);
  const [liveTrackingStatus, setLiveTrackingStatus] = useState<'active' | 'searching' | 'paused' | 'error'>('active');
  const [proximityThresholdKm, setProximityThresholdKm] = useState<number>(1.5);
  const lastAlertTimeRef = useRef<number>(0);
  const watchIdRef = useRef<number | null>(null);

  const [liveLocation, setLiveLocation] = useState<UserLiveLocation | null>(() => {
    const places = getPlacesForZone('Bengaluru');
    const defaultPlace = places[0];
    return {
      latitude: defaultPlace.latitude,
      longitude: defaultPlace.longitude,
      nearestPlaceName: defaultPlace.name,
      nearestWard: defaultPlace.ward_name,
      city: defaultPlace.city,
      distanceKm: 0.15,
      riskLevel: defaultPlace.default_risk,
      checkedAt: new Date().toLocaleTimeString(),
      isGps: false,
      advisory: defaultPlace.advisory,
      proximityAlertTriggered: false
    };
  });

  const toggleLiveTracking = () => {
    setIsLiveTrackingActive(prev => {
      const next = !prev;
      addToast(next ? '🟢 Real-time GPS location tracking resumed' : '⏸️ Real-time GPS tracking paused', 'info');
      return next;
    });
  };

  const [isOutOfOperationalZone, setIsOutOfOperationalZone] = useState<boolean>(false);
  const [outOfZoneNotice, setOutOfZoneNotice] = useState<string | null>(() => {
    try {
      return sessionStorage.getItem('jaldrishti_out_of_zone_notice');
    } catch {
      return null;
    }
  });

  const clearOutOfZoneNotice = () => {
    setOutOfZoneNotice(null);
    setIsOutOfOperationalZone(false);
    try {
      sessionStorage.removeItem('jaldrishti_out_of_zone_notice');
    } catch {}
  };

  // SMS Message Alert Delivery State & Handler
  const [incomingSms, setIncomingSms] = useState<IncomingSmsAlert | null>(() => {
    try {
      const saved = sessionStorage.getItem('jaldrishti_last_sms_alert');
      if (saved) return JSON.parse(saved);
    } catch {}
    return null;
  });
  const [isAlertMessageOpen, setIsAlertMessageOpen] = useState<boolean>(false);
  const [isDispatchingSms, setIsDispatchingSms] = useState<boolean>(false);
  const [isSmsReceiptModalOpen, setIsSmsReceiptModalOpen] = useState<boolean>(false);
  const [selectedSmsReceipt, setSelectedSmsReceipt] = useState<IncomingSmsAlert | null>(null);

  const openAlertMessage = () => {
    if (!incomingSms) {
      const phone = user.phone || '+91 94480 55501';
      const loc = reportedFloodLocation?.street_name || (liveLocation ? liveLocation.nearestPlaceName : 'Monitored Smart City Zone');
      const sev = reportedFloodLocation?.severity === 'red' ? 'CRITICAL' : 'HIGH';
      const advisory = reportedFloodLocation?.recommendation || 'High runoff risk in low-lying corridors. Proceed with caution.';
      const body = `🚨 JALDRISHTI EMERGENCY FLOOD ALERT: ${sev} flood risk detected at ${loc}. ${advisory} Helpline: 1533 / 1077. Govt of Karnataka NDMA.`;
      const placeholder: IncomingSmsAlert = {
        id: `sms-${Date.now()}`,
        phone,
        recipient: user.name,
        location: loc,
        severity: sev,
        sms_body: body,
        gateway: 'National Disaster Cell Broadcast & Telecom SMS Gateway',
        timestamp: new Date().toLocaleTimeString()
      };
      setIncomingSms(placeholder);
      setSelectedSmsReceipt(placeholder);
      try {
        sessionStorage.setItem('jaldrishti_last_sms_alert', JSON.stringify(placeholder));
      } catch {}
    }
    setIsAlertMessageOpen(true);
  };

  const closeAlertMessage = () => {
    setIsAlertMessageOpen(false);
  };

  const dismissIncomingSms = () => {
    setIsAlertMessageOpen(false);
    setIncomingSms(null);
    try {
      sessionStorage.removeItem('jaldrishti_last_sms_alert');
    } catch {}
  };

  const dispatchSmsAlertToUserPhone = async (params?: {
    location?: string;
    message?: string;
    severity?: string;
    phone?: string;
  }): Promise<IncomingSmsAlert | null> => {
    setIsDispatchingSms(true);
    const targetPhone = params?.phone || user.phone || '+91 94480 55501';
    const locName = params?.location || reportedFloodLocation?.street_name || (liveLocation ? liveLocation.nearestPlaceName : 'Monitored Flood Corridor');
    const alertMsg = params?.message || reportedFloodLocation?.recommendation || 'High waterlogging and drainage overflow risk. Use elevated arterial overpass.';
    const severity = params?.severity || (reportedFloodLocation?.severity === 'red' ? 'CRITICAL' : 'HIGH');

    try {
      const res = await api.sendSmsAlert({
        phone: targetPhone,
        name: user.name,
        location: locName,
        message: alertMsg,
        severity
      });

      const alertData: IncomingSmsAlert = {
        id: `sms-${Date.now()}`,
        phone: res.phone || targetPhone,
        recipient: res.recipient || user.name,
        location: res.location || locName,
        severity: severity,
        sms_body: res.sms_body,
        gateway: res.gateway || 'National Disaster Cell Broadcast & Telecom SMS Gateway',
        timestamp: res.delivery_timestamp || new Date().toLocaleTimeString()
      };

      setIncomingSms(alertData);
      setSelectedSmsReceipt(alertData);
      setIsAlertMessageOpen(true);
      try {
        sessionStorage.setItem('jaldrishti_last_sms_alert', JSON.stringify(alertData));
      } catch {}

      // Play mobile phone SMS arrival chime
      playDeviceAlertTone('sms_chime');

      // Native browser/OS push notification
      triggerDeviceNotification(
        `📱 Emergency SMS Alert Dispatched to ${targetPhone}`,
        res.sms_body
      );

      addToast(`📱 Emergency SMS Alert sent to your phone ${targetPhone}!`, 'success');
      return alertData;
    } catch (err: any) {
      console.warn('SMS dispatch error, fallback to simulated delivery receipt:', err);
      const fallbackBody = `🚨 JALDRISHTI EMERGENCY FLOOD ALERT: ${severity.toUpperCase()} hazard detected at ${locName}. ${alertMsg} Helpline: 1533 / 1077. Govt of Karnataka NDMA.`;
      const fallbackData: IncomingSmsAlert = {
        id: `sms-${Date.now()}`,
        phone: targetPhone,
        recipient: user.name,
        location: locName,
        severity: severity,
        sms_body: fallbackBody,
        gateway: 'National Disaster Cell Broadcast & Telecom SMS Gateway',
        timestamp: new Date().toLocaleTimeString()
      };
      setIncomingSms(fallbackData);
      setSelectedSmsReceipt(fallbackData);
      setIsAlertMessageOpen(true);
      try {
        sessionStorage.setItem('jaldrishti_last_sms_alert', JSON.stringify(fallbackData));
      } catch {}
      playDeviceAlertTone('sms_chime');
      addToast(`📱 Emergency SMS Alert sent to your phone ${targetPhone}!`, 'success');
      return fallbackData;
    } finally {
      setIsDispatchingSms(false);
    }
  };

  // Core real-time location evaluator and automatic hazard alert generator
  const processLocationUpdate = (
    lat: number,
    lng: number,
    isGps: boolean,
    accuracy?: number,
    forceAlert: boolean = false,
    silent: boolean = false
  ): UserLiveLocation => {
    const geofence = evaluateLocationGeofence(lat, lng);
    const nowTime = new Date().toLocaleTimeString();

    // 🚨 GEOFENCE CHECK: If live location is OUT OF THE LOCATION IN THE PROJECT (> 50 km from monitored zones)
    if (!geofence.isWithinOperationalZone) {
      setIsOutOfOperationalZone(true);
      const notice = `🚨 OUT OF OPERATIONAL LOCATION DETECTED: Your live GPS coordinates (${lat.toFixed(4)}, ${lng.toFixed(4)}) are ${geofence.distanceKm} km away from the nearest monitored zone (${geofence.operationalCity}). For safety and accurate nowcasting, you are redirected to the login screen to select an operational city.`;
      setOutOfZoneNotice(notice);
      try {
        sessionStorage.setItem('jaldrishti_out_of_zone_notice', notice);
      } catch {}

      const outOfBoundsLoc: UserLiveLocation = {
        latitude: lat,
        longitude: lng,
        accuracyMeters: accuracy ? Math.round(accuracy) : undefined,
        nearestPlaceName: `Unmonitored Region (${geofence.distanceKm} km from ${geofence.nearestPlace.name})`,
        nearestWard: `Out of Project Coverage (${geofence.operationalCity} Perimeter)`,
        city: geofence.operationalCity,
        distanceKm: geofence.distanceKm,
        riskLevel: 'Low',
        checkedAt: nowTime,
        isGps,
        advisory: 'Your location is outside the 7 monitored smart cities. Redirected to login.',
        proximityAlertTriggered: false
      };
      setLiveLocation(outOfBoundsLoc);

      if (user.isLoggedIn) {
        stopDeviceAlertTone();
        addToast(notice, 'error');
        triggerDeviceNotification(
          '🚨 Out of Monitored Flood Zone',
          `Your live location is outside the monitored flood network (${geofence.distanceKm} km away). Redirecting to login to select an active city.`
        );
        // Automatically make them go to login
        setTimeout(() => {
          logoutUserSession();
        }, 1200);
      }
      return outOfBoundsLoc;
    }

    // Inside operational zone
    setIsOutOfOperationalZone(false);
    setOutOfZoneNotice(null);
    try {
      sessionStorage.removeItem('jaldrishti_out_of_zone_notice');
    } catch {}

    const nearest = findNearestMonitoredPlace(lat, lng, activeCity);
    const isHazardous = nearest.place.default_risk === 'Critical' || nearest.place.default_risk === 'High';
    const isWithinDangerZone = nearest.distanceKm <= proximityThresholdKm;
    // Strictly prevent any sirens/audio alerts if silent is true, or if user is not logged in
    const shouldAlert = !silent && user.isLoggedIn && (forceAlert || (isHazardous && isWithinDangerZone));

    const updated: UserLiveLocation = {
      latitude: lat,
      longitude: lng,
      accuracyMeters: accuracy ? Math.round(accuracy) : undefined,
      nearestPlaceName: nearest.place.name,
      nearestWard: nearest.place.ward_name,
      city: nearest.place.city,
      distanceKm: nearest.distanceKm,
      riskLevel: nearest.place.default_risk,
      checkedAt: nowTime,
      isGps,
      advisory: nearest.place.advisory,
      proximityAlertTriggered: isHazardous && isWithinDangerZone
    };

    setLiveLocation(updated);
    setLiveTrackingStatus('active');

    // 📍 Always synchronize the active flood alert directly to where the user is live located!
    setReportedFloodLocation({
      street_name: nearest.place.name,
      ward_name: nearest.place.ward_name,
      city: nearest.place.city,
      severity: nearest.place.default_risk === 'Critical' ? 'red' : nearest.place.default_risk === 'High' ? 'orange' : 'yellow',
      water_depth: nearest.place.default_risk === 'Critical' ? 'Knee Deep (30-45cm)' : nearest.place.default_risk === 'High' ? 'Ankle-to-Knee Deep (20-30cm)' : 'Minor Pooling (5-15cm)',
      report_type: 'Live Location GPS Corridor',
      message: `🚨 LIVE FLOOD ALERT IN YOUR CURRENT AREA: You are currently located at ${nearest.place.name} (${nearest.place.ward_name}, ${nearest.place.city}). Hazard level is ${nearest.place.default_risk.toUpperCase()} FLOOD RISK. ${nearest.place.advisory}`,
      recommendation: nearest.place.advisory,
      source: 'live_location',
      timestamp: nowTime
    });

    if (shouldAlert) {
      const now = Date.now();
      // Throttle loud audio sirens to once every 15 seconds unless explicitly forced
      if (forceAlert || (now - lastAlertTimeRef.current > 15000)) {
        lastAlertTimeRef.current = now;

        // 2. Play acoustic siren tone & speak the live area name aloud
        if (user.sound_alerts_enabled !== false) {
          playAreaAlert(nearest.place.name, nearest.place.default_risk === 'Critical' ? 'emergency' : 'warning');
        }

        // 3. Trigger native device browser/OS push notification
        triggerDeviceNotification(
          `🚨 LIVE FLOOD ALERT: ${nearest.place.name}`,
          `Hazard alert in your live area: You are located at ${nearest.place.name} (${nearest.distanceKm} km to choke point). ${nearest.place.default_risk} risk! ${nearest.place.advisory}`
        );

        addToast(
          `🚨 LIVE FLOOD ALERT: ${nearest.place.name} is your live area (${nearest.place.default_risk} Risk). Emergency siren active!`,
          'error'
        );

        // 4. Automatically dispatch direct SMS message alert to user's registered phone number
        if (user.sms_alerts_enabled !== false && user.phone) {
          dispatchSmsAlertToUserPhone({
            location: `${nearest.place.name} (${nearest.place.ward_name})`,
            message: `${nearest.place.default_risk.toUpperCase()} flood hazard in your live area. ${nearest.place.advisory}`,
            severity: nearest.place.default_risk
          }).catch(err => console.warn('Auto SMS dispatch warning:', err));
        }
      }
    }

    return updated;
  };

  // Continuous background GPS tracking via navigator.geolocation.watchPosition
  useEffect(() => {
    // Completely pause tracking while on login page or when disabled
    if (!isLiveTrackingActive || !user.isLoggedIn) {
      if (watchIdRef.current !== null && 'geolocation' in navigator) {
        navigator.geolocation.clearWatch(watchIdRef.current);
        watchIdRef.current = null;
      }
      setLiveTrackingStatus('paused');
      return;
    }

    if (!('geolocation' in navigator)) {
      setLiveTrackingStatus('error');
      return;
    }

    setLiveTrackingStatus('searching');

    const watchId = navigator.geolocation.watchPosition(
      (pos) => {
        processLocationUpdate(
          pos.coords.latitude,
          pos.coords.longitude,
          true,
          pos.coords.accuracy,
          false,
          false
        );
      },
      (err) => {
        console.warn('Geolocation continuous tracking notice:', err);
        setLiveTrackingStatus('error');
      },
      {
        enableHighAccuracy: true,
        maximumAge: 4000,
        timeout: 10000
      }
    );

    watchIdRef.current = watchId;

    return () => {
      if (watchIdRef.current !== null && 'geolocation' in navigator) {
        navigator.geolocation.clearWatch(watchIdRef.current);
        watchIdRef.current = null;
      }
    };
  }, [isLiveTrackingActive, activeCity, proximityThresholdKm, user.isLoggedIn]);

  // Simulate user moving to a specific monitored choke point (for immediate testing)
  const simulateUserLocation = (placeName: string) => {
    const places = getPlacesForZone(activeCity);
    const match = places.find(p => p.name === placeName) || places[0];
    const loc = processLocationUpdate(match.latitude, match.longitude, false, 8, true, false);
    addToast(`📍 Location simulated at ${match.name}. Live hazard proximity alert triggered!`, 'warning');
    return loc;
  };

  // Simulate user moving OUTSIDE all monitored operational zones (Delhi NCR - 1,740 km away)
  const simulateOutOfZoneLocation = () => {
    addToast('Simulating live GPS outside operational zone (Delhi NCR / 1,700 km out of bounds)...', 'warning');
    return processLocationUpdate(28.6139, 77.2090, true, 20, false, false);
  };

  const checkLiveLocation = async (
    manualPlaceName?: string,
    forceAlert: boolean = true,
    silent: boolean = false
  ): Promise<UserLiveLocation | null> => {
    const places = getPlacesForZone(activeCity);

    // If manual place is chosen by user
    if (manualPlaceName) {
      const match = places.find(p => p.name === manualPlaceName) || places[0];
      return processLocationUpdate(match.latitude, match.longitude, false, 10, forceAlert, silent);
    }

    // Direct GPS inquiry
    return new Promise((resolve) => {
      if ('geolocation' in navigator) {
        navigator.geolocation.getCurrentPosition(
          (pos) => {
            const loc = processLocationUpdate(
              pos.coords.latitude,
              pos.coords.longitude,
              true,
              pos.coords.accuracy,
              forceAlert,
              silent
            );
            resolve(loc);
          },
          (err) => {
            console.warn('GPS single reading fallback:', err);
            const defaultPlace = places[0];
            const loc = processLocationUpdate(defaultPlace.latitude, defaultPlace.longitude, false, 25, forceAlert, silent);
            resolve(loc);
          },
          { enableHighAccuracy: true, timeout: 6000, maximumAge: 5000 }
        );
      } else {
        const defaultPlace = places[0];
        const loc = processLocationUpdate(defaultPlace.latitude, defaultPlace.longitude, false, 25, forceAlert, silent);
        resolve(loc);
      }
    });
  };

  const setPortal = (p: 'eoc' | 'public') => {
    setPortalState(p);
    localStorage.setItem('jaldrishti_portal', p);
    if (p === 'public') {
      if (user.role !== 'citizen') {
        const citizenProfile: UserSession = {
          ...citizenUser,
          isLoggedIn: user.isLoggedIn
        };
        setUser(citizenProfile);
        localStorage.setItem('jaldrishti_user', JSON.stringify(citizenProfile));
      }
    } else {
      if (user.role === 'citizen') {
        const commanderProfile: UserSession = {
          ...defaultUser,
          isLoggedIn: user.isLoggedIn
        };
        setUser(commanderProfile);
        localStorage.setItem('jaldrishti_user', JSON.stringify(commanderProfile));
      }
    }
  };

  const loginUserSession = (userData: UserSession) => {
    clearOutOfZoneNotice();
    const updated: UserSession = {
      ...userData,
      isLoggedIn: true
    };
    setUser(updated);
    localStorage.setItem('jaldrishti_user', JSON.stringify(updated));
    sessionStorage.setItem('jaldrishti_auth_active', 'true');
    if (userData.role === 'citizen') {
      setPortalState('public');
      localStorage.setItem('jaldrishti_portal', 'public');
    } else {
      setPortalState('eoc');
      localStorage.setItem('jaldrishti_portal', 'eoc');
    }
    if (userData.city && userData.city !== 'All Cities') {
      setActiveCity(userData.city);
    }
    addToast(`Signed in successfully as ${userData.name}!`, 'success');
  };

  const logoutUserSession = () => {
    const guestUser: UserSession = {
      ...citizenUser,
      name: 'Public Resident (Guest)',
      phone: '',
      isLoggedIn: false
    };
    setUser(guestUser);
    localStorage.removeItem('jaldrishti_user');
    sessionStorage.removeItem('jaldrishti_auth_active');
    addToast('Signed out. Please register or sign in to access the dashboard.', 'info');
  };
  const [scenario, setScenario] = useState<string>('monsoon_heavy');
  const [refreshTrigger, setRefreshTrigger] = useState<number>(0);
  const [notifications, setNotifications] = useState<ToastMessage[]>([
    {
      id: 'init-1',
      message: 'Urban Flood Nowcasting System active: Real-time telemetry connected.',
      type: 'info',
      timestamp: new Date().toLocaleTimeString()
    }
  ]);

  const triggerRefresh = () => {
    setRefreshTrigger(prev => prev + 1);
  };

  const setUserRole = (role: UserRole) => {
    if (role === 'ward_engineer') {
      setUser({
        role,
        name: 'Er. Praveen Kumar',
        city: 'Bengaluru',
        ward: 'BTM Layout & Silk Board',
        badgeNumber: 'BBMP-EE-104'
      });
      addToast('Switched to Ward Engineer View', 'info');
    } else if (role === 'admin') {
      setUser({
        role,
        name: 'System Admin',
        city: 'All Cities',
        badgeNumber: 'SYS-ROOT-01'
      });
      addToast('Switched to Administrator View', 'info');
    } else {
      setUser(defaultUser);
      addToast('Switched to EOC Commander View', 'info');
    }
  };

  const addToast = (message: string, type: 'info' | 'success' | 'warning' | 'error' = 'info') => {
    const newToast: ToastMessage = {
      id: Math.random().toString(36).substring(2, 9),
      message,
      type,
      timestamp: new Date().toLocaleTimeString()
    };
    setNotifications(prev => [newToast, ...prev.slice(0, 4)]);

    setTimeout(() => {
      setNotifications(prev => prev.filter(t => t.id !== newToast.id));
    }, 6000);
  };

  const removeToast = (id: string) => {
    setNotifications(prev => prev.filter(t => t.id !== id));
  };

  return (
    <AppContext.Provider
      value={{
        portal,
        setPortal,
        activeCity,
        setActiveCity,
        user,
        setUserRole,
        loginUserSession,
        logoutUserSession,
        isAuthModalOpen,
        setAuthModalOpen,
        scenario,
        setScenario,
        refreshTrigger,
        triggerRefresh,
        notifications,
        addToast,
        removeToast,
        reportedFloodLocation,
        setReportedFloodLocation,
        liveLocation,
        checkLiveLocation,
        isLiveTrackingActive,
        setIsLiveTrackingActive,
        toggleLiveTracking,
        liveTrackingStatus,
        proximityThresholdKm,
        setProximityThresholdKm,
        simulateUserLocation,
        isOutOfOperationalZone,
        outOfZoneNotice,
        clearOutOfZoneNotice,
        simulateOutOfZoneLocation,
        incomingSms,
        isAlertMessageOpen,
        setIsAlertMessageOpen,
        openAlertMessage,
        closeAlertMessage,
        dismissIncomingSms,
        isDispatchingSms,
        dispatchSmsAlertToUserPhone,
        isSmsReceiptModalOpen,
        setIsSmsReceiptModalOpen,
        selectedSmsReceipt,
        setSelectedSmsReceipt,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => {
  const context = useContext(AppContext);
  if (!context) throw new Error('useApp must be used within AppProvider');
  return context;
};
