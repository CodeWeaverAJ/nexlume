import { NyraChat } from "../../components/NyraChat";

/** Freya's page is full-screen, like ChatGPT: the chat fills the whole
 *  page under the site header — no card, no side padding, no bottom tab
 *  bar (MainShell + MobileNav both hide their chrome here). */
export default function NyraPage() {
  return <NyraChat full />;
}
