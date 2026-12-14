import React, { useEffect, useState, useRef } from 'react';
import { Volume2, VolumeX, Bell } from 'lucide-react';
import { getSocket } from '../services/socket.js';
import { useLanguage } from '../context/LanguageContext.jsx';

export function PatientCallBanner() {
  const [activeCall, setActiveCall] = useState(null);
  const [audioEnabled, setAudioEnabled] = useState(true);
  const dismissTimerRef = useRef(null);
  const { speakText } = useLanguage();

  useEffect(() => {
    const socket = getSocket();

    const handlePatientCalled = (data) => {
      if (!data || !data.patientToken) return;

      const callObj = {
        patientToken: data.patientToken,
        roomName: data.roomName || 'Exam Bay',
        message: data.message,
        timestamp: new Date().toLocaleTimeString('en-IN'),
      };
      setActiveCall(callObj);

      if (audioEnabled) {
        speakText(
          `Attention please. Token ${data.patientToken}, please proceed to ${data.roomName || 'your assigned examination bay'}.`
        );
      }

      if (dismissTimerRef.current) clearTimeout(dismissTimerRef.current);
      dismissTimerRef.current = setTimeout(() => {
        setActiveCall((prev) => (prev?.patientToken === data.patientToken ? null : prev));
      }, 12000);
    };

    socket.on('patient:called', handlePatientCalled);
    return () => {
      socket.off('patient:called', handlePatientCalled);
      if (dismissTimerRef.current) clearTimeout(dismissTimerRef.current);
    };
  }, [audioEnabled, speakText]);

  if (!activeCall) return null;

  return (
    <div className="bg-teal-700 text-white shadow-md px-4 py-2.5 border-b border-teal-600">
      <div className="max-w-[1440px] mx-auto flex items-center justify-between gap-4 flex-wrap">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-full bg-white/20 flex items-center justify-center animate-pulse">
            <Bell className="w-4 h-4 text-white" />
          </div>
          <div>
            <div className="text-[10px] font-bold tracking-wider uppercase text-teal-100">
              Patient Call Announcement
            </div>
            <div className="text-sm sm:text-base font-bold tracking-tight">
              Token <span className="bg-slate-950/30 px-2 py-0.5 rounded font-mono">{activeCall.patientToken}</span> — Please report to{' '}
              <span className="underline font-extrabold">{activeCall.roomName}</span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setAudioEnabled((prev) => !prev)}
            className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-950/25 hover:bg-slate-950/40 text-xs font-medium cursor-pointer"
          >
            {audioEnabled ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
            <span>{audioEnabled ? 'Audio ON' : 'Muted'}</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveCall(null)}
            className="px-2.5 py-1 rounded-lg bg-white/20 hover:bg-white/30 text-xs font-semibold cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      </div>
    </div>
  );
}
