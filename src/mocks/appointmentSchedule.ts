export const appointmentDays = [
  { key: "mon", weekday: "M", day: "10", title: "Mon 10 Jun" },
  { key: "tue", weekday: "T", day: "11", title: "Tue 11 Jun" },
  { key: "wed", weekday: "W", day: "12", title: "Wed 12 Jun" },
  { key: "thu", weekday: "T", day: "13", title: "Thu 13 Jun" },
  { key: "fri", weekday: "F", day: "14", title: "Fri 14 Jun" },
  { key: "sat", weekday: "S", day: "15", title: "Sat 15 Jun" },
  { key: "sun", weekday: "S", day: "16", title: "Sun 16 Jun" }
] as const;

export const appointmentSchedule = {
  mon: {
    coachNote: "Light mobility and form review day to open the week with cleaner movement quality.",
    upcoming: [
      { id: "m1", title: "Mobility Primer", coach: "Rahul Sharma", date: "10 Jun, 7:00 AM", status: "Upcoming" }
    ],
    past: [
      { id: "m2", title: "Nutrition Review", coach: "Rahul Sharma", date: "10 Jun, 6:00 PM", status: "Completed" }
    ]
  },
  tue: {
    coachNote: "Active recovery with a shorter check-in to keep your routine moving without extra fatigue.",
    upcoming: [
      { id: "t1", title: "Recovery Walk Review", coach: "Rahul Sharma", date: "11 Jun, 8:30 AM", status: "Upcoming" }
    ],
    past: []
  },
  wed: {
    coachNote: "Midweek strength focus with your primary coached session and updated training cues.",
    upcoming: [
      { id: "w1", title: "HIIT Conditioning", coach: "Rahul Sharma", date: "Today, 6:30 PM", status: "Upcoming" },
      { id: "w2", title: "Core Stability Check-in", coach: "Rahul Sharma", date: "Today, 8:15 PM", status: "Upcoming" }
    ],
    past: [
      { id: "w3", title: "Morning Habit Review", coach: "Rahul Sharma", date: "Today, 7:45 AM", status: "Completed" }
    ]
  },
  thu: {
    coachNote: "Nutrition-led planning day with calorie adjustments and meal timing tweaks.",
    upcoming: [
      { id: "th1", title: "Nutrition Review", coach: "Rahul Sharma", date: "13 Jun, 8:00 AM", status: "Upcoming" }
    ],
    past: []
  },
  fri: {
    coachNote: "Heavy strength block plus a short debrief so your weekend sessions stay on track.",
    upcoming: [
      { id: "f1", title: "Upper Body Power", coach: "Rahul Sharma", date: "14 Jun, 6:00 PM", status: "Upcoming" }
    ],
    past: [
      { id: "f2", title: "Mobility Check-in", coach: "Rahul Sharma", date: "14 Jun, 7:30 AM", status: "Completed" }
    ]
  },
  sat: {
    coachNote: "Weekend accountability touchpoint with optional outdoor conditioning work.",
    upcoming: [
      { id: "sa1", title: "Outdoor Cardio Session", coach: "Rahul Sharma", date: "15 Jun, 7:30 AM", status: "Upcoming" }
    ],
    past: []
  },
  sun: {
    coachNote: "Recovery day with no booked sessions so you can reset before the next training week.",
    upcoming: [],
    past: [
      { id: "su1", title: "Weekly Reflection", coach: "Rahul Sharma", date: "16 Jun, 5:00 PM", status: "Completed" }
    ]
  }
} as const;
