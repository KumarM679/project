import React, { useState, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import { api, getBackendBaseUrl } from '../api/client';
import { BackendModal } from '../components/BackendModal';
import { setMuteAllAudio, stopDeviceAlertTone } from '../utils/soundAlert';
import {
  OPERATIONAL_ZONES,
  getPlacesForZone,
  findNearestMonitoredPlace,
  ZONE_LOCATION_METADATA,
  INDIAN_STATES,
  evaluateLocationGeofence
} from '../utils/operationalZones';
import {
  User,
  Smartphone,
  Volume2,
  BellRing,
  MapPin,
  Building2,
  Radio,
  ArrowRight,
  Phone,
  Mail,
  ArrowLeft,
  Crosshair,
  Loader2,
  Lock,
  Eye,
  EyeOff,
  Home,
  KeyRound,
  ShieldCheck,
  Server,
  AlertOctagon,
  CheckCircle2
} from 'lucide-react';

interface LoginPageProps {
  onSuccess: () => void;
  onBack: () => void;
}

export const LoginPage: React.FC<LoginPageProps> = ({ onSuccess, onBack }) => {
  const { user, loginUserSession, addToast, checkLiveLocation, outOfZoneNotice, clearOutOfZoneNotice } = useApp();

  // Mode: 'signin' (Log In) vs 'signup' (Register with full location)
  const [authMode, setAuthMode] = useState<'signin' | 'signup'>('signin');

  // Sign In State (Mobile Number or Email + Password)
  const [loginIdentifier, setLoginIdentifier] = useState(user.isLoggedIn ? (user.phone || user.email || '') : '');
  const [loginPassword, setLoginPassword] = useState('');
  const [showLoginPassword, setShowLoginPassword] = useState(false);
  const [signupRedirectNotice, setSignupRedirectNotice] = useState('');

  // Existing user detected hint
  const [existingUserHint, setExistingUserHint] = useState<any>(null);
  const [isLookingUp, setIsLookingUp] = useState(false);

  // Real-time lookup for existing user details by phone or identifier
  const handleLookupIdentifier = async (ident: string) => {
    const clean = ident.trim();
    if (clean.length < 5) {
      setExistingUserHint(null);
      return;
    }
    setIsLookingUp(true);
    try {
      const res = await api.lookupUser(clean);
      if (res.found && res.user) {
        setExistingUserHint(res.user);
        // If in signup mode and user found, auto-fill address details!
        if (authMode === 'signup') {
          if (res.user.name && (!name || name === 'Public Resident / Commuter')) setName(res.user.name);
          if (res.user.city) setCity(res.user.city);
          if (res.user.ward_name) setWardName(res.user.ward_name);
          if (res.user.house_no && !houseNo) setHouseNo(res.user.house_no);
          if (res.user.pincode && !pincode) setPincode(res.user.pincode);
          if (res.user.address && !address) setAddress(res.user.address);
        }
      } else {
        setExistingUserHint(null);
      }
    } catch {
      setExistingUserHint(null);
    } finally {
      setIsLookingUp(false);
    }
  };

  // Sign Up / Registration State
  const [name, setName] = useState(
    user.isLoggedIn && user.name !== 'Public Resident / Commuter' && user.name !== 'Public Resident (Guest)' ? user.name : ''
  );
  const [phone, setPhone] = useState(user.isLoggedIn ? (user.phone || '') : '');
  const [email, setEmail] = useState(user.isLoggedIn ? (user.email || '') : '');
  const [password, setPassword] = useState('');
  const [showSignupPassword, setShowSignupPassword] = useState(false);

  // Detailed Location State
  const [city, setCity] = useState(user.city || 'Chikkaballapur');
  const [state, setState] = useState(user.state || 'Karnataka');
  const [district, setDistrict] = useState(user.district || 'Chikkaballapur');
  const [wardNo, setWardNo] = useState(user.ward_no || 'Ward 12');
  const [wardName, setWardName] = useState(user.ward_name || 'BB Road - Shidlaghatta Circle Underpass Sump');
  const [houseNo, setHouseNo] = useState(user.house_no || '');
  const [pincode, setPincode] = useState(user.pincode || '562101');
  const [address, setAddress] = useState(user.address || '');

  // Alert preferences
  const [soundAlerts, setSoundAlerts] = useState(true);
  const [pushAlerts, setPushAlerts] = useState(true);
  const [smsAlerts, setSmsAlerts] = useState(true);

  const [isLoading, setIsLoading] = useState(false);
  const [isLocating, setIsLocating] = useState(false);
  const [isBackendModalOpen, setIsBackendModalOpen] = useState(false);
  const [backendOnline, setBackendOnline] = useState<boolean>(false);

  // Check real Python backend connectivity (works cleanly on localhost, tunnel, and GitHub Pages)
  useEffect(() => {
    let active = true;
    const base = getBackendBaseUrl();
    const healthUrl = `${base}/api/health`;
    fetch(healthUrl)
      .then(async (res) => {
        if (!res.ok) return false;
        const ct = res.headers.get('content-type') || '';
        if (!ct.includes('application/json')) return false;
        const data = await res.json();
        return data?.status === 'healthy';
      })
      .then((ok) => {
        if (active) setBackendOnline(ok);
      })
      .catch(() => {
        if (active) setBackendOnline(false);
      });
    return () => {
      active = false;
    };
  }, [isBackendModalOpen]);

  // Strictly mute and silence all audio while on the login page
  useEffect(() => {
    setMuteAllAudio(true);
    stopDeviceAlertTone();
    return () => {
      setMuteAllAudio(false);
    };
  }, []);

  // Auto-sync location metadata when City / Operational Zone changes
  useEffect(() => {
    const meta = ZONE_LOCATION_METADATA[city];
    if (meta) {
      setState(meta.state);
      setDistrict(meta.district);
      setPincode(meta.defaultPincode);
      setWardNo(meta.defaultWardNo);
    }
    const places = getPlacesForZone(city);
    if (!places.some((p) => p.name === wardName)) {
      setWardName(places[0]?.name || '');
    }
  }, [city]);

  // Real-time GPS location detector with geofencing validation
  const handleDetectLiveLocation = () => {
    if (!('geolocation' in navigator)) {
      addToast('Geolocation is not supported by your browser', 'warning');
      return;
    }
    setIsLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setIsLocating(false);
        const geofence = evaluateLocationGeofence(pos.coords.latitude, pos.coords.longitude);

        if (!geofence.isWithinOperationalZone) {
          addToast(
            `⚠️ Live GPS is outside monitored flood network (${geofence.distanceKm} km from nearest zone: ${geofence.operationalCity}). Please select a monitored city from the list below.`,
            'warning'
          );
          return;
        }

        const nearest = findNearestMonitoredPlace(pos.coords.latitude, pos.coords.longitude);
        setCity(nearest.place.city);
        setWardName(nearest.place.name);
        const meta = ZONE_LOCATION_METADATA[nearest.place.city];
        if (meta) {
          setState(meta.state);
          setDistrict(meta.district);
          setPincode(meta.defaultPincode);
          setWardNo(meta.defaultWardNo);
        }
        addToast(
          `📍 In-Zone Location Verified: ${nearest.place.name} in ${nearest.place.city}, ${meta?.district || ''} (${nearest.distanceKm} km away)`,
          'success'
        );
      },
      (err) => {
        setIsLocating(false);
        console.warn('Geolocation error:', err);
        const defaultPlace = getPlacesForZone(city)[0];
        setWardName(defaultPlace.name);
        addToast(`📍 Defaulted to ${defaultPlace.name} in ${city}`, 'info');
      },
      { enableHighAccuracy: true, timeout: 6000, maximumAge: 10000 }
    );
  };

  // Sign In / Log In Handler (Requires Registered Phone/Email + Password; Redirects unregistered users to Sign Up)
  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanIdent = loginIdentifier.trim();
    const cleanPassword = loginPassword.trim();

    if (!cleanIdent) {
      addToast('Please enter your Registered Mobile Number or Email Address', 'error');
      return;
    }

    const isEmail = cleanIdent.includes('@');
    if (isEmail) {
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanIdent)) {
        addToast('Please enter a valid Email Address', 'error');
        return;
      }
    } else if (cleanIdent.replace(/\D/g, '').length < 8) {
      addToast('Please enter a valid Mobile Number (at least 8 digits) or Email Address', 'error');
      return;
    }

    if (!cleanPassword) {
      addToast('Please enter your Password to sign in', 'error');
      return;
    }

    setIsLoading(true);
    try {
      const res = await api.loginUser({
        identifier: cleanIdent,
        phone: isEmail ? undefined : cleanIdent,
        email: isEmail ? cleanIdent : undefined,
        password: cleanPassword
      });

      setSignupRedirectNotice('');
      loginUserSession(res.user);

      // Silently initialize live location coordinates without blasting alarm or sound
      const targetSpot = res.user.nearest_spot || res.user.ward_name || res.user.ward || 'BB Road - Shidlaghatta Circle Underpass Sump';
      await checkLiveLocation(targetSpot, false, true);

      setMuteAllAudio(false);

      addToast(
        `🔔 Existing Account Verified! Welcome back, ${res.user.name}. Loaded saved location: ${res.user.house_no ? res.user.house_no + ', ' : ''}${res.user.ward_name || res.user.ward}, ${res.user.city} (${res.user.pincode || ''}).`,
        'success'
      );
      onSuccess();
    } catch (err: any) {
      if (err?.requires_signup || err?.status === 404) {
        // Strict rule: User did NOT sign up yet -> do NOT accept direct Sign In, send user to Sign Up page!
        if (isEmail) {
          setEmail(cleanIdent);
        } else {
          setPhone(cleanIdent);
        }
        if (cleanPassword) {
          setPassword(cleanPassword);
        }
        setSignupRedirectNotice(
          `No registered account found for "${cleanIdent}". Direct sign-in is not permitted — please complete Sign Up first.`
        );
        setAuthMode('signup');
        addToast('⚠️ Account not found! Direct sign-in blocked — redirecting you to the Sign Up page.', 'warning');
      } else {
        addToast(err.message || 'Sign in failed. Please check your phone/email and password.', 'error');
      }
    } finally {
      setIsLoading(false);
    }
  };

  // Sign Up / Registration Handler (Phone Number or Email + Password + Location Details)
  const handleSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanPhone = phone.trim();
    const cleanEmail = email.trim();
    const cleanPassword = password.trim();
    const hasValidPhone = cleanPhone.replace(/\D/g, '').length >= 8;
    const hasValidEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail);

    if (!hasValidPhone && !hasValidEmail) {
      addToast('Please enter a valid Mobile Phone Number or Email Address', 'error');
      return;
    }
    if (cleanPhone && !hasValidPhone) {
      addToast('Please enter a valid 10-digit mobile phone number', 'error');
      return;
    }
    if (cleanEmail && !hasValidEmail) {
      addToast('Please enter a valid email address', 'error');
      return;
    }
    if (!cleanPassword || cleanPassword.length < 4) {
      addToast('Please create a Password (minimum 4 characters)', 'error');
      return;
    }

    const resolvedName =
      name.trim() ||
      (hasValidPhone ? `Resident (${cleanPhone.replace(/\D/g, '').slice(-4)})` : cleanEmail.split('@')[0]);

    setIsLoading(true);
    try {
      const places = getPlacesForZone(city);
      const matchedPlace = places.find((p) => p.name === wardName) || places[0];

      const res = await api.registerUser({
        name: resolvedName,
        phone: cleanPhone,
        email: cleanEmail,
        password: cleanPassword,
        role: 'citizen',
        state: state.trim() || 'Karnataka',
        district: district.trim() || city,
        city: city.trim(),
        ward_no: wardNo.trim() || 'Ward 12',
        ward_name: `${matchedPlace.name} (${wardNo || matchedPlace.ward_name})`,
        house_no: houseNo.trim(),
        pincode: pincode.trim(),
        address: address.trim(),
        nearest_spot: matchedPlace.name,
        street_id: matchedPlace.id,
        alerts_enabled: true,
        sound_alerts_enabled: soundAlerts,
        sms_alerts_enabled: smsAlerts
      });

      setSignupRedirectNotice('');
      loginUserSession(res.user);

      // Silently arm live location without triggering sirens on registration
      await checkLiveLocation(matchedPlace.name, false, true);

      setMuteAllAudio(false);
      if (res.is_existing_user) {
        addToast(
          `ℹ️ Existing Profile Found! Contact already registered to ${res.user.name}. Loaded your saved address in ${city} (${pincode}).`,
          'info'
        );
      } else {
        addToast(
          `Account created & registered successfully! Alert telemetry active for ${houseNo ? houseNo + ', ' : ''}${city} (${pincode}).`,
          'success'
        );
      }
      onSuccess();
    } catch (err: any) {
      addToast(err.message || 'Registration failed', 'error');
    } finally {
      setIsLoading(false);
    }
  };

  const currentZoneMeta = ZONE_LOCATION_METADATA[city] || ZONE_LOCATION_METADATA['Chikkaballapur'];

  return (
    <div className="min-h-full py-8 px-4 flex items-center justify-center font-sans">
      <div className="bg-white rounded-3xl max-w-2xl w-full shadow-2xl border border-slate-200 overflow-hidden transition-all">
        {/* Top Header Banner */}
        <div className="bg-gradient-to-r from-slate-950 via-slate-900 to-blue-950 text-white p-6 relative">
          <div className="flex items-center justify-between mb-3">
            <span className="text-[11px] font-bold text-amber-300 uppercase tracking-wider bg-amber-400/15 border border-amber-400/30 px-3 py-1 rounded-full flex items-center gap-1.5 shadow-xs">
              <Radio className="w-3.5 h-3.5 text-amber-400 animate-ping" />
              Public Citizen Emergency Flood Alert System
            </span>
            {user.isLoggedIn && (
              <button
                onClick={onBack}
                className="text-xs text-slate-300 hover:text-teal-300 transition-colors font-bold underline flex items-center gap-1 cursor-pointer"
                title="Back to Dashboard"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Back to Dashboard</span>
              </button>
            )}
          </div>

          <div className="flex items-center gap-4 mb-3">
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-teal-500 to-teal-300 flex items-center justify-center text-slate-950 font-black text-2xl shadow-xl flex-shrink-0">
              जल
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="font-extrabold text-2xl tracking-tight text-white">JalDrishti Civic Portal</h1>
                <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-blue-500/25 text-blue-300 border border-blue-400/30">
                  Citizen Edition
                </span>
              </div>
              <p className="text-xs text-slate-300 mt-1 leading-relaxed">
                Connect your device to receive real-time audible flood sirens, waterlogging depth nowcasts & localized detour alerts.
              </p>
            </div>
          </div>

          {/* Mode Switcher Tabs (Sign In vs Sign Up) */}
          <div className="mt-4 pt-3 border-t border-slate-800/80 flex items-center gap-2 bg-slate-900/60 p-1.5 rounded-2xl">
            <button
              type="button"
              onClick={() => setAuthMode('signin')}
              className={`flex-1 py-2.5 px-4 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 cursor-pointer ${
                authMode === 'signin'
                  ? 'bg-blue-600 text-white shadow-md font-extrabold'
                  : 'text-slate-400 hover:text-white hover:bg-slate-800/50'
              }`}
            >
              <KeyRound className="w-4 h-4" />
              <span>Sign In (Existing Resident)</span>
            </button>
            <button
              type="button"
              onClick={() => setAuthMode('signup')}
              className={`flex-1 py-2.5 px-4 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 cursor-pointer ${
                authMode === 'signup'
                  ? 'bg-blue-600 text-white shadow-md font-extrabold'
                  : 'text-slate-400 hover:text-white hover:bg-slate-800/50'
              }`}
            >
              <Home className="w-4 h-4" />
              <span>Sign Up (Full Location Register)</span>
            </button>
          </div>
        </div>

        {/* Out of Monitored Location Boundary Alert */}
        {outOfZoneNotice && (
          <div className="m-6 mb-0 p-4 rounded-2xl bg-rose-50 border-2 border-rose-300 text-rose-900 shadow-sm flex items-start gap-3 animate-in fade-in">
            <AlertOctagon className="w-5 h-5 text-rose-600 flex-shrink-0 mt-0.5 animate-pulse" />
            <div className="flex-1">
              <div className="flex items-center justify-between">
                <h4 className="font-extrabold text-xs uppercase tracking-wider text-rose-800">
                  🚨 Out of Operational Location Detected
                </h4>
                <button
                  type="button"
                  onClick={clearOutOfZoneNotice}
                  className="text-xs text-rose-500 hover:text-rose-800 font-bold"
                >
                  ✕ Dismiss
                </button>
              </div>
              <p className="text-xs font-semibold text-rose-700 mt-1 leading-normal">
                {outOfZoneNotice}
              </p>
            </div>
          </div>
        )}

        {/* ========================================================================= */}
        {/* VIEW 1: SIGN IN (LOG IN) PAGE                                             */}
        {/* ========================================================================= */}
        {authMode === 'signin' && (
          <form onSubmit={handleSignIn} className="p-6 space-y-4">
            <div className="p-3.5 rounded-xl bg-blue-50 border border-blue-200 text-xs text-blue-950 flex items-start gap-2.5 shadow-2xs">
              <ShieldCheck className="w-4 h-4 text-blue-600 flex-shrink-0 mt-0.5" />
              <div className="leading-relaxed">
                <strong>Registered User Sign In:</strong> Enter your registered <strong>Mobile Number or Email</strong> and <strong>Password</strong>. New users must complete Sign Up first before signing in.
              </div>
            </div>

            <div className="space-y-3.5">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1 flex items-center justify-between">
                  <span className="flex items-center gap-1.5">
                    <Phone className="w-3.5 h-3.5 text-blue-600" />
                    Mobile Number or Email <span className="text-rose-500">*</span>
                  </span>
                  {isLookingUp && <span className="text-[10px] text-blue-600 font-medium">Checking account...</span>}
                </label>
                <div className="relative">
                  <input
                    type="text"
                    required
                    value={loginIdentifier}
                    onChange={(e) => {
                      setLoginIdentifier(e.target.value);
                      handleLookupIdentifier(e.target.value);
                    }}
                    placeholder="e.g. +91 98765 43210 or citizen@example.com"
                    className="w-full text-xs px-3.5 py-2.5 rounded-xl border border-slate-300 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 font-semibold text-slate-900 bg-white"
                  />
                </div>

                {/* Real-time Existing Account Alert Hint */}
                {existingUserHint && (
                  <div className="mt-2.5 p-3 rounded-xl bg-teal-50 border-2 border-teal-400 text-teal-950 text-xs shadow-xs animate-in fade-in duration-300">
                    <div className="flex items-center justify-between mb-1">
                      <span className="font-extrabold flex items-center gap-1.5 text-teal-900">
                        <CheckCircle2 className="w-4 h-4 text-teal-600" />
                        Existing Registration Verified!
                      </span>
                      <span className="text-[10px] uppercase font-bold bg-teal-200 text-teal-800 px-2 py-0.5 rounded-full">
                        {existingUserHint.role === 'citizen' ? 'Verified Citizen' : 'Officer'}
                      </span>
                    </div>
                    <p className="text-xs text-teal-800 leading-snug">
                      Welcome back, <strong>{existingUserHint.name}</strong>! Enter your password below to sign in to{' '}
                      <strong>
                        {existingUserHint.house_no ? existingUserHint.house_no + ', ' : ''}
                        {existingUserHint.ward_name || existingUserHint.ward}, {existingUserHint.city} ({existingUserHint.pincode || ''})
                      </strong>.
                    </p>
                  </div>
                )}
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1 flex items-center gap-1.5">
                  <Lock className="w-3.5 h-3.5 text-blue-600" />
                  Password <span className="text-rose-500">*</span>
                </label>
                <div className="relative">
                  <input
                    type={showLoginPassword ? 'text' : 'password'}
                    required
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    placeholder="Enter your account password"
                    className="w-full text-xs px-3.5 py-2.5 pr-10 rounded-xl border border-slate-300 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 font-semibold text-slate-900 bg-white"
                  />
                  <button
                    type="button"
                    onClick={() => setShowLoginPassword(!showLoginPassword)}
                    className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-600 cursor-pointer"
                    title={showLoginPassword ? 'Hide password' : 'Show password'}
                  >
                    {showLoginPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>
            </div>

            {/* Submit Action */}
            <div className="pt-3 space-y-3">
              <button
                type="submit"
                disabled={isLoading}
                className="w-full py-3.5 px-4 rounded-xl text-xs font-black bg-blue-600 hover:bg-blue-700 text-white shadow-lg hover:shadow-xl transition-all flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer"
              >
                <span>{isLoading ? 'Authenticating Device...' : 'Sign In & Access Live Sirens'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>

              <div className="text-center">
                <button
                  type="button"
                  onClick={() => {
                    setSignupRedirectNotice('');
                    setAuthMode('signup');
                  }}
                  className="text-xs font-bold text-blue-600 hover:text-blue-800 hover:underline cursor-pointer"
                >
                  New Resident in this City? Sign Up here first →
                </button>
              </div>
            </div>
          </form>
        )}

        {/* ========================================================================= */}
        {/* VIEW 2: SIGN UP (CREATE ACCOUNT WITH FULL LOCATION DETAILS)               */}
        {/* ========================================================================= */}
        {authMode === 'signup' && (
          <form onSubmit={handleSignUp} className="p-6 space-y-4">
            {signupRedirectNotice && (
              <div className="p-3.5 rounded-xl bg-amber-50 border-2 border-amber-400 text-amber-950 text-xs flex items-start gap-2.5 shadow-sm">
                <AlertOctagon className="w-4 h-4 text-amber-600 flex-shrink-0 mt-0.5" />
                <div className="flex-1">
                  <strong className="block text-amber-900">Sign Up Required Before Sign In</strong>
                  <p className="text-amber-800 mt-0.5">{signupRedirectNotice}</p>
                </div>
              </div>
            )}

            <div className="p-3.5 rounded-xl bg-blue-50 border border-blue-200 text-xs text-blue-950 flex items-start gap-2.5 shadow-2xs">
              <Radio className="w-4 h-4 text-blue-600 flex-shrink-0 mt-0.5 animate-pulse" />
              <div className="leading-relaxed">
                <strong>Create Resident Account:</strong> Register with your Mobile Number or Email, set a Password, and verify your residence location for live flood alerts.
              </div>
            </div>

            {/* Personal Details */}
            <div className="border border-slate-200 rounded-2xl p-4 bg-slate-50/50 space-y-3">
              <div className="flex items-center justify-between flex-wrap gap-1">
                <span className="text-[11px] font-black text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
                  <User className="w-3.5 h-3.5 text-blue-600" />
                  1. Sign Up Credentials (Mobile / Email & Password)
                </span>
                <span className="text-[10px] font-semibold text-blue-700 bg-blue-50 px-2 py-0.5 rounded-full border border-blue-200">
                  Phone or Email + Password
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1 flex items-center justify-between">
                    <span className="flex items-center gap-1">
                      <Phone className="w-3.5 h-3.5 text-blue-600" />
                      Mobile Phone Number
                    </span>
                    {isLookingUp && <span className="text-[10px] text-blue-600 font-medium">Checking...</span>}
                  </label>
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => {
                      setPhone(e.target.value);
                      handleLookupIdentifier(e.target.value);
                    }}
                    placeholder="+91 98765 43210"
                    className="w-full text-xs px-3 py-2 rounded-lg border border-slate-300 focus:outline-none focus:border-blue-500 font-semibold text-slate-900 bg-white"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1 flex items-center gap-1">
                    <Mail className="w-3.5 h-3.5 text-blue-600" />
                    Email Address
                  </label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      handleLookupIdentifier(e.target.value);
                    }}
                    placeholder="resident@example.com"
                    className="w-full text-xs px-3 py-2 rounded-lg border border-slate-300 focus:outline-none focus:border-blue-500 font-medium text-slate-900 bg-white"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1 flex items-center gap-1">
                    <Lock className="w-3.5 h-3.5 text-blue-600" />
                    Create Password <span className="text-rose-500">*</span>
                  </label>
                  <div className="relative">
                    <input
                      type={showSignupPassword ? 'text' : 'password'}
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Set password (min 4 chars)"
                      className="w-full text-xs px-3 py-2 pr-9 rounded-lg border border-slate-300 focus:outline-none focus:border-blue-500 font-semibold text-slate-900 bg-white"
                    />
                    <button
                      type="button"
                      onClick={() => setShowSignupPassword(!showSignupPassword)}
                      className="absolute right-2.5 top-2 text-slate-400 hover:text-slate-600 cursor-pointer"
                    >
                      {showSignupPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Full Name (Optional)
                  </label>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Manjunath Gowda"
                    className="w-full text-xs px-3 py-2 rounded-lg border border-slate-300 focus:outline-none focus:border-blue-500 font-semibold text-slate-900 bg-white"
                  />
                </div>
              </div>

              {existingUserHint && (
                <div className="p-2.5 rounded-lg bg-teal-50 border border-teal-300 text-teal-900 text-xs">
                  <span className="font-bold text-teal-800 flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5 text-teal-600" />
                    Existing resident account found for {existingUserHint.name}!
                  </span>
                  <p className="text-[11px] text-teal-700 mt-0.5">
                    We prefilled your saved address in {existingUserHint.city}. Submitting will update/arm your alerts.
                  </p>
                </div>
              )}
            </div>

            {/* Comprehensive Location Details */}
            <div className="border border-blue-200 rounded-2xl p-4 bg-blue-50/30 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-black text-blue-950 uppercase tracking-wider flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-rose-600" />
                  2. Full Residential Location Details (District, State, City, House No, PIN Code, Ward)
                </span>
                <button
                  type="button"
                  onClick={handleDetectLiveLocation}
                  disabled={isLocating}
                  className="text-[11px] font-bold text-blue-700 hover:text-blue-900 flex items-center gap-1 bg-white px-2.5 py-1 rounded-lg border border-blue-300 shadow-2xs transition-all cursor-pointer"
                  title="Detect GPS location"
                >
                  {isLocating ? (
                    <>
                      <Loader2 className="w-3 h-3 animate-spin text-blue-600" />
                      <span>Detecting GPS...</span>
                    </>
                  ) : (
                    <>
                      <Crosshair className="w-3 h-3 text-blue-600" />
                      <span>📍 Auto-Fill via GPS</span>
                    </>
                  )}
                </button>
              </div>

              {/* State & District Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    State <span className="text-rose-500">*</span>
                  </label>
                  <select
                    value={state}
                    onChange={(e) => setState(e.target.value)}
                    className="w-full text-xs px-3 py-2 rounded-lg border border-slate-300 focus:outline-none focus:border-blue-500 font-semibold bg-white text-slate-900"
                  >
                    {INDIAN_STATES.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    District <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={district}
                    onChange={(e) => setDistrict(e.target.value)}
                    placeholder="e.g. Chikkaballapur or Bengaluru Urban"
                    className="w-full text-xs px-3 py-2 rounded-lg border border-slate-300 focus:outline-none focus:border-blue-500 font-semibold text-slate-900 bg-white"
                  />
                </div>
              </div>

              {/* City & PIN Code Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1 flex items-center gap-1">
                    <Building2 className="w-3.5 h-3.5 text-blue-600" />
                    City / Operational Zone <span className="text-rose-500">*</span>
                  </label>
                  <select
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    className="w-full text-xs px-3 py-2 rounded-lg border border-slate-300 focus:outline-none focus:border-blue-500 font-bold bg-white text-slate-900"
                  >
                    {OPERATIONAL_ZONES.map((zone) => (
                      <option key={zone} value={zone}>
                        {zone} (Operational Zone)
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    PIN Code (Postal Code) <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={pincode}
                    onChange={(e) => setPincode(e.target.value)}
                    placeholder="e.g. 562101 or 560068"
                    className="w-full text-xs px-3 py-2 rounded-lg border border-slate-300 focus:outline-none focus:border-blue-500 font-semibold text-slate-900 bg-white"
                  />
                </div>
              </div>

              {/* Ward No & House No Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Ward No / Division <span className="text-rose-500">*</span>
                  </label>
                  <div className="flex gap-2">
                    <select
                      value={wardNo}
                      onChange={(e) => setWardNo(e.target.value)}
                      className="w-full text-xs px-3 py-2 rounded-lg border border-slate-300 focus:outline-none focus:border-blue-500 font-semibold bg-white text-slate-900"
                    >
                      {currentZoneMeta.wards.map((w) => (
                        <option key={w.wardNo} value={w.wardNo}>
                          {w.wardNo} - {w.wardName}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1 flex items-center gap-1">
                    <Home className="w-3.5 h-3.5 text-blue-600" />
                    House No / Door No / Flat (Optional)
                  </label>
                  <input
                    type="text"
                    value={houseNo}
                    onChange={(e) => setHouseNo(e.target.value)}
                    placeholder="e.g. #24/A, Ground Floor, Sri Krishna Nilaya"
                    className="w-full text-xs px-3 py-2 rounded-lg border border-slate-300 focus:outline-none focus:border-blue-500 font-semibold text-slate-900 bg-white"
                  />
                </div>
              </div>

              {/* Full Street Address / Landmark */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Street Address / Landmark (Optional)
                </label>
                <input
                  type="text"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="e.g. Near Shidlaghatta Circle Underpass Sump, Main Road"
                  className="w-full text-xs px-3 py-2 rounded-lg border border-slate-300 focus:outline-none focus:border-blue-500 font-medium text-slate-900 bg-white"
                />
              </div>
            </div>

            {/* Active Device Notification Preferences */}
            <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 space-y-2.5">
              <span className="text-[11px] font-bold text-slate-800 uppercase tracking-wider block">
                Active Notification Signals on This Device:
              </span>

              <label className="flex items-center gap-2.5 cursor-pointer text-xs font-semibold text-slate-800">
                <input
                  type="checkbox"
                  checked={soundAlerts}
                  onChange={(e) => setSoundAlerts(e.target.checked)}
                  className="rounded text-blue-600 focus:ring-blue-500 h-4 w-4"
                />
                <Volume2 className="w-4 h-4 text-amber-600 flex-shrink-0" />
                <span>Audible Siren Alarm on This Device (Piercing Loudness, No Vibration)</span>
              </label>

              <label className="flex items-center gap-2.5 cursor-pointer text-xs font-semibold text-slate-800">
                <input
                  type="checkbox"
                  checked={pushAlerts}
                  onChange={(e) => setPushAlerts(e.target.checked)}
                  className="rounded text-blue-600 focus:ring-blue-500 h-4 w-4"
                />
                <BellRing className="w-4 h-4 text-teal-600 flex-shrink-0" />
                <span>Native Browser & OS Push Notifications</span>
              </label>

              <label className="flex items-center gap-2.5 cursor-pointer text-xs font-semibold text-slate-800">
                <input
                  type="checkbox"
                  checked={smsAlerts}
                  onChange={(e) => setSmsAlerts(e.target.checked)}
                  className="rounded text-blue-600 focus:ring-blue-500 h-4 w-4"
                />
                <Smartphone className="w-4 h-4 text-blue-600 flex-shrink-0" />
                <span>Cell Broadcast & SMS Warning Priority</span>
              </label>
            </div>

            {/* Registration Actions */}
            <div className="pt-2 space-y-3">
              <button
                type="submit"
                disabled={isLoading}
                className="w-full py-3.5 px-4 rounded-xl text-xs font-black bg-blue-600 hover:bg-blue-700 text-white shadow-lg hover:shadow-xl transition-all flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer"
              >
                <span>{isLoading ? 'Registering Residence...' : 'Create Account & Arm Device Sirens'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>

              <div className="text-center">
                <button
                  type="button"
                  onClick={() => setAuthMode('signin')}
                  className="text-xs font-bold text-blue-600 hover:text-blue-800 hover:underline cursor-pointer"
                >
                  Already have an account? Sign In here →
                </button>
              </div>
            </div>
          </form>
        )}

        {/* Footer info & live backend connector */}
        <div className="bg-slate-50 border-t border-slate-200/80 px-6 py-3 flex items-center justify-between text-xs text-slate-500">
          <span className="flex items-center gap-1.5 font-medium">
            <span className={`w-2 h-2 rounded-full ${backendOnline ? 'bg-emerald-500 animate-pulse' : 'bg-amber-500'}`} />
            {backendOnline ? 'Live Python Backend Connected' : 'Running in In-Browser Demo Mode'}
          </span>
          <button
            type="button"
            onClick={() => setIsBackendModalOpen(true)}
            className="flex items-center gap-1 text-teal-700 hover:text-teal-900 font-bold underline cursor-pointer"
          >
            <Server className="w-3.5 h-3.5" />
            <span>Connect Live Backend</span>
          </button>
        </div>

        {/* Backend Configuration Modal */}
        <BackendModal
          isOpen={isBackendModalOpen}
          onClose={() => setIsBackendModalOpen(false)}
        />
      </div>
    </div>
  );
};
