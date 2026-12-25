import { Navbar } from "@/components/layout/Navbar";
import { getSession } from "@/lib/session";

/** Reads the session cookie on the server so the navbar knows who is signed in. */
export async function NavbarWithSession() {
  const session = await getSession();
  return <Navbar user={session ? { name: session.name || session.email, email: session.email } : null} />;
}
