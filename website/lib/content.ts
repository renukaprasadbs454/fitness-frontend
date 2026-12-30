export const programmes = [
  { id: "weight-loss", name: "Weight loss", minutes: 45, level: "Intermediate", text: "High-energy circuits that burn calories and build stamina.", moves: ["Jump squats", "Mountain climbers", "Burpees", "Lunges", "Plank"], focus: "50% 30%" },
  { id: "muscle-gain", name: "Muscle gain", minutes: 60, level: "Advanced", text: "Structured strength blocks focused on growth and control.", moves: ["Bench press", "Deadlift", "Rows", "Shoulder press", "Curls"], focus: "50% 30%" },
  { id: "strength", name: "Strength", minutes: 50, level: "Intermediate", text: "Full-body sessions that add load a little at a time.", moves: ["Squats", "Deadlift", "Push press", "Pull-ups", "Farmer carry"], focus: "50% 25%" },
  { id: "cardio", name: "Cardio", minutes: 35, level: "Beginner", text: "Interval work that lifts your heart rate and your endurance.", moves: ["Treadmill", "Cycling", "Rowing", "Jump rope", "Sprint finishers"], focus: "40% 40%" },
  { id: "yoga", name: "Yoga", minutes: 40, level: "Beginner", text: "Flowing sessions for mobility, flexibility and a quieter mind.", moves: ["Sun salutation", "Warrior flow", "Chair pose", "Bridge", "Breathwork"], focus: "50% 45%" }
];

export type Service = { name: string; text: string; tag?: string };
export type ServiceGroup = { id: string; name: string; lead: string; items: Service[] };

export const services: ServiceGroup[] = [
  {
    id: "coaching",
    name: "Live coaching",
    lead: "Private sessions with your own trainer, over Google Meet.",
    items: [
      { name: "1:1 online sessions", text: "You and one trainer on a live video call. No groups, and nobody else in the room.", tag: "With a plan" },
      { name: "Free consultation", text: "Thirty minutes to talk through your goals, your history and what you want from coaching. One per phone number.", tag: "Free" },
      { name: "Choose your coach", text: "Read each coach's profile and specialities, then save the ones you like as favourites.", tag: "Free" },
      { name: "Booking that fits your week", text: "Pick an open slot in your coach's calendar. Reschedule or cancel from the same screen.", tag: "With a plan" },
      { name: "Chat with your coach", text: "Ask between sessions and share photos of your form. Chat stays open while your plan is active.", tag: "With a plan" },
      { name: "Extra session packs", text: "Add 12, 24 or 36 more sessions to a plan you already have.", tag: "Add-on" }
    ]
  },
  {
    id: "training",
    name: "Training plans",
    lead: "The work between sessions, laid out day by day.",
    items: [
      { name: "Workouts from your coach", text: "Your coach can set a single day or several weeks at once, with a note on each workout.", tag: "Free" },
      { name: "Workout library", text: "Five programmes: weight loss, muscle gain, strength, cardio and yoga, each with its exercises and timing.", tag: "Free" },
      { name: "Build your own", text: "Name a routine, choose a focus, list the exercises and schedule it once, daily or weekly.", tag: "Free" },
      { name: "Exercise videos", text: "Watch how a movement is done before you try it.", tag: "Free" }
    ]
  },
  {
    id: "progress",
    name: "Progress",
    lead: "Proof that it is working, kept in one place.",
    items: [
      { name: "Weight and BMI history", text: "Log your measurements and follow the trend over time.", tag: "Free" },
      { name: "Calorie targets", text: "A daily target worked out from your body, your activity and your goal.", tag: "Free" },
      { name: "Transformation photos", text: "Front, back, left and right, with a pose guide so every set lines up with the last.", tag: "Free" },
      { name: "Steps and activity", text: "On Android, read your daily steps from Health Connect, with your permission.", tag: "Free" }
    ]
  },
  {
    id: "everyday",
    name: "Every day",
    lead: "The small things that keep you turning up.",
    items: [
      { name: "Nutrition and training tips", text: "Articles, videos and quick tips from the FitNerve team.", tag: "Free" },
      { name: "Reminders", text: "Notifications before your sessions and scheduled workouts.", tag: "Free" },
      { name: "Google Calendar", text: "See your own events next to your sessions. FitNerve can read your calendar but never changes it.", tag: "Free" },
      { name: "Control of your data", text: "Download your information, correct it or delete your account from your profile.", tag: "Free" }
    ]
  }
];

export const journey = [
  { id: "talk", title: "Talk to a coach first", text: "Your first 30 minutes are free. Tell a trainer where you are and where you want to be, then decide whether you want to go further.", field: "#66ee68" },
  { id: "plan", title: "Pick a plan", text: "Choose one month, three months or a year. Pay by UPI, card, net banking or wallet, and your plan starts as soon as the payment goes through.", field: "#174a5b" },
  { id: "live", title: "Meet on Google Meet", text: "Your coach confirms the session and the link appears in the app. It is a live call with one trainer, who watches you move and corrects you as you go.", field: "#cfe9e4" },
  { id: "week", title: "Follow your week", text: "Between calls, your coach fills your calendar with workouts and notes. Open the app, see today and tick it off.", field: "#66ee68" },
  { id: "chat", title: "Ask when you are stuck", text: "Knee feels odd on lunges? Travelling this week? Message your coach and keep the plan moving.", field: "#174a5b" },
  { id: "progress", title: "See the change", text: "Weight, BMI and photo sets from the same four angles build a record you and your coach can both read.", field: "#cfe9e4" }
];

export const faqs = [
  { q: "Are the sessions really one to one?", a: "Yes. Every session is a private Google Meet call between you and one trainer. FitNerve has no group classes and no in-person sessions." },
  { q: "What happens in the free consultation?", a: "You get 30 minutes with a trainer to talk about your goals and ask questions. There is one free consultation per phone number, and you can take it before you buy a plan." },
  { q: "What can I use without a plan?", a: "The workout library, custom workouts, workouts your coach has assigned, progress tracking, calculators and tips are free. A plan covers live sessions and chat with your coach." },
  { q: "Can I move or cancel a session?", a: "Yes, from the Appointments screen, up to the time the session starts. If you cancel before then, the session goes back into your plan." },
  { q: "What happens when my plan ends?", a: "Booking and coach chat pause until you renew. Your workouts, history and photos stay in your account." },
  { q: "How do I pay?", a: "By UPI, credit or debit card, net banking or wallet. Payments are handled by Razorpay, and FitNerve never sees your card number." },
  { q: "What do I need for a session?", a: "A phone or laptop with a camera, a steady internet connection and enough floor space to lie down. Tell your coach what equipment you have, and they can plan around it." }
];
