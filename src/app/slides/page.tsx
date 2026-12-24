import { redirect } from "next/navigation";

export default function SlidesRedirectPage() {
  redirect("/templates/graphics?mode=slides");
}
