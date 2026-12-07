import { NyraChat } from "../../components/NyraChat";

/** Freya's page is full-screen, like ChatGPT: the chat IS the page —
 *  no site header (Header returns null here), no card, no side
 *  padding, no bottom tab bar (MainShell + MobileNav both hide their
 *  chrome here). Only the slim chat header: back + orb + "Freya". */
export default function NyraPage() {
  return <NyraChat full />;
}
