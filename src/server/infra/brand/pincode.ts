/** Brand facts supplied by PINCODE IT. Verify changes against the owned Google Business Profile before publishing. */
export const PINCODE_BRAND = {
  name: "PINCODE IT",
  tagline: "Coding Made Simple",
  description: "PINCODE is one of the newest famous IT firms. Our tag 'Coding Made Simple' defines who we are. We provide the best IT solution in a very short time with a professional team of skilled workers.",
  services: [
    "Website Design", "Application Development", "Mobile App Development",
    "Software Development", "Web Hosting & Technical Support",
    "Computer Support", "Installation", "IT Consulting",
  ] as const,
  address: "Patira Bazar, Opposite of Purbachal Sector #1, Tolna, Khilkhet, Dhaka 1229, Bangladesh",
  phone: "01878-550385",
  website: "https://pincodeit.com/",
  businessHours: { days: ["MONDAY", "TUESDAY", "WEDNESDAY", "THURSDAY"], open: "09:00", close: "17:00", timeZone: "Asia/Dhaka" },
  googleProfileReference: "https://share.google/TPwIHMdnBS5GtG8ul",
  logo: "/brand/pincode-mark.svg",
  color: { primary: "#32885d", vivid: "#16cf66", forest: "#0d4033", teal: "#0bbfad", paper: "#f8faf8", ink: "#101714", mint: "#e6f7ee" },
} as const;
