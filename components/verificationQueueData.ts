import { JobReviewData } from "./JobReviewCard";

export const verificationQueueData: JobReviewData[] = [
  {
    id: "11111111-1111-1111-1111-111111111111",
    jobTitle: "Software Engineer (Frontend)",
    companyName: "TechNova Ltd.",
    location: "Bangalore, India",
    employmentType: "Full-time",
    verificationStatus: "Unverified",
    publicationStatus: "Draft",
    applicationDeadline: "2027-02-15",
    expiryDate: "2027-03-15",
    reason: "This listing has not yet been verified.",
    recommendedAction: "Review the official application URL and verify the listing."
  },
  {
    id: "22222222-2222-2222-2222-222222222222",
    jobTitle: "Graduate Engineer Trainee",
    companyName: "Vertex Systems",
    location: "Hyderabad, India",
    employmentType: "Graduate Trainee",
    verificationStatus: "Needs Recheck",
    publicationStatus: "Published",
    applicationDeadline: "2026-11-20",
    expiryDate: "2026-11-25",
    reason: "This listing requires another verification review.",
    recommendedAction: "Recheck the official application source before confirming its status."
  },
  {
    id: "33333333-3333-3333-3333-333333333333",
    jobTitle: "Associate Software Developer",
    companyName: "InnoTech Solutions",
    location: "Pune, India",
    employmentType: "Full-time",
    verificationStatus: "Verified",
    publicationStatus: "Published",
    applicationDeadline: "2026-11-05",
    expiryDate: "2026-11-06",
    reason: "The application deadline is approaching within 48 hours.",
    recommendedAction: "Review the listing and prepare for expiry when the deadline passes."
  },
  {
    id: "44444444-4444-4444-4444-444444444444",
    jobTitle: "Junior Data Analyst",
    companyName: "DataBridge Technologies",
    location: "Chennai, India",
    employmentType: "Internship",
    verificationStatus: "Verified",
    publicationStatus: "Expired",
    applicationDeadline: "2026-11-01",
    expiryDate: "2026-11-02",
    reason: "The application deadline and listing expiry have passed.",
    recommendedAction: "Keep the listing expired and review its status if necessary."
  }
];
