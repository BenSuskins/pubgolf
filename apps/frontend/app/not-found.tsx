import Link from "next/link";
import { MessagePage } from "@/components/MessagePage";

export default function NotFound() {
  return (
    <MessagePage
      title="Out of bounds"
      detail="That page doesn’t exist. Let’s get you back on the course."
    >
      <Link href="/" className="btn-main btn-gradient">
        Back to Pub Golf
      </Link>
    </MessagePage>
  );
}
