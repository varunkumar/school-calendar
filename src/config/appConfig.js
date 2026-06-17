export const config = {
  school: {
    name: 'Greenfield Chennai International',
    academicYear: '2026-2027',
    contactEmail: 'info@greenfieldchennai.com',
  },

  features: {
    enableExport: true,
    enableSearch: true,
    enableAnalytics: !!import.meta.env.VITE_GA_MEASUREMENT_ID,
  },

  theme: {
    primaryColor: '#3b82f6',
    secondaryColor: '#10b981',
    colors: {
      academic: '#3b82f6',
      exam:     '#8b5cf6',
      activity: '#06b6d4',
      holiday:  '#ef4444',
      vacation: '#f59e0b',
      fee:      '#dc2626',
      ptm:      '#7c3aed',
    },
  },

  calendar: {
    defaultView: 'month',
    firstDayOfWeek: 1,
    timeFormat: '24h',
    dateFormat: 'DD/MM/YYYY',
  },

  analytics: {
    measurementId: import.meta.env.VITE_GA_MEASUREMENT_ID,
    trackPageViews: true,
    trackEvents: true,
    trackUserJourney: true,
  },

  export: {
    formats: ['ics', 'csv', 'pdf'],
    defaultFormat: 'ics',
    includeDescription: true,
    includeLocation: true,
  },
};

export default config;
