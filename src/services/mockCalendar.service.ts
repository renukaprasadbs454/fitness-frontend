export type CalendarEvent = {
  id: string;
  title: string;
  date: string; // ISO date
  time: string;
  duration: number; // minutes
  location?: string;
};

// In-memory mock calendar events. Replace with real Google Calendar API calls later.
let events: CalendarEvent[] = [];

export const mockCalendarService = {
  async createEvent(payload: Omit<CalendarEvent, "id">) {
    // In a real implementation, this is where you'd call Google Calendar API
    const id = String(Date.now()) + Math.random().toString(36).slice(2, 8);
    const event: CalendarEvent = { id, ...payload } as CalendarEvent;
    events = [event, ...events];
    return event;
  },

  async updateEvent(id: string, patch: Partial<CalendarEvent>) {
    // Real implementation: patch event via Google Calendar API
    events = events.map((e) => (e.id === id ? { ...e, ...patch } : e));
    return events.find((e) => e.id === id) ?? null;
  },

  async deleteEvent(id: string) {
    // Real implementation: delete event via Google Calendar API
    events = events.filter((e) => e.id !== id);
    return true;
  },

  async getEvents() {
    return [...events];
  }
};
