import React from 'react';
import { Link } from 'react-router-dom';
import { Activity, ArrowLeft, Tv } from 'lucide-react';
import { Button } from '../components/ui/index.js';

export default function NotFound() {
  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex items-center justify-center p-6">
      <div className="max-w-md w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-8 text-center shadow-surface space-y-5">
        <div className="w-12 h-12 rounded-xl bg-teal-50 dark:bg-teal-950/60 text-teal-600 dark:text-teal-400 flex items-center justify-center mx-auto border border-teal-200 dark:border-teal-800">
          <Activity className="w-6 h-6" aria-hidden="true" />
        </div>
        <div>
          <span className="font-mono text-xs font-bold uppercase tracking-widest text-teal-600 dark:text-teal-400">
            Error 404
          </span>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white mt-1">
            Clinical Route Not Found
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-2 leading-relaxed">
            The requested PulseFlow screen does not exist or has moved. Return to the main command dashboard or public lobby display.
          </p>
        </div>
        <div className="flex flex-col sm:flex-row items-center justify-center gap-2.5 pt-2">
          <Link to="/dashboard" className="w-full sm:w-auto">
            <Button className="w-full">
              <ArrowLeft className="w-4 h-4" /> Dashboard
            </Button>
          </Link>
          <Link to="/patient" className="w-full sm:w-auto">
            <Button variant="outline" className="w-full">
              <Tv className="w-4 h-4" /> Public Lobby Board
            </Button>
          </Link>
        </div>
      </div>
    </div>
  );
}

