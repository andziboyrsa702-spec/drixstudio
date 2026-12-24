import { redirect } from "next/navigation";

export default function VideosRedirectPage() {
  redirect("/templates/graphics?mode=videos");
}
