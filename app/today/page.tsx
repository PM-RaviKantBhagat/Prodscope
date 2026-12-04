import { redirect } from "next/navigation";

/** The daily workout is now part of the 30-day path. */
export default function TodayPage() {
  redirect("/path");
}
