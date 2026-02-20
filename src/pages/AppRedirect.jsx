import React from 'react';
import { createPageUrl } from '@/utils';

export default function AppRedirect() {
  React.useEffect(() => {
    const healthGoalsCompleted = localStorage.getItem('healthGoalsCompleted') === 'true';
    
    if (!healthGoalsCompleted) {
      // Open Health Goals tab
      window.location.href = createPageUrl('Home');
    } else {
      // Open Weekly Plan tab
      window.location.href = createPageUrl('WeeklyPlan');
    }
  }, []);

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 flex items-center justify-center">
      <div className="text-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
        <p className="text-gray-600">Loading...</p>
      </div>
    </div>
  );
}