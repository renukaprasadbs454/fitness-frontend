import { mockCalendarService } from "./mockCalendar.service";

export type Appointment = {
  id: string;
  coach: string;
  sessionType: string;
  date: string; // ISO date
  time: string; // human readable time
  duration: number; // minutes
  status: "Booked" | "Completed" | "Cancelled";
  calendarEventId?: string;
};

// In-memory store for simplicity. Replace with persistent storage or backend later.
let appointments: Appointment[] = [];

export const appointmentService = {
  async getAppointments() {
    // Return a copy
    return [...appointments];
  },

  async createAppointment(payload: Omit<Appointment, "id">) {
    const id = String(Date.now()) + Math.random().toString(36).slice(2, 8);
    const appointment: Appointment = { id, ...payload } as Appointment;

    // Create a mock calendar event and attach id
    const event = await mockCalendarService.createEvent({
      title: `${payload.sessionType} with ${payload.coach}`,
      date: payload.date,
      time: payload.time,
      duration: payload.duration,
      location: "Virtual"
    });

    appointment.calendarEventId = event.id;

    appointments = [appointment, ...appointments];

    return appointment;
  },

  async updateAppointment(id: string, patch: Partial<Appointment>) {
    appointments = appointments.map((a) => (a.id === id ? { ...a, ...patch } : a));

    // If rescheduling also update calendar event
    const appt = appointments.find((a) => a.id === id);
    if (appt?.calendarEventId) {
      await mockCalendarService.updateEvent(appt.calendarEventId, {
        title: `${appt.sessionType} with ${appt.coach}`,
        date: appt.date,
        time: appt.time,
        duration: appt.duration,
        location: "Virtual"
      });
    }

    return appointments.find((a) => a.id === id) ?? null;
  },

  async deleteAppointment(id: string) {
    const appt = appointments.find((a) => a.id === id);
    if (appt?.calendarEventId) {
      await mockCalendarService.deleteEvent(appt.calendarEventId);
    }

    appointments = appointments.filter((a) => a.id !== id);
    return true;
  }
};
