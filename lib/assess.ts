/** The starting check (day 0) and the graduation check (day 30). Different questions, same six skills. */
export const ASSESS_SETS = {
  baseline: [
    { skill: "Product sense", q: "Pick an app you use every week. Who is it for, what problem does it solve for them, and what's one thing you'd improve? Say why." },
    { skill: "Metrics", q: "Swiggy adds an 'Order again' button on its home screen. How would you know if it's working?" },
    { skill: "Root cause", q: "Zomato's orders dropped 10% yesterday compared with the same day last week. What would you do first, and why?" },
  ],
  final: [
    { skill: "Product sense", q: "How would you improve Google Maps for people who travel by auto-rickshaw in Indian cities?" },
    { skill: "Metrics", q: "Zepto launches Zepto Café for coffee and snacks. What one number would tell you it's succeeding, and what else would you watch?" },
    { skill: "Root cause", q: "Uber's ride bookings in Bengaluru fell 12% this week. Walk me through how you'd find out why." },
  ],
} as const;
